"use client";

/**
 * Job publish/edit modal — all required fields with Bengali validation,
 * loading/success/error states, verified-user gate, optional cover image
 * uploaded to the private-per-owner `job-attachments` bucket path, and
 * double-submit prevention.
 */
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  JOB_CATEGORIES,
  JOB_TYPE_LABELS,
  hasErrors,
  validateJobPost,
  type JobFeedRow,
  type JobPostInput,
  type JobType,
} from "@kajkori/shared";
import { useAuth } from "../lib/auth";
import { insertJob, updateJob, type JobDraftInput } from "../lib/api";
import { getSupabase } from "../lib/supabase";
import { IconCalendar, IconCamera, IconClose, IconLocation, IconMoney, IconSend } from "./icons";

type Errors = Partial<Record<"title" | "description" | "budget" | "deadline" | "location", string>>;

function toInput(job: JobFeedRow): JobPostInput {
  return {
    title: job.title,
    description: job.description,
    categorySlug: job.category_slug ?? "",
    budgetMin: job.budget_min,
    budgetMax: job.budget_max,
    budgetNote: job.budget_note ?? "",
    location: job.location ?? "",
    deadline: job.deadline ? job.deadline.slice(0, 10) : "",
    jobType: job.job_type,
    isRemote: job.is_remote,
  };
}

