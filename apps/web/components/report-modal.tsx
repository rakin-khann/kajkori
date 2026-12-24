"use client";

/** Report modal — reason/details with validation, dup handled by DB unique index. */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { REPORT_REASON_OPTIONS, REPORT_TARGET_LABELS, hasErrors, validateReport, type ReportTarget } from "@kajkori/shared";
import { useAuth } from "../lib/auth";
import { insertReport } from "../lib/api";
import { IconClose, IconFlag } from "./icons";

export default function ReportModal({
  open,
  onClose,
  targetType,
  targetId,
  targetLabel,
}: {
  open: boolean;
  onClose: () => void;
  targetType: ReportTarget;
  targetId: string;
  targetLabel: string;
}) {
  const router = useRouter();
  const { user } = useAuth();
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [errors, setErrors] = useState<{ reason?: string; details?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");

  if (!open) return null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (status === "sending") return;
    const errs = validateReport({ targetType, targetId, reason, details });
    setErrors(errs);
    if (hasErrors(errs)) return;
    if (!user) {
      router.push("/login");
      return;
    }
    setStatus("sending");
    setError(null);
    const err = await insertReport({
      reporterId: user.id,
      targetType,
      targetId,
      reason,
      details,
    });
    if (err) {
      setStatus("idle");
      setError(err);
      return;
    }
    setStatus("done");
    setTimeout(() => onClose(), 900);
  }

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label="অভিযোগ জানান">
      <div className="overlayBack" onClick={() => onClose()} />
      <div className="modal" style={{ maxWidth: 480 }}>
        <div className="modalHead">
          <h2>
            <IconFlag width={18} height={18} /> অভিযোগ জানান
          </h2>
          <button className="iconBtn" onClick={() => onClose()} aria-label="বন্ধ">
            <IconClose />
          </button>
        </div>
        <form className="modalBody authForm" onSubmit={submit}>
          <p className="formNote">
            {REPORT_TARGET_LABELS[targetType]}: <b>{targetLabel}</b> — আপনার পরিচয় অভিযোগের উদ্দেশ্যে প্রকাশ করা হবে না।
          </p>
          <label className="field">
            <span>কারণ *</span>
            <input
              list="report-reasons"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="কারণ লিখুন বা নির্বাচন করুন"
              maxLength={300}
              disabled={status === "sending" || status === "done"}
            />
            <datalist id="report-reasons">
              {REPORT_REASON_OPTIONS.map((r) => (
                <option key={r} value={r} />
              ))}
            </datalist>
            {errors.reason && <em className="fieldErr">{errors.reason}</em>}
          </label>
          <label className="field">
            <span>বিস্তারিত (ঐচ্ছিক)</span>
            <textarea
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              rows={3}
              maxLength={2000}
              disabled={status === "sending" || status === "done"}
            />
            {errors.details && <em className="fieldErr">{errors.details}</em>}
          </label>
          {error && (
            <p className="fieldErr" role="alert">
              {error}
            </p>
          )}
          {status === "done" && (
            <p className="callout calloutInfo" role="status">
              ✓ অভিযোগ জমা হয়েছে — প্রশাসন দল পর্যালোচনা করবে।
            </p>
          )}
          <button className="btn btnPrimary btnBlock" disabled={status === "sending" || status === "done"}>
            {status === "sending" ? "পাঠানো হচ্ছে…" : "অভিযোগ পাঠান"}
          </button>
        </form>
      </div>
    </div>
  );
}
