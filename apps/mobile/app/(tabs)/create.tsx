import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, TextInput, Pressable, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import {
  JOB_CATEGORIES,
  JOB_TYPE_LABELS,
  hasErrors,
  validateJobPost,
  type JobPostInput,
  type JobType,
  type FieldErrors,
} from "@kajkori/shared";
import { colors, radius } from "../../constants/theme";
import { IcCamera, IcSend } from "../../components/icons";

type Errs = FieldErrors<"title" | "description" | "budget" | "deadline" | "location">;

export default function CreateScreen() {
  const router = useRouter();
  const [form, setForm] = useState<JobPostInput>({
    title: "",
    description: "",
    categorySlug: "",
    budgetMin: null,
    budgetMax: null,
    budgetNote: "",
    location: "",
    deadline: "",
    jobType: "one_time",
    isRemote: false,
  });
  const [errors, setErrors] = useState<Errs>({});

  function set<K extends keyof JobPostInput>(key: K, value: JobPostInput[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function submit() {
    const errs = validateJobPost(form);
    setErrors(errs);
    if (hasErrors(errs)) return;
    Alert.alert(
      "অ্যাকাউন্ট দরকার",
      "পোস্ট করতে লগ ইন প্রয়োজন। এখনো কোনো পোস্ট তৈরি হয়নি — সৎভাবে জানাচ্ছি।",
      [
        { text: "পরে", style: "cancel" },
        { text: "লগ ইন", onPress: () => router.push("/login") },
      ],
    );
  }

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <View style={s.header}>
        <Text style={s.h1}>কাজের পোস্ট</Text>
      </View>
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <Text style={s.label}>কাজের শিরোনাম *</Text>
        <TextInput
          style={[s.input, errors.title && s.inputErr]}
          placeholder="যেমন: একটি ছোট ডেলিভারি করতে হবে"
          placeholderTextColor={colors.muted}
          value={form.title}
          onChangeText={(v) => set("title", v)}
          maxLength={160}
        />
        {errors.title && <Text style={s.err}>{errors.title}</Text>}

        <Text style={s.label}>বিস্তারিত বিবরণ *</Text>
        <TextInput
          style={[s.input, s.textarea, errors.description && s.inputErr]}
          placeholder="কোথা থেকে কোথায়, কী করতে হবে, কোন সময়ে…"
          placeholderTextColor={colors.muted}
          value={form.description}
          onChangeText={(v) => set("description", v)}
          multiline
          maxLength={5000}
        />
        {errors.description && <Text style={s.err}>{errors.description}</Text>}

        <View style={s.row}>
          <View style={{ flex: 1 }}>
            <Text style={s.label}>সর্বনিম্ন বাজেট (৳)</Text>
            <TextInput
              style={s.input}
              placeholder="৫০"
              placeholderTextColor={colors.muted}
              keyboardType="number-pad"
              value={form.budgetMin?.toString() ?? ""}
              onChangeText={(v) => set("budgetMin", v === "" ? null : Number(v))}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.label}>সর্বোচ্চ বাজেট (৳)</Text>
            <TextInput
              style={s.input}
              placeholder="৫০০"
              placeholderTextColor={colors.muted}
              keyboardType="number-pad"
              value={form.budgetMax?.toString() ?? ""}
              onChangeText={(v) => set("budgetMax", v === "" ? null : Number(v))}
            />
          </View>
        </View>
        {errors.budget && <Text style={s.err}>{errors.budget}</Text>}

        <Text style={s.label}>বাজেট নোট (ঐচ্ছিক)</Text>
        <TextInput
          style={s.input}
          placeholder="যেমন: আলোচনা সাপেক্ষে"
          placeholderTextColor={colors.muted}
          value={form.budgetNote ?? ""}
          onChangeText={(v) => set("budgetNote", v)}
          maxLength={120}
        />

        <Text style={s.label}>ক্যাটাগরি</Text>
        <View style={s.chipWrap}>
          {JOB_CATEGORIES.map((c) => {
            const active = form.categorySlug === c.slug;
            return (
              <Pressable
                key={c.slug}
                style={[s.chip, active && s.chipActive]}
                onPress={() => set("categorySlug", active ? undefined : c.slug)}
              >
                <Text style={[s.chipTxt, active && s.chipTxtActive]}>{c.nameBn}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={s.label}>কাজের ধরন</Text>
        <View style={s.chipWrap}>
          {Object.entries(JOB_TYPE_LABELS).map(([k, v]) => {
            const active = form.jobType === k;
            return (
              <Pressable
                key={k}
                style={[s.chip, active && s.chipActive]}
                onPress={() => set("jobType", k as JobType)}
              >
                <Text style={[s.chipTxt, active && s.chipTxtActive]}>{v}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={s.label}>কাজের অবস্থান</Text>
        <TextInput
          style={[s.input, errors.location && s.inputErr]}
          placeholder="যেমন: ধানমন্ডি, ঢাকা"
          placeholderTextColor={colors.muted}
          value={form.location ?? ""}
          onChangeText={(v) => set("location", v)}
          maxLength={160}
        />
        {errors.location && <Text style={s.err}>{errors.location}</Text>}

        <Text style={s.label}>সময়সীমা (YYYY-MM-DD)</Text>
        <TextInput
          style={[s.input, errors.deadline && s.inputErr]}
          placeholder="2026-12-31"
          placeholderTextColor={colors.muted}
          value={form.deadline ?? ""}
          onChangeText={(v) => set("deadline", v)}
        />
        {errors.deadline && <Text style={s.err}>{errors.deadline}</Text>}

        <Pressable style={s.attachBtn}>
          <IcCamera size={17} color={colors.inkSoft} />
          <Text style={s.attachTxt}>ছবি যুক্ত করুন</Text>
        </Pressable>
        <Text style={s.hint}>ছবি সংযোগ Supabase Storage-এ Part 2-তে চালু হবে।</Text>

        <Pressable style={s.submit} onPress={submit}>
          <IcSend size={17} color="#fff" />
          <Text style={s.submitTxt}>পোস্ট করুন</Text>
        </Pressable>
        <Text style={s.footerNote}>এক অ্যাকাউন্টেই কাজ দিন ও কাজ নিন।</Text>
      </ScrollView>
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
  content: { padding: 16, paddingBottom: 48 },
  label: { fontSize: 13.5, fontWeight: "600", color: colors.inkSoft, marginTop: 14, marginBottom: 6 },
  input: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 10,
    paddingHorizontal: 13,
    paddingVertical: 12,
    fontSize: 14.5,
    color: colors.ink,
  },
  textarea: { minHeight: 110, textAlignVertical: "top" },
  inputErr: { borderColor: colors.danger },
  err: { color: colors.danger, fontSize: 12.5, marginTop: 5 },
  row: { flexDirection: "row", gap: 10 },
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipTxt: { fontSize: 13, fontWeight: "600", color: colors.inkSoft },
  chipTxtActive: { color: "#fff" },
  attachBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 10,
    padding: 13,
    marginTop: 18,
    justifyContent: "center",
  },
  attachTxt: { fontSize: 14, fontWeight: "600", color: colors.inkSoft },
  hint: { fontSize: 12, color: colors.muted, marginTop: 8, textAlign: "center" },
  submit: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 15,
    marginTop: 20,
  },
  submitTxt: { color: "#fff", fontSize: 15.5, fontWeight: "700" },
  footerNote: { textAlign: "center", color: colors.muted, fontSize: 12, marginTop: 12 },
});
