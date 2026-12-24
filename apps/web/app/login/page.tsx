"use client";

/** Email/password login — real GoTrue sign-in with the shared authErrorBn mapping. */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { validateLogin } from "@kajkori/shared";
import { useAuth } from "../../lib/auth";
import AppShell from "../../components/app-shell";
import { KajKoriLogo } from "../../components/logo";
import { IconLock } from "../../components/icons";

export default function LoginPage() {
  const router = useRouter();
  const { signIn, user, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [next, setNext] = useState("/");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setNext(params.get("next") || "/");
  }, []);

  useEffect(() => {
    if (!loading && user) router.replace(next);
  }, [loading, user, next, router]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const v = validateLogin({ email, password });
    setErrors({ email: v.email, password: v.password });
    if (v.email || v.password) return;
    setBusy(true);
    const { error } = await signIn(email, password);
    setBusy(false);
    if (error) {
      setFormError(error);
      return;
    }
    router.replace(next);
    router.refresh();
  }

  return (
    <AppShell wide>
      <div className="authWrap">
        <div className="authCard card">
          <div className="authBrand">
            <KajKoriLogo size={40} />
            <h1>ফিরে আসায় স্বাগতম</h1>
            <p className="formNote">আপনার অ্যাকাউন্টে লগ ইন করুন।</p>
          </div>

          {formError && (
            <p className="formError" role="alert">
              {formError}
            </p>
          )}

          <form onSubmit={onSubmit} noValidate className="stack">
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
                  autoComplete="current-password"
                  placeholder="••••••••"
                  aria-invalid={Boolean(errors.password)}
                />
              </span>
              {errors.password && <span className="fieldErr">{errors.password}</span>}
            </label>

            <button type="submit" className="btn btnPrimary btnLg btnBlock" disabled={busy}>
              {busy ? "লগ ইন হচ্ছে…" : "লগ ইন"}
            </button>
          </form>

          <p className="authAlt">
            নতুন ব্যবহারকারী? <Link href={`/signup?next=${encodeURIComponent(next)}`}>সাইন আপ করুন</Link>
          </p>
        </div>
      </div>
    </AppShell>
  );
}
