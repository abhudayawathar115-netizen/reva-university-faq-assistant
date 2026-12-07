import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import { MOCK_PROFILES } from '../mocks/mockData';

const DEMO_ROLE_STORAGE_KEY = 'reva_faq_demo_role';
const DEMO_USER_STORAGE_KEY = 'reva_faq_demo_user';

function readDemoUser() {
  try {
    const raw = localStorage.getItem(DEMO_USER_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
    const role = localStorage.getItem(DEMO_ROLE_STORAGE_KEY) || 'student';
    return role === 'admin' ? MOCK_PROFILES.admin : MOCK_PROFILES.student;
  } catch {
    return MOCK_PROFILES.student;
  }
}

export async function getSessionAndProfile() {
  if (!isSupabaseConfigured || !supabase) {
    const demoActive = localStorage.getItem('reva_faq_demo_signed_in') !== 'false';
    if (!demoActive) {
      return { session: null, profile: null, mode: 'mock' };
    }
    const profile = readDemoUser();
    return {
      session: { user: { id: profile.id, email: profile.email }, access_token: 'mock-token' },
      profile,
      mode: 'mock',
    };
  }

  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError) {
    throw new Error(sessionError.message || 'Failed to read authentication session.');
  }

  if (!session?.user) {
    return { session: null, profile: null, mode: 'supabase' };
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, full_name, role, created_at')
    .eq('id', session.user.id)
    .single();

  if (profileError) {
    throw new Error(profileError.message || 'Failed to load user profile.');
  }

  return {
    session,
    profile: { ...profile, email: session.user.email },
    mode: 'supabase',
  };
}

export async function signInWithPassword(email, password) {
  const trimmedEmail = email.trim();
  if (!trimmedEmail || !password) {
    throw new Error('Please enter both your email address and password.');
  }

  if (!isSupabaseConfigured || !supabase) {
    const isAdmin = trimmedEmail.toLowerCase().includes('admin');
    const baseProfile = isAdmin ? MOCK_PROFILES.admin : MOCK_PROFILES.student;
    const profile = {
      ...baseProfile,
      email: trimmedEmail,
    };
    localStorage.setItem('reva_faq_demo_signed_in', 'true');
    localStorage.setItem(DEMO_ROLE_STORAGE_KEY, profile.role);
    localStorage.setItem(DEMO_USER_STORAGE_KEY, JSON.stringify(profile));
    return {
      session: { user: { id: profile.id, email: profile.email }, access_token: 'mock-token' },
      profile,
    };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: trimmedEmail,
    password,
  });

  if (error) {
    throw new Error(error.message || 'Invalid login credentials.');
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, full_name, role, created_at')
    .eq('id', data.user.id)
    .single();

  if (profileError) {
    throw new Error(profileError.message || 'Signed in, but failed to load profile.');
  }

  return {
    session: data.session,
    profile: { ...profile, email: data.user.email },
  };
}

export async function signUpWithPassword({ fullName, email, password }) {
  const trimmedName = fullName.trim();
  const trimmedEmail = email.trim();

  if (!trimmedName || !trimmedEmail || !password) {
    throw new Error('Full name, email, and password are required.');
  }
  if (password.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }

  if (!isSupabaseConfigured || !supabase) {
    const profile = {
      id: MOCK_PROFILES.student.id,
      full_name: trimmedName,
      email: trimmedEmail,
      role: 'student',
      created_at: new Date().toISOString(),
    };
    localStorage.setItem('reva_faq_demo_signed_in', 'true');
    localStorage.setItem(DEMO_ROLE_STORAGE_KEY, 'student');
    localStorage.setItem(DEMO_USER_STORAGE_KEY, JSON.stringify(profile));
    return {
      session: { user: { id: profile.id, email: profile.email }, access_token: 'mock-token' },
      profile,
      requiresEmailVerification: false,
    };
  }

  const { data, error } = await supabase.auth.signUp({
    email: trimmedEmail,
    password,
    options: {
      data: {
        full_name: trimmedName,
      },
    },
  });

  if (error) {
    throw new Error(error.message || 'Registration failed.');
  }

  if (data.session && data.user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('id, full_name, role, created_at')
      .eq('id', data.user.id)
      .maybeSingle();

    return {
      session: data.session,
      profile: profile
        ? { ...profile, email: data.user.email }
        : {
            id: data.user.id,
            full_name: trimmedName,
            email: data.user.email,
            role: 'student',
            created_at: new Date().toISOString(),
          },
      requiresEmailVerification: false,
    };
  }

  return {
    session: null,
    profile: null,
    requiresEmailVerification: true,
  };
}

export async function signOut() {
  if (!isSupabaseConfigured || !supabase) {
    localStorage.setItem('reva_faq_demo_signed_in', 'false');
    return;
  }

  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error(error.message || 'Failed to sign out.');
  }
}

/**
 * Mock-mode only helper so team members can preview Student and Admin UIs
 * before backend auth is connected.
 */
export function switchDemoRole(role) {
  const nextProfile = role === 'admin' ? MOCK_PROFILES.admin : MOCK_PROFILES.student;
  localStorage.setItem('reva_faq_demo_signed_in', 'true');
  localStorage.setItem(DEMO_ROLE_STORAGE_KEY, nextProfile.role);
  localStorage.setItem(DEMO_USER_STORAGE_KEY, JSON.stringify(nextProfile));
  return nextProfile;
}
