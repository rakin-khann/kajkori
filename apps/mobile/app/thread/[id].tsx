import React, { useCallback, useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, ScrollView, TextInput, Pressable, KeyboardAvoidingView, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { relativeTimeBn, validateMessage, type Message } from "@kajkori/shared";
import Avatar from "../../components/Avatar";
import { colors, radius } from "../../constants/theme";
import { useAuth } from "../../lib/auth";
import { fetchMessages, markConversationRead, sendMessage } from "../../lib/api";
import { supabase } from "../../lib/supabase";
import { IcChevron, IcSend } from "../../components/icons";

/**
 * Conversation thread — real messages, send, mark-read, realtime updates.
 * Subscribes ONLY to this conversation (postgres_changes filtered by
 * conversation_id, RLS-authorized); falls back to polling when realtime is
 * unavailable. Channel is removed on unmount/id change; incoming messages
 * are de-duplicated by id.
 */
export default function ThreadScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const load = useCallback(async () => {
    const { rows, error: err } = await fetchMessages(id);
    if (err) setError(err);
    else {
      setError(null);
      setMessages(rows);
      if (user) void markConversationRead(id);
    }
  }, [id, user]);

  useEffect(() => {
    void load();
  }, [load]);

  // Realtime for this conversation only; cleanup on id change/unmount.
  useEffect(() => {
    const sb = supabase;
    if (!sb || !id) return;
    const channel = sb
      .channel(`thread:${id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${id}` },
        (payload) => {
          const incoming = payload.new as Message;
          setMessages((prev) => (prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]));
          if (user) void markConversationRead(id);
        },
      )
      .subscribe((status) => {
        setLive(status === "SUBSCRIBED");
      });
    return () => {
      setLive(false);
      void sb.removeChannel(channel);
    };
  }, [id, user]);

  // Fallback polling: fast when realtime is down, slow (read receipts) when live.
  useEffect(() => {
    const t = setInterval(() => void load(), live ? 30000 : 5000);
    return () => clearInterval(t);
  }, [load, live]);

  async function send() {
    if (!user) {
      router.push("/login");
      return;
    }
    const v = validateMessage({ body: text });
    if (v.body) {
      setError(v.body);
      return;
    }
    setBusy(true);
    const err = await sendMessage(id, user.id, text.trim());
    setBusy(false);
    if (err) {
      setError(err);
      return;
    }
    setText("");
    setError(null);
    await load();
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120);
  }

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <View style={s.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <IcChevron size={22} color={colors.ink} style={{ transform: [{ rotate: "180deg" }] }} />
        </Pressable>
        <Text style={s.h1}>কথোপকথন</Text>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={s.list}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
        >
          {error && (
            <View style={s.errorBox}>
              <Text style={s.errorTxt}>{error}</Text>
            </View>
          )}
          {messages.length === 0 && !error && (
            <Text style={s.empty}>এখনো কোনো বার্তা নেই — প্রথম বার্তাটি পাঠান।</Text>
          )}
          {messages.map((m) => {
            const mine = m.sender_id === user?.id;
            return (
              <View key={m.id} style={[s.bubbleRow, mine && s.bubbleRowMine]}>
                {!mine && <Avatar name="অন্য" size={28} />}
                <View style={[s.bubble, mine && s.bubbleMine]}>
                  <Text style={[s.bubbleTxt, mine && s.bubbleTxtMine]}>{m.body}</Text>
                  <Text style={[s.bubbleTime, mine && s.bubbleTimeMine]}>{relativeTimeBn(m.created_at)}</Text>
                </View>
              </View>
            );
          })}
        </ScrollView>

        <View style={s.inputBar}>
          <TextInput
            style={s.input}
            placeholder="বার্তা লিখুন…"
            placeholderTextColor={colors.muted}
            value={text}
            onChangeText={setText}
            multiline
          />
          <Pressable style={[s.send, busy && { opacity: 0.6 }]} onPress={() => void send()} disabled={busy}>
            <IcSend size={18} color="#fff" />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#fff",
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  h1: { flex: 1, fontSize: 19, fontWeight: "800", color: colors.ink },
  list: { padding: 14, paddingBottom: 20, gap: 10 },
  empty: { textAlign: "center", color: colors.muted, fontSize: 13, marginTop: 30 },
  bubbleRow: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  bubbleRowMine: { justifyContent: "flex-end" },
  bubble: {
    maxWidth: "78%",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  bubbleMine: { backgroundColor: colors.primary, borderColor: colors.primary },
  bubbleTxt: { fontSize: 14, color: colors.ink, lineHeight: 20 },
  bubbleTxtMine: { color: "#fff" },
  bubbleTime: { fontSize: 10, color: colors.muted, marginTop: 4, alignSelf: "flex-end" },
  bubbleTimeMine: { color: "#DBE3FF" },
  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    padding: 12,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  input: {
    flex: 1,
    backgroundColor: colors.canvas,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14.5,
    color: colors.ink,
    maxHeight: 110,
  },
  send: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  errorBox: {
    backgroundColor: "#FDECEC",
    borderWidth: 1,
    borderColor: "#F5C2C0",
    borderRadius: radius.md,
    padding: 10,
  },
  errorTxt: { color: colors.danger, fontSize: 12.5 },
});
