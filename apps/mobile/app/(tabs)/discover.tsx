import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Link, useRouter } from "expo-router";
import { JOB_CATEGORIES, type JobFeedRow, type PersonCard } from "@kajkori/shared";
import Avatar from "../../components/Avatar";
import JobCard from "../../components/JobCard";
import { colors, radius } from "../../constants/theme";
import { useAuth } from "../../lib/auth";
import { fetchFeed, fetchPeople, toggleFollow, fetchFollowState } from "../../lib/api";
import { IcFlame, IcGrid, IcSearch, IcVerified } from "../../components/icons";

/** Discover — real search over jobs and people (300ms debounce). */
export default function DiscoverScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const [jobs, setJobs] = useState<JobFeedRow[]>([]);
  const [people, setPeople] = useState<PersonCard[]>([]);
  const [followingIds, setFollowingIds] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q), 300);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    Promise.all([fetchFeed(debounced || undefined, 10), fetchPeople(debounced || undefined, 10)]).then(([f, p]) => {
      if (!alive) return;
      setError(f.error ?? p.error);
      setJobs(f.rows);
      setPeople(p.rows);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [debounced]);

  useEffect(() => {
    if (!user) {
      setFollowingIds(new Set());
      return;
    }
    let alive = true;
    Promise.all(people.map((p) => fetchFollowState(user.id, p.id))).then((flags) => {
      if (!alive) return;
      const set = new Set<string>();
      people.forEach((p, i) => flags[i] && set.add(p.id));
      setFollowingIds(set);
    });
    return () => {
      alive = false;
    };
  }, [people, user]);

  async function follow(id: string) {
    if (!user) {
      router.push("/login");
      return;
    }
    const res = await toggleFollow(user.id, id);
    if (res.error) {
      setError(res.error);
      return;
    }
    setFollowingIds((prev) => {
      const next = new Set(prev);
      if (res.following) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <View style={s.header}>
        <Text style={s.h1}>খুঁজুন</Text>
      </View>
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={s.searchBar}>
          <IcSearch size={18} color={colors.muted} />
          <TextInput
            style={s.searchInput}
            placeholder="কাজ বা মানুষ খুঁজুন…"
            placeholderTextColor={colors.muted}
            value={q}
            onChangeText={setQ}
            autoCapitalize="none"
          />
          {q.length > 0 && (
            <Pressable onPress={() => setQ("")} hitSlop={10}>
              <Text style={{ color: colors.muted, fontSize: 16 }}>✕</Text>
            </Pressable>
          )}
        </View>

        {error && (
          <View style={s.errorBox}>
            <Text style={s.errorTxt}>{error}</Text>
          </View>
        )}

        {!debounced && (
          <>
            <Text style={s.section}>ক্যাটাগরি</Text>
            <View style={s.catGrid}>
              {JOB_CATEGORIES.map((c) => (
                <View key={c.slug} style={s.catTile}>
                  <View style={s.catIcon}>
                    <IcGrid size={17} color={colors.primary} />
                  </View>
                  <Text style={s.catName}>{c.nameBn}</Text>
                  <Text style={s.catEn}>{c.nameEn}</Text>
                </View>
              ))}
            </View>
          </>
        )}

        <View style={s.sectionRow}>
          <IcFlame size={17} color={colors.warning} />
          <Text style={s.section}>কাজ {debounced ? `“${debounced}”` : ""}</Text>
        </View>
        {loading && <Text style={s.loading}>খোঁজা হচ্ছে…</Text>}
        {!loading && jobs.length === 0 && <Text style={s.loading}>কোনো কাজ পাওয়া যায়নি।</Text>}
        {jobs.map((j) => (
          <JobCard
            key={j.id}
            post={j}
            onContact={() => router.push(user ? `/contact/${j.id}` : "/login")}
          />
        ))}

        <Text style={s.section}>মানুষ</Text>
        {!loading && people.length === 0 && <Text style={s.loading}>কোনো মানুষ পাওয়া যায়নি।</Text>}
        {people.map((p) => (
          <View key={p.id} style={s.personRow}>
            <Avatar name={p.full_name || "ব্যবহারকারী"} size={46} />
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                <Text style={s.personName}>{p.full_name || "নাম নেই"}</Text>
                {p.is_verified && <IcVerified size={13} />}
              </View>
              <Text style={s.personHead} numberOfLines={1}>
                {[p.username ? `@${p.username}` : "", p.location].filter(Boolean).join(" · ") || "প্রোফাইল"}
              </Text>
            </View>
            <Pressable style={s.followBtn} onPress={() => void follow(p.id)}>
              <Text style={s.followTxt}>{followingIds.has(p.id) ? "✓ ফলোয়িং" : "ফলো"}</Text>
            </Pressable>
          </View>
        ))}

        <Link href="/(tabs)/create">
          <Text style={s.createLink}>+ নিজের কাজ পোস্ট করুন</Text>
        </Link>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  header: { backgroundColor: "#fff", paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.border },
  h1: { fontSize: 21, fontWeight: "800", color: colors.ink },
  content: { padding: 14, paddingBottom: 40 },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 11,
    marginBottom: 16,
  },
  searchInput: { flex: 1, fontSize: 14, color: colors.ink, padding: 0 },
  section: { fontSize: 16, fontWeight: "700", color: colors.ink, marginBottom: 10, marginTop: 6 },
  sectionRow: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 10 },
  catGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 8 },
  catTile: {
    width: "47.5%",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 14,
  },
  catIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  catName: { fontSize: 14, fontWeight: "700", color: colors.ink },
  catEn: { fontSize: 11.5, color: colors.muted, marginTop: 1 },
  personRow: {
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
  personName: { fontSize: 14.5, fontWeight: "700", color: colors.ink },
  personHead: { fontSize: 12.5, color: colors.muted, marginTop: 2 },
  followBtn: { backgroundColor: colors.primarySoft, borderRadius: 8, paddingVertical: 8, paddingHorizontal: 15 },
  followTxt: { color: colors.primary, fontWeight: "700", fontSize: 13 },
  createLink: { color: colors.primary, fontWeight: "700", fontSize: 14, textAlign: "center", marginTop: 14 },
  loading: { fontSize: 13, color: colors.muted, marginBottom: 10 },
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
