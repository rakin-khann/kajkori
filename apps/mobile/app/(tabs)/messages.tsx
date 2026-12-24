import React from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Link } from "expo-router";
import Avatar from "../../components/Avatar";
import { DEMO_PEOPLE } from "@kajkori/shared";
import { colors, radius } from "../../constants/theme";
import { IcChat } from "../../components/icons";

export default function MessagesScreen() {
  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <View style={s.header}>
        <Text style={s.h1}>মেসেজ</Text>
      </View>
      <View style={s.content}>
        {DEMO_PEOPLE.slice(0, 4).map((p, i) => (
          <Pressable key={p.id} style={[s.item, i === 0 && s.itemActive]}>
            <Avatar name={p.name} size={46} online={p.online} />
            <View style={{ flex: 1 }}>
              <Text style={s.name}>{p.name}</Text>
              <Text style={s.preview} numberOfLines={1}>
                {i === 0 ? "আসসালামু আলাইকুম, কাজটি কি হয়েছে?" : p.headline}
              </Text>
            </View>
            {i === 0 && <View style={s.unread} />}
          </Pressable>
        ))}

        <View style={s.note}>
          <IcChat size={22} color={colors.primary} />
          <Text style={s.noteTitle}>রিয়েলটাইম চ্যাট আসছে</Text>
          <Text style={s.noteTxt}>
            কন্টাক্ট রিকোয়েস্ট গ্রহণের পর কথোপকথন এখানে চালু হবে। Supabase Realtime দিয়ে Part 2-তে যুক্ত হবে।
          </Text>
          <Link href="/(tabs)/discover">
            <Text style={s.noteLink}>মানুষ খুঁজুন →</Text>
          </Link>
        </View>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  header: {
    backgroundColor: "#fff",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  h1: { fontSize: 21, fontWeight: "800", color: colors.ink },
  content: { padding: 14 },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 14,
    marginBottom: 10,
  },
  itemActive: { borderColor: "#C9D4FF", backgroundColor: colors.primarySoft },
  name: { fontSize: 14.5, fontWeight: "700", color: colors.ink },
  preview: { fontSize: 12.5, color: colors.muted, marginTop: 2 },
  unread: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },
  note: {
    alignItems: "center",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: 24,
    marginTop: 8,
  },
  noteTitle: { fontSize: 15.5, fontWeight: "700", color: colors.ink, marginTop: 10 },
  noteTxt: { fontSize: 13, color: colors.muted, textAlign: "center", marginTop: 6, lineHeight: 20 },
  noteLink: { color: colors.primary, fontWeight: "700", fontSize: 13.5, marginTop: 12 },
});
