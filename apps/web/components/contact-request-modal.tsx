"use client";

/**
 * "কাজটি করতে চাই" contact-request modal → inserts into contact_requests
 * (RLS: verified users only, open jobs only, no self-requests, one pending
 * per job). Success creates the notification for the owner via DB trigger.
 */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { hasErrors, validateContactMessage, LIMITS } from "@kajkori/shared";
import { useAuth } from "../lib/auth";
import { insertContactRequest } from "../lib/api";
import { IconClose, IconSend } from "./icons";

export default function ContactRequestModal({
  open,
  onClose,
  jobId,
  jobTitle,
}: {
  open: boolean;
  onClose: () => void;
  jobId: string;
  jobTitle: string;
}) {
  const router = useRouter();
  const { user, profile } = useAuth();
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldErr, setFieldErr] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");

  if (!open) return null;

  const verified = Boolean(profile?.is_verified);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (status === "sending") return;
    const errs = validateContactMessage({ message });
    if (errs.message) {
      setFieldErr(errs.message);
      return;
    }
    setFieldErr(null);
    setError(null);
    if (!user) {
      router.push("/login?next=" + encodeURIComponent(`/find-work/${jobId}`));
      return;
    }
    if (!verified) {
      setError("যাচাইকৃত ব্যবহারকারীরাই যোগাযোগের অনুরোধ পাঠাতে পারবেন। প্রথমে পরিচয় যাচাই সম্পন্ন করুন।");
      return;
    }
    setStatus("sending");
    const { error: err } = await insertContactRequest(jobId, user.id, message);
    if (err) {
      setStatus("idle");
      setError(err);
      return;
    }
    setStatus("done");
    setTimeout(onClose, 900);
  }

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label="যোগাযোগের অনুরোধ">
      <div className="overlayBack" onClick={onClose} />
      <div className="modal" style={{ maxWidth: 480 }}>
        <div className="modalHead">
          <h2>যোগাযোগের অনুরোধ</h2>
          <button className="iconBtn" onClick={onClose} aria-label="বন্ধ">
            <IconClose />
          </button>
        </div>
        <form className="modalBody authForm" onSubmit={submit}>
          <p className="formNote">
            <b>{jobTitle}</b> — কাজের মালিক আপনার বার্তা পাবেন। গ্রহণ করলে কথোপকথন খুলবে।
          </p>
          <label className="field">
            <span>আপনার বার্তা * ({LIMITS.contactMsgMin}–{LIMITS.contactMsgMax} অক্ষর)</span>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={4}
              placeholder="কাজটি কেন করতে চান, আপনার অভিজ্ঞতা সংক্ষেপে লিখুন…"
              maxLength={LIMITS.contactMsgMax}
              disabled={status === "sending" || status === "done"}
            />
            {fieldErr && <em className="fieldErr">{fieldErr}</em>}
          </label>
          {error && (
            <p className="fieldErr" role="alert">
              {error}
            </p>
          )}
          {status === "done" && (
            <p className="callout calloutInfo" role="status">
              ✓ অনুরোধ পাঠানো হয়েছে — মালিক গ্রহণ বা বাতিল করলে জানানো হবে।
            </p>
          )}
          <button className="btn btnPrimary btnBlock" disabled={status === "sending" || status === "done"}>
            {status === "sending" ? "পাঠানো হচ্ছে…" : "অনুরোধ পাঠান"}
            <IconSend />
          </button>
        </form>
      </div>
    </div>
  );
}
