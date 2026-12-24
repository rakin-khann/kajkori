import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Pressable, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { LIMITS, validateContactMessage } from "@kajkori/shared";
import { colors, radius } from "../../constants/theme";
import { useAuth } from "../../lib/auth";
import { insertContactRequest } from "../../lib/api";
import { IcChevron, IcSend } from "../../components/icons";

/**
 * Contact request composer — real insert into contact_requests (status
 * pending). Honest duplicate handling; message validated by shared rules.
 */
export default function ContactScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function send() {
    if (!user) {
      router.push("/login");
      return;
    }
    const v = validateContactMessage({ message });
    if (v.message) {
      setError(v.message);
      return;
    }
    setBusy(true);
    const res = await insertContactRequest(id, user.id, message);
    setBusy(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    Alert.alert(
      "অনুরোধ পাঠানো হয়েছে",
      res.already
        ? "আপনি ইতিমধ্যে এই কাজে অনুরোধ পাঠিয়েছেন — কাজের মালিক সাড়া দিলে কথোপকথন খুলবে।"
        : "কাজের মালিক গ্রহণ করলে মেসেজে কথোপকথন খুলবে।",
      [{ text: "ঠিক আছে", onPress: () => router.back() }],
    );
  }

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <View style={s.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <IcChevron size={22} color={colors.ink} style={{ transform: [{ rotate: "180deg" }] }} />
        </Pressable>
        <Text style={s.h1}>কাজটি করতে চাই</Text>
      </View>
      <View style={s.body}>
        <Text style={s.sub}>
          কাজের মালিককে একটি বার্তা পাঠান। গ্রহণ করলে মেসেজে কথোপকথন খুলবে। কোনো পোস্ট বা মেসেজ ছাড়া কিছুই ঘটবে না।
        </Text>

        <Text style={s.label}>আপনার বার্তা (কমপক্ষে {LIMITS.contactMsgMin} অক্ষর)</Text>
        <TextInput
          style={[s.input, error && s.inputErr]}
          placeholder="কেন আপনি এই কাজটি করতে চান, আপনার অভিজ্ঞতা ইত্যাদি লিখুন…"
          placeholderTextColor={colors.muted}
          value={message}
          onChangeText={(v) => {
            setMessage(v);
            setError(null);
          }}
          multiline
          maxLength={LIMITS.contactMsgMax}
        />
        {error && <Text style={s.err}>{error}</Text>}

        <Pressable style={[s.submit, busy && { opacity: 0.6 }]} onPress={() => void send()} disabled={busy}>
          <IcSend size={17} color="#fff" />
          <Text style={s.submitTxt}>{busy ? "পাঠানো হচ্ছে…" : "অনুরোধ পাঠান"}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#fff" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  h1: { flex: 1, fontSize: 19, fontWeight: "800", color: colors.ink },
  body: { padding: 18 },
  sub: { fontSize: 13.5, color: colors.muted, lineHeight: 21, marginBottom: 8 },
  label: { fontSize: 13.5, fontWeight: "600", color: colors.inkSoft, marginTop: 14, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 10,
    padding: 14,
    fontSize: 15,
    color: colors.ink,
    minHeight: 140,
    textAlignVertical: "top",
  },
  inputErr: { borderColor: colors.danger },
  err: { color: colors.danger, fontSize: 12.5, marginTop: 6 },
  submit: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 15,
    marginTop: 22,
  },
  submitTxt: { color: "#fff", fontWeight: "700", fontSize: 15.5 },
});
