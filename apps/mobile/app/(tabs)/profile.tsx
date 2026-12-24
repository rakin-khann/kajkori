import React, { useCallback, useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import Avatar from "../../components/Avatar";
import { VERIFICATION_STATUS_LABELS, formatDateBn, toBnDigits, type VerificationStatus } from "@kajkori/shared";
import { colors, radius } from "../../constants/theme";
import { useAuth } from "../../lib/auth";
import { fetchMySkills } from "../../lib/api";
import { IcChevron, IcLogout, IcSettings, IcVerified } from "../../components/icons";

/** Own profile — real stats, skills, verification status, logout. */
export default function ProfileScreen() {
  const router = useRouter();
  const { user, profile, loading, signOut, refreshProfile, backendReady } = useAuth();
  const [skills, setSkills] = useState<{ id: string; skill: string }[]>([]);

  const load = useCallback(async () => {
    if (!user) return;
    await refreshProfile();
    setSkills(await fetchMySkills(user.id));
  }, [user, refreshProfile]);

  useFocusEffect(
    useCallback(() => {
      if (!loading && user) void load();
    }, [loading, user, load]),
  );

  useEffect(() => {
    if (!loading && user) void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, user]);

  function needsAuth(what: string) {
    Alert.alert("লগ ইন প্রয়োজন", `${what} করতে অ্যাকাউন্ট দরকার।`, [
      { text: "পরে", style: "cancel" },
      { text: "লগ ইন", onPress: () => router.push("/login") },
    ]);
  }

  if (loading) {
    return (
      <SafeAreaView style={s.safe} edges={["top"]}>
        <View style={s.cover} />
        <View style={s.body}>
          <Text style={s.foot}>লোড হচ্ছে…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={s.safe} edges={["top"]}>
        <ScrollView showsVerticalScrollIndicator={false}>
          <View style={s.cover} />
          <View style={s.body}>
            <View style={s.avatarWrap}>
              <Avatar name="অতিথি" size={96} />
            </View>
            <Text style={s.name}>অতিথি ব্যবহারকারী</Text>
            <Text style={s.bio}>প্রোফাইল দেখতে বা কাজ পোস্ট করতে লগ ইন করুন।</Text>
            <View style={s.actions}>
              <Pressable style={s.primaryBtn} onPress={() => router.push("/login")}>
                <Text style={s.primaryTxt}>লগ ইন</Text>
              </Pressable>
              <Pressable style={s.ghostBtn} onPress={() => router.push("/login")}>
                <Text style={s.ghostTxt}>সাইন আপ</Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const name = profile?.full_name || user.email?.split("@")[0] || "ব্যবহারকারী";
  const vStatus = (profile?.verification_status ?? "unsubmitted") as VerificationStatus;

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={s.cover} />
        <View style={s.body}>
          <View style={s.avatarWrap}>
            <Avatar name={name} size={96} />
          </View>
          <View style={s.nameRow}>
            <Text style={s.name}>{name}</Text>
            {profile?.is_verified && <IcVerified size={18} />}
          </View>
          <Text style={s.handle}>{profile?.username ? `@${profile.username}` : user.email}</Text>
          <Text style={s.bio}>{profile?.bio || "এখনো জীবনবৃত্ত লেখা হয়নি। ওয়েব সংস্করণে সম্পাদনা করুন।"}</Text>
          <Text style={s.meta}>
            📍 {profile?.location || "অবস্থান নেই"} · যাচাই: {VERIFICATION_STATUS_LABELS[vStatus] ?? vStatus}
          </Text>

          <View style={s.stats}>
            {[
              [toBnDigits(profile?.completed_jobs ?? 0), "সম্পন্ন কাজ"],
              [profile && profile.rating > 0 ? `${profile.rating.toFixed(1)} ★` : "—", "গড় রেটিং"],
              [toBnDigits(skills.length), "স্কিল"],
              [toBnDigits(profile?.review_count ?? 0), "রিভিউ"],
            ].map(([v, l]) => (
              <View key={l} style={s.stat}>
                <Text style={s.statV}>{v}</Text>
                <Text style={s.statL}>{l}</Text>
              </View>
            ))}
          </View>

          <View style={s.actions}>
            <Pressable style={s.primaryBtn} onPress={() => needsAuth("প্রোফাইল সম্পাদনা")}>
              <Text style={s.primaryTxt}>প্রোফাইল সম্পাদনা (ওয়েব)</Text>
            </Pressable>
            <Pressable style={s.ghostBtn} onPress={() => router.push("/(tabs)/create")}>
              <Text style={s.ghostTxt}>নতুন পোস্ট</Text>
            </Pressable>
          </View>

          <View style={s.skillsCard}>
            <Text style={s.cardTitle}>দক্ষতা ও সেবা</Text>
            <View style={s.chipWrap}>
              {skills.length === 0 && <Text style={s.foot}>এখনো কোনো স্কিল যোগ করা হয়নি (ওয়েব থেকে যোগ করুন)।</Text>}
              {skills.map((sk) => (
                <View key={sk.id} style={s.chip}>
                  <Text style={s.chipTxt}>{sk.skill}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={s.menu}>
            {[
              { label: "নোটিফিকেশন", icon: "🔔", action: () => router.push("/notifications") },
              { label: "সাহায্য ও সাপোর্ট (ওয়েব)", icon: "❓", action: () => needsAuth("সাহায্য") },
            ].map((m) => (
              <Pressable key={m.label} style={s.menuRow} onPress={m.action}>
                <Text style={{ fontSize: 16 }}>{m.icon}</Text>
                <Text style={s.menuTxt}>{m.label}</Text>
                <IcChevron size={16} color={colors.muted} />
              </Pressable>
            ))}
            <Pressable
              style={s.menuRow}
              onPress={() => {
                if (!user) {
                  router.push("/login");
                  return;
                }
                Alert.alert("লগ আউট", "আপনি কি লগ আউট করতে চান?", [
                  { text: "বাতিল", style: "cancel" },
                  {
                    text: "লগ আউট",
                    style: "destructive",
                    onPress: () => {
                      void signOut();
                    },
                  },
                ]);
              }}
            >
              <IcLogout size={19} color={colors.danger} />
              <Text style={[s.menuTxt, { color: colors.danger }]}>{user ? "লগ আউট" : "লগ ইন"}</Text>
              <IcChevron size={16} color={colors.muted} />
            </Pressable>
          </View>

          {!backendReady && <Text style={s.foot}>ব্যাকএন্ড সংযুক্ত নয় — ডেটা দেখা যাচ্ছে না।</Text>}
          <Text style={s.foot}>KajKori · কাজ হোক সহজে</Text>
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
