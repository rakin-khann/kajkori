import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { DEMO_JOBS, type DemoJobPost, relativeTimeBn } from "@kajkori/shared";
import Avatar from "./Avatar";
import { colors, radius } from "../constants/theme";
import { IcBookmark, IcCalendar, IcComment, IcHeart, IcLocation, IcSend, IcShare, IcVerified } from "./icons";
import { Pressable } from "react-native";

/** Social job post card — mobile twin of the web feed card. */
export default function JobCard({ post, onContact }: { post: DemoJobPost; onContact?: () => void }) {
  return (
    <View style={s.card}>
      <View style={s.head}>
        <Avatar name={post.author.name} size={42} />
        <View style={{ flex: 1 }}>
          <View style={s.nameRow}>
            <Text style={s.name}>{post.author.name}</Text>
            {post.author.verified && <IcVerified size={14} />}
          </View>
          <Text style={s.sub}>
            {relativeTimeBn(post.createdAt)} · {post.author.location}
          </Text>
        </View>
      </View>

      <Text style={s.title}>{post.title}</Text>
      <Text style={s.desc} numberOfLines={4}>
        {post.description}
      </Text>

      <View style={s.metaRow}>
        <View style={[s.pill, s.pillBudget]}>
          <Text style={[s.pillTxt, { color: colors.primaryDark }]}>{post.budgetLabel}</Text>
        </View>
        <View style={s.pill}>
          <IcLocation size={13} color={colors.muted} />
          <Text style={s.pillTxt}>{post.location}</Text>
        </View>
        <View style={s.pill}>
          <IcCalendar size={13} color={colors.muted} />
          <Text style={s.pillTxt}>{post.deadlineLabel}</Text>
        </View>
      </View>

      <View style={s.statsRow}>
        <Text style={s.stats}>👍 ❤️ {post.reactions}</Text>
        <Text style={s.stats}>
          {post.comments} মন্তব্য · {post.shares} শেয়ার
        </Text>
      </View>

      <View style={s.actions}>
        <View style={s.action}>
          <IcHeart size={18} color={colors.muted} />
          <Text style={s.actionTxt}>লাইক</Text>
        </View>
        <View style={s.action}>
          <IcComment size={18} color={colors.muted} />
          <Text style={s.actionTxt}>মন্তব্য</Text>
        </View>
        <View style={s.action}>
          <IcBookmark size={18} color={colors.muted} />
          <Text style={s.actionTxt}>সেভ</Text>
        </View>
        <View style={s.action}>
          <IcShare size={18} color={colors.muted} />
          <Text style={s.actionTxt}>শেয়ার</Text>
        </View>
        <Pressable style={s.contact} onPress={onContact}>
          <IcSend size={15} color="#fff" />
          <Text style={s.contactTxt}>কাজটি করতে চাই</Text>
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: 16,
    marginBottom: 12,
  },
  head: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 12 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  name: { fontSize: 14.5, fontWeight: "700", color: colors.ink },
  sub: { fontSize: 12, color: colors.muted },
  title: { fontSize: 16.5, fontWeight: "700", color: colors.ink, marginBottom: 6 },
  desc: { fontSize: 14, color: colors.inkSoft, lineHeight: 22 },
  metaRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.canvas,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  pillBudget: { backgroundColor: colors.primarySoft, borderColor: "#dae2ff" },
  pillTxt: { fontSize: 12, fontWeight: "600", color: colors.inkSoft },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  stats: { fontSize: 12, color: colors.muted },
  actions: { flexDirection: "row", alignItems: "center", gap: 2, marginTop: 6, flexWrap: "wrap" },
  action: { flexDirection: "row", alignItems: "center", gap: 5, paddingVertical: 8, paddingHorizontal: 7 },
  actionTxt: { fontSize: 12.5, fontWeight: "600", color: colors.muted },
  contact: {
    marginLeft: "auto",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.primary,
    borderRadius: 999,
    paddingVertical: 9,
    paddingHorizontal: 14,
  },
  contactTxt: { color: "#fff", fontSize: 12.5, fontWeight: "700" },
});
