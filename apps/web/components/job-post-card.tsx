"use client";

/**
 * Social job post card — real job from the job_feed view. Primary action
 * "কাজটি করতে চাই" opens the contact-request modal (gated by session and
 * verification — never fakes success). Like/save are real DB toggles.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  JOB_STATUS_LABELS,
  JOB_TYPE_LABELS,
  formatBudgetRange,
  relativeTimeBn,
  toBnDigits,
  type JobFeedRow,
} from "@kajkori/shared";
import { useAuth } from "../lib/auth";
import { hasLiked, toggleLike, toggleSaveJob, isJobSaved } from "../lib/api";
import Avatar from "./avatar";
import VerifyBadge from "./verify-badge";
import ContactRequestModal from "./contact-request-modal";
import ReportModal from "./report-modal";
import {
  IconBookmark,
  IconCalendar,
  IconFlag,
  IconHeart,
  IconLocation,
  IconMoney,
  IconMore,
  IconSend,
} from "./icons";

export default function JobPostCard({ job, onChanged }: { job: JobFeedRow; onChanged?: () => void }) {
  const router = useRouter();
  const { user } = useAuth();
  const [contactOpen, setContactOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [saved, setSaved] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const isOwner = Boolean(user && user.id === job.publisher_id);

  useEffect(() => {
    let alive = true;
    void import("../lib/api").then(({ fetchJobLikeCount }) =>
      fetchJobLikeCount(job.id).then((n) => alive && setLikeCount(n)),
    );
    if (!user) {
      setLiked(false);
      setSaved(false);
      return;
    }
    Promise.all([hasLiked(user.id, job.id), isJobSaved(user.id, job.id)]).then(([l, s]) => {
      if (alive) {
        setLiked(l);
        setSaved(s);
      }
    });
    return () => {
      alive = false;
    };
  }, [user, job.id]);

  async function like() {
    if (!user) {
      setNotice("লাইক দিতে লগ ইন করুন।");
      return;
    }
    const res = await toggleLike(user.id, job.id);
    if (res.error) {
      setNotice(res.error);
      return;
    }
    setLiked(res.liked);
    setLikeCount((c) => Math.max(0, c + (res.liked ? 1 : -1)));
    setNotice(null);
  }

  async function save() {
    if (!user) {
      setNotice("সেভ করতে লগ ইন করুন।");
      return;
    }
    const res = await toggleSaveJob(user.id, job.id);
    if (res.error) {
      setNotice(res.error);
      return;
    }
    setSaved(res.saved);
    setNotice(null);
    onChanged?.();
  }

  function contact() {
    if (!user) {
      router.push(`/login?next=${encodeURIComponent(`/find-work/${job.id}`)}`);
      return;
    }
    setContactOpen(true);
  }

  const authorName = job.author_name || "অজ্ঞাত ব্যবহারকারী";
  const budget = formatBudgetRange(job.budget_min, job.budget_max, job.budget_note);

  return (
    <article className="postCard card">
      <header className="postHead">
        <Link href={`/profile/${job.publisher_id}`}>
          <Avatar name={authorName} src={job.author_avatar} size={44} />
        </Link>
        <div className="postWho">
          <b>
            <Link href={`/profile/${job.publisher_id}`} style={{ color: "inherit" }}>
              {authorName}
            </Link>
            {job.author_verified && <VerifyBadge />}
            {isOwner && <span className="chip" style={{ marginLeft: 6 }}>আপনার পোস্ট</span>}
          </b>
          <small>
            {relativeTimeBn(job.created_at)}
            {job.author_location ? ` · ${job.author_location}` : ""}
            {job.status !== "open" && job.status !== "in_progress" ? ` · ${JOB_STATUS_LABELS[job.status] ?? job.status}` : ""}
          </small>
        </div>
        <div style={{ position: "relative" }}>
          <button className="iconBtn" aria-label="আরও অপশন" onClick={() => setMenuOpen((v) => !v)}>
            <IconMore />
          </button>
          {menuOpen && (
            <div className="dropdown" role="menu" style={{ right: 0, left: "auto" }}>
              <button
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  setReportOpen(true);
                }}
              >
                <IconFlag /> অভিযোগ জানান
              </button>
              <button
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  void navigator.clipboard?.writeText(`${window.location.origin}/find-work/${job.id}`);
                  setNotice("লিংক কপি হয়েছে।");
                }}
              >
                <IconSend /> লিংক কপি
              </button>
            </div>
          )}
        </div>
      </header>

      <div className="postBody">
        <h3 className="postTitle">
          <Link href={`/find-work/${job.id}`} style={{ color: "inherit" }}>
            {job.title}
          </Link>
        </h3>
        <p className="postText">{job.description.length > 260 ? `${job.description.slice(0, 260)}…` : job.description}</p>
        <div className="postMeta">
          {job.category_name && <span className="metaCat">{job.category_name}</span>}
          <span className="metaBudget">
            <IconMoney width={14} height={14} /> {budget}
          </span>
          {job.location && (
            <span className="metaPill">
              <IconLocation width={14} height={14} /> {job.location}
            </span>
          )}
          {job.is_remote && <span className="metaPill">রিমোট</span>}
          <span className="metaPill">{JOB_TYPE_LABELS[job.job_type] ?? job.job_type}</span>
          {job.deadline && (
            <span className="metaPill">
              <IconCalendar width={14} height={14} /> {job.deadline.slice(0, 10)}
            </span>
          )}
        </div>
      </div>

      {notice && (
        <p className="postNotice" role="status">
          {notice}
        </p>
      )}

      <footer className="postActions">
        <button className={`btn btnSm ${liked ? "btnPrimary" : "btnSoft"}`} onClick={like} aria-pressed={liked}>
          <IconHeart width={16} height={16} /> {toBnDigits(likeCount)}
        </button>
        <button className={`btn btnSm ${saved ? "btnPrimary" : "btnSoft"}`} onClick={save} aria-pressed={saved}>
          <IconBookmark width={16} height={16} /> {saved ? "সেভ করা" : "সেভ"}
        </button>
        {!isOwner && (
          <button className="btn btnPrimary btnSm" style={{ marginLeft: "auto" }} onClick={contact}>
            <IconSend width={16} height={16} /> কাজটি করতে চাই
          </button>
        )}
        {isOwner && (
          <Link href="/my-jobs" className="btn btnSoft btnSm" style={{ marginLeft: "auto" }}>
            ব্যবস্থাপনা
          </Link>
        )}
      </footer>

      <ContactRequestModal open={contactOpen} onClose={() => setContactOpen(false)} jobId={job.id} jobTitle={job.title} />
      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType="job"
        targetId={job.id}
        targetLabel={job.title}
      />
    </article>
  );
}
