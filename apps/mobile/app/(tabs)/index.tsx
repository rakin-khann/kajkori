import React, { useCallback, useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Link, useRouter } from "expo-router";
import { useFocusEffect } from "expo-router";
import { JOB_CATEGORIES, toBnDigits, type JobFeedRow, type PersonCard } from "@kajkori/shared";
import { BrandLockup, KMark } from "../../components/Brand";
import Avatar from "../../components/Avatar";
import JobCard from "../../components/JobCard";
import AdSlot from "../../components/AdSlot";
import { colors, radius } from "../../constants/theme";
import { useAuth } from "../../lib/auth";
import { fetchFeed, fetchFollowingPeople, fetchPeople, unreadCounts } from "../../lib/api";
import { IcBell, IcBookmark, IcBriefcase, IcCamera, IcCheck, IcChevron, IcLocation } from "../../components/icons";

const TABS = ["সব পোস্ট", "কাজ", "মানুষ", "ফলোয়িং"] as const;

export default function HomeScreen() {
  const router = useRouter();
  const { user, profile, loading: authLoading } = useAuth();
  const [tab, setTab] = useState<(typeof TABS)[number]>("সব পোস্ট");
  const [jobs, setJobs] = useState<JobFeedRow[]>([]);
  const [people, setPeople] = useState<PersonCard[]>([]);
  const [following, setFollowing] = useState<PersonCard[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [badges, setBadges] = useState({ notifications: 0, messages: 0 });

  const load = useCallback(async () => {
    setRefreshing(true);
    const [f, p] = await Promise.all([fetchFeed(), fetchPeople(undefined, 6)]);
    setError(f.error ?? p.error);
    setJobs(f.rows);
    setPeople(p.rows);
    if (user) {
      const [fol, b] = await Promise.all([fetchFollowingPeople(user.id), unreadCounts(user.id)]);
      setFollowing(fol.rows);
      setBadges(b);
    } else {
      setFollowing([]);
      setBadges({ notifications: 0, messages: 0 });
    }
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

  const displayName = profile?.full_name || user?.email?.split("@")[0] || "ব্যবহারকারী";
  const shownJobs = tab === "কাজ" ? jobs.filter((j) => j.status === "open") : jobs;

  function contact(jobId: string) {
    if (!user) {
      router.push("/login");
      return;
    }
    router.push(`/contact/${jobId}`);
  }

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <View style={s.header}>
        <BrandLockup />
        <View style={s.headerActions}>
          <Pressable style={s.iconBtn} onPress={() => router.push("/notifications")} aria-label="নোটিফিকেশন">
            <IcBell size={21} color={colors.inkSoft} />
            {badges.notifications > 0 && (
              <View style={s.badge}>
                <Text style={s.badgeTxt}>{toBnDigits(badges.notifications)}</Text>
              </View>
            )}
          </Pressable>
          <Link href="/(tabs)/messages" aria-label="মেসেজ">
            <View style={s.iconBtn}>
              <Text style={{ fontSize: 17 }}>💬</Text>
              {badges.messages > 0 && (
                <View style={s.badge}>
                  <Text style={s.badgeTxt}>{toBnDigits(badges.messages)}</Text>
                </View>
              )}
            </View>
          </Link>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={s.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load()} />}
      >
        {/* Hero banner */}
        <View style={s.hero}>
          <View style={s.heroCopy}>
            <Text style={s.heroTitle}>
              আপনার কাজ,{"\n"}
              <Text style={s.heroEm}>আপনার মানুষের সাথে যুক্ত হোন</Text>
            </Text>
            <Text style={s.heroSub}>কাজ খুঁজুন, কাজ দিন — সব এক জায়গায়</Text>
            <Pressable style={s.heroCta} onPress={() => router.push("/(tabs)/create")}>
              <Text style={s.heroCtaTxt}>শুরু করুন →</Text>
            </Pressable>
          </View>
          <View style={s.heroArt}>
            <KMark size={84} tile={false} />
            <View style={{ gap: 7 }}>
              {["কাজ পোস্ট", "কাজ খোঁজুন", "সংযোগ হোন", "আয় করুন"].map((t) => (
                <View key={t} style={s.heroCheckRow}>
                  <IcCheck size={14} color="#35D39A" />
                  <Text style={s.heroCheckTxt}>{t}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* Composer */}
        <Pressable
          style={s.composer}
          onPress={() => router.push(user ? "/(tabs)/create" : "/login")}
        >
          <Avatar name={displayName} size={40} />
          <Text style={s.composerPrompt}>
            {user ? "কী দরকার? একটা পোস্ট লিখুন…" : "কাজ পোস্ট করতে লগ ইন করুন…"}
          </Text>
        </Pressable>
        <View style={s.composerActions}>
          <Pressable style={s.caBtn} onPress={() => router.push(user ? "/(tabs)/create" : "/login")}>
            <IcBriefcase size={17} color={colors.primary} />
            <Text style={s.caTxt}>কাজ পোস্ট</Text>
          </Pressable>
          <Pressable style={s.caBtn} onPress={() => router.push("/(tabs)/discover")}>
            <IcCamera size={17} color={colors.success} />
            <Text style={s.caTxt}>ছবি যোগ</Text>
          </Pressable>
          <Pressable style={s.caBtn} onPress={() => router.push("/(tabs)/discover")}>
            <IcLocation size={17} color={colors.indigo} />
            <Text style={s.caTxt}>লোকেশন</Text>
          </Pressable>
        </View>

        {/* Feed tabs */}
        <View style={s.tabs}>
          {TABS.map((t) => (
            <Pressable key={t} style={[s.tab, tab === t && s.tabActive]} onPress={() => setTab(t)}>
              <Text style={[s.tabTxt, tab === t && s.tabTxtActive]}>{t}</Text>
            </Pressable>
          ))}
        </View>

        {error && (
          <View style={s.empty}>
            <Text style={s.emptyTitle}>ডেটা আনা যায়নি</Text>
            <Text style={s.emptyTxt}>{error}</Text>
            <Pressable onPress={() => void load()} style={{ marginTop: 10 }}>
              <Text style={s.emptyLink}>আবার চেষ্টা করুন →</Text>
            </Pressable>
          </View>
        )}

        {!error && tab !== "মানুষ" && tab !== "ফলোয়িং" && shownJobs.length === 0 && (
          <View style={s.empty}>
            <Text style={s.emptyTitle}>এখনো কোনো কাজ যোগ হয়নি</Text>
            <Text style={s.emptyTxt}>প্রথম কাজটি আপনিই পোস্ট করতে পারেন।</Text>
            <Link href="/(tabs)/create" style={{ marginTop: 12 }}>
              <Text style={s.emptyLink}>কাজ পোস্ট করুন →</Text>
            </Link>
          </View>
        )}

        {!error && tab === "মানুষ" && people.length === 0 && (
          <View style={s.empty}>
            <Text style={s.emptyTitle}>কোনো মানুষ পাওয়া যায়নি</Text>
            <Text style={s.emptyTxt}>ডেটাবেসে এখনো কেউ যোগ দেয়নি।</Text>
          </View>
        )}

        {!error && tab === "ফলোয়িং" &&
          (!user ? (
            <View style={s.empty}>
              <Text style={s.emptyTitle}>ফলোয়িং দেখতে লগ ইন করুন</Text>
              <Pressable onPress={() => router.push("/login")} style={{ marginTop: 10 }}>
                <Text style={s.emptyLink}>লগ ইন →</Text>
              </Pressable>
            </View>
          ) : following.length === 0 ? (
            <View style={s.empty}>
              <Text style={s.emptyTitle}>আপনার ফলোয়িং এখনো খালি</Text>
              <Text style={s.emptyTxt}>মানুষ খুঁজে ফলো করলে তাদের কাজ এখানে দেখা যাবে।</Text>
              <Link href="/(tabs)/discover" style={{ marginTop: 12 }}>
                <Text style={s.emptyLink}>মানুষ খুঁজুন →</Text>
              </Link>
            </View>
          ) : null)}

        {(tab === "সব পোস্ট" || tab === "কাজ") &&
          shownJobs.map((j, i) => (
            <View key={j.id}>
              <JobCard post={j} onContact={() => contact(j.id)} />
              {i === 1 && (
                <View style={{ marginBottom: 12 }}>
                  <AdSlot variant="mobile_feed" />
                </View>
              )}
            </View>
          ))}

        {tab === "মানুষ" &&
          people.map((p) => (
            <View key={p.id} style={s.personCard}>
              <Avatar name={p.full_name || "ব্যবহারকারী"} size={46} />
              <View style={{ flex: 1 }}>
                <Text style={s.personName}>{p.full_name || "নাম নেই"}</Text>
                <Text style={s.personSub} numberOfLines={1}>
                  {p.location || p.bio || "প্রোফাইল"}
                </Text>
              </View>
              <Pressable style={s.followBtn} onPress={() => router.push("/(tabs)/discover")}>
                <Text style={s.followTxt}>দেখুন</Text>
              </Pressable>
            </View>
          ))}

        {tab === "ফলোয়িং" &&
          user &&
          following.map((p) => (
            <View key={p.id} style={s.personCard}>
              <Avatar name={p.full_name || "ব্যবহারকারী"} size={46} />
              <View style={{ flex: 1 }}>
                <Text style={s.personName}>{p.full_name || "নাম নেই"}</Text>
                <Text style={s.personSub} numberOfLines={1}>
                  {p.location || p.bio || "প্রোফাইল"}
                </Text>
              </View>
            </View>
          ))}

        {/* Recent people */}
        {tab !== "মানুষ" && people.length > 0 && (
          <View style={s.card}>
            <Text style={s.cardTitle}>সাম্প্রতিক যোগ দেওয়া মানুষ</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={{ flexDirection: "row", gap: 14 }}>
                {people.map((p) => (
                  <View key={p.id} style={{ alignItems: "center", width: 72 }}>
                    <Avatar name={p.full_name || "ব্যবহারকারী"} size={48} />
                    <Text style={s.personName} numberOfLines={1}>
                      {(p.full_name || "মানুষ").split(" ")[0]}
                    </Text>
                  </View>
                ))}
              </View>
            </ScrollView>
          </View>
        )}

        {/* Categories */}
        <View style={s.card}>
          <Text style={s.cardTitle}>জনপ্রিয় ক্যাটাগরি</Text>
          <View style={s.chipWrap}>
            {JOB_CATEGORIES.slice(0, 8).map((c) => (
              <Link key={c.slug} href="/(tabs)/discover" style={s.chip}>
                <Text style={s.chipTxt}>{c.nameBn}</Text>
              </Link>
            ))}
          </View>
        </View>

        <Text style={s.footer}>KajKori · কাজ হোক সহজে</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerActions: { flexDirection: "row", gap: 8 },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: -3,
    right: -3,
    backgroundColor: colors.danger,
    borderRadius: 9,
    minWidth: 18,
    height: 18,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#fff",
    paddingHorizontal: 3,
  },
  badgeTxt: { color: "#fff", fontSize: 10, fontWeight: "700" },
  content: { padding: 14, paddingBottom: 40 },
  hero: {
    backgroundColor: "#12245C",
    borderRadius: radius.xl,
    padding: 20,
    marginBottom: 14,
    overflow: "hidden",
    flexDirection: "row",
    gap: 12,
  },
  heroCopy: { flex: 1 },
  heroTitle: { color: "#fff", fontSize: 21, fontWeight: "700", lineHeight: 30 },
  heroEm: { color: "#8EA6FF" },
  heroSub: { color: "#B9C4E8", fontSize: 13, marginTop: 8 },
  heroCta: {
    backgroundColor: "#fff",
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: 18,
    alignSelf: "flex-start",
    marginTop: 14,
  },
  heroCtaTxt: { color: colors.ink, fontWeight: "700", fontSize: 13.5 },
  heroArt: { alignItems: "center", justifyContent: "center", gap: 10 },
  heroCheckRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  heroCheckTxt: { color: "#DBE3FF", fontSize: 12.5, fontWeight: "600" },
  composer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: 14,
  },
  composerPrompt: { color: colors.muted, fontSize: 14 },
  composerActions: {
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderTopWidth: 0,
    borderColor: colors.border,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    borderBottomLeftRadius: radius.lg,
    borderBottomRightRadius: radius.lg,
    paddingVertical: 10,
    marginBottom: 14,
  },
  caBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 6, paddingHorizontal: 8 },
  caTxt: { fontSize: 12.5, fontWeight: "600", color: colors.inkSoft },
  tabs: { flexDirection: "row", gap: 8, marginBottom: 12, flexWrap: "wrap" },
  tab: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 15,
  },
  tabActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  tabTxt: { fontSize: 13, fontWeight: "600", color: colors.inkSoft },
  tabTxtActive: { color: "#fff" },
  empty: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: 26,
    alignItems: "center",
    marginBottom: 12,
  },
  emptyTitle: { fontSize: 15.5, fontWeight: "700", color: colors.ink },
  emptyTxt: { fontSize: 13, color: colors.muted, textAlign: "center", marginTop: 6 },
  emptyLink: { color: colors.primary, fontWeight: "700", fontSize: 13.5 },
  card: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: 16,
    marginBottom: 12,
  },
  cardTitle: { fontSize: 15, fontWeight: "700", color: colors.ink, marginBottom: 12 },
  personCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 13,
    marginBottom: 10,
  },
  personName: { fontSize: 13.5, fontWeight: "700", color: colors.ink },
  personSub: { fontSize: 12, color: colors.muted, marginTop: 2 },
  followBtn: { backgroundColor: colors.primarySoft, borderRadius: 8, paddingVertical: 8, paddingHorizontal: 15 },
  followTxt: { color: colors.primary, fontWeight: "700", fontSize: 13 },
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    backgroundColor: colors.primarySoft,
    borderRadius: 999,
    paddingVertical: 7,
    paddingHorizontal: 13,
  },
  chipTxt: { fontSize: 12.5, fontWeight: "600", color: colors.primaryDark },
  footer: { textAlign: "center", color: colors.muted, fontSize: 11.5, marginBottom: 8 },
});
