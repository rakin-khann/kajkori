"use client";

/**
 * Central social feed: demo-labelled content, feed tabs (All / Jobs / People /
 * Following), sort control, in-feed reserved sponsored slot, and job posts.
 */
import { useMemo, useState } from "react";
import { DEMO_JOBS, DEMO_PEOPLE, FEED_TABS, type FeedTabId } from "@kajkori/shared";
import JobPostCard from "./job-post-card";
import AdSlot, { SponsoredLabel } from "./ad-slot";
import Avatar from "./avatar";
import { IconVerified } from "./icons";

export default function Feed() {
  const [tab, setTab] = useState<FeedTabId>("all");
  const [sort, setSort] = useState<"recent" | "relevant">("recent");

  const jobs = useMemo(() => {
    const list = [...DEMO_JOBS];
    if (sort === "relevant") list.sort((a, b) => b.reactions - a.reactions);
    return list;
  }, [sort]);

  const people = DEMO_PEOPLE.slice(0, 2);

  return (
    <>
      <p className="demoNotice" role="note">
        ℹ️ এটি ইন্টারফেস প্রিভিউ — পোস্টগুলো নমুনা ডেটা, প্রকৃত ব্যবহারকারীর কাজ নয়। Supabase সংযোগের পর সত্যিকারের
        ফিড দেখা যাবে।
      </p>

      <div className="feedTabs" role="tablist" aria-label="ফিড ফিল্টার">
        {FEED_TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            className={tab === t.id ? "active" : ""}
            onClick={() => setTab(t.id)}
          >
            {t.labelBn}
          </button>
        ))}
        <button
          className="sortBtn"
          onClick={() => setSort((s) => (s === "recent" ? "relevant" : "recent"))}
          aria-label="সাজান"
        >
          {sort === "recent" ? "সর্বশেষ ↓" : "প্রাসঙ্গিক ↓"}
        </button>
      </div>

      {(tab === "all" || tab === "jobs") && jobs.map((j) => <JobPostCard key={j.id} post={j} />)}

      {(tab === "all" || tab === "people") &&
        (tab === "people" || jobs.length > 0) && (
          <div className="feedAdWrap">
            <div className="railAdHead">
              <SponsoredLabel compact />
            </div>
            <AdSlot variant="feed" />
          </div>
        )}

      {(tab === "all" || tab === "people") &&
        people.map((p) => (
          <article key={p.id} className="postCard card">
            <header className="postHead">
              <Avatar name={p.name} size={44} />
              <div className="postWho">
                <b>
                  {p.name}
                  {p.verified && <IconVerified width={15} height={15} />}
                </b>
                <small>নতুন মানুষ · {p.location}</small>
              </div>
            </header>
            <div className="postBody">
              <p className="postText">
                {p.headline} — {p.skills.join(", ")} নিয়ে কাজ করি। প্রয়োজনে সরাসরি যোগাযোগ করতে পারেন।
              </p>
            </div>
            <div className="postActions">
              <button className="btn btnSoft btnSm" style={{ marginLeft: 0 }}>
                ফলো করুন
              </button>
              <button className="btn btnGhost btnSm">প্রোফাইল দেখুন</button>
            </div>
          </article>
        ))}

      {tab === "following" && (
        <div className="emptyState card">
          <span className="emptyIcon">👥</span>
          <b>আপনার ফলোয়িং এখনো খালি</b>
          <p>মানুষ খুঁজে ফলো করলে তাদের কাজ ও পোস্ট এখানে দেখা যাবে।</p>
          <a className="btn btnPrimary" href="/find-people">
            মানুষ খুঁজুন
          </a>
        </div>
      )}
    </>
  );
}
