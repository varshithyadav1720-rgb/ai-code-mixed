import { useEffect, useRef, useState } from "react";
import { api } from "../../lib/api";
import { Send, Loader2, FileCode2, Sparkles } from "lucide-react";
import { toast } from "sonner";

const SUGGESTIONS = [
  "Explain the architecture of this repo",
  "What does the entry point do?",
  "Find potential circular dependencies",
  "How does authentication flow work?",
  "Summarize the main modules",
];

function MessageBubble({ role, content, contextNodes }) {
  const isUser = role === "user";
  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[85%] rounded-sm px-3.5 py-2.5 text-sm ${isUser ? "bg-[#00E5FF] text-black" : "bg-[#121212] border border-white/10 text-white/90"}`}>
        <div className="whitespace-pre-wrap leading-relaxed break-words">{content}</div>
        {contextNodes && contextNodes.length > 0 && !isUser && (
          <div className="mt-3 pt-2 border-t border-white/10">
            <div className="text-[9px] mono uppercase tracking-[0.18em] text-white/40 mb-1">Context</div>
            <div className="flex flex-wrap gap-1">
              {contextNodes.slice(0, 8).map((n, i) => (
                <span key={i} className="text-[10px] mono text-white/60 bg-white/5 px-1.5 py-0.5 rounded-sm">{n.name || n.qualified_name}</span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ChatPanel({ repoId, repoReady }) {
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [conversations, setConversations] = useState([]);
  const scrollRef = useRef(null);

  useEffect(() => {
    api.get(`/repos/${repoId}/conversations`).then((r) => setConversations(r.data)).catch(() => {});
  }, [repoId]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  const loadConversation = async (cid) => {
    const r = await api.get(`/conversations/${cid}`);
    setConversationId(cid);
    setMessages(r.data.messages.map((m) => ({ role: m.role, content: m.content, contextNodes: [] })));
  };

  const newChat = () => { setConversationId(null); setMessages([]); };

  const send = async (text) => {
    const message = (text ?? input).trim();
    if (!message || sending) return;
    setMessages((m) => [...m, { role: "user", content: message }]);
    setInput("");
    setSending(true);
    try {
      const r = await api.post(`/repos/${repoId}/chat`, { message, conversation_id: conversationId });
      setConversationId(r.data.conversation_id);
      setMessages((m) => [...m, { role: "assistant", content: r.data.message.content, contextNodes: r.data.context }]);
      // refresh sidebar
      api.get(`/repos/${repoId}/conversations`).then((res) => setConversations(res.data)).catch(() => {});
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Chat error");
      setMessages((m) => [...m, { role: "assistant", content: `Error: ${err?.response?.data?.detail || err.message}` }]);
    } finally { setSending(false); }
  };

  return (
    <div className="grid grid-cols-12 gap-4 h-[640px]" data-testid="chat-panel">
      {/* Conversations sidebar */}
      <div className="col-span-3 bg-[#121212] border border-white/10 rounded-sm flex flex-col">
        <div className="px-3 py-3 border-b border-white/10 flex items-center justify-between">
          <span className="text-[10px] mono uppercase tracking-[0.18em] text-white/50">Conversations</span>
          <button data-testid="chat-new" onClick={newChat} className="text-[10px] mono text-[#00E5FF] hover:text-white">+ NEW</button>
        </div>
        <div className="flex-1 overflow-auto">
          {conversations.length === 0 && <div className="p-3 text-xs text-white/40">No conversations yet</div>}
          {conversations.map((c) => (
            <button
              key={c.id}
              data-testid={`chat-conv-${c.id}`}
              onClick={() => loadConversation(c.id)}
              className={`w-full text-left px-3 py-2 text-xs hover:bg-white/5 border-l-2 ${conversationId === c.id ? "border-[#00E5FF] bg-white/5" : "border-transparent"} text-white/80`}
            >
              <div className="truncate">{c.title}</div>
              <div className="text-[10px] mono text-white/30 mt-0.5">{new Date(c.updated_at).toLocaleString()}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Chat area */}
      <div className="col-span-9 bg-[#121212] border border-white/10 rounded-sm flex flex-col">
        <div className="px-4 py-3 border-b border-white/10 flex items-center gap-2">
          <Sparkles size={14} className="text-[#00E5FF]" />
          <span className="text-sm font-medium" style={{ fontFamily: "Chivo" }}>Ask CodeOS AI</span>
          <span className="text-[10px] mono text-white/30 ml-auto">gemini-2.5-pro</span>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-auto p-4 space-y-3" data-testid="chat-messages">
          {messages.length === 0 && (
            <div className="text-center text-white/40 text-sm pt-10">
              <FileCode2 size={28} className="mx-auto text-white/30 mb-3" />
              <div className="mb-4">{repoReady ? "Ask anything about this codebase" : "Repo is still indexing — chat available once ready"}</div>
              <div className="flex flex-wrap gap-2 justify-center max-w-md mx-auto">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    data-testid={`chat-suggest-${s.slice(0, 15)}`}
                    disabled={!repoReady}
                    onClick={() => send(s)}
                    className="text-xs border border-white/10 hover:border-[#00E5FF] hover:text-[#00E5FF] px-2.5 py-1.5 rounded-sm transition-colors text-white/60 disabled:opacity-50"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
          {messages.map((m, i) => <MessageBubble key={i} role={m.role} content={m.content} contextNodes={m.contextNodes} />)}
          {sending && (
            <div className="flex justify-start">
              <div className="bg-[#121212] border border-white/10 rounded-sm px-3 py-2 text-white/50 text-sm flex items-center gap-2">
                <Loader2 size={14} className="animate-spin text-[#00E5FF]" /> Thinking…
              </div>
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => { e.preventDefault(); send(); }}
          className="border-t border-white/10 p-3 flex gap-2"
          data-testid="chat-input-form"
        >
          <input
            data-testid="chat-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={repoReady ? "Ask about classes, files, dependencies…" : "Waiting for ingestion to finish"}
            disabled={!repoReady || sending}
            className="flex-1 bg-[#0A0A0A] border border-white/10 focus:border-[#00E5FF] focus:ring-1 focus:ring-[#00E5FF] rounded-sm px-3 py-2 text-sm mono outline-none disabled:opacity-60"
          />
          <button
            data-testid="chat-send-button"
            type="submit"
            disabled={!repoReady || sending || !input.trim()}
            className="bg-[#00E5FF] hover:bg-[#00B8CC] disabled:opacity-50 disabled:hover:bg-[#00E5FF] text-black rounded-sm px-4 transition-colors flex items-center gap-1.5 text-sm"
          >
            <Send size={14} /> Send
          </button>
        </form>
      </div>
    </div>
  );
}