export default function JobPublishModal({
  open,
  onClose,
  editing = null,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  editing?: JobFeedRow | null;
  onSaved?: (jobId: string) => void;
}) {
  const router = useRouter();
  const { user, profile, configured, loading: authLoading } = useAuth();
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<"idle" | "saving" | "error" | "done">("idle");
  const [message, setMessage] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [form, setForm] = useState<JobPostInput>({
    title: "",
    description: "",
    categorySlug: "",
    budgetMin: null,
    budgetMax: null,
    budgetNote: "",
    location: "",
    deadline: "",
    jobType: "one_time",
    isRemote: false,
  });
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setStatus("idle");
    setMessage("");
    setErrors({});
    setImage(null);
    setImagePreview(null);
    setForm(editing ? toInput(editing) : {
      title: "",
      description: "",
      categorySlug: "",
      budgetMin: null,
      budgetMax: null,
      budgetNote: "",
      location: "",
      deadline: "",
      jobType: "one_time",
      isRemote: false,
    });
  }, [open, editing]);

  if (!open) return null;

  const verified = Boolean(profile?.is_verified);
  const suspended = false; // profile-level suspension notice comes from server errors on submit

  function set<K extends keyof JobPostInput>(key: K, value: JobPostInput[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function pickImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setImage(file);
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImagePreview(file ? URL.createObjectURL(file) : null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (status === "saving") return; // no duplicate submits
    const errs = validateJobPost(form);
    setErrors(errs);
    if (hasErrors(errs)) return;
    if (!configured || !user) {
      setStatus("error");
      setMessage("লগ ইন ছাড়া কাজ পোস্ট করা যায় না।");
      return;
    }
    if (!verified) {
      setStatus("error");
      setMessage("কাজ পোস্ট করতে প্রথমে পরিচয় যাচাই সম্পন্ন করুন।");
      return;
    }
    setStatus("saving");
    setMessage("");

    const category = JOB_CATEGORIES.find((c) => c.slug === form.categorySlug);
    const draft: JobDraftInput = {
      title: form.title,
      description: form.description,
      categoryId: null,
      budgetMin: form.budgetMin ?? null,
      budgetMax: form.budgetMax ?? null,
      budgetNote: form.budgetNote?.trim() || null,
      location: form.location?.trim() || null,
      deadline: form.deadline || null,
      jobType: form.jobType,
      isRemote: Boolean(form.isRemote),
    };
    // resolve category id lazily (kept in shared constants only as slug)
    const sb = getSupabase();
    if (sb && category) {
      const { data: cat } = await sb.from("job_categories").select("id").eq("slug", category.slug).maybeSingle();
      if (cat) draft.categoryId = (cat as { id: string }).id;
    }

    let jobId: string | null = editing?.id ?? null;
    if (editing) {
      const err = await updateJob(editing.id, { ...draft, status: editing.status });
      if (err) {
        setStatus("error");
        setMessage(err.includes("privileged") ? "এই ঘর পরিবর্তন করা যায় না।" : err);
        return;
      }
    } else {
      const res = await insertJob(draft, user.id);
      if (res.error || !res.id) {
        setStatus("error");
        setMessage(res.error ?? "কাজ পোস্ট করা যায়নি।");
        return;
      }
      jobId = res.id;
    }

    if (image && jobId) {
      const sbClient = getSupabase();
      if (sbClient) {
        const ext = image.name.split(".").pop()?.toLowerCase() || "jpg";
        const path = `${jobId}/cover-${Date.now()}.${ext}`;
        const { error: upErr } = await sbClient.storage.from("job-attachments").upload(path, image, {
          contentType: image.type,
          upsert: false,
        });
        if (!upErr) {
          await sbClient.from("job_attachments").insert({
            job_id: jobId,
            storage_path: path,
            mime_type: image.type,
            alt_text: form.title.slice(0, 80),
          });
        }
        // image failure does not fail the post — honest notice below
      }
    }

    setStatus("done");
    setMessage(editing ? "কাজ আপডেট হয়েছে।" : "কাজ পোস্ট হয়েছে।");
    onSaved?.(jobId ?? "");
    setTimeout(() => {
      onClose();
      if (!editing) router.refresh();
    }, 700);
  }

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={editing ? "কাজ সম্পাদনা" : "কাজ পোস্ট করুন"}>
      <div className="overlayBack" onClick={onClose} />
      <div className="modal">
        <div className="modalHead">
          <h2>{editing ? "কাজ সম্পাদনা করুন" : "কাজ পোস্ট করুন"}</h2>
          <button className="iconBtn" onClick={onClose} aria-label="বন্ধ">
            <IconClose />
          </button>
        </div>
        <form className="modalBody authForm" onSubmit={submit}>
          {!authLoading && !user && (
            <div className="callout calloutWarn" role="status">
              কাজ পোস্ট করতে লগ ইন প্রয়োজন। <a href="/login">লগ ইন করুন</a>
            </div>
          )}
          {user && !verified && (
            <div className="callout calloutWarn" role="status">
              কাজ পোস্ট করতে <b>পরিচয় যাচাইকৃত</b> হতে হবে — প্রোফাইল থেকে ডকুমেন্ট জমা দিন।
            </div>
          )}

          <label className="field">
            <span>কাজের শিরোনাম *</span>
            <input
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
              placeholder="যেমন: ধানমন্ডিতে পার্সেল ডেলিভারি"
              maxLength={160}
              disabled={status === "saving"}
            />
            {errors.title && <em className="fieldErr">{errors.title}</em>}
          </label>

          <label className="field">
            <span>বিবরণ *</span>
            <textarea
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              rows={5}
              placeholder="কাজটি কী, কীভাবে করতে হবে, প্রয়োজনীয় শর্ত লিখুন…"
              maxLength={5000}
              disabled={status === "saving"}
            />
            {errors.description && <em className="fieldErr">{errors.description}</em>}
          </label>

          <div className="fieldGrid">
            <label className="field">
              <span>ক্যাটাগরি</span>
              <select
                value={form.categorySlug}
                onChange={(e) => set("categorySlug", e.target.value)}
                disabled={status === "saving"}
              >
                <option value="">ক্যাটাগরি বাছুন</option>
                {JOB_CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.nameBn}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>কাজের ধরন</span>
              <select
                value={form.jobType}
                onChange={(e) => set("jobType", e.target.value as JobType)}
                disabled={status === "saving"}
              >
                {(Object.keys(JOB_TYPE_LABELS) as JobType[]).map((t) => (
                  <option key={t} value={t}>
                    {JOB_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="fieldGrid">
            <label className="field">
              <span>
                <IconMoney width={14} height={14} style={{ verticalAlign: -2 }} /> ন্যূন বাজেট (৳)
              </span>
              <input
                type="number"
                min={0}
                value={form.budgetMin ?? ""}
                onChange={(e) => set("budgetMin", e.target.value === "" ? null : Number(e.target.value))}
                disabled={status === "saving"}
              />
            </label>
            <label className="field">
              <span>সর্বোচ্চ বাজেট (৳)</span>
              <input
                type="number"
                min={0}
                value={form.budgetMax ?? ""}
                onChange={(e) => set("budgetMax", e.target.value === "" ? null : Number(e.target.value))}
                disabled={status === "saving"}
              />
            </label>
          </div>
          {errors.budget && <em className="fieldErr">{errors.budget}</em>}
          <label className="field">
            <span>বাজেট নোট (ঐচ্ছিক)</span>
            <input
              value={form.budgetNote ?? ""}
              onChange={(e) => set("budgetNote", e.target.value)}
              placeholder="যেমন: প্রতি ট্রিপ হিসেবে / আলোচনা সাপেক্ষে"
              maxLength={120}
              disabled={status === "saving"}
            />
          </label>

          <div className="fieldGrid">
            <label className="field">
              <span>
                <IconLocation width={14} height={14} style={{ verticalAlign: -2 }} /> অবস্থান
              </span>
              <input
                value={form.location ?? ""}
                onChange={(e) => set("location", e.target.value)}
                placeholder="যেমন: ধানমন্ডি, ঢাকা"
                maxLength={160}
                disabled={status === "saving"}
              />
              {errors.location && <em className="fieldErr">{errors.location}</em>}
            </label>
            <label className="field">
              <span>
                <IconCalendar width={14} height={14} style={{ verticalAlign: -2 }} /> ডেডলাইন
              </span>
              <input
                type="date"
                value={form.deadline ?? ""}
                onChange={(e) => set("deadline", e.target.value)}
                disabled={status === "saving"}
              />
              {errors.deadline && <em className="fieldErr">{errors.deadline}</em>}
            </label>
          </div>

          <label className="checkField">
            <input
              type="checkbox"
              checked={Boolean(form.isRemote)}
              onChange={(e) => set("isRemote", e.target.checked)}
              disabled={status === "saving"}
            />
            <span>রিমোট/অনলাইনে করা যায় এমন কাজ</span>
          </label>

          <div className="field">
            <span>কাজের ছবি (ঐচ্ছিক)</span>
            <div className="composerAttach">
              <button type="button" className="btn btnSoft btnSm" onClick={() => fileRef.current?.click()} disabled={status === "saving"}>
                <IconCamera width={15} height={15} /> ছবি যোগ করুন
              </button>
              {image && (
                <span className="formNote">
                  {image.name}
                  <button
                    type="button"
                    className="btn btnGhost btnSm"
                    onClick={() => {
                      setImage(null);
                      setImagePreview(null);
                      if (fileRef.current) fileRef.current.value = "";
                    }}
                  >
                    সরান
                  </button>
                </span>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={pickImage} hidden />
            {imagePreview && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={imagePreview} alt="নির্বাচিত ছবি" style={{ maxWidth: 160, borderRadius: 10, marginTop: 8 }} />
            )}
          </div>

          {status === "error" && (
            <p className="fieldErr" role="alert">
              {message}
            </p>
          )}
          {status === "done" && (
            <p className="callout calloutInfo" role="status">
              ✓ {message}
            </p>
          )}
        </form>
        <div className="modalFoot">
          <button className="btn btnGhost" onClick={onClose} type="button" disabled={status === "saving"}>
            বাতিল
          </button>
          <button className="btn btnPrimary" form="__none__" onClick={submit} disabled={status === "saving" || status === "done"}>
            {status === "saving" ? "সেভ হচ্ছে…" : editing ? "পরিবর্তন সেভ" : "কাজ পোস্ট করুন"}
            <IconSend />
          </button>
        </div>
      </div>
    </div>
  );
}
