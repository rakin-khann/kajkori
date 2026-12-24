import React from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import {
  JOB_STATUS_LABELS,
  formatBudgetRange,
  formatDateBn,
  relativeTimeBn,
  type JobFeedRow,
} from "@kajkori/shared";
import Avatar from "./Avatar";
import { colors, radius } from "../constants/theme";
import { IcBookmark, IcCalendar, IcHeart, IcLocation, IcSend, IcVerified } from "./icons";

/**
 * Social job post card — renders a real job_feed row (no invented reaction or
 * share counts). Contact action is wired by the parent (auth-gated).
 */
export default function JobCard({ post, onContact }: { post: JobFeedRow; onContact?: () => void }) {
  const budget = formatBudgetRange(post.budget_min, post.budget_max, post.budget_note);
  const author = post.author_name || "ব্যবহারকারী";
  return (
    <View style={s.card}>
      <View style={s.head}>
        <Avatar name={author} size={42} />
        <View style={{ flex: 1 }}>
          <View style={s.nameRow}>
            <Text style={s.name}>{author}</Text>
            {post.author_verified && <IcVerified size={14} />}
            {post.status !== "open" && (
              <View style={s.statusPill}>
                <Text style={s.statusPillTxt}>{JOB_STATUS_LABELS[post.status] ?? post.status}</Text>
              </View>
            )}
          </View>
          <Text style={s.sub}>
            {relativeTimeBn(post.created_at)}
            {post.author_location ? ` · ${post.author_location}` : ""}
          </Text>
        </View>
      </View>

      <Text style={s.title}>{post.title}</Text>
      <Text style={s.desc} numberOfLines={4}>
        {post.description}
      </Text>

      <View style={s.metaRow}>
        <View style={[s.pill, s.pillBudget]}>
          <Text style={[s.pillTxt, { color: colors.primaryDark }]}>{budget}</Text>
        </View>
        {post.location ? (
          <View style={s.pill}>
            <IcLocation size={13} color={colors.muted} />
            <Text style={s.pillTxt}>{post.location}</Text>
          </View>
        ) : (
          <View style={s.pill}>
            <Text style={s.pillTxt}>যেকোনো স্থান</Text>
          </View>
        )}
        {post.deadline && (
          <View style={s.pill}>
            <IcCalendar size={13} color={colors.muted} />
            <Text style={s.pillTxt}>{formatDateBn(post.deadline)}</Text>
          </View>
        )}
      </View>

      <View style={s.actions}>
        <View style={s.action}>
          <IcHeart size={18} color={colors.muted} />
          <Text style={s.actionTxt}>লাইক</Text>
        </View>
        <View style={s.action}>
          <IcBookmark size={18} color={colors.muted} />
          <Text style={s.actionTxt}>সেভ</Text>
        </View>
        <Pressable style={s.contact} onPress={onContact} disabled={!onContact}>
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
  nameRow: { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" },
  name: { fontSize: 14.5, fontWeight: "700", color: colors.ink },
  statusPill: {
    backgroundColor: colors.warningSoft,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  statusPillTxt: { fontSize: 10.5, fontWeight: "700", color: "#8A5A12" },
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
  actions: { flexDirection: "row", alignItems: "center", gap: 2, marginTop: 10, flexWrap: "wrap" },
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
