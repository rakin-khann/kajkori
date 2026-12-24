"use client";

/**
 * Post composer — social entry point for publishing a job post.
 * Full job fields (title, description, budget, category, location, deadline,
 * job type, image) in a familiar "what's the work?" composer with a modal form.
 */
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  JOB_CATEGORIES,
  JOB_TYPE_LABELS,
  hasErrors,
  validateJobPost,
  type JobPostInput,
  type JobType,
} from "@kajkori/shared";
import Avatar from "./avatar";
import { IconBriefcase, IconCalendar, IconCamera, IconClose, IconLocation, IconMoney, IconMore, IconSend } from "./icons";

type Errors = Partial<Record<"title" | "description" | "budget" | "deadline" | "location", string>>;

export default function PostComposer() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<"idle" | "needs_auth" | "error">("idle");
  const [errors, setErrors] = useState<Errors>({});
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
  const titleRef = useRef<HTMLInputElement>(null);

  function openForm() {
    setOpen(true);
    setStatus("idle");
    setTimeout(() => titleRef.current?.focus(), 50);
  }

  function set<K extends keyof JobPostInput>(key: K, value: JobPostInput[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs = validateJobPost(form);
    setErrors(errs);
    if (hasErrors(errs)) return;
    // Honest gate: posting requires a real authenticated session (Part 2 wiring).
    // No fake success — we route to sign-up instead of pretending to publish.
    setStatus("needs_auth");
  }

  return (
    <>
      <section className="composer card" aria-label="নতুন পোস্ট">
        <div className="composerTop">
          <Avatar name="রাকিন খান" size={44} />
          <button className="composerPrompt" onClick={openForm}>
            কী দরকার? একটা পোস্ট লিখুন…
          </button>
        </div>
        <div className="composerActions">
          <button onClick={openForm}>
            <span className="caIcon caBlue">
              <IconBriefcase />
            </span>
            কাজ পোস্ট
          </button>
          <button onClick={openForm}>
            <span className="caIcon caGreen">
              <IconCamera />
            </span>
            ছবি যোগ করুন
          </button>
          <button onClick={openForm}>
            <span className="caIcon caPurple">
              <IconLocation />
            </span>
            লোকেশন শেয়ার করুন
          </button>
          <button className="composerMore" onClick={openForm} aria-label="আরও">
            <IconMore />
          </button>
          <button className="btn btnPrimary" onClick={openForm}>
            পোস্ট
          </button>
        </div>
      </section>

      {open && (
        <div className="overlay" role="dialog" aria-modal="true" aria-label="কাজের পোস্ট লিখুন">
          <button className="overlayBack" onClick={() => setOpen(false)} aria-label="বন্ধ করুন" tabIndex={-1} />
          <form className="modal composerModal" onSubmit={submit} noValidate>
            <header className="modalHead">
              <h2>কাজের পোস্ট</h2>
              <button type="button" className="iconBtn" onClick={() => setOpen(false)} aria-label="বন্ধ করুন">
                <IconClose />
              </button>
            </header>

            <div className="modalBody">
              <label className="field">
                <span>কাজের শিরোনাম *</span>
                <input
                  ref={titleRef}
                  value={form.title}
                  onChange={(e) => set("title", e.target.value)}
                  placeholder="যেমন: একটি ছোট ডেলিভারি করতে হবে"
                  maxLength={160}
                  aria-invalid={!!errors.title}
                />
                {errors.title && <em className="fieldErr">{errors.title}</em>}
              </label>

              <label className="field">
                <span>বিস্তারিত বিবরণ *</span>
                <textarea
                  value={form.description}
                  onChange={(e) => set("description", e.target.value)}
                  placeholder="কোথা থেকে কোথায়, কী করতে হবে, কোন সময়ে…"
                  rows={4}
                  maxLength={5000}
                  aria-invalid={!!errors.description}
                />
                {errors.description && <em className="fieldErr">{errors.description}</em>}
              </label>

              <div className="fieldGrid">
                <label className="field">
                  <span>সর্বনিম্ন বাজেট (৳)</span>
                  <input
                    type="number"
                    min={0}
                    value={form.budgetMin ?? ""}
                    onChange={(e) => set("budgetMin", e.target.value === "" ? null : Number(e.target.value))}
                    placeholder="৫০"
                  />
                </label>
                <label className="field">
                  <span>সর্বোচ্চ বাজেট (৳)</span>
                  <input
                    type="number"
                    min={0}
                    value={form.budgetMax ?? ""}
                    onChange={(e) => set("budgetMax", e.target.value === "" ? null : Number(e.target.value))}
                    placeholder="৫০০"
                  />
                </label>
              </div>
              {errors.budget && <em className="fieldErr">{errors.budget}</em>}

              <label className="field">
                <span>বাজেট নোট (ঐচ্ছিক)</span>
                <input
                  value={form.budgetNote ?? ""}
                  onChange={(e) => set("budgetNote", e.target.value)}
                  placeholder="যেমন: আলোচনা সাপেক্ষে"
                  maxLength={120}
                />
              </label>

              <div className="fieldGrid">
                <label className="field">
                  <span>ক্যাটাগরি</span>
                  <select
                    value={form.categorySlug ?? ""}
                    onChange={(e) => set("categorySlug", e.target.value || undefined)}
                  >
                    <option value="">নির্বাচন করুন</option>
                    {JOB_CATEGORIES.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.nameBn}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>কাজের ধরন</span>
                  <select value={form.jobType} onChange={(e) => set("jobType", e.target.value as JobType)}>
                    {Object.entries(JOB_TYPE_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="fieldGrid">
                <label className="field">
                  <span>কাজের অবস্থান</span>
                  <input
                    value={form.location ?? ""}
                    onChange={(e) => set("location", e.target.value)}
                    placeholder="যেমন: ধানমন্ডি, ঢাকা"
                    maxLength={160}
                  />
                  {errors.location && <em className="fieldErr">{errors.location}</em>}
                </label>
                <label className="field">
                  <span>সময়সীমা</span>
                  <input
                    type="date"
                    value={form.deadline ?? ""}
                    onChange={(e) => set("deadline", e.target.value || null)}
                  />
                  {errors.deadline && <em className="fieldErr">{errors.deadline}</em>}
                </label>
              </div>

              <label className="field checkField">
                <input
                  type="checkbox"
                  checked={!!form.isRemote}
                  onChange={(e) => set("isRemote", e.target.checked)}
                />
                <span>রিমোট / অনলাইনে সম্পন্ন করা যায়</span>
              </label>

              <div className="composerAttach">
                <button type="button" className="btn btnGhost">
                  <IconCamera /> ছবি যুক্ত করুন
                </button>
                <small>ছবি সংযোগ Supabase Storage-এ Part 2-তে চালু হবে।</small>
              </div>

              {status === "needs_auth" && (
                <div className="callout calloutInfo" role="status">
                  পোস্ট করতে অ্যাকাউন্ট দরকার। সৎভাবে বলছি — এখনো কোনো পোস্ট তৈরি হয়নি।
                  <div className="calloutActions">
                    <button type="button" className="btn btnPrimary" onClick={() => router.push("/signup")}>
                      অ্যাকাউন্ট খুলুন
                    </button>
                    <button type="button" className="btn btnGhost" onClick={() => router.push("/login")}>
                      লগ ইন
                    </button>
                  </div>
                </div>
              )}
            </div>

            <footer className="modalFoot">
              <span className="modalHint">
                <IconMoney /> বাজেট ও লোকেশন দিলে বেশি মানুষ সাড়া দেয়
              </span>
              <button type="submit" className="btn btnPrimary">
                <IconSend /> পোস্ট করুন
              </button>
            </footer>
          </form>
        </div>
      )}
    </>
  );
}
