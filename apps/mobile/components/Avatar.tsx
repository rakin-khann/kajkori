import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { colorForKey, colorInkFor, initialsOf } from "@kajkori/shared";
import { colors } from "../constants/theme";

export default function Avatar({
  name,
  size = 44,
  online,
}: {
  name: string;
  size?: number;
  online?: boolean;
}) {
  return (
    <View
      style={[
        styles.wrap,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: colorForKey(name) },
      ]}
    >
      <Text style={[styles.txt, { color: colorInkFor(name), fontSize: Math.max(11, size * 0.34) }]}>
        {initialsOf(name)}
      </Text>
      {online && <View style={styles.online} />}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", justifyContent: "center" },
  txt: { fontWeight: "700" },
  online: {
    position: "absolute",
    right: 0,
    bottom: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.success,
    borderWidth: 2,
    borderColor: "#fff",
  },
});
