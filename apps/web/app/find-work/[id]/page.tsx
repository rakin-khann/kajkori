"use client";

/** Job detail — real job_feed row, author card, like/save, contact + report. */
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  JOB_STATUS_LABELS,
  JOB_TYPE_LABELS,
  formatBudgetRange,
  formatDateBn,
  relativeTimeBn,
  toBnDigits,
  type JobFeedRow,
} from "@kajkori/shared";
import type { Profile } from "@kajkori/shared";
import { useAuth } from "../../../lib/auth";
import {
  fetchJob,
  fetchJobLikeCount,
  fetchProfile,
  hasLiked,
  isJobSaved,
  toggleLike,
  toggleSaveJob,
  type QueryError,
} from "../../../lib/api";
import AppShell from "../../../components/app-shell";
import Avatar from "../../../components/avatar";
import VerifyBadge from "../../../components/verify-badge";
import ContactRequestModal from "../../../components/contact-request-modal";
import ReportModal from "../../../components/report-modal";
import ErrorRetry from "../../../components/error-retry";
import { IconCalendar, IconFlag, IconHeart, IconLocation, IconMoney, IconRefresh } from "../../../components/icons";

export default function JobDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { user } = useAuth();

  const [job, setJob] = useState<JobFeedRow | null>(null);
  const [author, setAuthor] = useState<Profile | null>(null);
  const [error, setError] = useState<QueryError>(null);
  const [loading, setLoading] = useState(true);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [saved, setSaved] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [contactOpen, setContactOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { row, error: err } = await fetchJob(id);
    if (err || !row) {
      setError(err ?? "কাজটি পাওয়া যায়নি বা মুছে ফেলা হয়েছে।");
      setLoading(false);
      return;
    }
    const j = row;
    setJob(j);
    setError(null);
    const [{ row: pRow }, count] = await Promise.all([fetchProfile(j.publisher_id), fetchJobLikeCount(j.id)]);
    if (pRow) setAuthor(pRow);
    setLikeCount(count);
    if (user) {
      const [l, s] = await Promise.all([hasLiked(user.id, j.id), isJobSaved(user.id, j.id)]);
      setLiked(l);
      setSaved(s);
    }
    setLoading(false);
  }, [id, user]);

  useEffect(() => {
    void load();
  }, [load]);

  async function like() {
    if (!user) {
      setNotice("লাইক দিতে লগ ইন করুন।");
      return;
    }
    if (!job) return;
    const res = await toggleLike(user.id, job.id);
    if (res.error) return setNotice(res.error);
    setLiked(res.liked);
    setLikeCount((c) => Math.max(0, c + (res.liked ? 1 : -1)));
    setNotice(null);
  }

  async function save() {
    if (!user) {
      setNotice("সেভ করতে লগ ইন করুন।");
      return;
    }
    if (!job) return;
    const res = await toggleSaveJob(user.id, job.id);
    if (res.error) return setNotice(res.error);
    setSaved(res.saved);
    setNotice(null);
  }

  if (loading) {
    return (
      <AppShell wide>
        <div className="pageHead">
          <div className="skel" style={{ height: 32, width: "60%" }} />
          <div className="skel" style={{ height: 18, width: "40%" }} />
        </div>
        <div className="skel" style={{ height: 200 }} />
      </AppShell>
    );
  }

  if (error || !job) {
    return (
      <AppShell wide>
        <ErrorRetry message={error ?? "কাজটি পাওয়া যায়নি।"} onRetry={() => void load()} />
        <Link href="/find-work" className="btn btnSoft">
          সব কাজে ফিরুন
        </Link>
      </AppShell>
    );
  }

  const budget = formatBudgetRange(job.budget_min, job.budget_max, job.budget_note);
  const isOwner = user?.id === job.publisher_id;

  return (
    <AppShell wide>
      <div className="pageHead">
        <Link href="/find-work" className="btn btnGhost btnSm">
          ← সব কাজ
        </Link>
        <div className="jobDetailHead">
          <h1>{job.title}</h1>
          <div className="postMeta">
            <span className="metaCat">{job.category_name ?? "অন্যান্য"}</span>
            <span className="metaBudget">
              <IconMoney width={14} height={14} /> {budget}
            </span>
            {job.location && (
              <span className="metaPill">
                <IconLocation width={14} height={14} /> {job.location}
              </span>
            )}
            <span className="metaPill">{JOB_TYPE_LABELS[job.job_type] ?? job.job_type}</span>
            <span className="metaPill">{JOB_STATUS_LABELS[job.status] ?? job.status}</span>
            {job.deadline && (
              <span className="metaPill">
                <IconCalendar width={14} height={14} /> {formatDateBn(job.deadline)}
              </span>
            )}
            <span className="metaPill">{relativeTimeBn(job.created_at)}</span>
          </div>
        </div>
      </div>

      <article className="card sectionCard stack">
        <section>
          <h2 className="sectionTitle">কাজের বিবরণ</h2>
          <p className="postText" style={{ whiteSpace: "pre-wrap" }}>
            {job.description}
          </p>
        </section>

        {notice && (
          <p className="postNotice" role="status">
            {notice}
          </p>
        )}

        <div className="postActions">
          <button className={`btn btnSm ${liked ? "btnPrimary" : "btnSoft"}`} onClick={like}>
            <IconHeart width={16} height={16} /> {toBnDigits(likeCount)} লাইক
          </button>
          <button className={`btn btnSm ${saved ? "btnPrimary" : "btnSoft"}`} onClick={save}>
            {saved ? "সেভ করা ✓" : "সেভ করুন"}
          </button>
          {!isOwner && job.status === "open" && (
            <button className="btn btnPrimary btnSm" onClick={() => setContactOpen(true)}>
              কাজটি করতে চাই
            </button>
          )}
          {!isOwner && (
            <button className="btn btnGhost btnSm" onClick={() => setReportOpen(true)}>
              <IconFlag width={16} height={16} /> অভিযোগ
            </button>
          )}
          <button className="btn btnGhost btnSm" onClick={() => void load()} aria-label="রিফ্রেশ">
            <IconRefresh width={16} height={16} /> রিফ্রেশ
          </button>
        </div>
      </article>

      <section className="card sectionCard">
        <h2 className="sectionTitle">পোস্টকারী</h2>
        <div className="postHead" style={{ paddingBottom: 0 }}>
          <Link href={`/profile/${job.publisher_id}`}>
            <Avatar name={author?.full_name || "ব্যবহারকারী"} src={author?.avatar_url ?? null} size={52} />
          </Link>
          <div className="postWho">
            <b>
              <Link href={`/profile/${job.publisher_id}`} style={{ color: "inherit" }}>
                {author?.full_name || "নাম দেওয়া হয়নি"}
              </Link>
              {author?.is_verified && <VerifyBadge />}
            </b>
            <small>
              {author?.username ? `@${author.username} · ` : ""}
              {author?.rating ? `রেটিং ${author.rating.toFixed(1)} (${toBnDigits(author.review_count)} রিভিউ)` : "এখনো কোনো রিভিউ নেই"}
            </small>
          </div>
          <Link href={`/profile/${job.publisher_id}`} className="btn btnSoft btnSm">
            প্রোফাইল
          </Link>
        </div>
      </section>

      <ContactRequestModal open={contactOpen} onClose={() => setContactOpen(false)} jobId={job.id} jobTitle={job.title} />
      <ReportModal open={reportOpen} onClose={() => setReportOpen(false)} targetType="job" targetId={job.id} targetLabel={job.title} />
    </AppShell>
  );
}
