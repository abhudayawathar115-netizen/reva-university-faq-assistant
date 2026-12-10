import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import { MOCK_CHATS, MOCK_DOCUMENTS, MOCK_FAQS } from '../mocks/mockData';

// In-memory mock store for active demo chat threads
let mockChatsStore = MOCK_CHATS.map((chat) => ({
  ...chat,
  messages: chat.messages.map((msg) => ({ ...msg })),
}));

/**
 * Generates an illustrative mock response strictly simulating the `docs/api-contract.md`
 * grounding behavior (`supported`, `needs_clarification`, `not_found`) when backend
 * Edge Functions are not yet connected.
 */
function buildMockAskResponse(question) {
  const normalized = question.toLowerCase();

  if (
    normalized.length < 18 ||
    normalized === 'what are the eligibility rules?' ||
    normalized.includes('eligibility') && !normalized.includes('admission') && !normalized.includes('scholarship')
  ) {
    return {
      answer:
        'Could you clarify which program or process you are asking about (for example, undergraduate admissions, postgraduate admissions, scholarships, or semester examinations)?',
      sources: [],
      status: 'needs_clarification',
    };
  }

  const approvedFaqs = MOCK_FAQS.filter((f) => f.approval_status === 'approved');
  const keywords = normalized
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 3);

  const matchedFaq = approvedFaqs.find((faq) => {
    const haystack = `${faq.question} ${faq.answer}`.toLowerCase();
    return keywords.some((kw) => haystack.includes(kw));
  });

  if (matchedFaq) {
    const sources = [];
    if (matchedFaq.source_url) {
      sources.push({
        title: matchedFaq.question,
        url: matchedFaq.source_url,
      });
    } else if (MOCK_DOCUMENTS[0]) {
      sources.push({
        title: MOCK_DOCUMENTS[0].title,
        url: MOCK_DOCUMENTS[0].file_url,
      });
    }

    return {
      answer: matchedFaq.answer,
      sources,
      status: 'supported',
    };
  }

  return {
    answer:
      'I could not find verified university information on that topic in our approved knowledge base. Please check the official REVA University website or contact the university administration office directly.',
    sources: [],
    status: 'not_found',
  };
}

/**
 * Shared contract function: askQuestion(question, chatId)
 * Sends a student question to `POST /functions/v1/ask`.
 * Matches `docs/api-contract.md` Section 5.1.
 *
 * @param {string} question
 * @param {string | null} chatId
 * @returns {Promise<{ answer: string, sources: Array<{title: string, url: string}>, status: 'supported' | 'not_found' | 'needs_clarification' }>}
 */
export async function askQuestion(question, chatId = null) {
  const trimmed = question?.trim();
  if (!trimmed) {
    throw new Error('Please enter a non-empty question.');
  }

  if (!isSupabaseConfigured || !supabase) {
    await new Promise((resolve) => setTimeout(resolve, 450));
    const response = buildMockAskResponse(trimmed);
    const now = new Date().toISOString();

    let targetChat = chatId
      ? mockChatsStore.find((c) => c.id === chatId)
      : null;

    if (!targetChat) {
      targetChat = {
        id: chatId || `chat-${Date.now()}`,
        user_id: '11111111-1111-4111-8111-111111111111',
        title: trimmed.length > 48 ? `${trimmed.slice(0, 48)}...` : trimmed,
        created_at: now,
        updated_at: now,
        messages: [],
      };
      mockChatsStore = [targetChat, ...mockChatsStore];
    }

    const userMsg = {
      id: `msg-${Date.now()}-u`,
      chat_id: targetChat.id,
      role: 'user',
      content: trimmed,
      sources: null,
      status: null,
      created_at: now,
    };

    const assistantMsg = {
      id: `msg-${Date.now()}-a`,
      chat_id: targetChat.id,
      role: 'assistant',
      content: response.answer,
      sources: response.sources,
      status: response.status,
      created_at: new Date(Date.now() + 500).toISOString(),
    };

    targetChat.messages = [...targetChat.messages, userMsg, assistantMsg];
    targetChat.updated_at = assistantMsg.created_at;

    return response;
  }

  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError || !session?.access_token) {
    throw new Error('Your session has expired. Please sign in again.');
  }

  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

  const res = await fetch(`${supabaseUrl}/functions/v1/ask`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.access_token}`,
      apikey: supabaseAnonKey,
    },
    body: JSON.stringify({
      question: trimmed,
      chat_id: chatId ?? null,
    }),
  });

  const payload = await res.json().catch(() => null);

  if (!res.ok) {
    const message =
      payload?.error?.message ||
      `Request failed (${res.status}). Please try again.`;
    throw new Error(message);
  }

    return {
    chat_id: payload.chat_id,
    answer: payload.answer,
    sources: Array.isArray(payload.sources) ? payload.sources : [],
    status: payload.status,
  };
}

/**
 * Shared contract function: getChatHistory()
 * Reads the authenticated user's `chats` (updated_at DESC) and `messages` (created_at ASC).
 * Matches `docs/api-contract.md` Section 5.2.
 *
 * @returns {Promise<Array>}
 */
export async function getChatHistory() {
  if (!isSupabaseConfigured || !supabase) {
    return [...mockChatsStore]
      .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
      .map((chat) => ({
        ...chat,
        messages: [...chat.messages].sort(
          (a, b) => new Date(a.created_at) - new Date(b.created_at)
        ),
      }));
  }

  const { data: chats, error: chatsError } = await supabase
    .from('chats')
    .select('id, user_id, title, created_at, updated_at')
    .order('updated_at', { ascending: false });

  if (chatsError) {
    throw new Error(chatsError.message || 'Unable to load chat history.');
  }

  if (!chats || chats.length === 0) {
    return [];
  }

  const chatIds = chats.map((chat) => chat.id);
  const { data: messages, error: messagesError } = await supabase
    .from('messages')
    .select('id, chat_id, role, content, sources, status, created_at')
    .in('chat_id', chatIds)
    .order('created_at', { ascending: true });

  if (messagesError) {
    throw new Error(messagesError.message || 'Unable to load chat messages.');
  }

  const messagesByChat = new Map();
  for (const msg of messages ?? []) {
    if (!messagesByChat.has(msg.chat_id)) {
      messagesByChat.set(msg.chat_id, []);
    }
    messagesByChat.get(msg.chat_id).push(msg);
  }

  return chats.map((chat) => ({
    ...chat,
    messages: messagesByChat.get(chat.id) ?? [],
  }));
}

export async function deleteChat(chatId) {
  if (!isSupabaseConfigured || !supabase) {
    mockChatsStore = mockChatsStore.filter((chat) => chat.id !== chatId);
    return;
  }

  const { error } = await supabase.from('chats').delete().eq('id', chatId);
  if (error) {
    throw new Error(error.message || 'Unable to delete chat thread.');
  }
}
