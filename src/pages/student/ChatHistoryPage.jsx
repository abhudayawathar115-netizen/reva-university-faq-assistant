import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  History,
  MessageSquare,
  Search,
  Trash2,
} from 'lucide-react';
import { deleteChat, getChatHistory } from '../../services/chatService';
import { ChatStatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';

export function ChatHistoryPage() {
  const [chats, setChats] = useState([]);
  const [selectedChatId, setSelectedChatId] = useState(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadHistory = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await getChatHistory();
      setChats(data);
      if (data.length > 0 && !selectedChatId) {
        setSelectedChatId(data[0].id);
      }
    } catch (err) {
      setError(err.message || 'Unable to load chat history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredChats = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return chats;
    return chats.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.messages?.some((m) => m.content.toLowerCase().includes(q))
    );
  }, [chats, search]);

  const activeChat =
    filteredChats.find((c) => c.id === selectedChatId) || filteredChats[0] || null;

  const handleDelete = async (chatId) => {
    try {
      await deleteChat(chatId);
      const remaining = chats.filter((c) => c.id !== chatId);
      setChats(remaining);
      if (selectedChatId === chatId) {
        setSelectedChatId(remaining[0]?.id || null);
      }
    } catch (err) {
      setError(err.message || 'Could not delete conversation.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Chat History</h1>
          <p className="text-sm text-slate-400 mt-1">
            Review past AI conversations, inspect verified source citations, or
            continue a thread.
          </p>
        </div>

        <Link to="/chat">
          <Button variant="primary" size="md">
            <MessageSquare className="h-4 w-4" />
            <span>New AI Chat</span>
          </Button>
        </Link>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-sm text-rose-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="h-72 rounded-xl bg-[#171B29] animate-pulse" />
          <div className="lg:col-span-2 h-72 rounded-xl bg-[#171B29] animate-pulse" />
        </div>
      ) : chats.length === 0 ? (
        <EmptyState
          icon={History}
          title="No saved chat sessions"
          description="When you ask questions in the AI Assistant, your conversations and cited sources are stored here."
          action={
            <Link to="/chat">
              <Button variant="primary" size="md">
                Start Your First Chat
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Threads List */}
          <Card className="p-4 space-y-3 h-fit">
            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter threads..."
                className="w-full rounded-lg bg-[#090B12] border border-white/10 pl-9 pr-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#A78BFA]"
              />
            </div>

            <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
              {filteredChats.map((chat) => {
                const isSelected = activeChat?.id === chat.id;
                const lastAssistant = [...(chat.messages || [])]
                  .reverse()
                  .find((m) => m.role === 'assistant');

                return (
                  <div
                    key={chat.id}
                    onClick={() => setSelectedChatId(chat.id)}
                    className={`p-3.5 rounded-xl border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#A78BFA]/10 border-[#A78BFA]/40'
                        : 'bg-[#090B12]/60 border-white/[0.06] hover:border-white/15'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-slate-100 line-clamp-1">
                        {chat.title}
                      </h3>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(chat.id);
                        }}
                        className="p-1 rounded text-slate-500 hover:text-rose-300 hover:bg-rose-500/10 cursor-pointer"
                        aria-label="Delete thread"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-2">
                      <span className="text-[11px] text-slate-400">
                        {new Date(chat.updated_at).toLocaleString()}
                      </span>
                      {lastAssistant?.status && (
                        <ChatStatusBadge status={lastAssistant.status} />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Transcript Viewer */}
          <Card className="lg:col-span-2 p-5 sm:p-6 space-y-5">
            {activeChat ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/[0.07]">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-100">
                      {activeChat.title}
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {activeChat.messages?.length || 0} messages • Updated{' '}
                      {new Date(activeChat.updated_at).toLocaleString()}
                    </p>
                  </div>
                  <Link to={`/chat?chatId=${activeChat.id}`}>
                    <Button variant="outline" size="sm">
                      <span>Continue Thread</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>

                <div className="space-y-4 max-h-[480px] overflow-y-auto pr-1">
                  {activeChat.messages?.map((msg) => (
                    <div
                      key={msg.id}
                      className={`p-4 rounded-xl border ${
                        msg.role === 'user'
                          ? 'bg-[#A78BFA]/10 border-[#A78BFA]/25'
                          : 'bg-[#090B12]/70 border-white/[0.06]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          {msg.role === 'user' ? 'Student' : 'REVA Assistant'}
                        </span>
                        <div className="flex items-center gap-2">
                          {msg.status && <ChatStatusBadge status={msg.status} />}
                          <span className="text-[11px] text-slate-500">
                            {new Date(msg.created_at).toLocaleTimeString()}
                          </span>
                        </div>
                      </div>
                      <p className="text-sm text-slate-200 leading-relaxed">
                        {msg.content}
                      </p>
                      {Array.isArray(msg.sources) && msg.sources.length > 0 && (
                        <div className="mt-2.5 pt-2.5 border-t border-white/[0.06] flex flex-wrap gap-2">
                          {msg.sources.map((src, idx) => (
                            <a
                              key={`${src.url}-${idx}`}
                              href={src.url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs text-[#7C9EFF] hover:underline"
                            >
                              {src.title}
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-sm text-slate-400">
                Select a conversation on the left to inspect its transcript.
              </p>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
