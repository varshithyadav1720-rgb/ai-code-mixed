"""Migration validation smoke tests for the standalone (Vite + FastAPI) stack.

Covers the three public endpoints declared in server.py:
  - GET  /api/             -> {"message": "Hello World"}
  - POST /api/status       -> StatusCheck (uuid id, client_name, ISO timestamp)
  - GET  /api/status       -> list[StatusCheck]
"""
import os
import re
import uuid
from datetime import datetime

import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL") or os.environ.get(
    "VITE_BACKEND_URL"
) or "https://90398243-d810-4ab9-a6c5-e6c93393ba8b.preview.emergentagent.com"
BASE_URL = BASE_URL.rstrip("/")

ISO_RE = re.compile(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}")


@pytest.fixture(scope="module")
def api_client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


# --- GET /api/ root ----------------------------------------------------
class TestRoot:
    def test_hello_world(self, api_client):
        r = api_client.get(f"{BASE_URL}/api/", timeout=15)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data == {"message": "Hello World"}


# --- /api/status CRUD --------------------------------------------------
class TestStatus:
    def test_create_status_returns_valid_payload(self, api_client):
        payload = {"client_name": "TEST_migration-smoke"}
        r = api_client.post(f"{BASE_URL}/api/status", json=payload, timeout=15)
        assert r.status_code == 200, r.text
        data = r.json()

        # id is a uuid
        assert "id" in data
        uuid.UUID(data["id"])  # raises if invalid

        # client_name echoes input
        assert data["client_name"] == payload["client_name"]

        # timestamp is ISO-8601
        assert "timestamp" in data
        assert ISO_RE.match(data["timestamp"]), data["timestamp"]
        datetime.fromisoformat(data["timestamp"].replace("Z", "+00:00"))

    def test_list_status_contains_created(self, api_client):
        # Create a new one with a unique name and ensure it appears in GET
        unique_name = f"TEST_list-{uuid.uuid4().hex[:8]}"
        post = api_client.post(
            f"{BASE_URL}/api/status", json={"client_name": unique_name}, timeout=15
        )
        assert post.status_code == 200
        created_id = post.json()["id"]

        r = api_client.get(f"{BASE_URL}/api/status", timeout=15)
        assert r.status_code == 200, r.text
        items = r.json()
        assert isinstance(items, list)
        assert len(items) >= 1

        # Ensure _id (mongo) is not leaked
        for item in items:
            assert "_id" not in item
            assert {"id", "client_name", "timestamp"}.issubset(item.keys())

        ids = [i["id"] for i in items]
        assert created_id in ids

    def test_create_status_validation_error(self, api_client):
        # Missing required field -> 422
        r = api_client.post(f"{BASE_URL}/api/status", json={}, timeout=15)
        assert r.status_code == 422
