"use client";

/**
 * Admin dashboard (admin-only, enforced by middleware + is_admin() + RLS):
 * overview, verification review queue, reports, user moderation (suspension),
 * job moderation, and sponsored ad management. Every action calls the real
 * API/RPC — no fake success.
 */
import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AD_PLACEMENT_LABELS,
  AD_STATUS_LABELS,
  DOC_TYPE_LABELS,
  JOB_STATUS_LABELS,
  REPORT_STATUS_LABELS,
  REPORT_TARGET_LABELS,
  VERIFICATION_STATUS_LABELS,
  formatDateBn,
  toBnDigits,
  type AdFormInput,
  type AdPlacement,
  type AdStatus,
  type AdminOverview,
  type DocType,
  type ReportStatus,
  type SponsoredAd,
  type VerificationWithDocs,
} from "@kajkori/shared";
import { useAuth } from "../../lib/auth";
import {
  adminAds,
  adminDeleteAd,
  adminJobs,
  adminModerationUsers,
  adminOverview,
  adminPendingVerifications,
  adminReports,
  adminReviewVerification,
  adminSaveAd,
  adminSetSuspension,
  adminUpdateReportStatus,
} from "../../lib/api";
import AppShell from "../../components/app-shell";
import ErrorRetry from "../../components/error-retry";
import { IconCheck, IconClose, IconRefresh, IconShield, IconTrash } from "../../components/icons";

type Tab = "overview" | "verifications" | "reports" | "users" | "jobs" | "ads";

