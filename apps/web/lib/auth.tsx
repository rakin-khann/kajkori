"use client";

/**
 * Real Supabase Auth context for the web app.
 * - session restore via onAuthStateChange (persistSession in lib/supabase)
 * - profile loaded from `profiles` (created by the on_auth_user_created
 *   trigger — the client never inserts profiles itself)
 * - isAdmin from `admin_roles` (readable for own row only; never from
 *   user-editable metadata)
 * - logout clears the local session via supabase.auth.signOut()
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import {
  authErrorBn,
  type AdminRole,
  type Profile,
} from "@kajkori/shared";
import { getSupabase, supabaseConfigured } from "./supabase";

interface AuthContextValue {
  configured: boolean;
  loading: boolean;
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  isAdmin: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (email: string, password: string, data: { full_name: string; username: string }) => Promise<{
    error: string | null;
    needsConfirm: boolean;
  }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error: string | null }>;
  updatePassword: (password: string) => Promise<{ error: string | null }>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const loadProfile = useCallback(async (userId: string | undefined) => {
    const sb = getSupabase();
    if (!sb || !userId) {
      setProfile(null);
      setIsAdmin(false);
      return;
    }
    const [{ data: prof }, { data: adminRow }] = await Promise.all([
      sb.from("profiles").select("*").eq("id", userId).maybeSingle(),
      sb.from("admin_roles").select("role").eq("profile_id", userId).maybeSingle(),
    ]);
    setProfile((prof as Profile | null) ?? null);
    setIsAdmin(Boolean(adminRow));
  }, []);

  useEffect(() => {
    const sb = getSupabase();
    if (!sb) {
      setLoading(false);
      return;
    }
    let alive = true;

    sb.auth.getSession().then(({ data }) => {
      if (!alive) return;
      setSession(data.session);
      setUser(data.session?.user ?? null);
      void loadProfile(data.session?.user?.id).finally(() => {
        if (alive) setLoading(false);
      });
    });

    const { data: sub } = sb.auth.onAuthStateChange((_event, next) => {
      if (!alive) return;
      setSession(next);
      setUser(next?.user ?? null);
      void loadProfile(next?.user?.id);
    });

    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const signIn = useCallback(async (email: string, password: string) => {
    const sb = getSupabase();
    if (!sb) return { error: "ব্যাকএন্ড এখনো সংযুক্ত নয়।" };
    const { error } = await sb.auth.signInWithPassword({ email, password });
    return { error: error ? authErrorBn(error.message) : null };
  }, []);

  const signUp = useCallback(async (email: string, password: string, data: { full_name: string; username: string }) => {
    const sb = getSupabase();
    if (!sb) return { error: "ব্যাকএন্ড এখনো সংযুক্ত নয়।", needsConfirm: false };
    const { data: result, error } = await sb.auth.signUp({
      email,
      password,
      options: { data },
    });
    if (error) return { error: authErrorBn(error.message), needsConfirm: false };
    // Profile row is created by the database trigger — never inserted here.
    return { error: null, needsConfirm: !result.session };
  }, []);

  const signOut = useCallback(async () => {
    const sb = getSupabase();
    if (!sb) return;
    await sb.auth.signOut();
    setSession(null);
    setUser(null);
    setProfile(null);
    setIsAdmin(false);
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    const sb = getSupabase();
    if (!sb) return { error: "ব্যাকএন্ড এখনো সংযুক্ত নয়।" };
    const { error } = await sb.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/login`,
    });
    return { error: error ? authErrorBn(error.message) : null };
  }, []);

  const updatePassword = useCallback(async (password: string) => {
    const sb = getSupabase();
    if (!sb) return { error: "ব্যাকএন্ড এখনো সংযুক্ত নয়।" };
    const { error } = await sb.auth.updateUser({ password });
    return { error: error ? authErrorBn(error.message) : null };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      configured: supabaseConfigured,
      loading,
      session,
      user,
      profile,
      isAdmin,
      signIn,
      signUp,
      signOut,
      resetPassword,
      updatePassword,
      refreshProfile: () => loadProfile(user?.id),
    }),
    [loading, session, user, profile, isAdmin, signIn, signUp, signOut, resetPassword, updatePassword, loadProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

export type { AdminRole };
