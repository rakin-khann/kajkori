import React, { useCallback, useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { NOTIFICATION_TYPE_LABELS, relativeTimeBn, toBnDigits, type AppNotification } from "@kajkori/shared";
import { colors, radius } from "../constants/theme";
import { useAuth } from "../lib/auth";
import { fetchNotifications, markAllNotificationsRead } from "../lib/api";
import { IcBell, IcChevron } from "../components/icons";

/** Real notifications for the signed-in user; mark-all-read is a real update. */
export default function NotificationsScreen() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [rows, setRows] = useState<AppNotification[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!user) {
      setRows([]);
      return;
    }
    setRefreshing(true);
    const { rows: data, error: err } = await fetchNotifications(user.id);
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

  async function markAll() {
    if (!user) return;
    setBusy(true);
    const err = await markAllNotificationsRead(user.id);
    setBusy(false);
    if (err) {
      setError(err);
      return;
    }
    await load();
  }

  const unread = rows.filter((r) => !r.read_at).length;

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <View style={s.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <IcChevron size={22} color={colors.ink} style={{ transform: [{ rotate: "180deg" }] }} />
        </Pressable>
        <Text style={s.h1}>নোটিফিকেশন</Text>
        {unread > 0 && (
          <Pressable hitSlop={12} onPress={() => void markAll()} disabled={busy}>
            <Text style={s.markAll}>{busy ? "…" : "সব পড়া"}</Text>
          </Pressable>
        )}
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
            <Text style={s.noteTitle}>লগ ইন প্রয়োজন</Text>
            <Text style={s.noteTxt}>নোটিফিকেশন দেখতে লগ ইন করুন।</Text>
            <Pressable onPress={() => router.push("/login")}>
              <Text style={s.noteLink}>লগ ইন →</Text>
            </Pressable>
          </View>
        )}

        {user && !error && rows.length === 0 && (
          <View style={s.note}>
            <IcBell size={22} color={colors.primary} />
            <Text style={s.noteTitle}>কোনো নোটিফিকেশন নেই</Text>
            <Text style={s.noteTxt}>কাজের আপডেট, যাচাই ফলাফল ও মেসেজ এখানে জানানো হবে।</Text>
          </View>
        )}

        {rows.map((n) => (
          <View key={n.id} style={[s.item, !n.read_at && s.unread]}>
            <View style={s.icon}>
              <IcBell size={17} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.who}>{n.title}</Text>
              <Text style={s.txt}>
                {n.body ?? ""}
                {n.body ? " · " : ""}
                {NOTIFICATION_TYPE_LABELS[n.type] ?? n.type}
              </Text>
              <Text style={s.time}>{relativeTimeBn(n.created_at)}</Text>
            </View>
            {!n.read_at && <View style={s.dot} />}
          </View>
        ))}
        {rows.length > 0 && <Text style={s.count}>মোট {toBnDigits(rows.length)}টি আপডেট</Text>}
      </ScrollView>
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
  markAll: { color: colors.primary, fontWeight: "700", fontSize: 13.5 },
  content: { padding: 14, paddingBottom: 40 },
  note: {
    alignItems: "center",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: 24,
  },
  noteTitle: { fontSize: 15.5, fontWeight: "700", color: colors.ink, marginTop: 10 },
  noteTxt: { fontSize: 13, color: colors.muted, textAlign: "center", marginTop: 6, lineHeight: 20 },
  noteLink: { color: colors.primary, fontWeight: "700", fontSize: 13.5, marginTop: 12 },
  item: {
    flexDirection: "row",
    gap: 12,
    alignItems: "flex-start",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 14,
    marginBottom: 10,
  },
  unread: { backgroundColor: colors.primarySoft, borderColor: "#DAE2FF" },
  icon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.canvas,
    alignItems: "center",
    justifyContent: "center",
  },
  who: { fontSize: 14, fontWeight: "700", color: colors.ink },
  txt: { fontSize: 13.5, color: colors.inkSoft, marginTop: 2, lineHeight: 20 },
  time: { fontSize: 11.5, color: colors.muted, marginTop: 4 },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.primary, marginTop: 6 },
  count: { textAlign: "center", color: colors.muted, fontSize: 12, marginTop: 8 },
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
