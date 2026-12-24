import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useFocusEffect } from "expo-router";
import { formatDateBn, relativeTimeBn } from "@kajkori/shared";
import Avatar from "../components/Avatar";
import { colors, radius } from "../constants/theme";
import { useAuth } from "../lib/auth";
import { fetchIncomingRequests, respondContactRequest, type IncomingRequest } from "../lib/api";
import { IcChevron } from "../components/icons";

const STATUS_LABEL: Record<string, string> = {
  pending: "অপেক্ষমাণ",
  accepted: "গৃহীত",
  rejected: "প্রত্যাখ্যাত",
  cancelled: "বাতিল",
};

/**
 * Incoming contact requests (jobs I published) — accept/reject through the
 * existing respond_contact_request RPC (server-guarded, idempotent). Accepting
 * opens the correct conversation (existing 1:1 reused, never duplicated).
 */
export default function RequestsScreen() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [rows, setRows] = useState<IncomingRequest[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) {
      setRows([]);
      return;
    }
    const { rows: data, error: err } = await fetchIncomingRequests(user.id);
    setRows(data);
    setError(err);
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      if (!authLoading && user) void load();
    }, [authLoading, user, load]),
  );

  async function respond(req: IncomingRequest, accept: boolean) {
    if (!user) {
      router.push("/login");
      return;
    }
    setBusyId(req.id);
    const { result, error: err } = await respondContactRequest(req.id, accept);
    setBusyId(null);
    if (err) {
      Alert.alert("সিদ্ধান্ত নেওয়া যায়নি", err);
      return;
    }
    await load();
    if (accept && result?.conversation_id) {
      router.push(`/thread/${result.conversation_id}`);
      return;
    }
    Alert.alert(
      accept ? "গ্রহণ করা হয়েছে" : "প্রত্যাখ্যান করা হয়েছে",
      accept ? "কথোপকথন মেসেজ তালিকায় খোলা হয়েছে।" : "আবেদনকারীকে জানানো হয়েছে।",
      [{ text: "ঠিক আছে" }],
    );
  }

  if (!authLoading && !user) {
    return (
      <SafeAreaView style={s.safe} edges={["top"]}>
        <Header router={router} />
        <View style={s.body}>
          <Text style={s.note}>আগমনীয় অনুরোধ দেখতে লগ ইন প্রয়োজন।</Text>
          <Pressable style={s.primaryBtn} onPress={() => router.push("/login")}>
            <Text style={s.primaryTxt}>লগ ইন</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const pending = rows.filter((r) => r.status === "pending");
  const done = rows.filter((r) => r.status !== "pending");

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <Header router={router} />
      <ScrollView contentContainerStyle={s.body}>
        {error && (
          <View style={s.errBox}>
            <Text style={s.errTxt}>{error}</Text>
          </View>
        )}

        {!error && rows.length === 0 && (
          <View style={s.empty}>
            <Text style={s.emptyTitle}>কোনো অনুরোধ নেই</Text>
            <Text style={s.emptyTxt}>আপনার পোস্ট করা কাজে কেউ “কাজটি করতে চাই” চাপলে এখানে দেখা যাবে।</Text>
          </View>
        )}

        {pending.length > 0 && <Text style={s.section}>অপেক্ষমাণ অনুরোধ</Text>}
        {pending.map((r) => (
          <View key={r.id} style={s.card}>
            <View style={s.who}>
              <Avatar name={r.requester_name || "ব্যবহারকারী"} size={42} />
              <View style={{ flex: 1 }}>
                <Text style={s.name}>{r.requester_name || "ব্যবহারকারী"}</Text>
                <Text style={s.job}>{r.job_title}</Text>
                <Text style={s.time}>{relativeTimeBn(r.created_at)}</Text>
              </View>
            </View>
            {!!r.message && <Text style={s.msg}>“{r.message}”</Text>}
            <View style={s.actions}>
              <Pressable
                style={[s.rejectBtn, busyId === r.id && { opacity: 0.6 }]}
                onPress={() => void respond(r, false)}
                disabled={busyId === r.id}
              >
                <Text style={s.rejectTxt}>প্রত্যাখ্যান</Text>
              </Pressable>
              <Pressable
                style={[s.acceptBtn, busyId === r.id && { opacity: 0.6 }]}
                onPress={() => void respond(r, true)}
                disabled={busyId === r.id}
              >
                <Text style={s.acceptTxt}>{busyId === r.id ? "চলছে…" : "গ্রহণ করুন"}</Text>
              </Pressable>
            </View>
          </View>
        ))}

        {done.length > 0 && <Text style={s.section}>সিদ্ধান্ত নেওয়া</Text>}
        {done.map((r) => (
          <View key={r.id} style={[s.card, s.cardMuted]}>
            <View style={s.who}>
              <Avatar name={r.requester_name || "ব্যবহারকারী"} size={36} />
              <View style={{ flex: 1 }}>
                <Text style={s.name}>{r.requester_name || "ব্যবহারকারী"}</Text>
                <Text style={s.job}>{r.job_title}</Text>
                <Text style={s.time}>{formatDateBn(r.created_at)}</Text>
              </View>
              <Text style={[s.status, r.status === "accepted" ? s.statusOk : s.statusNo]}>
                {STATUS_LABEL[r.status] ?? r.status}
              </Text>
            </View>
            {r.status === "accepted" && r.conversation_id && (
              <Pressable style={s.linkBtn} onPress={() => router.push(`/thread/${r.conversation_id}`)}>
                <Text style={s.linkTxt}>কথোপকথন খুলুন →</Text>
              </Pressable>
            )}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

function Header({ router }: { router: ReturnType<typeof useRouter> }) {
  return (
    <View style={s.header}>
      <Pressable onPress={() => router.back()} hitSlop={12}>
        <IcChevron size={22} color={colors.ink} style={{ transform: [{ rotate: "180deg" }] }} />
      </Pressable>
      <Text style={s.h1}>আগমনীয় অনুরোধ</Text>
    </View>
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
  body: { padding: 16, paddingBottom: 48 },
  note: { fontSize: 14, color: colors.inkSoft, textAlign: "center", marginVertical: 20, lineHeight: 22 },
  section: { fontSize: 13, fontWeight: "700", color: colors.muted, marginTop: 16, marginBottom: 8 },
  errBox: {
    backgroundColor: "#FDECEC",
    borderWidth: 1,
    borderColor: "#F5C2C0",
    borderRadius: radius.md,
    padding: 10,
    marginBottom: 10,
  },
  errTxt: { color: colors.danger, fontSize: 13 },
  empty: {
    alignItems: "center",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: 24,
    marginTop: 8,
  },
  emptyTitle: { fontSize: 15.5, fontWeight: "700", color: colors.ink },
  emptyTxt: { fontSize: 13, color: colors.muted, textAlign: "center", marginTop: 6, lineHeight: 20 },
  card: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: 14,
    marginBottom: 10,
  },
  cardMuted: { backgroundColor: "#FAFBFF" },
  who: { flexDirection: "row", alignItems: "center", gap: 10 },
  name: { fontSize: 14.5, fontWeight: "700", color: colors.ink },
  job: { fontSize: 13, color: colors.inkSoft, marginTop: 1 },
  time: { fontSize: 11.5, color: colors.muted, marginTop: 2 },
  msg: { fontSize: 13.5, color: colors.inkSoft, lineHeight: 21, marginTop: 10 },
  actions: { flexDirection: "row", gap: 10, marginTop: 12 },
  rejectBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: "center",
    backgroundColor: "#fff",
  },
  rejectTxt: { color: colors.inkSoft, fontWeight: "700", fontSize: 14 },
  acceptBtn: {
    flex: 1.4,
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: "center",
  },
  acceptTxt: { color: "#fff", fontWeight: "700", fontSize: 14 },
  status: { fontSize: 12, fontWeight: "700" },
  statusOk: { color: "#18794E" },
  statusNo: { color: colors.danger },
  linkBtn: { marginTop: 10, alignSelf: "flex-start" },
  linkTxt: { color: colors.primary, fontWeight: "700", fontSize: 13.5 },
  primaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: "center",
    marginTop: 8,
  },
  primaryTxt: { color: "#fff", fontWeight: "700", fontSize: 15.5 },
});
