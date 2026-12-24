"use client";

/** Conversations list — real threads, unread badges, last-message preview. */
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { relativeTimeBn, toBnDigits, type ConversationSummary } from "@kajkori/shared";
import { useAuth } from "../../lib/auth";
import { getSupabase } from "../../lib/supabase";
import { fetchConversations, type QueryError } from "../../lib/api";
import AppShell from "../../components/app-shell";
import Avatar from "../../components/avatar";
import EmptyState from "../../components/empty-state";
import ErrorRetry from "../../components/error-retry";
import { IconChat, IconRefresh } from "../../components/icons";

export default function MessagesPage() {
  const { user, loading } = useAuth();
  const [rows, setRows] = useState<ConversationSummary[]>([]);
  const [error, setError] = useState<QueryError>(null);
  const [fetching, setFetching] = useState(true);

  const load = useCallback(async () => {
    if (!user) return;
    setFetching(true);
    const { rows: data, error: err } = await fetchConversations(user.id);
    setError(err);
    setRows(data);
    setFetching(false);
  }, [user]);

  useEffect(() => {
    if (!loading && user) void load();
    if (!loading && !user) setFetching(false);
  }, [loading, user, load]);

  // Realtime: new messages visible to this user (RLS-scoped) → debounced
  // list reload. Channel removed on unmount/user change; falls back to the
  // focus/pull refresh above when realtime is unavailable.
  useEffect(() => {
    const sb = getSupabase();
    if (!sb || !user) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const channel = sb
      .channel(`web-messages:${user.id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, () => {
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => void load(), 600);
      })
      .subscribe();
    return () => {
      if (timer) clearTimeout(timer);
      void sb.removeChannel(channel);
    };
  }, [user, load]);

  if (loading) {
    return (
      <AppShell wide>
        <div className="pageHead">
          <div className="skel" style={{ height: 32, width: 200 }} />
        </div>
        <div className="skel" style={{ height: 120 }} />
      </AppShell>
    );
  }

  if (!user) {
    return (
      <AppShell wide>
        <EmptyState icon={<IconChat />} title="কথোপকথন দেখতে লগ ইন করুন">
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
        <h1>মেসেজ</h1>
        <p>কাজ নিয়ে সরাসরি কথোপকথন — সব মেসেজ সংরক্ষিত ও গোপনীয়।</p>
        <button className="btn btnGhost btnSm" onClick={() => void load()}>
          <IconRefresh width={15} height={15} /> রিফ্রেশ
        </button>
      </div>

      {error && <ErrorRetry message={error} onRetry={() => void load()} />}

      {!fetching && rows.length === 0 && !error && (
        <EmptyState icon={<IconChat />} title="এখনো কোনো কথোপকথন নেই">
          কোনো কাজে “কাজটি করতে চাই” চাপলে বা অনুরোধ গ্রহণ করলে এখানে কথোপকথন খুলবে।
          <br />
          <Link href="/find-work" className="btn btnSoft" style={{ marginTop: 8 }}>
            কাজ খুঁজুন
          </Link>
        </EmptyState>
      )}

      <div className="msgList">
        {rows.map((c) => (
          <Link key={c.id} href={`/messages/${c.id}`} className="msgRow card">
            <Avatar name={c.other_name || "ব্যবহারকারী"} src={c.other_avatar} size={48} />
            <div className="msgRowBody">
              <b>{c.other_name || "ব্যবহারকারী"}</b>
              <small>{c.last_message_body || "কোনো বার্তা নেই — শুরু করুন।"}</small>
            </div>
            <div className="msgRowMeta">
              {c.unread_count > 0 && <span className="iconBadge">{toBnDigits(c.unread_count)}</span>}
              {c.last_message_at && <small>{relativeTimeBn(c.last_message_at)}</small>}
            </div>
          </Link>
        ))}
      </div>
    </AppShell>
  );
}
