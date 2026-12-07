import { useEffect, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { Bot, MessageSquarePlus, PanelLeft, Sparkles } from 'lucide-react';
import { askQuestion, getChatHistory } from '../../services/chatService';
import { getMyFeedback, submitFeedback } from '../../services/feedbackService';
import { ChatMessage } from '../../components/chat/ChatMessage';
import { ChatComposer } from '../../components/chat/ChatComposer';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';

export function ChatbotPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const activeChatId = searchParams.get('chatId');

  const [chats, setChats] = useState([]);
  const [feedbackByMsgId, setFeedbackByMsgId] = useState({});
  const [optimisticMessages, setOptimisticMessages] = useState([]);
  const [loadingChats, setLoadingChats] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [showThreadList, setShowThreadList] = useState(false);

  const messagesEndRef = useRef(null);

  const loadData = async () => {
    try {
      setLoadingChats(true);
      const [history, myFeedback] = await Promise.all([
        getChatHistory(),
        getMyFeedback().catch(() => []),
      ]);
      setChats(history);

      const ratingMap = {};
      for (const fb of myFeedback) {
        ratingMap[fb.message_id] = fb.rating;
      }
      setFeedbackByMsgId(ratingMap);
    } catch (err) {
      setError(err.message || 'Unable to load chat sessions.');
    } finally {
      setLoadingChats(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chats, activeChatId, optimisticMessages, sending]);

  const activeChat = chats.find((c) => c.id === activeChatId) || null;
  const displayedMessages = [
    ...(activeChat?.messages || []),
    ...optimisticMessages,
  ];

  const handleSelectChat = (chatId) => {
    setOptimisticMessages([]);
    setError('');
    if (chatId) {
      setSearchParams({ chatId });
    } else {
      setSearchParams({});
    }
    setShowThreadList(false);
  };

  const handleSend = async (questionText) => {
    setError('');
    const tempUserMessage = {
      id: `temp-u-${Date.now()}`,
      role: 'user',
      content: questionText,
      sources: null,
      status: null,
      created_at: new Date().toISOString(),
    };

    setOptimisticMessages((prev) => [...prev, tempUserMessage]);

    try {
      setSending(true);
      const result = await askQuestion(questionText, activeChatId || null);

      const updatedHistory = await getChatHistory();
      setChats(updatedHistory);
      setOptimisticMessages([]);

      // If this started a brand-new chat, select the latest updated thread
      if (!activeChatId && updatedHistory.length > 0) {
        setSearchParams({ chatId: updatedHistory[0].id });
      }

      if (!activeChatId && updatedHistory.length === 0 && result) {
        setOptimisticMessages([
          tempUserMessage,
          {
            id: `temp-a-${Date.now()}`,
            role: 'assistant',
            content: result.answer,
            sources: result.sources,
            status: result.status,
            created_at: new Date().toISOString(),
          },
        ]);
      }
    } catch (err) {
      setError(err.message || 'Failed to get response from the assistant.');
      setOptimisticMessages((prev) =>
        prev.filter((m) => m.id !== tempUserMessage.id)
      );
    } finally {
      setSending(false);
    }
  };

  const handleFeedback = async (messageId, rating, comment) => {
    await submitFeedback(messageId, rating, comment);
    setFeedbackByMsgId((prev) => ({ ...prev, [messageId]: rating }));
  };

  // Prefill handling when navigated from "Ask follow-up in AI chat"
  useEffect(() => {
    const prefill = location.state?.prefillQuestion;
    if (prefill && !loadingChats) {
      window.history.replaceState({}, document.title);
      handleSend(prefill);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state?.prefillQuestion, loadingChats]);

  return (
    <div className="h-[calc(100vh-7.5rem)] min-h-[540px] flex flex-col lg:flex-row gap-4">
      {/* Thread Sidebar */}
      <aside
        className={`${
          showThreadList ? 'block' : 'hidden'
        } lg:block w-full lg:w-72 shrink-0 bg-[#171B29] border border-white/[0.08] rounded-2xl flex flex-col overflow-hidden`}
      >
        <div className="p-4 border-b border-white/[0.07] flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-100">Conversations</h2>
          <Button
            size="sm"
            variant="primary"
            onClick={() => handleSelectChat(null)}
          >
            <MessageSquarePlus className="h-3.5 w-3.5" />
            <span>New</span>
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
          {loadingChats ? (
            <div className="p-3 text-xs text-slate-400">Loading threads...</div>
          ) : chats.length === 0 ? (
            <div className="p-4 text-center text-xs text-slate-400">
              No previous chats yet.
            </div>
          ) : (
            chats.map((chat) => {
              const selected = chat.id === activeChatId;
              return (
                <button
                  key={chat.id}
                  type="button"
                  onClick={() => handleSelectChat(chat.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-xl transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#A78BFA]/15 border border-[#A78BFA]/30 text-slate-100'
                      : 'hover:bg-white/[0.04] border border-transparent text-slate-300'
                  }`}
                >
                  <p className="text-xs font-medium truncate">{chat.title}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {chat.messages?.length || 0} messages
                  </p>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Main Chat Panel */}
      <section className="flex-1 min-w-0 bg-[#171B29]/50 border border-white/[0.08] rounded-2xl flex flex-col overflow-hidden">
        {/* Chat Header */}
        <div className="px-4 sm:px-6 py-3.5 bg-[#171B29] border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowThreadList((prev) => !prev)}
              className="lg:hidden p-2 rounded-lg bg-[#090B12] border border-white/10 text-slate-300 hover:text-white cursor-pointer"
              aria-label="Toggle chat threads"
            >
              <PanelLeft className="h-4 w-4" />
            </button>
            <div>
              <h1 className="text-sm sm:text-base font-semibold text-slate-100">
                {activeChat ? activeChat.title : 'New Campus Inquiry'}
              </h1>
              <p className="text-[11px] text-slate-400">
                Powered by approved REVA University FAQs & official documents
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Badge tone="success">Approved Sources Only</Badge>
          </div>
        </div>

        {/* Messages Scroll Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {displayedMessages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto py-8 space-y-4">
              <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-[#A78BFA]/20 to-[#7C9EFF]/20 border border-[#A78BFA]/30 flex items-center justify-center text-[#A78BFA]">
                <Bot className="h-7 w-7" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-lg font-semibold text-slate-100">
                  REVA AI FAQ Assistant
                </h2>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                  Ask anything about admissions, semester calendars, library
                  resources, hostels, or scholarships. Every supported answer
                  cites approved university records.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                <Badge tone="success">supported = cited source</Badge>
                <Badge tone="secondary">needs_clarification</Badge>
                <Badge tone="warning">not_found = no guessing</Badge>
              </div>
            </div>
          ) : (
            displayedMessages.map((msg) => (
              <ChatMessage
                key={msg.id}
                message={msg}
                existingRating={feedbackByMsgId[msg.id] || null}
                onSubmitFeedback={
                  msg.role === 'assistant' && !String(msg.id).startsWith('temp-')
                    ? handleFeedback
                    : null
                }
              />
            ))
          )}

          {sending && (
            <div className="flex items-center gap-3 text-xs text-slate-400">
              <div className="h-8 w-8 rounded-xl bg-[#A78BFA]/15 border border-[#A78BFA]/30 flex items-center justify-center text-[#A78BFA]">
                <Sparkles className="h-4 w-4 animate-pulse" />
              </div>
              <span>Searching approved REVA knowledge base...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Error & Composer Footer */}
        <div className="p-4 bg-[#10131E]/80 border-t border-white/[0.07] space-y-2.5">
          {error && (
            <div className="px-3.5 py-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
              {error}
            </div>
          )}
          <ChatComposer
            onSend={handleSend}
            disabled={sending}
            showPrompts={displayedMessages.length === 0}
          />
        </div>
      </section>
    </div>
  );
}
