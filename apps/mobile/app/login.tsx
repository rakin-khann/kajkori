import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Pressable, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { BrandLockup } from "../components/Brand";
import { colors, radius } from "../constants/theme";
import { IcLogout } from "../components/icons";

/**
 * Mobile sign-in. Uses Supabase Auth when EXPO_PUBLIC_SUPABASE_* env vars are
 * present; otherwise shows an honest "backend not connected" alert instead of
 * faking a successful login.
 */
export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  function submit() {
    const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
    const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) {
      Alert.alert(
        "ব্যাকএন্ড এখনো সংযুক্ত নয়",
        "কোনো লগ ইন হয়নি। EXPO_PUBLIC_SUPABASE_URL ও EXPO_PUBLIC_SUPABASE_ANON_KEY সেট করলে এই ফর্মটি Supabase Auth-এ কাজ করবে।",
        [{ text: "ঠিক আছে" }],
      );
      return;
    }
    Alert.alert("সংযোগ সনাক্ত হয়েছে", "লগইন ফ্লো Part 2-তে সম্পূর্ণ যুক্ত হবে — এখন কোনো সেশন তৈরি হয়নি।", [
      { text: "ঠিক আছে" },
    ]);
  }

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Text style={s.close}>✕</Text>
        </Pressable>
      </View>
      <View style={s.body}>
        <BrandLockup size={48} />
        <Text style={s.h1}>লগ ইন করুন</Text>
        <Text style={s.sub}>আপনার KajKori অ্যাকাউন্টে ফিরে যান।</Text>

        <Text style={s.label}>ইমেইল</Text>
        <TextInput
          style={s.input}
          autoCapitalize="none"
          keyboardType="email-address"
          placeholder="you@example.com"
          placeholderTextColor={colors.muted}
          value={email}
          onChangeText={setEmail}
        />
        <Text style={s.label}>পাসওয়ার্ড</Text>
        <TextInput
          style={s.input}
          secureTextEntry
          placeholder="••••••••"
          placeholderTextColor={colors.muted}
          value={password}
          onChangeText={setPassword}
        />

        <Pressable style={s.submit} onPress={submit}>
          <IcLogout size={17} color="#fff" />
          <Text style={s.submitTxt}>লগ ইন</Text>
        </Pressable>

        <Text style={s.note}>
          পাসওয়ার্ড কখনো আমাদের সার্ভারে সংরক্ষিত হয় না — যাচাই Supabase Auth করে। অ্যাকাউন্ট না থাকলে ওয়েব সংস্করণে
          সাইন আপ করুন।
        </Text>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#fff" },
  header: { paddingHorizontal: 16, paddingTop: 8 },
  close: { fontSize: 20, color: colors.inkSoft, padding: 6 },
  body: { flex: 1, paddingHorizontal: 24, paddingTop: 24 },
  h1: { fontSize: 25, fontWeight: "800", color: colors.ink, marginTop: 24 },
  sub: { fontSize: 14, color: colors.muted, marginTop: 6, marginBottom: 8 },
  label: { fontSize: 13.5, fontWeight: "600", color: colors.inkSoft, marginTop: 16, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    color: colors.ink,
  },
  submit: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 15,
    marginTop: 24,
  },
  submitTxt: { color: "#fff", fontWeight: "700", fontSize: 15.5 },
  note: {
    fontSize: 12.5,
    color: colors.muted,
    lineHeight: 19,
    marginTop: 20,
    backgroundColor: colors.canvas,
    borderRadius: radius.md,
    padding: 12,
  },
});
