"""Orchestrates the repository ingestion pipeline."""
from __future__ import annotations
import asyncio
import logging
import shutil
import zipfile
from pathlib import Path

import git

from ..core.interfaces.graph import IGraphService
from ..core.interfaces.vector import IVectorStore
from ..core.interfaces.metadata import IMetadataRepository
from ..core.interfaces.storage import IStorageService
from ..core.models.repository import Repository, RepoStatus, RepoStats
from .parser_service import ParserService
from .graph_builder import GraphBuilder
from .embedding_service import EmbeddingService

logger = logging.getLogger(__name__)


class IngestionService:
    def __init__(
        self,
        repos: IMetadataRepository[Repository],
        graph: IGraphService,
        vectors: IVectorStore,
        storage: IStorageService,
    ):
        self.repos = repos
        self.graph = graph
        self.vectors = vectors
        self.storage = storage
        self.parser = ParserService()
        self.builder = GraphBuilder()
        self.embedder = EmbeddingService()

    async def _update(self, repo_id: str, status: RepoStatus, progress: int, message: str | None = None):
        await self.repos.update(repo_id, {"status": status.value, "progress": progress, "message": message})

    async def kickoff(self, repo: Repository, github_url: str | None = None, zip_bytes: bytes | None = None):
        """Background task — runs full pipeline."""
        try:
            workdir = await self.storage.ensure_dir(f"repos/{repo.id}")
            # 1) acquire source
            if github_url:
                await self._update(repo.id, RepoStatus.CLONING, 5, f"Cloning {github_url}")
                clone_dir = workdir / "src"
                if clone_dir.exists():
                    shutil.rmtree(clone_dir)
                await asyncio.to_thread(self._clone, github_url, clone_dir, repo.branch)
                repo_root = clone_dir
            elif zip_bytes is not None:
                await self._update(repo.id, RepoStatus.CLONING, 5, "Extracting ZIP")
                zip_path = workdir / "src.zip"
                zip_path.write_bytes(zip_bytes)
                clone_dir = workdir / "src"
                if clone_dir.exists():
                    shutil.rmtree(clone_dir)
                clone_dir.mkdir(parents=True, exist_ok=True)
                with zipfile.ZipFile(zip_path) as z:
                    z.extractall(clone_dir)
                # If zip extracted a single root folder, drill in
                contents = [p for p in clone_dir.iterdir() if not p.name.startswith(".")]
                if len(contents) == 1 and contents[0].is_dir():
                    repo_root = contents[0]
                else:
                    repo_root = clone_dir
            else:
                raise ValueError("No source provided")

            await self.repos.update(repo.id, {"local_path": str(repo_root)})

            # 2) parse
            await self._update(repo.id, RepoStatus.PARSING, 25, "Parsing source with tree-sitter")
            parsed = await asyncio.to_thread(self.parser.parse_repo, repo_root)
            if not parsed:
                await self._update(repo.id, RepoStatus.FAILED, 100, "No parseable source files found")
                return
            lang_breakdown: dict[str, int] = {}
            for f in parsed:
                lang_breakdown[f.language] = lang_breakdown.get(f.language, 0) + 1
            total_loc = sum(f.loc for f in parsed)

            # 3) graph
            await self._update(repo.id, RepoStatus.PARSING, 55, "Building knowledge graph")
            nodes, edges = self.builder.build(repo.id, parsed)
            await self.graph.upsert_nodes(nodes)
            await self.graph.upsert_edges(edges)
            qname_to_id = {n.qualified_name: n.id for n in nodes}

            # 4) chunks + embeddings
            await self._update(repo.id, RepoStatus.EMBEDDING, 75, "Indexing code chunks")
            chunks = self.embedder.build_chunks(repo.id, parsed, qname_to_id)
            await self.vectors.upsert(chunks)

            # 5) finalize
            stats = RepoStats(files=len(parsed), loc=total_loc, nodes=len(nodes), edges=len(edges), chunks=len(chunks))
            await self.repos.update(repo.id, {
                "status": RepoStatus.READY.value, "progress": 100, "message": "Ready",
                "language_breakdown": lang_breakdown, "stats": stats.model_dump(),
            })
        except Exception as e:
            logger.exception("Ingestion failed for repo %s", repo.id)
            await self._update(repo.id, RepoStatus.FAILED, 100, f"Error: {e}")

    @staticmethod
    def _clone(url: str, dest: Path, branch: str | None):
        kwargs = {}
        if branch:
            kwargs["branch"] = branch
        # Full clone (no depth) so Timeline Intelligence can compute commit stats.
        git.Repo.clone_from(url, dest, **kwargs)
