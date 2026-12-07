import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import {
  getSessionAndProfile,
  signInWithPassword,
  signOut,
  signUpWithPassword,
  switchDemoRole,
} from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadSession = async () => {
    try {
      setLoading(true);
      const result = await getSessionAndProfile();
      setSession(result.session);
      setProfile(result.profile);
    } catch {
      setSession(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSession();

    if (!isSupabaseConfigured || !supabase) {
      return undefined;
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      loadSession();
    });

    return () => subscription.unsubscribe();
  }, []);

  const login = async (email, password) => {
    const result = await signInWithPassword(email, password);
    setSession(result.session);
    setProfile(result.profile);
    return result;
  };

  const register = async (payload) => {
    const result = await signUpWithPassword(payload);
    if (result.session && result.profile) {
      setSession(result.session);
      setProfile(result.profile);
    }
    return result;
  };

  const logout = async () => {
    await signOut();
    setSession(null);
    setProfile(null);
  };

  const setDemoRole = (role) => {
    if (isSupabaseConfigured) return;
    const nextProfile = switchDemoRole(role);
    setSession({
      user: { id: nextProfile.id, email: nextProfile.email },
      access_token: 'mock-token',
    });
    setProfile(nextProfile);
  };

  const value = useMemo(
    () => ({
      session,
      profile,
      loading,
      isAuthenticated: Boolean(session && profile),
      isAdmin: profile?.role === 'admin',
      isMockMode: !isSupabaseConfigured,
      login,
      register,
      logout,
      setDemoRole,
      refreshAuth: loadSession,
    }),
    [session, profile, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
}
