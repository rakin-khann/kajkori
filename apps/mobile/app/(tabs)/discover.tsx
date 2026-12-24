import React from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Link } from "expo-router";
import { DEMO_PEOPLE, JOB_CATEGORIES } from "@kajkori/shared";
import Avatar from "../../components/Avatar";
import JobCard from "../../components/JobCard";
import { colors, radius } from "../../constants/theme";
import { IcFlame, IcGrid, IcSearch, IcVerified } from "../../components/icons";
import { DEMO_JOBS } from "@kajkori/shared";

export default function DiscoverScreen() {
  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <View style={s.header}>
        <Text style={s.h1}>খুঁজুন</Text>
      </View>
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <View style={s.searchBar}>
          <IcSearch size={18} color={colors.muted} />
          <TextInput
            style={s.searchInput}
            placeholder="কাজ, মানুষ বা স্কিল খুঁজুন…"
            placeholderTextColor={colors.muted}
          />
        </View>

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

        <View style={s.sectionRow}>
          <IcFlame size={17} color={colors.warning} />
          <Text style={s.section}>ট্রেন্ডিং কাজ</Text>
        </View>
        {DEMO_JOBS.slice(0, 2).map((j) => (
          <JobCard key={j.id} post={j} />
        ))}

        <Text style={s.section}>মানুষ</Text>
        {DEMO_PEOPLE.map((p) => (
          <View key={p.id} style={s.personRow}>
            <Avatar name={p.name} size={46} online={p.online} />
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                <Text style={s.personName}>{p.name}</Text>
                {p.verified && <IcVerified size={13} />}
              </View>
              <Text style={s.personHead} numberOfLines={1}>
                {p.headline} · {p.location}
              </Text>
            </View>
            <Pressable style={s.followBtn}>
              <Text style={s.followTxt}>ফলো</Text>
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
});
