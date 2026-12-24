"use client";

/**
 * Right rail — real data only: latest open jobs, real suggested people,
 * live sponsored right_sidebar ads, and category shortcuts. No fake online
 * counts or invented numbers.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import { JOB_CATEGORIES, formatBudgetRange, relativeTimeBn, type JobFeedRow, type PersonCard } from "@kajkori/shared";
import { useAuth } from "../lib/auth";
import { fetchFeedPage, fetchPeople, fetchFollowState, toggleFollow } from "../lib/api";
import Avatar from "./avatar";
import VerifyBadge from "./verify-badge";
import AdSlot from "./ad-slot";
import { IconArrowRight, IconFlame } from "./icons";

function SuggestedPerson({ person }: { person: PersonCard }) {
  const { user } = useAuth();
  const [following, setFollowing] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let alive = true;
    fetchFollowState(user.id, person.id).then((f) => alive && setFollowing(f));
    return () => {
      alive = false;
    };
  }, [user, person.id]);

  async function toggle() {
    if (!user) {
      setErr("লগ ইন প্রয়োজন।");
      return;
    }
    const res = await toggleFollow(user.id, person.id);
    if (res.error) setErr(res.error);
    else setFollowing(res.following);
  }

  return (
    <li>
      <Link href={`/profile/${person.id}`}>
        <Avatar name={person.full_name || "ব্যবহারকারী"} src={person.avatar_url} size={42} />
      </Link>
      <span>
        <b>
          <Link href={`/profile/${person.id}`} style={{ color: "inherit" }}>
            {person.full_name || "নাম নেই"}
          </Link>
          {person.is_verified && <VerifyBadge size={13} />}
        </b>
        <small>{person.location || person.bio?.slice(0, 40) || "প্রোফাইল"}</small>
        {err && <small style={{ color: "var(--danger)" }}>{err}</small>}
      </span>
      <button className={`btn btnSm ${following ? "btnPrimary" : "btnSoft"}`} onClick={toggle}>
        {following ? "✓" : "ফলো"}
      </button>
    </li>
  );
}

export default function RightRail() {
  const { user } = useAuth();
  const [trending, setTrending] = useState<JobFeedRow[]>([]);
  const [suggested, setSuggested] = useState<PersonCard[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    Promise.all([fetchFeedPage({}, 0), fetchPeople({}, user?.id)]).then(([jobs, people]) => {
      if (!alive) return;
      setTrending(jobs.rows.slice(0, 5));
      setSuggested(people.rows.slice(0, 3));
      setLoaded(true);
    });
    return () => {
      alive = false;
    };
  }, [user?.id]);

  return (
    <div className="railInner">
      <section className="railCard card">
        <h2 className="railTitle">
          <IconFlame width={18} height={18} /> সর্বশেষ কাজ
        </h2>
        {loaded && trending.length === 0 && (
          <p className="formNote">এখনো কোনো কাজ পোস্ট হয়নি।</p>
        )}
        <ul className="trendList">
          {trending.map((j) => (
            <li key={j.id}>
              <Link href={`/find-work/${j.id}`}>
                <span className="trendThumb" aria-hidden>
                  {(j.category_name || j.title).slice(0, 1)}
                </span>
                <span className="trendText">
                  <b>{j.title}</b>
                  <small>
                    {formatBudgetRange(j.budget_min, j.budget_max, j.budget_note)} · {j.location ?? "রিমোট/যেকোনো স্থান"}
                  </small>
                </span>
                <IconArrowRight className="trendArrow" width={16} height={16} />
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/find-work" className="railMore">
          সব কাজ দেখুন <span aria-hidden>→</span>
        </Link>
      </section>

      <AdSlot variant="right_sidebar" max={2} />

      <section className="railCard card">
        <h2 className="railTitle">প্রস্তাবিত মানুষ</h2>
        {loaded && suggested.length === 0 && <p className="formNote">এখনো কেউ যোগ দেয়নি।</p>}
        <ul className="suggestList">
          {suggested.map((p) => (
            <SuggestedPerson key={p.id} person={p} />
          ))}
        </ul>
        <Link href="/find-people" className="railMore">
          সব মানুষ দেখুন <span aria-hidden>→</span>
        </Link>
      </section>

      <section className="railCard card">
        <h2 className="railTitle">জনপ্রিয় ক্যাটাগরি</h2>
        <div className="chipCloud">
          {JOB_CATEGORIES.slice(0, 8).map((c) => (
            <Link key={c.slug} href={`/find-work?category=${c.slug}`} className="chip">
              {c.nameBn}
            </Link>
          ))}
        </div>
      </section>

      <section className="railCard card">
        <h2 className="railTitle">কীভাবে কাজ করে?</h2>
        <ol className="faqItem" style={{ display: "grid", gap: 8, paddingLeft: 18 }}>
          <li>পরিচয় যাচাই করুন (ডকুমেন্ট জমা দিন)</li>
          <li>কাজ খুঁজুন বা কাজ পোস্ট করুন</li>
          <li>“কাজটি করতে চাই” — সরাসরি যোগাযোগ</li>
        </ol>
        <small className="formNote">সর্বশেষ আপডেট: {relativeTimeBn(new Date().toISOString())}</small>
      </section>
    </div>
  );
}
