"use client";

/** Saved posts — real saved_jobs rows; unsave without leaving the page. */
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { JobFeedRow } from "@kajkori/shared";
import { useAuth } from "../../lib/auth";
import { fetchSavedJobs, toggleSaveJob, type QueryError } from "../../lib/api";
import AppShell from "../../components/app-shell";
import JobPostCard from "../../components/job-post-card";
import EmptyState from "../../components/empty-state";
import ErrorRetry from "../../components/error-retry";
import { IconBookmark, IconRefresh } from "../../components/icons";

export default function SavedPage() {
  const { user, loading } = useAuth();
  const [rows, setRows] = useState<JobFeedRow[]>([]);
  const [error, setError] = useState<QueryError>(null);
  const [fetching, setFetching] = useState(true);

  const load = useCallback(async () => {
    if (!user) return;
    setFetching(true);
    const { rows: data, error: err } = await fetchSavedJobs(user.id);
    setError(err);
    setRows(data);
    setFetching(false);
  }, [user]);

  useEffect(() => {
    if (!loading && user) void load();
    if (!loading && !user) setFetching(false);
  }, [loading, user, load]);

  async function unsave(id: string) {
    if (!user) return;
    const res = await toggleSaveJob(user.id, id);
    if (!res.error && !res.saved) setRows((prev) => prev.filter((j) => j.id !== id));
  }

  if (loading) {
    return (
      <AppShell wide>
        <div className="pageHead">
          <div className="skel" style={{ height: 32, width: 220 }} />
        </div>
        <div className="skel" style={{ height: 140 }} />
      </AppShell>
    );
  }

  if (!user) {
    return (
      <AppShell wide>
        <EmptyState icon={<IconBookmark />} title="সেভ করা পোস্ট দেখতে লগ ইন করুন">
          <Link href="/login" className="btn btnPrimary">
            লগ ইন
          </Link>
        </EmptyState>
      </AppShell>
    );
  }

  return (
    <AppShell wide>
      <div className="pageHead">
        <h1>সেভ করা পোস্ট</h1>
        <p>পরে দেখার জন্য রাখা কাজ এক জায়গায়।</p>
        <button className="btn btnGhost btnSm" onClick={() => void load()}>
          <IconRefresh width={15} height={15} /> রিফ্রেশ
        </button>
      </div>

      {error && <ErrorRetry message={error} onRetry={() => void load()} />}

      {!fetching && rows.length === 0 && !error && (
        <EmptyState icon={<IconBookmark />} title="কোনো পোস্ট সেভ করা নেই">
          কাজের কার্ডে “সেভ” চাপলে এখানে জমা হবে।
          <br />
          <Link href="/find-work" className="btn btnSoft" style={{ marginTop: 8 }}>
            কাজ খুঁজুন
          </Link>
        </EmptyState>
      )}

      {rows.map((j) => (
        <div key={j.id} style={{ position: "relative" }}>
          <JobPostCard job={j} />
          <button
            className="btn btnGhost btnSm"
            style={{ position: "absolute", top: 10, right: 12 }}
            onClick={() => void unsave(j.id)}
          >
            সেভ মুছুন
          </button>
        </div>
      ))}
    </AppShell>
  );
}
