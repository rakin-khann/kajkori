"use client";

/**
 * Admin-only verification document viewer.
 *
 * - Access: middleware requires a live auth session for /admin/*; this page
 *   additionally requires the is_admin() role (client gate + RLS on the
 *   underlying rows + storage.objects owner-or-admin SELECT policy).
 * - Delivery: short-lived signed URL (300s) generated on demand from the
 *   PRIVATE verification-docs bucket. The raw storage path is never rendered,
 *   never persisted client-side beyond the request, and no public URL exists.
 * - Expiry: countdown shown; once expired the link stops working and a fresh
 *   one can be requested. Unauthorized users get zero rows and a denial.
 */
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { DOC_TYPE_LABELS, formatDateBn, type DocType } from "@kajkori/shared";
import { useAuth } from "../../../../lib/auth";
import { getSupabase } from "../../../../lib/supabase";
import AppShell from "../../../../components/app-shell";
import ErrorRetry from "../../../../components/error-retry";

const SIGN_TTL_SECONDS = 300;

type DocRow = {
  id: string;
  doc_type: string;
  storage_path: string;
  created_at: string;
  verification: { id: string; profile_id: string; status: string } | null;
};

export default function VerificationDocPage() {
  const params = useParams<{ id: string }>();
  const docId = params.id;
  const { isAdmin, loading } = useAuth();

  const [doc, setDoc] = useState<DocRow | null>(null);
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [error, setError] = useState<string | null>(null);
  const [fetching, setFetching] = useState(true);
  const [signing, setSigning] = useState(false);

  const load = useCallback(async () => {
    const sb = getSupabase();
    if (!sb) {
      setError("ব্যাকএন্ড সংযুক্ত নয়।");
      setFetching(false);
      return;
    }
    setFetching(true);
    const { data, error: err } = await sb
      .from("verification_documents")
      .select("id, doc_type, storage_path, created_at, verification:user_verifications(id, profile_id, status)")
      .eq("id", docId)
      .maybeSingle();
    if (err) {
      setError(err.message);
      setFetching(false);
      return;
    }
    if (!data) {
      setError("ডকুমেন্টটি পাওয়া যায়নি বা আপনার অনুমতি নেই।");
      setFetching(false);
      return;
    }
    setDoc(data as unknown as DocRow);
    setError(null);
    setFetching(false);
  }, [docId]);

  const sign = useCallback(async () => {
    const sb = getSupabase();
    if (!sb || !doc) return;
    setSigning(true);
    const { data, error: err } = await sb.storage.from("verification-docs").createSignedUrl(doc.storage_path, SIGN_TTL_SECONDS);
    setSigning(false);
    if (err || !data?.signedUrl) {
      setError("স্বাক্ষরিত লিংক তৈরি করা যায়নি — অনুমতি যাচাই করুন।");
      return;
    }
    setSignedUrl(data.signedUrl);
    setExpiresAt(Date.now() + SIGN_TTL_SECONDS * 1000);
    setError(null);
  }, [doc]);

  useEffect(() => {
    if (!loading && isAdmin) void load();
    if (!loading && !isAdmin) setFetching(false);
  }, [loading, isAdmin, load]);

  // First signature once the doc row is known.
  useEffect(() => {
    if (doc && !signedUrl && !error) void sign();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc]);

  // Tick for the expiry countdown; clear expired links.
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (expiresAt && now >= expiresAt) setSignedUrl(null);
  }, [now, expiresAt]);

  if (loading || fetching) {
    return (
      <AppShell wide>
        <div className="pageHead">
          <div className="skel" style={{ height: 32, width: 280 }} />
        </div>
        <div className="skel" style={{ height: 360 }} />
      </AppShell>
    );
  }

  if (!isAdmin) {
    return (
      <AppShell wide>
        <div className="pageHead">
          <h1>ডকুমেন্ট দেখা যাচ্ছে না</h1>
        </div>
        <div className="card sectionCard">
          <p className="formError">
            এই পাতাটি শুধু অ্যাডমিনদের জন্য। <Link href="/">হোমে ফিরুন</Link>।
          </p>
        </div>
      </AppShell>
    );
  }

  if (error || !doc) {
    return (
      <AppShell wide>
        <ErrorRetry message={error ?? "ডকুমেন্ট পাওয়া যায়নি।"} onRetry={() => void load()} />
        <Link href="/admin" className="btn btnSoft">
          অ্যাডমিন ড্যাশবোর্ডে ফিরুন
        </Link>
      </AppShell>
    );
  }

  const isPdf = doc.storage_path.toLowerCase().endsWith(".pdf");
  const remaining = expiresAt ? Math.max(0, Math.ceil((expiresAt - now) / 1000)) : 0;

  return (
    <AppShell wide>
      <div className="pageHead">
        <h1>যাচাই ডকুমেন্ট</h1>
        <p>
          {DOC_TYPE_LABELS[doc.doc_type as DocType] ?? doc.doc_type} · জমা: {formatDateBn(doc.created_at)}
          {doc.verification ? ` · আবেদন: ${doc.verification.status}` : ""}
        </p>
        <Link href="/admin" className="btn btnGhost btnSm">
          ← ড্যাশবোর্ডে ফিরুন
        </Link>
      </div>

      <div className="card sectionCard">
        {!signedUrl && (
          <div className="formNote" style={{ marginBottom: 12 }}>
            লিংকের মেয়াদ শেষ হয়েছে (৫ মিনিট পর নিজে থেকেই মুছে যায়)।
          </div>
        )}
        {signedUrl && (
          <div className="formNote" style={{ marginBottom: 12 }}>
            স্বাক্ষরিত লিংক আরও {remaining} সেকেন্ড কার্যকর · মেয়াদ শেষ হলে নতুন লিংক তৈরি করুন।
          </div>
        )}
        <button className="btn btnSoft" onClick={() => void sign()} disabled={signing}>
          {signing ? "…" : signedUrl ? "নতুন লিংক তৈরি করুন" : "লিংক তৈরি করুন"}
        </button>

        {signedUrl && !isPdf && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={signedUrl}
            alt="যাচাই ডকুমেন্ট"
            style={{ maxWidth: "100%", maxHeight: "70vh", display: "block", marginTop: 16, border: "1px solid var(--border, #e3e6ef)", borderRadius: 8 }}
          />
        )}
        {signedUrl && isPdf && (
          <iframe
            title="যাচাই ডকুমেন্ট (পিডিএফ)"
            src={signedUrl}
            style={{ width: "100%", height: "70vh", marginTop: 16, border: "1px solid var(--border, #e3e6ef)", borderRadius: 8 }}
          />
        )}
        {!signedUrl && (
          <p className="formNote" style={{ marginTop: 16 }}>
            ডকুমেন্ট দেখতে উপরের বোতামে চাপ দিন। ডকুমেন্ট প্রাইভেট স্টোরেজে আছে — কোনো পাবলিক লিংক নেই।
          </p>
        )}
      </div>
    </AppShell>
  );
}
