import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import { MOCK_FEEDBACK, MOCK_PROFILES } from '../mocks/mockData';

let mockFeedbackStore = MOCK_FEEDBACK.map((item) => ({ ...item }));

/**
 * Shared contract function: submitFeedback(messageId, rating, comment?)
 * Submits a student rating (1-5) and optional comment for an assistant message.
 * Matches `docs/api-contract.md` Section 5.3.
 *
 * @param {string} messageId
 * @param {number} rating
 * @param {string | null} [comment]
 * @returns {Promise<Object>}
 */
export async function submitFeedback(messageId, rating, comment = null) {
  const numericRating = Number(rating);
  if (!messageId) {
    throw new Error('Target message ID is required to submit feedback.');
  }
  if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
    throw new Error('Rating must be an integer between 1 and 5.');
  }

  const normalizedComment = comment?.trim() || null;

  if (!isSupabaseConfigured || !supabase) {
    const existingIndex = mockFeedbackStore.findIndex(
      (item) => item.message_id === messageId
    );
    const entry = {
      id: existingIndex >= 0 ? mockFeedbackStore[existingIndex].id : `fb-${Date.now()}`,
      message_id: messageId,
      user_id: MOCK_PROFILES.student.id,
      user_name: MOCK_PROFILES.student.full_name,
      question_preview: 'Assistant conversation response',
      answer_preview: 'Rated from REVA Assistant interface',
      rating: numericRating,
      comment: normalizedComment,
      created_at: new Date().toISOString(),
    };

    if (existingIndex >= 0) {
      mockFeedbackStore[existingIndex] = {
        ...mockFeedbackStore[existingIndex],
        ...entry,
      };
      return mockFeedbackStore[existingIndex];
    }

    mockFeedbackStore = [entry, ...mockFeedbackStore];
    return entry;
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new Error('You must be signed in to submit feedback.');
  }

  const { data, error } = await supabase
    .from('feedback')
    .upsert(
      {
        message_id: messageId,
        user_id: user.id,
        rating: numericRating,
        comment: normalizedComment,
      },
      { onConflict: 'message_id,user_id' }
    )
    .select()
    .single();

  if (error) {
    throw new Error(error.message || 'Unable to submit feedback.');
  }

  return data;
}

/**
 * Retrieves feedback submitted by the current authenticated student.
 */
export async function getMyFeedback() {
  if (!isSupabaseConfigured || !supabase) {
    return [...mockFeedbackStore].sort(
      (a, b) => new Date(b.created_at) - new Date(a.created_at)
    );
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new Error('Authentication required.');
  }

  const { data, error } = await supabase
    .from('feedback')
    .select('id, message_id, user_id, rating, comment, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message || 'Unable to load your feedback.');
  }
  return data ?? [];
}

/**
 * Admin helper: fetches all feedback entries for quality review.
 */
export async function getAllFeedback() {
  if (!isSupabaseConfigured || !supabase) {
    return [...mockFeedbackStore].sort(
      (a, b) => new Date(b.created_at) - new Date(a.created_at)
    );
  }

  const { data, error } = await supabase
    .from('feedback')
    .select('id, message_id, user_id, rating, comment, created_at')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message || 'Unable to load feedback entries.');
  }
  return data ?? [];
}
