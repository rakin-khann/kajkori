import React from "react";
import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Avatar from "../components/Avatar";
import { DEMO_PEOPLE, relativeTimeBn } from "@kajkori/shared";
import { colors, radius } from "../constants/theme";
import { IcBell, IcChevron, IcSend, IcVerified } from "../components/icons";

const NOTIFS = [
  { id: 1, who: 0, text: "“ওয়েবসাইট ডিজাইন করতে হবে” পোস্টে একজন আগ্রহ দেখিয়েছেন।", time: "2026-12-24T06:45:00Z", unread: true, kind: "contact" as const },
  { id: 2, who: 1, text: "নুসরাত জাহান আপনার প্রোফাইল ফলো করেছেন।", time: "2026-12-24T05:20:00Z", unread: true, kind: "follow" as const },
  { id: 3, who: 2, text: "ভিডিও এডিট কাজটি নিয়ে নতুন একটি মন্তব্য এসেছে।", time: "2026-12-23T18:10:00Z", unread: true, kind: "comment" as const },
  { id: 4, who: 3, text: "আপনার সেভ করা কাজের সময়সীমা আজ শেষ হচ্ছে।", time: "2026-12-23T09:00:00Z", unread: false, kind: "system" as const },
  { id: 5, who: 4, text: "মাহিন রহমান আপনার কন্টাক্ট রিকোয়েস্ট গ্রহণ করেছেন।", time: "2026-12-22T15:30:00Z", unread: false, kind: "contact" as const },
];

export default function NotificationsScreen() {
  const router = useRouter();
  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <View style={s.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <IcChevron size={22} color={colors.ink} style={{ transform: [{ rotate: "180deg" }] }} />
        </Pressable>
        <Text style={s.h1}>নোটিফিকেশন</Text>
        <Pressable hitSlop={12}>
          <Text style={s.markAll}>সব পড়া</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={s.content}>
        <Text style={s.note}>নমুনা নোটিফিকেশন — প্রকৃত নোটিফিকেশন Supabase সংযোগের পর আসবে।</Text>
        {NOTIFS.map((n) => {
          const p = DEMO_PEOPLE[n.who];
          return (
            <View key={n.id} style={[s.item, n.unread && s.unread]}>
              <View style={s.icon}>
                {n.kind === "contact" ? <IcSend size={17} color={colors.primary} /> : n.kind === "follow" ? <IcVerified size={17} /> : <IcBell size={17} color={colors.primary} />}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.who}>{p.name}</Text>
                <Text style={s.txt}>{n.text}</Text>
                <Text style={s.time}>{relativeTimeBn(n.time)}</Text>
              </View>
              <Avatar name={p.name} size={36} />
            </View>
          );
        })}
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
    fontSize: 12.5,
    color: "#8A5A12",
    backgroundColor: colors.warningSoft,
    borderRadius: radius.md,
    padding: 10,
    marginBottom: 12,
  },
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
});
