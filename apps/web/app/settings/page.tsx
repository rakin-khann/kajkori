"use client";

/**
 * Settings — change password (real GoTrue update) and account deletion
 * (delete_my_account RPC: removes the auth user; everything cascades).
 */
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { validatePasswordChange } from "@kajkori/shared";
import { useAuth } from "../../lib/auth";
import { getSupabase } from "../../lib/supabase";
import AppShell from "../../components/app-shell";
import EmptyState from "../../components/empty-state";
import { IconLock, IconTrash, IconUser } from "../../components/icons";

export default function SettingsPage() {
  const { user, signOut, loading } = useAuth();
  const [password, setPassword] = useState("");
  const [pwErr, setPwErr] = useState<string | null>(null);
  const [pwBusy, setPwBusy] = useState(false);
  const [pwOk, setPwOk] = useState(false);

  const [confirmText, setConfirmText] = useState("");
  const [delBusy, setDelBusy] = useState(false);
  const [delErr, setDelErr] = useState<string | null>(null);

  async function changePassword(e: FormEvent) {
    e.preventDefault();
    setPwOk(false);
    setPwErr(null);
    const v = validatePasswordChange({ password });
    if (v.password) {
      setPwErr(v.password);
      return;
    }
    const sb = getSupabase();
    if (!sb) {
      setPwErr("ব্যাকএন্ড সংযুক্ত নয়।");
      return;
    }
    setPwBusy(true);
    const { error } = await sb.auth.updateUser({ password });
    setPwBusy(false);
    if (error) {
      setPwErr(`পাসওয়ার্ড আপডেট ব্যর্থ: ${error.message}`);
      return;
    }
    setPassword("");
    setPwOk(true);
  }

  async function deleteAccount() {
    setDelErr(null);
    if (confirmText !== "মুছুন") {
      setDelErr("নিশ্চিত করতে “মুছুন” লিখুন।");
      return;
    }
    const sb = getSupabase();
    if (!sb) {
      setDelErr("ব্যাকএন্ড সংযুক্ত নয়।");
      return;
    }
    setDelBusy(true);
    const { error } = await sb.rpc("delete_my_account");
    setDelBusy(false);
    if (error) {
      setDelErr(`অ্যাকাউন্ট মোছা যায়নি: ${error.message}`);
      return;
    }
    await signOut();
    window.location.href = "/";
  }

  if (loading) {
    return (
      <AppShell wide>
        <div className="skel" style={{ height: 200 }} />
      </AppShell>
    );
  }

  if (!user) {
    return (
      <AppShell wide>
        <EmptyState icon={<IconUser />} title="সেটিংস দেখতে লগ ইন করুন">
          <Link href="/login" className="btn btnPrimary">
            লগ ইন
          </Link>
        </EmptyState>
      </AppShell>
    );
  }

  return (
    <AppShell wide>
      <div className="pageHead">
        <h1>সেটিংস</h1>
        <p>অ্যাকাউন্ট নিরাপত্তা ও তথ্য নিয়ন্ত্রণ।</p>
      </div>

      <section className="card sectionCard">
        <h2 className="sectionTitle">
          <IconLock width={18} height={18} /> পাসওয়ার্ড পরিবর্তন
        </h2>
        <form className="stack" onSubmit={changePassword}>
          <label className="field">
            <span className="fieldLabel">নতুন পাসওয়ার্ড</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              placeholder="৮+ অক্ষর, বড়-ছোট হাতের অক্ষর ও সংখ্যা"
            />
          </label>
          {pwErr && <span className="fieldErr">{pwErr}</span>}
          {pwOk && <span className="formNote">✅ পাসওয়ার্ড আপডেট হয়েছে।</span>}
          <button className="btn btnPrimary" disabled={pwBusy}>
            {pwBusy ? "আপডেট হচ্ছে…" : "পাসওয়ার্ড আপডেট"}
          </button>
        </form>
      </section>

      <section className="card sectionCard">
        <h2 className="sectionTitle">ইমেইল</h2>
        <p className="formNote">{user.email}</p>
      </section>

      <section className="card sectionCard dangerZone">
        <h2 className="sectionTitle">
          <IconTrash width={18} height={18} /> বিপজ্ঞামক এলাকা — অ্যাকাউন্ট মুছুন
        </h2>
        <p className="formNote">
          অ্যাকাউন্ট মুছলে প্রোফাইল, কাজ, মেসেজ, রিভিউ ও সব সংশ্লিষ্ট তথ্য স্থায়ীভাবে মুছে যাবে এবং আর ফিরে পাওয়া যাবে না।
          এটি পূর্বাবস্থায় ফিরিয়ে আনা যায় না।
        </p>
        <label className="field">
          <span className="fieldLabel">নিশ্চিত করতে লিখুন: <b>মুছুন</b></span>
          <input value={confirmText} onChange={(e) => setConfirmText(e.target.value)} placeholder="মুছুন" />
        </label>
        {delErr && <span className="fieldErr">{delErr}</span>}
        <button className="btn btnDanger" onClick={() => void deleteAccount()} disabled={delBusy}>
          {delBusy ? "মুছা হচ্ছে…" : "আমার অ্যাকাউন্ট স্থায়ীভাবে মুছুন"}
        </button>
      </section>
    </AppShell>
  );
}
