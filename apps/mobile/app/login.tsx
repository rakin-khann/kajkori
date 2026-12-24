import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Pressable, Alert, KeyboardAvoidingView, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { validateLogin } from "@kajkori/shared";
import { BrandLockup } from "../components/Brand";
import { colors, radius } from "../constants/theme";
import { useAuth } from "../lib/auth";
import { IcCheck, IcPlus } from "../components/icons";

/**
 * Mobile sign-in / sign-up — real Supabase Auth. Never fakes a session;
 * honest errors via authErrorBn, and a signup mode with name/username.
 */
export default function LoginScreen() {
  const router = useRouter();
  const { signIn, signUp, backendReady, loading } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    const v = validateLogin({ email, password });
    if (v.email || v.password) {
      setError(v.email ?? v.password ?? "ফর্মটি দেখুন।");
      return;
    }
    if (mode === "signup") {
      if (fullName.trim().length < 2) {
        setError("পুরো নাম লিখুন (কমপক্ষে ২ অক্ষর)।");
        return;
      }
      if (!/^[a-z0-9_]{3,24}$/.test(username)) {
        setError("ইউজারনেম ৩–২৪টি ছোট হাতের ইংরেজি অক্ষর, সংখ্যা বা আন্ডারস্কোর হতে পারে।");
        return;
      }
    }
    setBusy(true);
    const err =
      mode === "signin" ? await signIn(email, password) : await signUp(email, password, fullName, username);
    setBusy(false);
    if (err) {
      setError(err);
      return;
    }
    if (mode === "signup") {
      Alert.alert(
        "সাইন আপ হয়েছে",
        "নিশ্চিতকরণ ইমেইল পাঠানো হয়েছে (থাকলে)। ইমেইল নিশ্চিত করে লগ ইন করুন।",
        [{ text: "ঠিক আছে", onPress: () => setMode("signin") }],
      );
      return;
    }
    router.back();
  }

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Text style={s.close}>✕</Text>
        </Pressable>
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={s.body}>
          <BrandLockup size={48} />
          <Text style={s.h1}>{mode === "signin" ? "লগ ইন করুন" : "নতুন অ্যাকাউন্ট"}</Text>
          <Text style={s.sub}>
            {mode === "signin"
              ? "আপনার KajKori অ্যাকাউন্টে ফিরে যান।"
              : "কাজকরিতে যোগ দিন — নিশ্চিতকরণ ইমেইল যাচাই লাগবে।"}
          </Text>

          {!backendReady && (
            <View style={s.backendWarn}>
              <Text style={s.backendWarnTxt}>
                ব্যাকএন্ড সংযুক্ত নয় (EXPO_PUBLIC_SUPABASE_URL / PUBLISHABLE_KEY সেট করুন) — এখন কোনো লগ ইন হবে না।
              </Text>
            </View>
          )}

          {mode === "signup" && (
            <>
              <Text style={s.label}>পুরো নাম</Text>
              <TextInput
                style={s.input}
                placeholder="যেমন: রাকিন হাসান"
                placeholderTextColor={colors.muted}
                value={fullName}
                onChangeText={setFullName}
                autoCapitalize="words"
              />
              <Text style={s.label}>ইউজারনেম</Text>
              <TextInput
                style={s.input}
                placeholder="যেমন: rakin_k"
                placeholderTextColor={colors.muted}
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </>
          )}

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

          {error && <Text style={s.err}>{error}</Text>}

          <Pressable style={[s.submit, (busy || loading) && { opacity: 0.6 }]} onPress={() => void submit()} disabled={busy || loading}>
            {mode === "signin" ? <IcCheck size={17} color="#fff" /> : <IcPlus size={17} color="#fff" />}
            <Text style={s.submitTxt}>
              {busy ? "অপেক্ষা করুন…" : mode === "signin" ? "লগ ইন" : "সাইন আপ"}
            </Text>
          </Pressable>

          <Pressable onPress={() => { setMode(mode === "signin" ? "signup" : "signin"); setError(null); }}>
            <Text style={s.switch}>
              {mode === "signin" ? "নতুন ব্যবহারকারী? সাইন আপ করুন →" : "← ইতিমধ্যে অ্যাকাউন্ট আছে? লগ ইন"}
            </Text>
          </Pressable>

          <Text style={s.note}>
            পাসওয়ার্ড সরাসরি Supabase Auth-এ যাচাই হয় — আমাদের কোনো আলাদা সার্ভারে সংরক্ষিত হয় না।
          </Text>
        </View>
      </KeyboardAvoidingView>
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
  backendWarn: {
    backgroundColor: colors.warningSoft,
    borderWidth: 1,
    borderColor: "#F4DFBC",
    borderRadius: radius.md,
    padding: 12,
    marginTop: 8,
  },
  backendWarnTxt: { fontSize: 12.5, color: "#8A5A12", lineHeight: 19 },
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
  err: { color: colors.danger, fontSize: 13, marginTop: 12 },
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
  switch: { color: colors.primary, fontWeight: "700", fontSize: 14, textAlign: "center", marginTop: 18 },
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
