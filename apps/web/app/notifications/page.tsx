"use client";

/** Notifications — real rows from the notifications table, mark-read + click-through. */
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { notificationRoute, relativeTimeBn, toBnDigits, type AppNotification } from "@kajkori/shared";
import { useAuth } from "../../lib/auth";
import { fetchNotifications, markAllNotificationsRead, markNotificationRead, type QueryError } from "../../lib/api";
import AppShell from "../../components/app-shell";
import EmptyState from "../../components/empty-state";
import ErrorRetry from "../../components/error-retry";
import { IconBell, IconRefresh } from "../../components/icons";

export default function NotificationsPage() {
  const { user, loading } = useAuth();
  const [rows, setRows] = useState<AppNotification[]>([]);
  const [error, setError] = useState<QueryError>(null);
  const [fetching, setFetching] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    setFetching(true);
    const { rows: data, error: err } = await fetchNotifications(user.id);
    setError(err);
    setRows(data);
    setFetching(false);
  }, [user]);

  useEffect(() => {
    if (!loading && user) void load();
    if (!loading && !user) setFetching(false);
  }, [loading, user, load]);

  async function open(n: AppNotification) {
    if (!n.read_at) {
      await markNotificationRead(n.id);
      setRows((prev) => prev.map((x) => (x.id === n.id ? { ...x, read_at: new Date().toISOString() } : x)));
    }
    const href = notificationRoute(n);
    if (href) window.location.href = href;
  }

  async function readAll() {
    if (!user) return;
    setBusy(true);
    await markAllNotificationsRead(user.id);
    setBusy(false);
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
        <EmptyState icon={<IconBell />} title="নোটিফিকেশন দেখতে লগ ইন করুন">
          <Link href="/login" className="btn btnPrimary">
            লগ ইন
          </Link>
        </EmptyState>
      </AppShell>
    );
  }

  const unread = rows.filter((r) => !r.read_at).length;

  return (
    <AppShell wide>
      <div className="pageHead">
        <h1>নোটিফিকেশন</h1>
        <p>
          {unread > 0 ? `${toBnDigits(unread)}টি নতুন আপডেট` : "সব আপডেট দেখা হয়েছে"}।
        </p>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn btnSoft btnSm" onClick={() => void load()}>
            <IconRefresh width={15} height={15} /> রিফ্রেশ
          </button>
          {unread > 0 && (
            <button className="btn btnGhost btnSm" onClick={() => void readAll()} disabled={busy}>
              {busy ? "…" : "সব পড়া হয়েছে চিহ্নিত"}
            </button>
          )}
        </div>
      </div>

      {error && <ErrorRetry message={error} onRetry={() => void load()} />}

      {!fetching && rows.length === 0 && !error && (
        <EmptyState icon={<IconBell />} title="কোনো নোটিফিকেশন নেই">
          কাজের আপডেট, যাচাই ফলাফল ও মেসেজ এখানে জানানো হবে।
        </EmptyState>
      )}

      <div className="notifList">
        {rows.map((n) => (
          <button key={n.id} className={`notifRow card ${n.read_at ? "" : "unread"}`} onClick={() => void open(n)}>
            <span className="notifDot" aria-hidden={!n.read_at} />
            <span className="notifBody">
              <b>{n.title}</b>
              <small>{n.body ?? ""}</small>
              <small className="notifTime">{relativeTimeBn(n.created_at)}</small>
            </span>
          </button>
        ))}
      </div>
    </AppShell>
  );
}
