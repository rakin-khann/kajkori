/**
 * Auth context for the native app — real GoTrue session + profile,
 * honest loading/anonymous states, never fakes a signed-in user.
 */
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import type { Profile } from "@kajkori/shared";
import { authErrorBn, backendConfigured, queryErrorMessage, supabase } from "./supabase";

interface AuthValue {
  loading: boolean;
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  isAdmin: boolean;
  backendReady: boolean;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (email: string, password: string, fullName: string, username: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const Ctx = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const loadProfile = useCallback(async (userId: string | undefined) => {
    if (!supabase || !userId) {
      setProfile(null);
      setIsAdmin(false);
      return;
    }
    const { data } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
    setProfile((data as Profile | null) ?? null);
    const { data: role } = await supabase
      .from("admin_roles")
      .select("role")
      .eq("profile_id", userId)
      .maybeSingle();
    setIsAdmin(Boolean(role));
  }, []);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    let alive = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!alive) return;
      setSession(data.session);
      void loadProfile(data.session?.user.id);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      void loadProfile(s?.user.id);
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) return "ব্যাকএন্ড সংযুক্ত নয়।";
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    return authErrorBn(error?.message);
  }, []);

  const signUp = useCallback(async (email: string, password: string, fullName: string, username: string) => {
    if (!supabase) return "ব্যাকএন্ড সংযুক্ত নয়।";
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { full_name: fullName.trim(), username } },
    });
    const bn = authErrorBn(error?.message);
    if (bn) return bn;
    if (data.session) {
      await supabase.from("profiles").upsert({
        id: data.user?.id,
        full_name: fullName.trim(),
        username,
      });
    }
    return null;
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setProfile(null);
    setIsAdmin(false);
  }, []);

  const refreshProfile = useCallback(async () => {
    await loadProfile(session?.user.id);
  }, [loadProfile, session?.user.id]);

  const value = useMemo<AuthValue>(
    () => ({
      loading,
      user: session?.user ?? null,
      session,
      profile,
      isAdmin,
      backendReady: backendConfigured,
      signIn,
      signUp,
      signOut,
      refreshProfile,
    }),
    [loading, session, profile, isAdmin, signIn, signUp, signOut, refreshProfile],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth must be used inside AuthProvider");
  return v;
}

export { queryErrorMessage };
