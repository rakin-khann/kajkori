"use client";

/**
 * Signup — real GoTrue sign-up with shared validation. Email confirmation is
 * enabled on the project, so the success state honestly tells the user to
 * check their inbox instead of pretending to be logged in.
 */
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { validateSignup } from "@kajkori/shared";
import { useAuth } from "../../lib/auth";
import AppShell from "../../components/app-shell";
import { KajKoriLogo } from "../../components/logo";
import { IconLock, IconUser, IconVerified } from "../../components/icons";

export default function SignupPage() {
  const { signUp } = useAuth();
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ fullName?: string; username?: string; email?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [needsConfirm, setNeedsConfirm] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const v = validateSignup({ fullName: name, username, email, password });
    setErrors({ fullName: v.fullName, username: v.username, email: v.email, password: v.password });
    if (v.fullName || v.username || v.email || v.password) return;
    setBusy(true);
    const { error, needsConfirm } = await signUp(email, password, {
      full_name: name,
      username,
    });
    setBusy(false);
    if (error) {
      setFormError(error);
      return;
    }
    if (needsConfirm) {
      setNeedsConfirm(true);
      return;
    }
    window.location.href = "/";
  }

  if (needsConfirm) {
    return (
      <AppShell wide>
        <div className="authWrap">
          <div className="authCard card" style={{ textAlign: "center" }}>
            <IconVerified width={40} height={40} />
            <h1>নিশ্চিতকরণ ইমেইল পাঠানো হয়েছে</h1>
            <p className="formNote">
              <b>{email}</b> ঠিকানায় একটি নিশ্চিতকরণ লিংক পাঠানো হয়েছে। লিংকে ক্লিক করে সম্পন্ন করলে তারপর লগ ইন করুন।
            </p>
            <Link href="/login" className="btn btnPrimary">
              লগ ইন পাতায় যান
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell wide>
      <div className="authWrap">
        <div className="authCard card">
          <div className="authBrand">
            <KajKoriLogo size={40} />
            <h1>কাজকরিতে যোগ দিন</h1>
            <p className="formNote">একটি অ্যাকাউন্ট খুলে কাজ ও মানুষ খুঁজুন।</p>
          </div>

          {formError && (
            <p className="formError" role="alert">
              {formError}
            </p>
          )}

          <form onSubmit={onSubmit} noValidate className="stack">
            <label className="field">
              <span className="fieldLabel">পুরো নাম</span>
              <span className="inputWrap">
                <IconUser width={18} height={18} />
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  placeholder="যেমন: রাকিন হাসান"
                  aria-invalid={Boolean(errors.fullName)}
                />
              </span>
              {errors.fullName && <span className="fieldErr">{errors.fullName}</span>}
            </label>

            <label className="field">
              <span className="fieldLabel">ইউজারনেম</span>
              <span className="inputWrap">
                <IconUser width={18} height={18} />
                <input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                  placeholder="যেমন: rakin_k"
                  aria-invalid={Boolean(errors.username)}
                />
              </span>
              {errors.username && <span className="fieldErr">{errors.username}</span>}
            </label>

            <label className="field">
              <span className="fieldLabel">ইমেইল</span>
              <span className="inputWrap">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  placeholder="you@example.com"
                  aria-invalid={Boolean(errors.email)}
                />
              </span>
              {errors.email && <span className="fieldErr">{errors.email}</span>}
            </label>

            <label className="field">
              <span className="fieldLabel">পাসওয়ার্ড</span>
              <span className="inputWrap">
                <IconLock width={18} height={18} />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  placeholder="৮+ অক্ষর, বড়-ছোট হাতের অক্ষর ও সংখ্যা"
                  aria-invalid={Boolean(errors.password)}
                />
              </span>
              {errors.password && <span className="fieldErr">{errors.password}</span>}
            </label>

            <button type="submit" className="btn btnPrimary btnLg btnBlock" disabled={busy}>
              {busy ? "অ্যাকাউন্ট তৈরি হচ্ছে…" : "সাইন আপ"}
            </button>
          </form>

          <p className="authAlt">
            ইতিমধ্যে অ্যাকাউন্য আছে? <Link href="/login">লগ ইন করুন</Link>
          </p>
        </div>
      </div>
    </AppShell>
  );
}
