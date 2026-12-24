"use client";

/** Sign-up page — creates a real Supabase Auth account when configured. */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { hasErrors, validateProfile, type FieldErrors } from "@kajkori/shared";
import { KajKoriLogo, KajKoriMark } from "../../components/logo";
import { supabaseConfigured, getSupabase } from "../../lib/supabase";
import { IconArrowRight, IconCheck } from "../../components/icons";

type Errs = FieldErrors<"fullName" | "username" | "bio" | "website">;

export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Errs>({});
  const [status, setStatus] = useState<"idle" | "loading" | "error" | "unconfigured" | "confirm">("idle");
  const [message, setMessage] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs = validateProfile({ fullName, username });
    setErrors(errs);
    if (hasErrors(errs)) return;
    if (!supabaseConfigured) {
      setStatus("unconfigured");
      return;
    }
    const sb = getSupabase();
    if (!sb) return setStatus("unconfigured");
    setStatus("loading");
    const { data, error } = await sb.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName, username } },
    });
    if (error) {
      setStatus("error");
      setMessage(error.message);
      return;
    }
    if (data.session) {
      router.push("/");
    } else {
      setStatus("confirm");
    }
  }

  return (
    <div className="authShell">
      <aside className="authAside">
        <Link href="/" className="authBrand" style={{ color: "#fff" }}>
          <KajKoriLogo size={44} />
        </Link>
        <div>
          <h2>
            শুরু করুন আজই —
            <br />
            কাজ দিন, কাজ নিন।
          </h2>
          <p>প্রোফাইল তৈরি করে কাজ পোস্ট করুন অথবা দক্ষতা দিয়ে কাজের সন্ধান করুন।</p>
          <ul className="authPoints">
            <li>
              <IconCheck /> ১ মিনিটে অ্যাকাউন্ট তৈরি
            </li>
            <li>
              <IconCheck /> এক অ্যাকাউন্টে দুই ভূমিকা — কাজদাতা ও কর্মী
            </li>
            <li>
              <IconCheck /> পরিচয় নথি সবসময় ব্যক্তিগত
            </li>
          </ul>
        </div>
        <small style={{ color: "#93a2d4" }}>© ২০২৬ KajKori · কাজ হোক সহজে</small>
      </aside>

      <main className="authMain">
        <div className="authCard">
          <KajKoriMark size={52} />
          <h1>নতুন অ্যাকাউন্ট</h1>
          <p className="authSub">ফ্রি — কোনো কার্ড লাগবে না।</p>

          <form className="authForm" onSubmit={submit} noValidate>
            <label className="field">
              <span>পূর্ণ নাম *</span>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="যেমন: রাকিন খান"
                aria-invalid={!!errors.fullName}
              />
              {errors.fullName && <em className="fieldErr">{errors.fullName}</em>}
            </label>
            <label className="field">
              <span>ইউজারনেম</span>
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase())}
                placeholder="rakin_khan"
                aria-invalid={!!errors.username}
              />
              {errors.username && <em className="fieldErr">{errors.username}</em>}
            </label>
            <label className="field">
              <span>ইমেইল *</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </label>
            <label className="field">
              <span>পাসওয়ার্ড *</span>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="কমপক্ষে ৮ অক্ষর"
              />
            </label>

            {status === "error" && (
              <p className="fieldErr" role="alert">
                {message}
              </p>
            )}
            {status === "confirm" && (
              <div className="callout calloutInfo" role="status">
                অ্যাকাউন্ট তৈরি হয়েছে! ইমেইলে পাঠানো লিংক যাচাই করে লগ ইন করুন।
              </div>
            )}
            {status === "unconfigured" && (
              <div className="callout calloutWarn" role="status">
                <b>ব্যাকএন্ড এখনো সংযুক্ত নয়।</b>
                <span>
                  কোনো অ্যাকাউন্ট তৈরি হয়নি। <code>apps/web/.env.local</code>-এ Supabase URL ও anon কী যোগ করলে এই ফর্মটি
                  সত্যিকারের অ্যাকাউন্ট তৈরি করবে।
                </span>
              </div>
            )}

            <button className="btn btnPrimary btnBlock" disabled={status === "loading"}>
              {status === "loading" ? "তৈরি হচ্ছে…" : "অ্যাকাউন্ট খুলুন"}
              <IconArrowRight />
            </button>
          </form>

          <p className="authAlt">
            ইতিমধ্যে অ্যাকাউন্ট আছে? <Link href="/login">লগ ইন করুন</Link>
          </p>
        </div>
      </main>
    </div>
  );
}
