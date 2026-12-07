import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import { MOCK_CATEGORIES, MOCK_DOCUMENTS, MOCK_FAQS } from '../mocks/mockData';

// In-memory mock store for session-level UI previews before backend integration
let mockFaqsStore = MOCK_FAQS.map((item) => ({ ...item }));
let mockCategoriesStore = MOCK_CATEGORIES.map((item) => ({ ...item }));

/**
 * Shared contract function: getFAQs(categoryId)
 * Retrieves approved FAQs (`approval_status = 'approved'`) for student browsing.
 * Matches `docs/api-contract.md` Section 5.4.
 *
 * @param {string | null | undefined} categoryId
 * @returns {Promise<Array>}
 */
export async function getFAQs(categoryId = null) {
  if (!isSupabaseConfigured || !supabase) {
    return mockFaqsStore
      .filter((faq) => faq.approval_status === 'approved')
      .filter((faq) => (!categoryId ? true : faq.category_id === categoryId))
      .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));
  }

  let query = supabase
    .from('faqs')
    .select(
      'id, question, answer, category_id, source_url, approval_status, created_at, updated_at'
    )
    .eq('approval_status', 'approved')
    .order('updated_at', { ascending: false });

  if (categoryId) {
    query = query.eq('category_id', categoryId);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(error.message || 'Unable to fetch approved FAQs.');
  }
  return data ?? [];
}

/**
 * Fetches all FAQ categories (`categories` table).
 */
export async function getCategories() {
  if (!isSupabaseConfigured || !supabase) {
    return [...mockCategoriesStore].sort((a, b) => a.name.localeCompare(b.name));
  }

  const { data, error } = await supabase
    .from('categories')
    .select('id, name, description, created_at')
    .order('name', { ascending: true });

  if (error) {
    throw new Error(error.message || 'Unable to load FAQ categories.');
  }
  return data ?? [];
}

/**
 * Admin helper: lists all FAQs across `pending`, `approved`, and `rejected` states.
 * Enforced by Supabase RLS (`profiles.role = 'admin'`) when backend is connected.
 */
export async function getAdminFAQs({ approvalStatus = null, categoryId = null } = {}) {
  if (!isSupabaseConfigured || !supabase) {
    return mockFaqsStore
      .filter((faq) => (!approvalStatus ? true : faq.approval_status === approvalStatus))
      .filter((faq) => (!categoryId ? true : faq.category_id === categoryId))
      .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));
  }

  let query = supabase
    .from('faqs')
    .select(
      'id, question, answer, category_id, source_url, approval_status, created_at, updated_at'
    )
    .order('updated_at', { ascending: false });

  if (approvalStatus) {
    query = query.eq('approval_status', approvalStatus);
  }
  if (categoryId) {
    query = query.eq('category_id', categoryId);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(error.message || 'Unable to fetch admin FAQ records.');
  }
  return data ?? [];
}

export async function createFAQ({
  question,
  answer,
  category_id,
  source_url = null,
  approval_status = 'pending',
}) {
  const payload = {
    question: question.trim(),
    answer: answer.trim(),
    category_id,
    source_url: source_url?.trim() || null,
    approval_status,
  };

  if (!payload.question || !payload.answer || !payload.category_id) {
    throw new Error('Question, answer, and category are required.');
  }

  if (!isSupabaseConfigured || !supabase) {
    const now = new Date().toISOString();
    const created = {
      id: `faq-${Date.now()}`,
      ...payload,
      created_at: now,
      updated_at: now,
    };
    mockFaqsStore = [created, ...mockFaqsStore];
    return created;
  }

  const { data, error } = await supabase
    .from('faqs')
    .insert(payload)
    .select()
    .single();

  if (error) {
    throw new Error(error.message || 'Failed to create FAQ.');
  }
  return data;
}

export async function updateFAQ(id, updates) {
  const payload = {
    ...(updates.question !== undefined ? { question: updates.question.trim() } : {}),
    ...(updates.answer !== undefined ? { answer: updates.answer.trim() } : {}),
    ...(updates.category_id !== undefined ? { category_id: updates.category_id } : {}),
    ...(updates.source_url !== undefined
      ? { source_url: updates.source_url?.trim() || null }
      : {}),
    ...(updates.approval_status !== undefined
      ? { approval_status: updates.approval_status }
      : {}),
  };

  if (!isSupabaseConfigured || !supabase) {
    const idx = mockFaqsStore.findIndex((item) => item.id === id);
    if (idx === -1) {
      throw new Error('FAQ record not found.');
    }
    const updated = {
      ...mockFaqsStore[idx],
      ...payload,
      updated_at: new Date().toISOString(),
    };
    mockFaqsStore[idx] = updated;
    return updated;
  }

  const { data, error } = await supabase
    .from('faqs')
    .update(payload)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(error.message || 'Failed to update FAQ.');
  }
  return data;
}

export async function updateFAQApproval(id, approvalStatus) {
  if (!['pending', 'approved', 'rejected'].includes(approvalStatus)) {
    throw new Error('Invalid approval status.');
  }
  return updateFAQ(id, { approval_status: approvalStatus });
}

export async function deleteFAQ(id) {
  if (!isSupabaseConfigured || !supabase) {
    mockFaqsStore = mockFaqsStore.filter((item) => item.id !== id);
    return;
  }

  const { error } = await supabase.from('faqs').delete().eq('id', id);
  if (error) {
    throw new Error(error.message || 'Failed to delete FAQ.');
  }
}

export async function getDocuments() {
  if (!isSupabaseConfigured || !supabase) {
    return [...MOCK_DOCUMENTS];
  }

  const { data, error } = await supabase
    .from('documents')
    .select('id, title, file_url, description, approval_status, created_at')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message || 'Unable to load documents.');
  }
  return data ?? [];
}
