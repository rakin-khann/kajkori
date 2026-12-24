"use client";

/**
 * Live feed browser: real job_feed rows with tabs (all/jobs/people/following),
 * search, category + type + remote filters, sort, pagination with infinite
 * scroll, skeletons, honest empty/error states, and an in-feed sponsored
 * placement fed from sponsored_ads.
 */
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  FEED_PAGE_SIZE,
  JOB_CATEGORIES,
  JOB_TYPE_LABELS,
  type JobFeedFilters,
  type JobFeedRow,
  type JobType,
  type PersonCard,
} from "@kajkori/shared";
import { useAuth } from "../lib/auth";
import { fetchFeedPage, fetchFollowingPeople, fetchPeople } from "../lib/api";
import JobPostCard from "./job-post-card";
import AdSlot, { SponsoredLabel } from "./ad-slot";
import Avatar from "./avatar";
import VerifyBadge from "./verify-badge";
import EmptyState from "./empty-state";
import ErrorRetry from "./error-retry";
import { FeedSkeleton } from "./skeletons";
import { IconLocation, IconPeople, IconSearch } from "./icons";

type Tab = "all" | "jobs" | "people" | "following";

export function PersonCardItem({ person }: { person: PersonCard }) {
  const { user } = useAuth();
  const [following, setFollowing] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let alive = true;
    import("../lib/api").then(({ fetchFollowState }) =>
      fetchFollowState(user.id, person.id).then((f) => alive && setFollowing(f)),
    );
    return () => {
      alive = false;
    };
  }, [user, person.id]);

  async function toggle() {
    if (!user) {
      setErr("ফলো করতে লগ ইন করুন।");
      return;
    }
    const { toggleFollow } = await import("../lib/api");
    const res = await toggleFollow(user.id, person.id);
    if (res.error) setErr(res.error);
    else {
      setFollowing(res.following);
      setErr(null);
    }
  }

  return (
    <article className="postCard card">
      <header className="postHead">
        <Link href={`/profile/${person.id}`}>
          <Avatar name={person.full_name || "ব্যবহারকারী"} src={person.avatar_url} size={44} />
        </Link>
        <div className="postWho">
          <b>
            <Link href={`/profile/${person.id}`} style={{ color: "inherit" }}>
              {person.full_name || "নাম দেওয়া হয়নি"}
            </Link>
            {person.is_verified && <VerifyBadge />}
          </b>
          <small>
            {person.username ? `@${person.username}` : ""}
            {person.location ? ` · ${person.location}` : ""}
          </small>
        </div>
      </header>
      <div className="postBody">
        <p className="postText">{person.bio || "এখনো জীবনবৃত্ত লেখা হয়নি।"}</p>
        {person.skills.length > 0 && (
          <div className="personSkills">
            {person.skills.map((s) => (
              <span key={s} className="chip">
                {s}
              </span>
            ))}
          </div>
        )}
      </div>
      {err && (
        <p className="postNotice" role="alert">
          {err}
        </p>
      )}
      <footer className="postActions">
        <button className={`btn btnSm ${following ? "btnPrimary" : "btnSoft"}`} onClick={toggle}>
          {following ? "ফলো করছেন" : "ফলো করুন"}
        </button>
        <Link href={`/profile/${person.id}`} className="btn btnGhost btnSm">
          প্রোফাইল দেখুন
        </Link>
      </footer>
    </article>
  );
}

