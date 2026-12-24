"use client";

/** Public profile — header, skills, reviews (real, left by real users), follow, report. */
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { formatDateBn, toBnDigits, type Profile } from "@kajkori/shared";
import { useAuth } from "../../../lib/auth";
import {
  fetchProfile,
  fetchProfileReviews,
  fetchProfileSkills,
  fetchFollowState,
  toggleFollow,
  type QueryError,
} from "../../../lib/api";

type ReviewItem = Awaited<ReturnType<typeof fetchProfileReviews>>[number];
import AppShell from "../../../components/app-shell";
import Avatar from "../../../components/avatar";
import VerifyBadge from "../../../components/verify-badge";
import ErrorRetry from "../../../components/error-retry";
import ReportModal from "../../../components/report-modal";
import { IconFlag, IconRefresh, IconStar, IconVerified } from "../../../components/icons";

export default function PublicProfilePage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { user } = useAuth();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [skills, setSkills] = useState<string[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [following, setFollowing] = useState(false);
  const [error, setError] = useState<QueryError>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { row, error: err } = await fetchProfile(id);
    if (err || !row) {
      setError(err ?? "প্রোফাইলটি পাওয়া যায়নি।");
      setLoading(false);
      return;
    }
    setProfile(row);
    setError(null);
    const [sk, rv] = await Promise.all([fetchProfileSkills(id), fetchProfileReviews(id)]);
    setSkills(sk);
    setReviews(rv);
    if (user && user.id !== id) {
      setFollowing(await fetchFollowState(user.id, id));
    }
    setLoading(false);
  }, [id, user]);

  useEffect(() => {
    void load();
  }, [load]);

  async function follow() {
    if (!user) {
      setNotice("ফলো করতে লগ ইন করুন।");
      return;
    }
    const res = await toggleFollow(user.id, id);
    if (res.error) setNotice(res.error);
    else {
      setFollowing(res.following);
      setNotice(null);
    }
  }

  if (loading) {
    return (
      <AppShell wide>
        <div className="skel" style={{ height: 140 }} />
        <div className="skel" style={{ height: 100, marginTop: 16 }} />
      </AppShell>
    );
  }

  if (error || !profile) {
    return (
      <AppShell wide>
        <ErrorRetry message={error ?? "প্রোফাইল পাওয়া যায়নি।"} onRetry={() => void load()} />
      </AppShell>
    );
  }

  const isSelf = user?.id === profile.id;

  return (
    <AppShell wide>
      <section className="card sectionCard">
        <div className="profileHero">
          <Avatar name={profile.full_name || "ব্যবহারকারী"} src={profile.avatar_url} size={88} />
          <div className="profileWho">
            <h1>
              {profile.full_name || "নাম দেওয়া হয়নি"} {profile.is_verified && <VerifyBadge size={20} />}
            </h1>
            <p className="formNote">
              {profile.username ? `@${profile.username}` : ""}
              {profile.location ? ` · ${profile.location}` : ""}
            </p>
            <div className="profileStats">
              <span>
                <IconStar width={15} height={15} />{" "}
                {profile.rating > 0 ? profile.rating.toFixed(1) : "—"} ({toBnDigits(profile.review_count)} রিভিউ)
              </span>
              <span>{toBnDigits(profile.completed_jobs)} কাজ সম্পন্ন</span>
              {profile.is_verified && (
                <span className="chip chipOk">
                  <IconVerified width={14} height={14} /> যাচাইকৃত
                </span>
              )}
            </div>
          </div>
          <div className="profileActions">
            {isSelf ? (
              <Link href="/profile" className="btn btnSoft">
                সম্পাদনা করুন
              </Link>
            ) : (
              <button className={`btn ${following ? "btnPrimary" : "btnSoft"}`} onClick={follow}>
                {following ? "ফলো করছেন ✓" : "ফলো করুন"}
              </button>
            )}
            {!isSelf && user && (
              <button className="btn btnGhost" onClick={() => setReportOpen(true)}>
                <IconFlag width={16} height={16} /> অভিযোগ
              </button>
            )}
            <button className="btn btnGhost" onClick={() => void load()} aria-label="রিফ্রেশ">
              <IconRefresh width={16} height={16} />
            </button>
          </div>
        </div>
        {notice && (
          <p className="postNotice" role="status">
            {notice}
          </p>
        )}
        {profile.bio && <p className="postText">{profile.bio}</p>}
      </section>

      <section className="card sectionCard">
        <h2 className="sectionTitle">স্কিল</h2>
        {skills.length === 0 ? (
          <p className="formNote">এখনো কোনো স্কিল যোগ করা হয়নি।</p>
        ) : (
          <div className="personSkills">
            {skills.map((s) => (
              <span key={s} className="chip">
                {s}
              </span>
            ))}
          </div>
        )}
      </section>

      <section className="card sectionCard">
        <h2 className="sectionTitle">রিভিউ ({toBnDigits(reviews.length)})</h2>
        {reviews.length === 0 ? (
          <p className="formNote">এখনো কোনো রিভিউ দেওয়া হয়নি।</p>
        ) : (
          <ul className="reviewList">
            {reviews.map((r) => (
              <li key={r.id}>
                <div className="reviewHead">
                  <b>{r.reviewer_name || "অজ্ঞাত"}</b>
                  <span className="reviewStars" aria-label={`${r.rating} স্টার`}>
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
      </section>

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType="user"
        targetId={profile.id}
        targetLabel={profile.full_name || profile.username || "ব্যবহারকারী"}
      />
    </AppShell>
  );
}
