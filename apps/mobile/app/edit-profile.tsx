import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, TextInput, Pressable, Alert, Image } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { hasErrors, validateProfile } from "@kajkori/shared";
import { colors, radius } from "../constants/theme";
import { useAuth } from "../lib/auth";
import { updateOwnProfile, uploadAvatar, type PickedFile } from "../lib/api";
import { IcChevron } from "../components/icons";

/**
 * Native profile edit — full name, username, bio, location, website, avatar.
 * NEVER touches role/is_verified/rating/verification_status (whitelisted in
 * updateOwnProfile + protected by the DB privilege trigger).
 */
export default function EditProfileScreen() {
  const router = useRouter();
  const { user, profile, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState(profile?.full_name ?? "");
  const [username, setUsername] = useState(profile?.username ?? "");
  const [bio, setBio] = useState(profile?.bio ?? "");
  const [location, setLocation] = useState(profile?.location ?? "");
  const [website, setWebsite] = useState(profile?.website ?? "");
  const [avatar, setAvatar] = useState<PickedFile | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function pickAvatar() {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });
    if (res.canceled || !res.assets?.[0]) return;
    const a = res.assets[0];
    setAvatar({
      uri: a.uri,
      name: a.fileName ?? `avatar-${Date.now()}.jpg`,
      type: a.mimeType ?? "image/jpeg",
      size: a.fileSize ?? 0,
    });
    setAvatarPreview(a.uri);
    setErrors((e) => ({ ...e, avatar: undefined }));
  }

  async function save() {
    if (!user) {
      router.push("/login");
      return;
    }
    const v = validateProfile({ fullName, username, bio, location, website });
    if (hasErrors(v)) {
      setErrors(v as Record<string, string | undefined>);
      return;
    }
    setErrors({});
    setNotice(null);
    setBusy(true);

    if (avatar) {
      const { url, error: upErr } = await uploadAvatar(user.id, avatar);
      if (upErr) {
        setBusy(false);
        setErrors({ avatar: upErr });
        return;
      }
      const patchErr = await updateOwnProfile(user.id, {
        full_name: fullName.trim(),
        username: username.trim() || null,
        bio: bio.trim() || null,
        location: location.trim() || null,
        website: website.trim() || null,
        avatar_url: url,
      });
      setBusy(false);
      if (patchErr) {
        setErrors({ save: patchErr });
        return;
      }
    } else {
      const patchErr = await updateOwnProfile(user.id, {
        full_name: fullName.trim(),
        username: username.trim() || null,
        bio: bio.trim() || null,
        location: location.trim() || null,
        website: website.trim() || null,
      });
      setBusy(false);
      if (patchErr) {
        setErrors({ save: patchErr });
        return;
      }
    }

    await refreshProfile();
    setNotice("প্রোফাইল আপডেট হয়েছে।");
    Alert.alert("সংরক্ষিত", "আপনার প্রোফাইল আপডেট হয়েছে।", [
      { text: "ঠিক আছে", onPress: () => router.back() },
    ]);
  }

  if (!user) {
    return (
      <SafeAreaView style={s.safe} edges={["top"]}>
        <View style={s.header}>
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <IcChevron size={22} color={colors.ink} style={{ transform: [{ rotate: "180deg" }] }} />
          </Pressable>
          <Text style={s.h1}>প্রোফাইল সম্পাদনা</Text>
        </View>
        <View style={s.body}>
          <Text style={s.note}>প্রোফাইল সম্পাদনা করতে লগ ইন প্রয়োজন।</Text>
          <Pressable style={s.primaryBtn} onPress={() => router.push("/login")}>
            <Text style={s.primaryTxt}>লগ ইন</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <View style={s.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <IcChevron size={22} color={colors.ink} style={{ transform: [{ rotate: "180deg" }] }} />
        </Pressable>
        <Text style={s.h1}>প্রোফাইল সম্পাদনা</Text>
      </View>
      <ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">
        <View style={s.avatarRow}>
          <Image
            source={{ uri: avatarPreview ?? profile?.avatar_url ?? undefined }}
            style={s.avatar}
            accessibilityLabel="প্রোফাইল ছবি"
          />
          <Pressable style={s.ghostBtn} onPress={() => void pickAvatar()}>
            <Text style={s.ghostTxt}>ছবি বদলান</Text>
          </Pressable>
        </View>
        {errors.avatar && <Text style={s.err}>{errors.avatar}</Text>}

        <Text style={s.label}>পূর্ণ নাম *</Text>
        <TextInput
          style={[s.input, errors.fullName && s.inputErr]}
          value={fullName}
          onChangeText={(t) => {
            setFullName(t);
            setErrors((e) => ({ ...e, fullName: undefined }));
          }}
          placeholder="আপনার পূর্ণ নাম"
          placeholderTextColor={colors.muted}
          maxLength={80}
        />
        {errors.fullName && <Text style={s.err}>{errors.fullName}</Text>}

        <Text style={s.label}>ইউজারনেম</Text>
        <TextInput
          style={[s.input, errors.username && s.inputErr]}
          value={username}
          onChangeText={(t) => {
            setUsername(t.toLowerCase());
            setErrors((e) => ({ ...e, username: undefined }));
          }}
          placeholder="username (ছোট হাতের ইংরেজি)"
          placeholderTextColor={colors.muted}
          autoCapitalize="none"
          maxLength={24}
        />
        {errors.username && <Text style={s.err}>{errors.username}</Text>}

        <Text style={s.label}>জীবনবৃত্ত</Text>
        <TextInput
          style={[s.input, s.multiline, errors.bio && s.inputErr]}
          value={bio}
          onChangeText={(t) => {
            setBio(t);
            setErrors((e) => ({ ...e, bio: undefined }));
          }}
          placeholder="সংক্ষেপে নিজের সম্পর্কে লিখুন…"
          placeholderTextColor={colors.muted}
          multiline
          maxLength={500}
        />
        {errors.bio && <Text style={s.err}>{errors.bio}</Text>}

        <Text style={s.label}>অবস্থান</Text>
        <TextInput
          style={s.input}
          value={location}
          onChangeText={setLocation}
          placeholder="যেমন: ঢাকা, বাংলাদেশ"
          placeholderTextColor={colors.muted}
          maxLength={80}
        />

        <Text style={s.label}>ওয়েবসাইট</Text>
        <TextInput
          style={[s.input, errors.website && s.inputErr]}
          value={website}
          onChangeText={(t) => {
            setWebsite(t);
            setErrors((e) => ({ ...e, website: undefined }));
          }}
          placeholder="example.com"
          placeholderTextColor={colors.muted}
          autoCapitalize="none"
          maxLength={120}
        />
        {errors.website && <Text style={s.err}>{errors.website}</Text>}

        {errors.save && <Text style={s.err}>{errors.save}</Text>}
        {notice && <Text style={s.ok}>{notice}</Text>}

        <Pressable style={[s.primaryBtn, busy && { opacity: 0.6 }]} onPress={() => void save()} disabled={busy}>
          <Text style={s.primaryTxt}>{busy ? "সংরক্ষণ হচ্ছে…" : "সংরক্ষণ করুন"}</Text>
        </Pressable>
        <Text style={s.foot}>যাচাই, রেটিং বা ভূমিকার ঘর এখান থেকে বদলানো যায় না।</Text>
      </ScrollView>
    </SafeAreaView>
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
  avatarRow: { flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 6 },
  avatar: { width: 76, height: 76, borderRadius: 38, backgroundColor: colors.border },
  ghostBtn: {
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: "#fff",
  },
  ghostTxt: { color: colors.inkSoft, fontWeight: "700", fontSize: 13.5 },
  label: { fontSize: 13.5, fontWeight: "600", color: colors.inkSoft, marginTop: 14, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.ink,
    backgroundColor: "#fff",
  },
  multiline: { minHeight: 110, textAlignVertical: "top" },
  inputErr: { borderColor: colors.danger },
  err: { color: colors.danger, fontSize: 12.5, marginTop: 6 },
  ok: { color: "#18794E", fontSize: 13, marginTop: 10 },
  primaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: "center",
    marginTop: 22,
  },
  primaryTxt: { color: "#fff", fontWeight: "700", fontSize: 15.5 },
  note: { fontSize: 14, color: colors.inkSoft, textAlign: "center", marginBottom: 14, lineHeight: 22 },
  foot: { fontSize: 12, color: colors.muted, textAlign: "center", marginTop: 14, lineHeight: 18 },
});
