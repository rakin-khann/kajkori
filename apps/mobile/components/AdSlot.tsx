import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable, Linking } from "react-native";
import { colors, radius } from "../constants/theme";
import { fetchLiveAds, trackAdClick, trackAdImpression } from "../lib/api";

/**
 * Reserved mobile ad placement (Placement D) — renders a real active
 * sponsored_ad when one exists; otherwise renders nothing (honest empty,
 * organic posts are never confused with sponsored content).
 */
export default function AdSlot({ variant = "mobile_feed" }: { variant?: "mobile_feed" | "feed" | "right_sidebar" | "sidebar_banner" }) {
  const [ads, setAds] = useState<{ id: string; title: string; body: string | null; target_url: string }[]>([]);

  useEffect(() => {
    let alive = true;
    fetchLiveAds(variant).then(({ rows }) => {
      if (alive) setAds(rows);
    });
    return () => {
      alive = false;
    };
  }, [variant]);

  useEffect(() => {
    for (const ad of ads) void trackAdImpression(ad.id);
  }, [ads]);

  if (ads.length === 0) return null;

  return (
    <View accessibilityLabel="স্পন্সরড বিজ্ঞাপন">
      {ads.map((ad) => (
        <Pressable
          key={ad.id}
          style={s.wrap}
          onPress={() => {
            void trackAdClick(ad.id);
            void Linking.openURL(ad.target_url).catch(() => undefined);
          }}
        >
          <Text style={s.tag}>স্পন্সরড</Text>
          <Text style={s.title}>{ad.title}</Text>
          {ad.body ? (
            <Text style={s.hint} numberOfLines={2}>
              {ad.body}
            </Text>
          ) : null}
          <Text style={s.cta}>খুলুন →</Text>
        </Pressable>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: {
    borderWidth: 1,
    borderColor: "#F4DFBC",
    borderStyle: "dashed",
    borderRadius: radius.md,
    backgroundColor: colors.warningSoft,
    padding: 14,
    marginBottom: 12,
  },
  tag: { fontSize: 11, fontWeight: "700", color: "#8A5A12" },
  title: { fontSize: 14.5, fontWeight: "700", color: colors.ink, marginTop: 4 },
  hint: { fontSize: 12.5, color: colors.inkSoft, marginTop: 3, lineHeight: 18 },
  cta: { fontSize: 12, fontWeight: "700", color: colors.primary, marginTop: 6 },
});
