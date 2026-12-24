"use client";

/**
 * My jobs — the user's own posts with status, and their contact requests
 * (pending / accepted / rejected). Accept/reject call the real
 * respond_contact_request RPC (idempotent, server-guarded).
 */
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  JOB_STATUS_LABELS,
  formatBudgetRange,
  relativeTimeBn,
  toBnDigits,
  type JobFeedRow,
} from "@kajkori/shared";
import { useAuth } from "../../lib/auth";
import { fetchMyJobs, fetchIncomingRequests, respondContactRequest } from "../../lib/api";

const CONTACT_STATUS_LABELS: Record<string, string> = {
  pending: "অপেক্ষমাণ",
  accepted: "গ্রহণকৃত",
  rejected: "প্রত্যাখ্যাত",
  cancelled: "বাতিল",
};

type IncomingRequest = Awaited<ReturnType<typeof fetchIncomingRequests>>[number];
import AppShell from "../../components/app-shell";
import EmptyState from "../../components/empty-state";
import ErrorRetry from "../../components/error-retry";
import Avatar from "../../components/avatar";
import { IconBriefcase, IconCheck, IconClose, IconRefresh } from "../../components/icons";

type RequestWithJob = IncomingRequest;

export default function MyJobsPage() {
  const { user, loading } = useAuth();
  const [jobs, setJobs] = useState<JobFeedRow[]>([]);
  const [requests, setRequests] = useState<RequestWithJob[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [tab, setTab] = useState<"jobs" | "requests">("jobs");

  const load = useCallback(async () => {
    if (!user) return;
    setError(null);
    const { rows, error: err } = await fetchMyJobs(user.id);
    if (err) return setError(err);
    setJobs(rows);
    const reqs = await fetchIncomingRequests(user.id);
    setRequests(reqs);
  }, [user]);

  useEffect(() => {
    if (!loading && user) void load();
  }, [loading, user, load]);

  async function respond(id: string, accept: boolean) {
    setBusyId(id);
    setNotice(null);
    const res = await respondContactRequest(id, accept);
    setBusyId(null);
    if (res.error) {
      setNotice(res.error);
      return;
    }
    setNotice(accept ? "গ্রহণ করা হয়েছে — একটি কথোপকথন খোলা হয়েছে।" : "প্রত্যাখ্যান করা হয়েছে।");
    void load();
  }

  if (loading) {
    return (
      <AppShell wide>
        <div className="pageHead">
          <div className="skel" style={{ height: 32, width: 240 }} />
        </div>
        <div className="skel" style={{ height: 160 }} />
      </AppShell>
    );
  }

  if (!user) {
    return (
      <AppShell wide>
        <EmptyState icon={<IconBriefcase />} title="আমার কাজ দেখতে লগ ইন করুন">
          <Link href="/login" className="btn btnPrimary">
            লগ ইন
          </Link>
        </EmptyState>
      </AppShell>
    );
  }

  const pending = requests.filter((r) => r.status === "pending");

  return (
    <AppShell wide>
      <div className="pageHead">
        <h1>আমার কাজ</h1>
        <p>আপনার পোস্ট করা কাজ এবং আসা যোগাযোগের অনুরোধ।</p>
      </div>

      {notice && (
        <p className="postNotice" role="status">
          {notice}
        </p>
      )}
      {error && <ErrorRetry message={error} onRetry={() => void load()} />}

      <div className="feedTabs" role="tablist">
        <button role="tab" aria-selected={tab === "jobs"} className={tab === "jobs" ? "active" : ""} onClick={() => setTab("jobs")}>
          আমার পোস্ট ({toBnDigits(jobs.length)})
        </button>
        <button
          role="tab"
          aria-selected={tab === "requests"}
          className={tab === "requests" ? "active" : ""}
          onClick={() => setTab("requests")}
        >
          যোগাযোগ অনুরোধ ({toBnDigits(pending.length)})
        </button>
        <button className="btn btnGhost btnSm" style={{ marginLeft: "auto" }} onClick={() => void load()}>
          <IconRefresh width={15} height={15} /> রিফ্রেশ
        </button>
      </div>

      {tab === "jobs" &&
        (jobs.length === 0 ? (
          <EmptyState icon={<IconBriefcase />} title="এখনো কোনো কাজ পোস্ট করেননি">
            <Link href="/" className="btn btnPrimary">
              হোমে গিয়ে কাজ পোস্ট করুন
            </Link>
          </EmptyState>
        ) : (
          jobs.map((j) => (
            <article key={j.id} className="card sectionCard">
              <div className="postHead" style={{ paddingBottom: 0 }}>
                <div className="postWho" style={{ width: "100%" }}>
                  <b>
                    <Link href={`/find-work/${j.id}`} style={{ color: "inherit" }}>
                      {j.title}
                    </Link>
                    <span className="chip" style={{ marginLeft: 8 }}>
                      {JOB_STATUS_LABELS[j.status] ?? j.status}
                    </span>
                  </b>
                  <small>
                    {formatBudgetRange(j.budget_min, j.budget_max, j.budget_note)} · {relativeTimeBn(j.created_at)} ·{" "}
                    {toBnDigits(j.view_count ?? 0)} ভিউ
                  </small>
                </div>
              </div>
            </article>
          ))
        ))}

      {tab === "requests" &&
        (requests.length === 0 ? (
          <EmptyState icon={<IconBriefcase />} title="কোনো যোগাযোগ অনুরোধ নেই">
            আপনার কাজে “কাজটি করতে চাই” চাপলে এখানে দেখা যাবে।
          </EmptyState>
        ) : (
          requests.map((r) => (
            <article key={r.id} className="card sectionCard">
              <div className="postHead" style={{ paddingBottom: 8 }}>
                <Avatar name={r.requester_name || "ব্যবহারকারী"} src={r.requester_avatar} size={44} />
                <div className="postWho">
                  <b>{r.requester_name || "নাম নেই"}</b>
                  <small>
                    {r.job_title ?? "কাজ"} · {relativeTimeBn(r.created_at)}
                  </small>
                </div>
                <span className={`chip ${r.status === "accepted" ? "chipOk" : r.status === "pending" ? "" : "chipDanger"}`}>
                  {CONTACT_STATUS_LABELS[r.status] ?? r.status}
                </span>
              </div>
              <p className="postText">{r.message}</p>
              {r.status === "pending" && (
                <div className="postActions">
                  <button
                    className="btn btnPrimary btnSm"
                    disabled={busyId === r.id}
                    onClick={() => void respond(r.id, true)}
                  >
                    <IconCheck width={16} height={16} /> {busyId === r.id ? "…" : "গ্রহণ করুন"}
                  </button>
                  <button
                    className="btn btnSoft btnSm"
                    disabled={busyId === r.id}
                    onClick={() => void respond(r.id, false)}
                  >
                    <IconClose width={16} height={16} /> প্রত্যাখ্যান
                  </button>
                </div>
              )}
              {r.status === "accepted" && r.conversation_id && (
                <div className="postActions">
                  <Link href={`/messages/${r.conversation_id}`} className="btn btnSoft btnSm">
                    কথোপকথন খুলুন
                  </Link>
                </div>
              )}
            </article>
          ))
        ))}
    </AppShell>
  );
}