export default function AdminPage() {
  const { isAdmin, loading, user } = useAuth();
  const [tab, setTab] = useState<Tab>("overview");
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [verifs, setVerifs] = useState<VerificationWithDocs[]>([]);
  const [reports, setReports] = useState<Awaited<ReturnType<typeof adminReports>>["rows"]>([]);
  const [users, setUsers] = useState<Awaited<ReturnType<typeof adminModerationUsers>>["rows"]>([]);
  const [jobs, setJobs] = useState<Awaited<ReturnType<typeof adminJobs>>["rows"]>([]);
  const [ads, setAds] = useState<SponsoredAd[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [reportFilter, setReportFilter] = useState<ReportStatus | "">("");
  const [userQuery, setUserQuery] = useState("");
  const [adForm, setAdForm] = useState<AdFormInput & { id?: string; createdBy: string }>({
    placement: "right_sidebar",
    title: "",
    body: "",
    targetUrl: "https://",
    status: "draft",
    startsAt: null,
    endsAt: null,
    createdBy: "",
  });

  const loadAll = useCallback(async () => {
    setError(null);
    const [ov, vr, rp] = await Promise.all([adminOverview(), adminPendingVerifications(), adminReports()]);
    if (ov.error || vr.error || rp.error) {
      setError(ov.error ?? vr.error ?? rp.error);
      return;
    }
    setOverview(ov.data);
    setVerifs(vr.rows);
    setReports(rp.rows);
  }, []);

  useEffect(() => {
    if (isAdmin) void loadAll();
  }, [isAdmin, loadAll]);

  useEffect(() => {
    if (!isAdmin) return;
    if (tab === "users") {
      adminModerationUsers(userQuery).then(({ rows, error: e }) => {
        if (e) setError(e);
        else setUsers(rows);
      });
    } else if (tab === "jobs") {
      adminJobs().then(({ rows, error: e }) => {
        if (e) setError(e);
        else setJobs(rows);
      });
    } else if (tab === "ads") {
      adminAds().then(({ rows, error: e }) => {
        if (e) setError(e);
        else setAds(rows);
      });
    }
  }, [isAdmin, tab, userQuery]);

  async function review(id: string, action: "approve" | "reject") {
    setBusy(true);
    setNotice(null);
    let reason: string | undefined;
    if (action === "reject") {
      reason = window.prompt("প্রত্যাখ্যানের কারণ (সর্বনিম্ন ৩ অক্ষর):") || undefined;
      if (!reason || reason.trim().length < 3) {
        setBusy(false);
        setNotice("প্রত্যাখ্যানের জন্য কারণ লিখতে হবে (কমপক্ষে ৩ অক্ষর)।");
        return;
      }
    }
    const error = await adminReviewVerification(id, action, reason);
    setBusy(false);
    setNotice(error ?? (action === "approve" ? "অনুমোদন হয়েছে।" : "প্রত্যাখ্যান করা হয়েছে।"));
    if (!error) void loadAll();
  }

  async function setReport(id: string, status: ReportStatus) {
    setBusy(true);
    const error = await adminUpdateReportStatus(id, status);
    setBusy(false);
    setNotice(error ?? `রিপোর্ট অবস্থা: ${REPORT_STATUS_LABELS[status]}`);
    if (!error) {
      const rp = await adminReports(reportFilter || undefined);
      setReports(rp.rows);
    }
  }

  async function suspend(profileId: string, suspend: boolean) {
    const reason = suspend
      ? window.prompt("নিলামবন্দির কারণ (সর্বনিম্ন ৩ অক্ষর):") || undefined
      : undefined;
    if (suspend && (!reason || reason.trim().length < 3)) {
      setNotice("স্থগিতাদেশের জন্য কারণ লিখতে হবে।");
      return;
    }
    setBusy(true);
    const error = await adminSetSuspension(profileId, suspend, reason ?? null);
    setBusy(false);
    setNotice(error ?? (suspend ? "ব্যবহারকারী স্থগিত হয়েছে।" : "স্থগিতাদেশ তুলে নেওয়া হয়েছে।"));
    if (!error) {
      const { rows } = await adminModerationUsers(userQuery);
      setUsers(rows);
    }
  }

  async function removeJob(id: string) {
    if (!window.confirm("কাজটি স্থায়ীভাবে মুছবেন?")) return;
    setBusy(true);
    const { deleteJob } = await import("../../lib/api");
    const error = await deleteJob(id);
    setBusy(false);
    setNotice(error ?? "কাজ মুছে ফেলা হয়েছে।");
    if (!error) {
      const { rows } = await adminJobs();
      setJobs(rows);
    }
  }

  async function saveAd(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    const { error } = await adminSaveAd({ ...adForm, createdBy: user.id });
    setBusy(false);
    setNotice(error ?? "বিজ্ঞাপন সেভ হয়েছে।");
    if (!error) {
      const { rows } = await adminAds();
      setAds(rows);
      setAdForm({
        placement: "right_sidebar",
        title: "",
        body: "",
        targetUrl: "https://",
        status: "draft",
        startsAt: null,
        endsAt: null,
        createdBy: user.id,
      });
    }
  }

  async function removeAd(id: string) {
    if (!window.confirm("বিজ্ঞাপনটি মুছবেন?")) return;
    setBusy(true);
    const error = await adminDeleteAd(id);
    setBusy(false);
    setNotice(error ?? "বিজ্ঞাপন মুছে ফেলা হয়েছে।");
    if (!error) {
      const { rows } = await adminAds();
      setAds(rows);
    }
  }

  if (loading) {
    return (
      <AppShell wide>
        <div className="skel" style={{ height: 200 }} />
      </AppShell>
    );
  }

  if (!isAdmin) {
    return (
      <AppShell wide>
        <div className="pageHead">
          <h1>অ্যাডমিন ড্যাশবোর্ড</h1>
        </div>
        <div className="card sectionCard">
          <p className="formError">
            এই পাতাটি শুধু অ্যাডমিনদের জন্য। আপনার অ্যাকাউন্টে অ্যাডমিন ভূমিকা নেই —{" "}
            <Link href="/">হোমে ফিরুন</Link>।
          </p>
        </div>
      </AppShell>
    );
  }

  const tabs: [Tab, string][] = [
    ["overview", "ওভারভিউ"],
    ["verifications", "যাচাই"],
    ["reports", "রিপোর্ট"],
    ["users", "ব্যবহারকারী"],
    ["jobs", "কাজ"],
    ["ads", "বিজ্ঞাপন"],
  ];

  return (
    <AppShell wide>
      <div className="pageHead">
        <h1>
          <IconShield width={22} height={22} /> অ্যাডমিন ড্যাশবোর্ড
        </h1>
        <p>যাচাই, রিপোর্ট, মডারেশন ও স্পন্সরড বিজ্ঞাপন ব্যবস্থাপনা।</p>
        <button className="btn btnGhost btnSm" onClick={() => void loadAll()}>
          <IconRefresh width={15} height={15} /> রিফ্রেশ
        </button>
      </div>

      {notice && (
        <p className="postNotice" role="status">
          {notice}
        </p>
      )}
      {error && <ErrorRetry message={error} onRetry={() => void loadAll()} />}

      <div className="feedTabs" role="tablist">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            className={tab === id ? "active" : ""}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "overview" && overview && (
        <div className="statsGrid">
          {(
            [
              ["মোট ব্যবহারকারী", overview.totalUsers],
              ["যাচাইকৃত", overview.verifiedUsers],
              ["মোট কাজ", overview.totalJobs],
              ["খোলা কাজ", overview.openJobs],
              ["খোলা রিপোর্ট", overview.openReports],
              ["যাচাই অপেক্ষায়", overview.pendingVerifications],
              ["সক্রিয় বিজ্ঞাপন", overview.activeAds],
              ["যোগাযোগ অনুরোধ", overview.pendingContactRequests],
            ] as [string, number][]
          ).map(([label, value]) => (
            <div key={label} className="statTile card">
              <b>{toBnDigits(value)}</b>
              <small>{label}</small>
            </div>
          ))}
        </div>
      )}

      {tab === "verifications" && (
        <>
          {verifs.length === 0 && <p className="formNote">যাচাইয়ের জন্য কোনো আবেদন নেই।</p>}
          {verifs.map((v) => (
            <article key={v.id} className="card sectionCard">
              <div className="postHead" style={{ paddingBottom: 8 }}>
                <div className="postWho">
                  <b>{v.profile_name || "নাম নেই"} {v.profile_username && <small>@{v.profile_username}</small>}</b>
                  <small>
                    {VERIFICATION_STATUS_LABELS[v.status] ?? v.status} · জমা: {formatDateBn(v.submitted_at)}
                    {v.rejection_reason ? ` · পূর্বের কারণ: ${v.rejection_reason}` : ""}
                  </small>
                </div>
                <span className={`chip ${v.status === "approved" ? "chipOk" : v.status === "rejected" ? "chipDanger" : ""}`}>
                  {VERIFICATION_STATUS_LABELS[v.status] ?? v.status}
                </span>
              </div>
              <ul className="reviewList">
                {v.documents.map((d) => (
                  <li key={d.id}>
                    <b>{DOC_TYPE_LABELS[d.doc_type as DocType] ?? d.doc_type}</b> · {formatDateBn(d.created_at)} ·{" "}
                    <a href={`/admin/verification-doc/${d.id}`} onClick={(e) => e.preventDefault()} title="ডকুমেন্ট লিংক কপি" data-doc={d.storage_path}>
                      ডকুমেন্ট #{d.id.slice(0, 8)}
                    </a>
                  </li>
                ))}
              </ul>
              {v.status === "pending" && (
                <div className="postActions">
                  <button className="btn btnPrimary btnSm" disabled={busy} onClick={() => void review(v.id, "approve")}>
                    <IconCheck width={16} height={16} /> অনুমোদন
                  </button>
                  <button className="btn btnSoft btnSm" disabled={busy} onClick={() => void review(v.id, "reject")}>
                    <IconClose width={16} height={16} /> প্রত্যাখ্যান
                  </button>
                </div>
              )}
            </article>
          ))}
        </>
      )}

      {tab === "reports" && (
        <>
          <div className="chipCloud">
            <button className={`chip ${!reportFilter ? "active" : ""}`} onClick={() => { setReportFilter(""); adminReports().then(({ rows }) => setReports(rows)); }}>
              সব
            </button>
            {(["open", "reviewing", "resolved", "dismissed"] as ReportStatus[]).map((s) => (
              <button
                key={s}
                className={`chip ${reportFilter === s ? "active" : ""}`}
                onClick={() => {
                  setReportFilter(s);
                  adminReports(s).then(({ rows }) => setReports(rows));
                }}
              >
                {REPORT_STATUS_LABELS[s]}
              </button>
            ))}
          </div>
          {reports.length === 0 && <p className="formNote">কোনো রিপোর্ট নেই।</p>}
          {reports.map((r) => (
            <article key={r.id} className="card sectionCard">
              <div className="postHead" style={{ paddingBottom: 8 }}>
                <div className="postWho">
                  <b>
                    {REPORT_TARGET_LABELS[r.target_type] ?? r.target_type} — {r.reason}
                  </b>
                  <small>
                    {r.reporter_name || "অজ্ঞাত"} · {formatDateBn(r.created_at)}
                    {r.details ? ` · ${r.details}` : ""}
                  </small>
                </div>
                <span className="chip">{REPORT_STATUS_LABELS[r.status] ?? r.status}</span>
              </div>
              <div className="postActions">
                {r.status !== "reviewing" && (
                  <button className="btn btnSoft btnSm" disabled={busy} onClick={() => void setReport(r.id, "reviewing")}>
                    রিভিউতে নিন
                  </button>
                )}
                {r.status !== "resolved" && (
                  <button className="btn btnPrimary btnSm" disabled={busy} onClick={() => void setReport(r.id, "resolved")}>
                    সমাধান
                  </button>
                )}
                {r.status !== "dismissed" && (
                  <button className="btn btnGhost btnSm" disabled={busy} onClick={() => void setReport(r.id, "dismissed")}>
                    খারাপ নয়
                  </button>
                )}
              </div>
            </article>
          ))}
        </>
      )}

      {tab === "users" && (
        <>
          <div className="searchInputRow">
            <input
              value={userQuery}
              onChange={(e) => setUserQuery(e.target.value)}
              placeholder="নাম বা ইউজারনেম দিয়ে খুঁজুন…"
              aria-label="ব্যবহারকারী খুঁজুন"
            />
          </div>
          {users.map((u) => (
            <article key={u.id} className="card sectionCard">
              <div className="postHead" style={{ paddingBottom: 0 }}>
                <div className="postWho">
                  <b>
                    <Link href={`/profile/${u.id}`} style={{ color: "inherit" }}>
                      {u.full_name || "নাম নেই"}
                    </Link>{" "}
                    {u.is_verified && <span className="chip chipOk">যাচাইকৃত</span>}{" "}
                    {u.suspended && <span className="chip chipDanger">স্থগিত</span>}
                  </b>
                  <small>
                    {u.username ? `@${u.username}` : ""} · {toBnDigits(u.completed_jobs)} কাজ ·{" "}
                    {u.rating > 0 ? u.rating.toFixed(1) : "—"} রেটিং
                  </small>
                </div>
                <button
                  className={`btn btnSm ${u.suspended ? "btnPrimary" : "btnSoft"}`}
                  disabled={busy}
                  onClick={() => void suspend(u.id, !u.suspended)}
                >
                  {u.suspended ? "স্থগিতাদেশ তুলুন" : "স্থগিত করুন"}
                </button>
              </div>
            </article>
          ))}
        </>
      )}

      {tab === "jobs" && (
        <>
          {jobs.length === 0 && <p className="formNote">কোনো কাজ নেই।</p>}
          {jobs.map((j) => (
            <article key={j.id} className="card sectionCard">
              <div className="postHead" style={{ paddingBottom: 0 }}>
                <div className="postWho">
                  <b>
                    <Link href={`/find-work/${j.id}`} style={{ color: "inherit" }}>
                      {j.title}
                    </Link>{" "}
                    <span className="chip">{JOB_STATUS_LABELS[j.status] ?? j.status}</span>
                  </b>
                  <small>
                    {j.author_name || "—"} · {formatDateBn(j.created_at)} · {toBnDigits(j.view_count ?? 0)} ভিউ
                  </small>
                </div>
                <button className="btn btnSoft btnSm" disabled={busy} onClick={() => void removeJob(j.id)}>
                  <IconTrash width={15} height={15} /> মুছুন
                </button>
              </div>
            </article>
          ))}
        </>
      )}

      {tab === "ads" && (
        <>
          <form className="card sectionCard stack" onSubmit={saveAd}>
            <h2 className="sectionTitle">নতুন বিজ্ঞাপন</h2>
            <label className="field">
              <span className="fieldLabel">শিরোনাম</span>
              <input
                required
                value={adForm.title}
                onChange={(e) => setAdForm({ ...adForm, title: e.target.value })}
                maxLength={120}
              />
            </label>
            <label className="field">
              <span className="fieldLabel">বিবরণ</span>
              <input value={adForm.body ?? ""} onChange={(e) => setAdForm({ ...adForm, body: e.target.value })} maxLength={300} />
            </label>
            <label className="field">
              <span className="fieldLabel">লিংক (target URL)</span>
              <input
                required
                type="url"
                value={adForm.targetUrl}
                onChange={(e) => setAdForm({ ...adForm, targetUrl: e.target.value })}
              />
            </label>
            <div className="chipCloud">
              <select
                value={adForm.placement}
                onChange={(e) => setAdForm({ ...adForm, placement: e.target.value as AdPlacement })}
                aria-label="প্লেসমেন্ট"
              >
                {(Object.keys(AD_PLACEMENT_LABELS) as AdPlacement[]).map((p) => (
                  <option key={p} value={p}>
                    {AD_PLACEMENT_LABELS[p]}
                  </option>
                ))}
              </select>
              <select
                value={adForm.status}
                onChange={(e) => setAdForm({ ...adForm, status: e.target.value as AdStatus })}
                aria-label="অবস্থা"
              >
                {(Object.keys(AD_STATUS_LABELS) as AdStatus[]).map((s) => (
                  <option key={s} value={s}>
                    {AD_STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
              <input
                type="datetime-local"
                value={adForm.startsAt ?? ""}
                onChange={(e) => setAdForm({ ...adForm, startsAt: e.target.value || null })}
                aria-label="শুরু"
              />
              <input
                type="datetime-local"
                value={adForm.endsAt ?? ""}
                onChange={(e) => setAdForm({ ...adForm, endsAt: e.target.value || null })}
                aria-label="শেষ"
              />
            </div>
            <button className="btn btnPrimary" disabled={busy}>
              {busy ? "…" : "সেভ করুন"}
            </button>
          </form>

          {ads.map((ad) => (
            <article key={ad.id} className="card sectionCard">
              <div className="postHead" style={{ paddingBottom: 0 }}>
                <div className="postWho">
                  <b>
                    {ad.title} <span className="chip">{AD_STATUS_LABELS[ad.status] ?? ad.status}</span>{" "}
                    <span className="chip chipSoft">{AD_PLACEMENT_LABELS[ad.placement]}</span>
                  </b>
                  <small>
                    {ad.target_url} · ইম্প্রেশন {toBnDigits(ad.impression_count)} · ক্লিক{" "}
                    {toBnDigits(ad.click_count)} · {formatDateBn(ad.created_at)}
                  </small>
                </div>
                <button className="btn btnSoft btnSm" disabled={busy} onClick={() => void removeAd(ad.id)}>
                  <IconTrash width={15} height={15} /> মুছুন
                </button>
              </div>
            </article>
          ))}
        </>
      )}
    </AppShell>
  );
}