export default function Feed({
  showFilters = false,
  fixedCategory = "",
}: {
  showFilters?: boolean;
  fixedCategory?: string;
}) {
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>("all");
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [category, setCategory] = useState(fixedCategory);
  const [jobType, setJobType] = useState<JobType | "">("");
  const [remote, setRemote] = useState(false);
  const [sort, setSort] = useState<"latest" | "budget" | "deadline">("latest");

  const [jobs, setJobs] = useState<JobFeedRow[]>([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [people, setPeople] = useState<PersonCard[]>([]);
  const [following, setFollowing] = useState<PersonCard[]>([]);
  const [peopleLoading, setPeopleLoading] = useState(false);

  const sentinelRef = useRef<HTMLDivElement>(null);
  const loadLock = useRef(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q), 350);
    return () => clearTimeout(t);
  }, [q]);

  const loadJobs = useCallback(
    async (nextPage: number) => {
      if (loadLock.current) return;
      loadLock.current = true;
      if (nextPage === 0) setLoading(true);
      const filters: JobFeedFilters = {
        q: debouncedQ || undefined,
        categorySlug: category || undefined,
        jobType: jobType || undefined,
        remote: remote || undefined,
        sort,
      };
      const { rows, error: err } = await fetchFeedPage(filters, nextPage);
      loadLock.current = false;
      if (err) {
        setError(err);
        setLoading(false);
        return;
      }
      setError(null);
      setJobs((prev) => (nextPage === 0 ? rows : [...prev, ...rows]));
      setHasMore(rows.length === FEED_PAGE_SIZE);
      setPage(nextPage);
      setLoading(false);
    },
    [debouncedQ, category, jobType, remote, sort],
  );

  useEffect(() => {
    void loadJobs(0);
  }, [loadJobs]);

  useEffect(() => {
    if (tab !== "people" && tab !== "following") return;
    const requested = tab;
    let alive = true;
    setPeopleLoading(true);
    const fn =
      requested === "people"
        ? fetchPeople({ q: debouncedQ || undefined })
        : user
          ? fetchFollowingPeople(user.id)
          : Promise.resolve({ rows: [] as PersonCard[], error: null });
    fn.then(({ rows, error: err }) => {
      if (!alive) return;
      if (err) setError(err);
      else if (requested === "people") setPeople(rows);
      else setFollowing(rows);
      setPeopleLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [tab, debouncedQ, user]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || tab !== "jobs" && tab !== "all") return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasMore && !loading && !error) void loadJobs(page + 1);
      },
      { rootMargin: "400px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [hasMore, loading, error, page, loadJobs, tab]);

  const showJobTabs = tab === "all" || tab === "jobs";

  return (
    <>
      <div className="feedTabs" role="tablist" aria-label="ফিড ফিল্টার">
        {(
          [
            ["all", "সব"],
            ["jobs", "কাজ"],
            ["people", "মানুষ"],
            ["following", "ফলোয়িং"],
          ] as [Tab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            className={tab === id ? "active" : ""}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
        <select
          className="sortBtn"
          aria-label="সাজান"
          value={sort}
          onChange={(e) => setSort(e.target.value as typeof sort)}
        >
          <option value="latest">সর্বশেষ</option>
          <option value="budget">বাজেট</option>
          <option value="deadline">ডেডলাইন</option>
        </select>
      </div>

      {showFilters && (
        <section className="card sectionCard" aria-label="ফিল্টার" style={{ display: "grid", gap: 12 }}>
          <div className="searchInputRow">
            <span className="searchInputIcon">
              <IconSearch />
            </span>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="কাজ খুঁজুন — শিরোনাম বা বিবরণ…"
              aria-label="কাজ খুঁজুন"
            />
          </div>
          <div className="chipCloud">
            <button className={`chip ${!category ? "active" : ""}`} onClick={() => setCategory("")}>
              সব ক্যাটাগরি
            </button>
            {JOB_CATEGORIES.map((c) => (
              <button
                key={c.slug}
                className={`chip ${category === c.slug ? "active" : ""}`}
                onClick={() => setCategory((v) => (v === c.slug ? "" : c.slug))}
              >
                {c.nameBn}
              </button>
            ))}
          </div>
          <div className="chipCloud">
            <button className={`chip ${!jobType ? "active" : ""}`} onClick={() => setJobType("")}>
              সব ধরন
            </button>
            {(Object.keys(JOB_TYPE_LABELS) as JobType[]).map((t) => (
              <button
                key={t}
                className={`chip ${jobType === t ? "active" : ""}`}
                onClick={() => setJobType((v) => (v === t ? "" : t))}
              >
                {JOB_TYPE_LABELS[t]}
              </button>
            ))}
            <button className={`chip ${remote ? "active" : ""}`} onClick={() => setRemote((v) => !v)}>
              শুধু রিমোট
            </button>
          </div>
        </section>
      )}

      {error && <ErrorRetry message={error} onRetry={() => void loadJobs(0)} />}

      {showJobTabs && (
        <>
          {loading && page === 0 && !error ? (
            <FeedSkeleton />
          ) : jobs.length === 0 && !error ? (
            <EmptyState
              icon={<IconSearch />}
              title="কোনো কাজ পাওয়া যায়নি"
              action={
                debouncedQ || category || jobType || remote ? (
                  <button
                    className="btn btnSoft"
                    onClick={() => {
                      setQ("");
                      setCategory("");
                      setJobType("");
                      setRemote(false);
                    }}
                  >
                    ফিল্টার মুছুন
                  </button>
                ) : (
                  <Link href="/" className="btn btnPrimary">
                    কাজ পোস্ট করুন
                  </Link>
                )
              }
            >
              {debouncedQ ? `“${debouncedQ}” সম্পর্কে কিছু পাওয়া যায়নি।` : "এখনো কোনো খোলা কাজ যোগ হয়নি।"}
            </EmptyState>
          ) : (
            <>
              {jobs.map((j, i) => (
                <div key={j.id}>
                  <JobPostCard job={j} onChanged={() => void loadJobs(0)} />
                  {i === 1 && (
                    <div className="feedAdWrap">
                      <div className="railAdHead">
                        <SponsoredLabel compact />
                      </div>
                      <AdSlot variant="feed" max={1} />
                    </div>
                  )}
                </div>
              ))}
              {hasMore && (
                <div ref={sentinelRef} style={{ textAlign: "center", padding: 16 }}>
                  <button className="btn btnSoft" onClick={() => void loadJobs(page + 1)} disabled={loading}>
                    {loading ? "লোড হচ্ছে…" : "আরও কাজ দেখুন"}
                  </button>
                </div>
              )}
              {!hasMore && jobs.length > 0 && (
                <p className="formNote" style={{ textAlign: "center" }}>
                  সব কাজ দেখা হয়েছে।
                </p>
              )}
            </>
          )}
        </>
      )}

      {tab === "people" &&
        (peopleLoading ? (
          <FeedSkeleton count={2} />
        ) : people.length === 0 ? (
          <EmptyState icon={<IconPeople />} title="কোনো মানুষ পাওয়া যায়নি">
            নাম, স্কিল বা অবস্থান দিয়ে আবার খুঁজুন।
          </EmptyState>
        ) : (
          people.map((p) => <PersonCardItem key={p.id} person={p} />)
        ))}

      {tab === "following" &&
        (!user ? (
          <EmptyState icon={<IconPeople />} title="ফলোয়িং দেখতে লগ ইন করুন">
            <Link href="/login">লগ ইন করুন</Link>
          </EmptyState>
        ) : peopleLoading ? (
          <FeedSkeleton count={2} />
        ) : following.length === 0 ? (
          <EmptyState icon={<IconPeople />} title="আপনার ফলোয়িং এখনো খালি">
            মানুষ খুঁজে ফলো করলে তাদের কাজ এখানে দেখা যাবে।
            <br />
            <Link href="/find-people" className="btn btnPrimary" style={{ marginTop: 8 }}>
              মানুষ খুঁজুন
            </Link>
          </EmptyState>
        ) : (
          following.map((p) => <PersonCardItem key={p.id} person={p} />)
        ))}
    </>
  );
}
