import React from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Avatar from "../../components/Avatar";
import { DEMO_PEOPLE, toBnDigits } from "@kajkori/shared";
import { colors, radius } from "../../constants/theme";
import { IcChevron, IcLogout, IcSettings, IcVerified } from "../../components/icons";

const me = DEMO_PEOPLE[0];

export default function ProfileScreen() {
  const router = useRouter();

  function needsAuth(what: string) {
    Alert.alert("লগ ইন প্রয়োজন", `${what} করতে অ্যাকাউন্ট দরকার। এখনো কোনো পরিবর্তন হয়নি।`, [
      { text: "পরে", style: "cancel" },
      { text: "লগ ইন", onPress: () => router.push("/login") },
    ]);
  }

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={s.cover} />
        <View style={s.body}>
          <View style={s.avatarWrap}>
            <Avatar name={me.name} size={96} />
          </View>
          <View style={s.nameRow}>
            <Text style={s.name}>{me.name}</Text>
            <IcVerified size={18} />
          </View>
          <Text style={s.handle}>@{me.username}</Text>
          <Text style={s.bio}>
            {me.headline}। ছোট ও মাঝারি ব্যবসার জন্য ওয়েবসাইট ও ইউআই ডিজাইন করি। সৎ ও সময়নিষ্ঠ কাজ।
          </Text>
          <Text style={s.meta}>📍 {me.location} · 🌐 {me.skills.join(" · ")}</Text>

          <View style={s.stats}>
            {[
              ["১৮", "সম্পন্ন কাজ"],
              ["৪.৯ ★", "রেটিং (২৩)"],
              ["৩১২", "ফলোয়ার"],
              ["৮৬", "ফলোয়িং"],
            ].map(([v, l]) => (
              <View key={l} style={s.stat}>
                <Text style={s.statV}>{v}</Text>
                <Text style={s.statL}>{l}</Text>
              </View>
            ))}
          </View>

          <View style={s.actions}>
            <Pressable style={s.primaryBtn} onPress={() => needsAuth("প্রোফাইল সম্পাদনা")}>
              <Text style={s.primaryTxt}>প্রোফাইল সম্পাদনা</Text>
            </Pressable>
            <Pressable style={s.ghostBtn} onPress={() => needsAuth("পোস্ট তৈরি")}>
              <Text style={s.ghostTxt}>নতুন পোস্ট</Text>
            </Pressable>
          </View>

          <View style={s.skillsCard}>
            <Text style={s.cardTitle}>দক্ষতা ও সেবা</Text>
            <View style={s.chipWrap}>
              {["UI/UX ডিজাইন", "React", "SEO", "ল্যান্ডিং পেজ", "ওয়ার্ডপ্রেস"].map((sk) => (
                <View key={sk} style={s.chip}>
                  <Text style={s.chipTxt}>{sk}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={s.menu}>
            {[
              { label: "সেভ করা পোস্ট", icon: "🔖", action: () => needsAuth("সেভ করা পোস্ট") },
              { label: "সেটিংস", icon: "⚙️", action: () => needsAuth("সেটিংস") },
              { label: "সাহায্য ও সাপোর্ট", icon: "❓", action: () => needsAuth("সাহায্য") },
            ].map((m) => (
              <Pressable key={m.label} style={s.menuRow} onPress={m.action}>
                <Text style={{ fontSize: 16 }}>{m.icon}</Text>
                <Text style={s.menuTxt}>{m.label}</Text>
                <IcChevron size={16} color={colors.muted} />
              </Pressable>
            ))}
            <Pressable style={s.menuRow} onPress={() => router.push("/login")}>
              <IcLogout size={19} color={colors.danger} />
              <Text style={[s.menuTxt, { color: colors.danger }]}>লগ ইন / আউট</Text>
              <IcChevron size={16} color={colors.muted} />
            </Pressable>
          </View>

          <Text style={s.foot}>
            প্রোফাইলটি ইন্টারফেস প্রিভিউ ({toBnDigits(18)}টি সম্পন্ন কাজ নমুনা)। সম্পাদনা ও রিভিউ Part 2-তে লাইভ হবে।
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  cover: {
    height: 130,
    backgroundColor: "#1B3A9E",
    borderBottomLeftRadius: radius.lg,
    borderBottomRightRadius: radius.lg,
  },
  body: { alignItems: "center", paddingHorizontal: 16, paddingBottom: 40 },
  avatarWrap: { marginTop: -48, borderWidth: 4, borderColor: "#fff", borderRadius: 52, backgroundColor: "#fff" },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 10 },
  name: { fontSize: 21, fontWeight: "800", color: colors.ink },
  handle: { fontSize: 13.5, color: colors.muted, marginTop: 2 },
  bio: { fontSize: 14, color: colors.inkSoft, textAlign: "center", marginTop: 10, lineHeight: 22 },
  meta: { fontSize: 12.5, color: colors.muted, marginTop: 8, textAlign: "center" },
  stats: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignSelf: "stretch",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingVertical: 14,
    marginTop: 16,
  },
  stat: { alignItems: "center" },
  statV: { fontSize: 17, fontWeight: "800", color: colors.ink, fontFamily: "System" },
  statL: { fontSize: 11.5, color: colors.muted, marginTop: 2 },
  actions: { flexDirection: "row", gap: 10, marginTop: 14, alignSelf: "stretch" },
  primaryBtn: { flex: 1, backgroundColor: colors.primary, borderRadius: 10, paddingVertical: 13, alignItems: "center" },
  primaryTxt: { color: "#fff", fontWeight: "700", fontSize: 14.5 },
  ghostBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: "center",
    backgroundColor: "#fff",
  },
  ghostTxt: { color: colors.inkSoft, fontWeight: "700", fontSize: 14.5 },
  skillsCard: {
    alignSelf: "stretch",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: 16,
    marginTop: 14,
  },
  cardTitle: { fontSize: 15, fontWeight: "700", color: colors.ink, marginBottom: 12 },
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { backgroundColor: colors.canvas, borderWidth: 1, borderColor: colors.border, borderRadius: 999, paddingVertical: 6, paddingHorizontal: 12 },
  chipTxt: { fontSize: 12.5, color: colors.inkSoft, fontWeight: "600" },
  menu: {
    alignSelf: "stretch",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: 6,
    marginTop: 14,
  },
  menuRow: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
  menuTxt: { flex: 1, fontSize: 14.5, color: colors.inkSoft, fontWeight: "500" },
  foot: { fontSize: 12, color: colors.muted, textAlign: "center", marginTop: 16, lineHeight: 18 },
});
