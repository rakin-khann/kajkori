"use client";

/** Sign-in page — real Supabase Auth when configured, honest states otherwise. */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { KajKoriLogo, KajKoriMark } from "../../components/logo";
import { supabaseConfigured, getSupabase } from "../../lib/supabase";
import { IconArrowRight, IconCheck, IconLock, IconVerified } from "../../components/icons";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "error" | "unconfigured">("idle");
  const [message, setMessage] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabaseConfigured) {
      setStatus("unconfigured");
      return;
    }
    setStatus("loading");
    const sb = getSupabase();
    if (!sb) return setStatus("unconfigured");
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) {
      setStatus("error");
      setMessage(error.message === "Invalid login credentials" ? "ইমেইল বা পাসওয়ার্ড মিলছে না।" : error.message);
      return;
    }
    router.push("/");
  }

  return (
    <div className="authShell">
      <aside className="authAside">
        <Link href="/" className="authBrand" style={{ color: "#fff" }}>
          <KajKoriLogo size={44} />
        </Link>
        <div>
          <h2>
            কাজ হোক সহজে — আবারও
            <br />
            সহজে।
          </h2>
          <p>এক অ্যাকাউন্টে কাজ দিন, কাজ নিন, মানুষের সঙ্গে সরাসরি যুক্ত হোন।</p>
          <ul className="authPoints">
            <li>
              <IconCheck /> ফ্রি অ্যাকাউন্ট, কোনো চার্জ নেই
            </li>
            <li>
              <IconCheck /> পরিচয় যাচাই ও বিশ্বস্ত প্রোফাইল
            </li>
            <li>
              <IconCheck /> সরাসরি যোগাযোগ — মধ্যস্বত্বভোগী নেই
            </li>
          </ul>
        </div>
        <small style={{ color: "#93a2d4" }}>© ২০২৬ KajKori · কাজ হোক সহজে</small>
      </aside>

      <main className="authMain">
        <div className="authCard">
          <KajKoriMark size={52} />
          <h1>লগ ইন করুন</h1>
          <p className="authSub">আপনার KajKori অ্যাকাউন্টে ফিরে যান।</p>

          <form className="authForm" onSubmit={submit}>
            <label className="field">
              <span>ইমেইল</span>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </label>
            <label className="field">
              <span>পাসওয়ার্ড</span>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                minLength={8}
              />
            </label>

            {status === "error" && (
              <p className="fieldErr" role="alert">
                {message}
              </p>
            )}

            {status === "unconfigured" && (
              <div className="callout calloutWarn" role="status">
                <b>ব্যাকএন্ড এখনো সংযুক্ত নয়।</b>
                <span>
                  সৎভাবে জানাচ্ছি — কোনো লগ ইন হয়নি। <code>apps/web/.env.local</code>-এ{" "}
                  <code>NEXT_PUBLIC_SUPABASE_URL</code> ও <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> যোগ করে দেবেন, তাহলে
                  এই ফর্মটি Supabase Auth-এ কাজ করবে।
                </span>
              </div>
            )}

            <button className="btn btnPrimary btnBlock" disabled={status === "loading"}>
              {status === "loading" ? "যাচাই হচ্ছে…" : "লগ ইন"}
              <IconArrowRight />
            </button>

            <p className="formNote">
              <IconLock width={14} height={14} style={{ verticalAlign: -2 }} /> পাসওয়ার্ড Supabase Auth দিয়ে যাচাই হয় —
              আমরা কোনো পাসওয়ার্ড নিজেদের কাছে রাখি না।
            </p>
          </form>

          <p className="authAlt">
            অ্যাকাউন্ট নেই? <Link href="/signup">নতুন অ্যাকাউন্ট খুলুন</Link>
          </p>
          <p className="authAlt" style={{ marginTop: 8 }}>
            <Link href="/">← ফিডে ফিরে যান</Link> <IconVerified width={0} height={0} style={{ display: "none" }} />
          </p>
        </div>
      </main>
    </div>
  );
}
