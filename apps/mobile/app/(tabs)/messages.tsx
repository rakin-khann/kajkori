import React, { useCallback, useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable, ScrollView, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Link, useRouter } from "expo-router";
import { useFocusEffect } from "expo-router";
import { relativeTimeBn, toBnDigits, type ConversationSummary } from "@kajkori/shared";
import Avatar from "../../components/Avatar";
import { colors, radius } from "../../constants/theme";
import { useAuth } from "../../lib/auth";
import { fetchConversations } from "../../lib/api";
import { supabase } from "../../lib/supabase";
import { IcChat } from "../../components/icons";

/**
 * Conversations list — real threads with unread dots.
 * Realtime: subscribes to new messages visible to this user (RLS-scoped);
 * on event reloads the list (debounced). Unsubscribes on unmount / user
 * change. Falls back to focus/pull-to-refresh when realtime is unavailable.
 */
export default function MessagesScreen() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [rows, setRows] = useState<ConversationSummary[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!user) {
      setRows([]);
      setError(null);
      return;
    }
    setRefreshing(true);
    const { rows: data, error: err } = await fetchConversations(user.id);
    setError(err);
    setRows(data);
    setRefreshing(false);
  }, [user]);

  useEffect(() => {
    if (!authLoading) void load();
  }, [authLoading, load]);

  useFocusEffect(
    useCallback(() => {
      if (!authLoading && user) void load();
    }, [authLoading, user, load]),
  );

  useEffect(() => {
    const sb = supabase;
    if (!sb || !user) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const channel = sb
      .channel(`messages-list:${user.id}`)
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

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <View style={s.header}>
        <Text style={s.h1}>মেসেজ</Text>
      </View>
      <ScrollView
        contentContainerStyle={s.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load()} />}
      >
        {error && (
          <View style={s.errorBox}>
            <Text style={s.errorTxt}>{error}</Text>
          </View>
        )}

        {!authLoading && !user && (
          <View style={s.note}>
            <IcChat size={22} color={colors.primary} />
            <Text style={s.noteTitle}>লগ ইন প্রয়োজন</Text>
            <Text style={s.noteTxt}>কথোপকথন দেখতে আপনার অ্যাকাউন্টে লগ ইন করুন।</Text>
            <Link href="/login">
              <Text style={s.noteLink}>লগ ইন →</Text>
            </Link>
          </View>
        )}

        {user && !error && rows.length === 0 && (
          <View style={s.note}>
            <IcChat size={22} color={colors.primary} />
            <Text style={s.noteTitle}>এখনো কোনো কথোপকথন নেই</Text>
            <Text style={s.noteTxt}>
              কোনো কাজে “কাজটি করতে চাই” চাপলে বা অনুরোধ গ্রহণ করলে এখানে কথোপকথন খুলবে।
            </Text>
            <Link href="/(tabs)/discover">
              <Text style={s.noteLink}>কাজ খুঁজুন →</Text>
            </Link>
          </View>
        )}

        {rows.map((c) => (
          <Pressable key={c.id} style={s.item} onPress={() => router.push(`/thread/${c.id}`)}>
            <Avatar name={c.other_name || "ব্যবহারকারী"} size={46} />
            <View style={{ flex: 1 }}>
              <Text style={s.name}>{c.other_name || "ব্যবহারকারী"}</Text>
              <Text style={s.preview} numberOfLines={1}>
                {c.last_message_body || "নতুন কথোপকথন — শুরু করুন"}
              </Text>
            </View>
            <View style={{ alignItems: "flex-end", gap: 6 }}>
              {c.last_message_at && <Text style={s.time}>{relativeTimeBn(c.last_message_at)}</Text>}
              {c.unread_count > 0 && (
                <View style={s.unread}>
                  <Text style={s.unreadTxt}>{toBnDigits(c.unread_count)}</Text>
                </View>
              )}
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  header: {
    backgroundColor: "#fff",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  h1: { fontSize: 21, fontWeight: "800", color: colors.ink },
  content: { padding: 14, paddingBottom: 40 },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 14,
    marginBottom: 10,
  },
  name: { fontSize: 14.5, fontWeight: "700", color: colors.ink },
  preview: { fontSize: 12.5, color: colors.muted, marginTop: 2 },
  time: { fontSize: 11, color: colors.muted },
  unread: {
    backgroundColor: colors.primary,
    borderRadius: 9,
    minWidth: 18,
    height: 18,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  unreadTxt: { color: "#fff", fontSize: 10, fontWeight: "700" },
  note: {
    alignItems: "center",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: 24,
    marginTop: 8,
  },
  noteTitle: { fontSize: 15.5, fontWeight: "700", color: colors.ink, marginTop: 10 },
  noteTxt: { fontSize: 13, color: colors.muted, textAlign: "center", marginTop: 6, lineHeight: 20 },
  noteLink: { color: colors.primary, fontWeight: "700", fontSize: 13.5, marginTop: 12 },
  errorBox: {
    backgroundColor: "#FDECEC",
    borderWidth: 1,
    borderColor: "#F5C2C0",
    borderRadius: radius.md,
    padding: 12,
    marginBottom: 12,
  },
  errorTxt: { color: colors.danger, fontSize: 13 },
});
