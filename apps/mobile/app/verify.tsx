import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useFocusEffect } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";
import {
  DOC_TYPE_LABELS,
  VERIFICATION_STATUS_LABELS,
  formatDateBn,
  type DocType,
} from "@kajkori/shared";
import { colors, radius } from "../constants/theme";
import { useAuth } from "../lib/auth";
import { createVerification, fetchMyVerification, submitVerification, uploadVerificationDoc, type MobileVerification, type PickedFile } from "../lib/api";
import { IcCamera, IcChevron, IcCheck, IcVerified } from "../components/icons";

const DOC_TYPES: DocType[] = ["nid", "passport", "driving_license"];

/**
 * Native verification workflow: status → start → upload (private bucket,
 * size/MIME validated client-side AND by bucket policy) → submit →
 * pending/approved/rejected with reason → resubmit. No document URLs are
 * ever displayed (private bucket, no public links).
 */
export default function VerifyScreen() {
  const router = useRouter();
  const { user, refreshProfile } = useAuth();
  const [row, setRow] = useState<MobileVerification | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [docType, setDocType] = useState<DocType>("nid");

  const load = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { row: vRow, error: err } = await fetchMyVerification(user.id);
    setRow(vRow);
    setError(err);
    setLoading(false);
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      if (user) void load();
      else setLoading(false);
    }, [user, load]),
  );

  async function start() {
    if (!user) return;
    setBusy(true);
    const { id, error: err } = await createVerification(user.id);
    setBusy(false);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    await load();
    if (!id) setError("যাচাইয়ের রেকর্ড তৈরি করা যায়নি।");
  }

  async function pickAndUpload(kind: "image" | "pdf") {
    if (!user) return;
    let picked: PickedFile | null = null;
    if (kind === "image") {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 0.8,
      });
      if (res.canceled || !res.assets?.[0]) return;
      const a = res.assets[0];
      picked = {
        uri: a.uri,
        name: a.fileName ?? `doc-${Date.now()}.jpg`,
        type: a.mimeType ?? "image/jpeg",
        size: a.fileSize ?? 0,
      };
    } else {
      const res = await DocumentPicker.getDocumentAsync({
        type: ["application/pdf"],
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (res.canceled || !res.assets?.[0]) return;
      const a = res.assets[0];
      picked = {
        uri: a.uri,
        name: a.name ?? `doc-${Date.now()}.pdf`,
        type: a.mimeType ?? "application/pdf",
        size: a.size ?? 0,
      };
    }
    if (!picked) return;
    const file = picked;

    setBusy(true);
    setError(null);
    let vId = row?.id;
    if (!vId) {
      const created = await createVerification(user.id);
      if (created.error || !created.id) {
        setBusy(false);
        setError(created.error ?? "যাচাইয়ের রেকর্ড তৈরি করা যায়নি।");
        return;
      }
      vId = created.id;
    }
    const { error: upErr } = await uploadVerificationDoc(vId, user.id, docType, file);
    setBusy(false);
    if (upErr) {
      setError(upErr);
      return;
    }
    await load();
    Alert.alert("আপলোড হয়েছে", "ডকুমেন্টটি নিরাপদ স্টোরেজে জমা হয়েছে।");
  }

  async function submit() {
    if (!user || !row) return;
    setBusy(true);
    const err = await submitVerification(row.id);
    setBusy(false);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    await load();
    await refreshProfile();
    Alert.alert("জমা হয়েছে", "অ্যাডমিন যাচাই করলে আপনার জানানো হবে।");
  }

  if (!user) {
    return (
      <SafeAreaView style={s.safe} edges={["top"]}>
        <Header router={router} />
        <View style={s.body}>
          <Text style={s.note}>পরিচয় যাচাই শুরু করতে লগ ইন প্রয়োজন।</Text>
          <Pressable style={s.primaryBtn} onPress={() => router.push("/login")}>
            <Text style={s.primaryTxt}>লগ ইন</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const status = row?.status ?? "unsubmitted";
  const editable = status === "unsubmitted" || status === "rejected";

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <Header router={router} />
      <ScrollView contentContainerStyle={s.body}>
        {loading && <Text style={s.note}>লোড হচ্ছে…</Text>}
        {!!error && <Text style={s.errBox}>{error}</Text>}

        {!loading && (
          <View style={s.statusCard}>
            <View style={s.statusRow}>
              {status === "approved" ? <IcVerified size={22} /> : status === "rejected" ? <IcChevron size={22} color={colors.danger} /> : <IcCamera size={22} color={colors.primary} />}
              <Text style={s.statusText}>{VERIFICATION_STATUS_LABELS[status as keyof typeof VERIFICATION_STATUS_LABELS] ?? status}</Text>
            </View>
            {row?.submitted_at && <Text style={s.meta}>জমা: {formatDateBn(row.submitted_at)}</Text>}
            {row?.reviewed_at && <Text style={s.meta}>পর্যালোচনা: {formatDateBn(row.reviewed_at)}</Text>}
            {status === "rejected" && !!row?.rejection_reason && (
              <View style={s.reasonBox}>
                <Text style={s.reasonTitle}>প্রত্যাখ্যানের কারণ</Text>
                <Text style={s.reasonTxt}>{row.rejection_reason}</Text>
              </View>
            )}
            {status === "pending" && (
              <Text style={s.meta}>ডকুমেন্ট পর্যালোচনায় অপেক্ষা করুন — সাধারণত ১–২ কর্মদিবস লাগে।</Text>
            )}
            {status === "approved" && <Text style={s.meta}>এখন আপনি যাচাইকৃত ব্যবহারকারী।</Text>}
          </View>
        )}

        {!loading && row && row.documents.length > 0 && (
          <View style={s.card}>
            <Text style={s.cardTitle}>জমা দেওয়া ডকুমেন্ট ({row.documents.length})</Text>
            {row.documents.map((d) => (
              <View key={d.id} style={s.docRow}>
                <Text style={s.docName}>{DOC_TYPE_LABELS[d.doc_type as DocType] ?? d.doc_type}</Text>
                <Text style={s.docMeta}>{formatDateBn(d.created_at)}</Text>
              </View>
            ))}
          </View>
        )}

        {!loading && status === "unsubmitted" && !row && (
          <View style={s.card}>
            <Text style={s.cardTitle}>পরিচয় যাচাই শুরু করুন</Text>
            <Text style={s.cardTxt}>
              এনআইডি, পাসপোর্ট বা ড্রাইভিং লাইসেন্সের ছবি/পিডিএফ জমা দিন। ডকুমেন্ট নিরাপদ (প্রাইভেট) স্টোরেজে রাখা হয় এবং শুধু
              অ্যাডমিন দেখতে পারেন।
            </Text>
            <Pressable style={[s.primaryBtn, busy && { opacity: 0.6 }]} onPress={() => void start()} disabled={busy}>
              <Text style={s.primaryTxt}>যাচাই শুরু করুন</Text>
            </Pressable>
          </View>
        )}

        {!loading && editable && (
          <View style={s.card}>
            <Text style={s.cardTitle}>ডকুমেন্ট যোগ করুন</Text>
            <View style={s.chipRow}>
              {DOC_TYPES.map((t) => (
                <Pressable key={t} style={[s.chip, docType === t && s.chipActive]} onPress={() => setDocType(t)}>
                  <Text style={[s.chipTxt, docType === t && s.chipTxtActive]}>{DOC_TYPE_LABELS[t]}</Text>
                </Pressable>
              ))}
            </View>
            <Pressable style={s.ghostBtn} onPress={() => void pickAndUpload("image")} disabled={busy}>
              <Text style={s.ghostTxt}>ছবি নির্বাচন করুন (JPEG/PNG/WebP · ≤৫ এমবি)</Text>
            </Pressable>
            <Pressable style={s.ghostBtn} onPress={() => void pickAndUpload("pdf")} disabled={busy}>
              <Text style={s.ghostTxt}>পিডিএফ নির্বাচন করুন (≤৫ এমবি)</Text>
            </Pressable>
            <Text style={s.foot}>ডকুমেন্টের কোনো লিংক বা ছবি এখানে দেখানো হয় না — শুধু অ্যাডমিন পর্যালোচনা করেন।</Text>
          </View>
        )}

        {!loading && editable && (row?.documents.length ?? 0) > 0 && (
          <Pressable style={[s.primaryBtn, busy && { opacity: 0.6 }]} onPress={() => void submit()} disabled={busy}>
            <Text style={s.primaryTxt}>{busy ? "পাঠানো হচ্ছে…" : status === "rejected" ? "আবার জমা দিন" : "যাচাইয়ের জন্য জমা দিন"}</Text>
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function Header({ router }: { router: ReturnType<typeof useRouter> }) {
  return (
    <View style={s.header}>
      <Pressable onPress={() => router.back()} hitSlop={12}>
        <IcChevron size={22} color={colors.ink} style={{ transform: [{ rotate: "180deg" }] }} />
      </Pressable>
      <Text style={s.h1}>পরিচয় যাচাই</Text>
    </View>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#fff",
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  h1: { flex: 1, fontSize: 19, fontWeight: "800", color: colors.ink },
  body: { padding: 16, paddingBottom: 48 },
  note: { fontSize: 14, color: colors.inkSoft, textAlign: "center", marginVertical: 20, lineHeight: 22 },
  errBox: {
    backgroundColor: "#FDECEC",
    borderWidth: 1,
    borderColor: "#F5C2C0",
    borderRadius: radius.md,
    color: colors.danger,
    fontSize: 13,
    padding: 10,
    marginBottom: 12,
  },
  statusCard: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: 16,
  },
  statusRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  statusText: { fontSize: 16.5, fontWeight: "800", color: colors.ink },
  meta: { fontSize: 12.5, color: colors.muted, marginTop: 8, lineHeight: 19 },
  reasonBox: { backgroundColor: "#FDECEC", borderRadius: radius.md, padding: 12, marginTop: 10 },
  reasonTitle: { fontSize: 13, fontWeight: "700", color: colors.danger, marginBottom: 4 },
  reasonTxt: { fontSize: 13.5, color: colors.ink, lineHeight: 20 },
  card: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: 16,
    marginTop: 14,
    gap: 10,
  },
  cardTitle: { fontSize: 15, fontWeight: "700", color: colors.ink },
  cardTxt: { fontSize: 13.5, color: colors.inkSoft, lineHeight: 21 },
  docRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: colors.canvas,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  docName: { fontSize: 13.5, fontWeight: "600", color: colors.ink },
  docMeta: { fontSize: 12, color: colors.muted },
  chipRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  chip: {
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 999,
    paddingVertical: 7,
    paddingHorizontal: 13,
    backgroundColor: colors.canvas,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipTxt: { fontSize: 12.5, color: colors.inkSoft, fontWeight: "600" },
  chipTxtActive: { color: "#fff" },
  ghostBtn: {
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: "center",
    backgroundColor: "#fff",
  },
  ghostTxt: { color: colors.inkSoft, fontWeight: "600", fontSize: 13.5 },
  primaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: "center",
    marginTop: 8,
  },
  primaryTxt: { color: "#fff", fontWeight: "700", fontSize: 15.5 },
  foot: { fontSize: 12, color: colors.muted, textAlign: "center", lineHeight: 18 },
});
