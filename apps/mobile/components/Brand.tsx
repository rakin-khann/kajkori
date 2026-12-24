import React from "react";
import Svg, { Rect, Path, G } from "react-native-svg";
import { Text, View, StyleSheet } from "react-native";
import { colors } from "../constants/theme";

/**
 * KajKori lettermark for React Native — same geometric K with check-stroke
 * leg as the web logo (single source: packages/shared brand geometry).
 */
export function KMark({ size = 40, tile = true }: { size?: number; tile?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      {tile && <Rect x={0} y={0} width={64} height={64} rx={15} fill={colors.primary} />}
      <G color="#FFFFFF">
        <Rect x={8.5} y={8.5} width={10.5} height={47} rx={5.25} fill="currentColor" />
        <Path d="M24.5 33.5 L45 9.5" stroke="currentColor" strokeWidth={10.5} strokeLinecap="round" fill="none" />
        <Path
          d="M24.5 33.5 L37.5 48.5 L56.5 24.5"
          stroke="currentColor"
          strokeWidth={10.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </G>
    </Svg>
  );
}

export function BrandLockup({ size = 38 }: { size?: number }) {
  return (
    <View style={s.lockup}>
      <KMark size={size} />
      <View>
        <Text style={s.name}>
          Kaj<Text style={{ color: colors.primary }}>Kori</Text>
        </Text>
        <Text style={s.tagline}>কাজ হোক সহজে</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  lockup: { flexDirection: "row", alignItems: "center", gap: 10 },
  name: { fontSize: 20, fontWeight: "800", color: colors.ink, letterSpacing: -0.5 },
  tagline: { fontSize: 10.5, color: colors.muted, marginTop: 1 },
});
