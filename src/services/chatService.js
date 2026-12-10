import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import { MOCK_CHATS } from '../mocks/mockData';

const ASSISTANT_UNAVAILABLE_MESSAGE =
  'Our AI assistant is temporarily unavailable. Please try again later or browse the approved REVA University FAQs.';

// In-memory mock store for active demo chat threads
let mockChatsStore = MOCK_CHATS.map((chat) => ({
  ...chat,
  messages: chat.messages.map((msg) => ({ ...msg })),
}));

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
    throw new Error(ASSISTANT_UNAVAILABLE_MESSAGE);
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

  let res;
  try {
    res = await fetch(`${supabaseUrl}/functions/v1/ask`, {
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
  } catch {
    throw new Error(ASSISTANT_UNAVAILABLE_MESSAGE);
  }

  const payload = await res.json().catch(() => null);

  if (!res.ok) {
    throw new Error(ASSISTANT_UNAVAILABLE_MESSAGE);
  }

  if (
    typeof payload?.chat_id !== 'string' ||
    typeof payload.answer !== 'string' ||
    !Array.isArray(payload.sources) ||
    !['supported', 'not_found', 'needs_clarification'].includes(payload.status)
  ) {
    throw new Error(ASSISTANT_UNAVAILABLE_MESSAGE);
  }

  return {
    chat_id: payload.chat_id,
    answer: payload.answer,
    sources: payload.sources,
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
