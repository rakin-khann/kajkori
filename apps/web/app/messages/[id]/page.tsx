"use client";

/** Conversation thread — grouped bubbles, mark-read, realtime updates, send form. */
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { relativeTimeBn, validateMessage, type ConversationSummary, type Message, type Profile } from "@kajkori/shared";
import { useAuth } from "../../../lib/auth";
import { getSupabase } from "../../../lib/supabase";
import {
  fetchConversations,
  fetchMessages,
  fetchProfile,
  markConversationRead,
  sendMessage,
} from "../../../lib/api";
import AppShell from "../../../components/app-shell";
import Avatar from "../../../components/avatar";
import ErrorRetry from "../../../components/error-retry";
import { IconChat, IconSend } from "../../../components/icons";

export default function ConversationPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { user } = useAuth();

  const [conv, setConv] = useState<ConversationSummary | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [peer, setPeer] = useState<Profile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState("");
  const [fieldErr, setFieldErr] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    if (!user) return;
    const [{ rows: convs }, { rows: msgs }] = await Promise.all([
      fetchConversations(user.id),
      fetchMessages(id),
    ]);
    const c = convs.find((x) => x.id === id);
    if (!c) {
      setError("কথোপকথনটি পাওয়া যায়নি বা আপনার অনুমতি নেই।");
      setLoading(false);
      return;
    }
    setConv(c);
    setError(null);
    setMessages(msgs);
    const { row } = await fetchProfile(c.other_user_id);
    setPeer(row);
    await markConversationRead(id);
    setLoading(false);
  }, [id, user]);

  useEffect(() => {
    void load();
  }, [load]);

  // Realtime: subscribe ONLY to this conversation (RLS-authorized channel).
  // De-duplicates by id; removes the channel on unmount/id/user change.
  const [live, setLive] = useState(false);
  useEffect(() => {
    const sb = getSupabase();
    if (!sb || !user || !id) return;
    const channel = sb
      .channel(`web-thread:${id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${id}` },
        (payload) => {
          const incoming = payload.new as Message;
          setMessages((prev) => (prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]));
          void markConversationRead(id);
        },
      )
      .subscribe((status) => setLive(status === "SUBSCRIBED"));
    return () => {
      setLive(false);
      void sb.removeChannel(channel);
    };
  }, [id, user]);

  // Fallback polling: 5s when realtime unavailable, 30s (read receipts) when live.
  useEffect(() => {
    if (!user) return;
    const t = setInterval(() => {
      void fetchMessages(id).then(({ rows }) => setMessages(rows));
    }, live ? 30000 : 5000);
    return () => clearInterval(t);
  }, [id, user, live]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  async function onSend(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    const v = validateMessage({ body: text });
    if (v.body) {
      setFieldErr(v.body);
      return;
    }
    setFieldErr(null);
    setSending(true);
    const { error: err } = await sendMessage(id, user.id, text.trim());
    setSending(false);
    if (err) {
      setFieldErr(err);
      return;
    }
    setText("");
    const { rows: fresh } = await fetchMessages(id);
    setMessages(fresh);
    await markConversationRead(id);
  }

  if (loading) {
    return (
      <AppShell wide>
        <div className="pageHead">
          <div className="skel" style={{ height: 32, width: 260 }} />
        </div>
        <div className="skel" style={{ height: 240 }} />
      </AppShell>
    );
  }

  if (error || !conv) {
    return (
      <AppShell wide>
        <ErrorRetry message={error ?? "কথোপকথন পাওয়া যায়নি।"} onRetry={() => void load()} />
        <Link href="/messages" className="btn btnSoft">
          সব মেসেজে ফিরুন
        </Link>
      </AppShell>
    );
  }

  return (
    <AppShell wide>
      <div className="threadHead card">
        <Link href="/messages" className="btn btnGhost btnSm">
          ← ফিরুন
        </Link>
        <Link href={`/profile/${conv.other_user_id}`}>
          <Avatar name={peer?.full_name || conv.other_name || "ব্যবহারকারী"} src={peer?.avatar_url ?? conv.other_avatar} size={42} />
        </Link>
        <div className="postWho">
          <b>
            <Link href={`/profile/${conv.other_user_id}`} style={{ color: "inherit" }}>
              {peer?.full_name || conv.other_name || "ব্যবহারকারী"}
            </Link>
          </b>
          <small>সরাসরি কথোপকথন</small>
        </div>
      </div>

      <div className="thread card" aria-live="polite">
        {messages.length === 0 && (
          <p className="formNote" style={{ textAlign: "center", padding: 24 }}>
            <IconChat width={18} height={18} /> এখনো কোনো বার্তা নেই — প্রথম বার্তাটি পাঠান।
          </p>
        )}
        {messages.map((m) => {
          const mine = m.sender_id === user?.id;
          return (
            <div key={m.id} className={`bubbleRow ${mine ? "mine" : ""}`}>
              {!mine && <Avatar name={peer?.full_name || "অন্য"} src={peer?.avatar_url} size={30} />}
              <div className="bubble">
                <p>{m.body}</p>
                <small>{relativeTimeBn(m.created_at)}</small>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <form className="threadForm card" onSubmit={onSend}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="বার্তা লিখুন…"
          aria-label="বার্তা"
          aria-invalid={Boolean(fieldErr)}
        />
        <button type="submit" className="btn btnPrimary" disabled={sending}>
          <IconSend width={16} height={16} /> {sending ? "…" : "পাঠান"}
        </button>
        {fieldErr && (
          <span className="fieldErr" style={{ width: "100%" }}>
            {fieldErr}
          </span>
        )}
      </form>
    </AppShell>
  );
}
