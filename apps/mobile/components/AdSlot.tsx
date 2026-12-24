import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { colors, radius } from "../constants/theme";

/**
 * Reserved mobile ad placement (Placement D). Inert placeholder — no ads are
 * served; organic posts must never be confused with sponsored content.
 */
export default function AdSlot({
  variant = "mobile_feed",
  label = "স্পন্সরড",
}: {
  variant?: "mobile_feed" | "feed" | "right_sidebar" | "sidebar_banner";
  label?: string;
}) {
  return (
    <View style={s.wrap} accessibilityLabel="বিজ্ঞাপনের সংরক্ষিত স্থান">
      <Text style={s.tag}>{label}</Text>
      <Text style={s.hint}>বিজ্ঞাপনের জায়গা সংরক্ষিত</Text>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: {
    minHeight: 92,
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: "dashed",
    borderRadius: radius.md,
    backgroundColor: "#FAFBFE",
    alignItems: "center",
    justifyContent: "center",
    padding: 14,
    marginBottom: 12,
  },
  tag: { fontSize: 11.5, fontWeight: "600", color: colors.inkSoft },
  hint: { fontSize: 11.5, color: colors.muted, marginTop: 3 },
});
