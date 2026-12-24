"use client";

/**
 * My profile — edit basics, manage skills, upload verification documents
 * (real storage + user_verifications workflow), view reviews.
 */
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  DOC_TYPE_LABELS,
  VERIFICATION_STATUS_LABELS,
  formatDateBn,
  validateSkill,
  toBnDigits,
  type DocType,
  type Profile,
  type VerificationStatus,
} from "@kajkori/shared";
import { useAuth } from "../../lib/auth";
import {
  addSkill,
  createVerification,
  fetchMySkills,
  fetchMyVerification,
  fetchProfileReviews,
  removeSkill,
  submitVerification,
  updateOwnProfile,
  uploadVerificationDoc,
} from "../../lib/api";
import AppShell from "../../components/app-shell";
import Avatar from "../../components/avatar";
import VerifyBadge from "../../components/verify-badge";
import EmptyState from "../../components/empty-state";
import { IconCheck, IconLock, IconRefresh, IconStar, IconVerified } from "../../components/icons";

type ReviewItem = Awaited<ReturnType<typeof fetchProfileReviews>>[number];
type VerificationRow = Awaited<ReturnType<typeof fetchMyVerification>>["row"];
const DOC_TYPES = Object.keys(DOC_TYPE_LABELS) as DocType[];

export default function MyProfilePage() {
  const { user, profile, refreshProfile, loading } = useAuth();

  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [bio, setBio] = useState("");
  const [skills, setSkills] = useState<{ id: string; skill: string }[]>([]);
  const [newSkill, setNewSkill] = useState("");
  const [skillErr, setSkillErr] = useState<string | null>(null);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [verification, setVerification] = useState<VerificationRow>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [docType, setDocType] = useState<DocType>("nid");

  useEffect(() => {
    if (profile) {
      setName(profile.full_name ?? "");
      setLocation(profile.location ?? "");
      setBio(profile.bio ?? "");
    }
  }, [profile]);

  const loadSide = useCallback(async () => {
    if (!user) return;
    setSkills(await fetchMySkills(user.id));
    setReviews(await fetchProfileReviews(user.id));
    const { row: vRow } = await fetchMyVerification(user.id);
    setVerification(vRow);
  }, [user]);

  useEffect(() => {
    if (!loading && user) void loadSide();
  }, [loading, user, loadSide]);

  async function saveBasics(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setErr(null);
    const error = await updateOwnProfile(user.id, {
      full_name: name,
      location,
      bio,
    } as Partial<Profile>);
    setSaving(false);
    if (error) {
      setErr(error);
      return;
    }
    await refreshProfile();
    setNotice("প্রোফাইল আপডেট হয়েছে।");
  }

  async function addSkillNow() {
    if (!user) return;
    const v = validateSkill({ skill: newSkill });
    if (v.skill) {
      setSkillErr(v.skill);
      return;
    }
    setSkillErr(null);
    const error = await addSkill(user.id, newSkill.trim());
    if (error) {
      setSkillErr(error);
      return;
    }
    setNewSkill("");
    setSkills(await fetchMySkills(user.id));
  }

  async function removeSkillNow(id: string) {
    const error = await removeSkill(id);
    if (!error) setSkills((prev) => prev.filter((s) => s.id !== id));
  }

  async function startOrUseVerification(): Promise<string | null> {
    if (!user) return null;
    if (verification?.id) return verification.id;
    const { id, error } = await createVerification(user.id);
    if (error) {
      setErr(error);
      return null;
    }
    const { row: vRow } = await fetchMyVerification(user.id);
    setVerification(vRow);
    return id;
  }

  async function onUpload(files: FileList | null) {
    if (!files || !files[0] || !user) return;
    const file = files[0];
    setUploading(true);
    setErr(null);
    const vId = await startOrUseVerification();
    if (!vId) {
      setUploading(false);
      return;
    }
    const { error } = await uploadVerificationDoc(vId, user.id, docType, file);
    setUploading(false);
    if (error) {
      setErr(error);
      return;
    }
    setNotice("ডকুমেন্ট আপলোড হয়েছে।");
    const { row: vRow } = await fetchMyVerification(user.id);
    setVerification(vRow);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function submitDocs() {
    if (!user || !verification?.id) return;
    setErr(null);
    const error = await submitVerification(verification.id);
    if (error) {
      setErr(error);
      return;
    }
    setNotice("যাচাইয়ের জন্য জমা হয়েছে — অ্যাডমিন যাচাই করলে জানানো হবে।");
    const { row: vRow } = await fetchMyVerification(user.id);
    setVerification(vRow);
  }

  if (loading) {
    return (
      <AppShell wide>
        <div className="skel" style={{ height: 140 }} />
        <div className="skel" style={{ height: 180, marginTop: 16 }} />
      </AppShell>
    );
  }

  if (!user) {
    return (
      <AppShell wide>
        <EmptyState icon={<IconVerified />} title="প্রোফাইল দেখতে লগ ইন করুন">
          <Link href="/login" className="btn btnPrimary">
            লগ ইন
          </Link>
        </EmptyState>
      </AppShell>
    );
  }

  const vStatus = verification?.status ?? "unsubmitted";
  const canUpload = vStatus === "unsubmitted" || vStatus === "rejected";

  return (
    <AppShell wide>
      <section className="card sectionCard">
        <div className="profileHero">
          <Avatar name={profile?.full_name || user.email || "ব্যবহারকারী"} src={profile?.avatar_url} size={88} />
          <div className="profileWho">
            <h1>
              {profile?.full_name || "নাম দেওয়া হয়নি"} {profile?.is_verified && <VerifyBadge size={20} />}
            </h1>
            <p className="formNote">
              {profile?.username ? `@${profile.username}` : ""}
              {profile?.location ? ` · ${profile.location}` : ""} · {user.email}
            </p>
            <div className="profileStats">
              <span>
                <IconStar width={15} height={15} />{" "}
                {profile && profile.rating > 0 ? profile.rating.toFixed(1) : "—"} (
                {toBnDigits(profile?.review_count ?? 0)} রিভিউ)
              </span>
              <span>{toBnDigits(profile?.completed_jobs ?? 0)} কাজ সম্পন্ন</span>
              <span className={`chip ${profile?.is_verified ? "chipOk" : ""}`}>
                {profile?.is_verified ? (
                  <>
                    <IconVerified width={14} height={14} /> যাচাইকৃত
                  </>
                ) : (
                  <>
                    <IconLock width={14} height={14} /> অযাচাইকৃত
                  </>
                )}
              </span>
            </div>
          </div>
        </div>
        {notice && (
          <p className="postNotice" role="status">
            {notice}
          </p>
        )}
        {err && (
          <p className="formError" role="alert">
            {err}
          </p>
        )}
      </section>

      <section className="card sectionCard">
        <h2 className="sectionTitle">পরিচয় সম্পাদনা</h2>
        <form className="stack" onSubmit={saveBasics}>
          <label className="field">
            <span className="fieldLabel">পুরো নাম</span>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
          </label>
          <label className="field">
            <span className="fieldLabel">অবস্থান</span>
            <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="যেমন: ঢাকা" maxLength={120} />
          </label>
          <label className="field">
            <span className="fieldLabel">জীবনবৃত্ত</span>
            <textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={4} maxLength={500} />
          </label>
          <button className="btn btnPrimary" disabled={saving}>
            {saving ? "সেভ হচ্ছে…" : "সেভ করুন"}
          </button>
        </form>
      </section>

      <section className="card sectionCard">
        <h2 className="sectionTitle">স্কিল</h2>
        <div className="personSkills" style={{ marginBottom: 12 }}>
          {skills.length === 0 && <span className="formNote">কোনো স্কিল নেই।</span>}
          {skills.map((s) => (
            <span key={s.id} className="chip">
              {s.skill}{" "}
              <button onClick={() => void removeSkillNow(s.id)} aria-label={`${s.skill} মুছুন`} style={{ border: 0, background: "none", cursor: "pointer" }}>
                ✕
              </button>
            </span>
          ))}
        </div>
        <div className="searchInputRow">
          <input
            value={newSkill}
            onChange={(e) => setNewSkill(e.target.value)}
            placeholder="নতুন স্কিল (যেমন: ফিগমা)"
            aria-label="নতুন স্কিল"
          />
          <button className="btn btnSoft" onClick={() => void addSkillNow()}>
            যোগ করুন
          </button>
        </div>
        {skillErr && <span className="fieldErr">{skillErr}</span>}
      </section>

      <section className="card sectionCard">
        <h2 className="sectionTitle">পরিচয় যাচাই</h2>
        <div className="postMeta" style={{ marginBottom: 12 }}>
          <span className={`chip ${vStatus === "approved" ? "chipOk" : vStatus === "rejected" ? "chipDanger" : ""}`}>
            {VERIFICATION_STATUS_LABELS[vStatus as VerificationStatus] ?? vStatus}
          </span>
          {verification?.submitted_at && <span className="metaPill">জমা: {formatDateBn(verification.submitted_at)}</span>}
          {verification?.rejection_reason && (
            <span className="metaPill">কারণ: {verification.rejection_reason}</span>
          )}
        </div>

        {vStatus === "approved" ? (
          <p className="formNote">
            <IconCheck width={16} height={16} /> আপনার পরিচয় যাচাই সম্পন্ন হয়েছে।
          </p>
        ) : canUpload ? (
          <div className="stack">
            <p className="formNote">
              NID / পাসপোর্ট / ড্রাইভিং লাইসেন্সের ছবি বা PDF জমা দিন। ডকুমেন্ট শুধু আপনি ও অ্যাডমিন দেখতে পারবেন।
              {vStatus === "rejected" && " পূর্বের জমা প্রত্যাখ্যান হয়েছে — নতুন করে জমা দিন।"}
            </p>
            <div className="searchInputRow">
              <select value={docType} onChange={(e) => setDocType(e.target.value as DocType)} aria-label="ডকুমেন্টের ধরন">
                {DOC_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {DOC_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
              <input
                ref={fileRef}
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.pdf"
                onChange={(e) => void onUpload(e.target.files)}
                aria-label="ডকুমেন্ট ফাইল"
                disabled={uploading}
              />
            </div>
            {verification?.documents && verification.documents.length > 0 && (
              <ul className="reviewList">
                {verification.documents.map((d) => (
                  <li key={d.id}>
                    <b>{DOC_TYPE_LABELS[d.doc_type as DocType] ?? d.doc_type}</b> · {formatDateBn(d.created_at)}
                  </li>
                ))}
              </ul>
            )}
            <button
              className="btn btnPrimary"
              onClick={() => void submitDocs()}
              disabled={(verification?.documents?.length ?? 0) === 0}
            >
              যাচাইয়ের জন্য জমা দিন
            </button>
            {(verification?.documents?.length ?? 0) === 0 && (
              <small className="formNote">কমপক্ষে একটি ডকুমেন্ট আপলোড করলে জমা দেওয়া যাবে।</small>
            )}
          </div>
        ) : (
          <p className="formNote">ডকুমেন্ট জমা দেওয়া হয়েছে — অ্যাডমিন যাচাই করছেন।</p>
        )}
      </section>

      <section className="card sectionCard">
        <h2 className="sectionTitle">পাওয়া রিভিউ ({toBnDigits(reviews.length)})</h2>
        {reviews.length === 0 ? (
          <p className="formNote">
            এখনো কোনো রিভিউ নেই। <Link href="/find-work">কাজ করে</Link> রিভিউ আনুন।
          </p>
        ) : (
          <ul className="reviewList">
            {reviews.map((r) => (
              <li key={r.id}>
                <div className="reviewHead">
                  <b>{r.reviewer_name || "অজ্ঞাত"}</b>
                  <span className="reviewStars">
                    {Array.from({ length: 5 }, (_, i) => (
                      <IconStar key={i} width={14} height={14} className={i < r.rating ? "on" : ""} />
                    ))}
                  </span>
                  <small>{formatDateBn(r.created_at)}</small>
                </div>
                <p className="postText">{r.comment || "মন্তব্য ছাড়া রেটিং।"}</p>
              </li>
            ))}
          </ul>
        )}
        <button className="btn btnGhost btnSm" onClick={() => void loadSide()}>
          <IconRefresh width={15} height={15} /> রিফ্রেশ
        </button>
      </section>
    </AppShell>
  );
}
