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
import { useAuth } from "../../lib/auth";
import { fetchCategories, publishJob } from "../../lib/api";
import { IcSend } from "../../components/icons";

type Errs = FieldErrors<"title" | "description" | "budget" | "deadline" | "location">;

/** Create job post — real insert into jobs with validation + auth/verify gates. */
export default function CreateScreen() {
  const router = useRouter();
  const { user, profile, loading, backendReady } = useAuth();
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
  const [busy, setBusy] = useState(false);
  const [serverErr, setServerErr] = useState<string | null>(null);

  function set<K extends keyof JobPostInput>(key: K, value: JobPostInput[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function submit() {
    setServerErr(null);
    const errs = validateJobPost(form);
    setErrors(errs);
    if (hasErrors(errs)) return;
    if (loading) return;
    if (!user) {
      Alert.alert(
        "অ্যাকাউন্ট দরকার",
        "পোস্ট করতে লগ ইন প্রয়োজন। কোনো পোস্ট তৈরি হয়নি।",
        [
          { text: "পরে", style: "cancel" },
          { text: "লগ ইন", onPress: () => router.push("/login") },
        ],
      );
      return;
    }
    if (profile && !profile.is_verified) {
      Alert.alert(
        "পরিচয় যাচাই প্রয়োজন",
        "কাজ পোস্ট করতে পরিচয় যাচাই সম্পন্ন করতে হবে। ওয়েব সংস্করণে প্রোফাইল থেকে ডকুমেন্ট জমা দিন।",
        [{ text: "ঠিক আছে" }],
      );
      return;
    }
    if (!backendReady) {
      setServerErr("ব্যাকএন্ড সংযুক্ত নয় — কোনো পোস্ট সংরক্ষিত হয়নি।");
      return;
    }
    setBusy(true);
    const categories = await fetchCategories();
    const categoryId = categories.find((c) => c.slug === form.categorySlug)?.id ?? null;
    const error = await publishJob(
      {
        title: form.title,
        description: form.description,
        categoryId,
        budgetMin: form.budgetMin ?? null,
        budgetMax: form.budgetMax ?? null,
        budgetNote: form.budgetNote || null,
        location: form.location || null,
        deadline: form.deadline || null,
        jobType: form.jobType,
        isRemote: Boolean(form.isRemote),
      },
      user.id,
    );
    setBusy(false);
    if (error) {
      setServerErr(error);
      return;
    }
    Alert.alert("পোস্ট হয়েছে", "আপনার কাজটি প্রকাশিত হয়েছে।", [
      { text: "ঠিক আছে", onPress: () => router.push("/(tabs)") },
    ]);
    setForm({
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

        <Pressable style={s.remoteRow} onPress={() => set("isRemote", !form.isRemote)}>
          <View style={[s.checkbox, form.isRemote && s.checkboxOn]}>
            {form.isRemote && <Text style={s.checkMark}>✓</Text>}
          </View>
          <Text style={s.remoteTxt}>রিমোট কাজ (ঘরে বসে করা যায়)</Text>
        </Pressable>

        {serverErr && <Text style={s.err}>{serverErr}</Text>}

        <Pressable style={[s.submit, busy && { opacity: 0.6 }]} onPress={() => void submit()} disabled={busy}>
          <IcSend size={17} color="#fff" />
          <Text style={s.submitTxt}>{busy ? "পোস্ট হচ্ছে…" : "পোস্ট করুন"}</Text>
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
  remoteRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 18 },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
  },
  checkboxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  checkMark: { color: "#fff", fontSize: 13, fontWeight: "700" },
  remoteTxt: { fontSize: 14, color: colors.inkSoft, fontWeight: "600" },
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
