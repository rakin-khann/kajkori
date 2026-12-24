"use client";

/**
 * Full-screen search (Ctrl/Cmd+K) — real Supabase queries against job_feed
 * and profiles with a short debounce; honest empty state.
 */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { formatBudgetRange, type JobFeedRow, type PersonCard } from "@kajkori/shared";
import { fetchFeedPage, fetchPeople } from "../lib/api";
import Avatar from "./avatar";
import VerifyBadge from "./verify-badge";
import { IconClose, IconSearch } from "./icons";

type Tab = "jobs" | "people";

export default function SearchOverlay({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<Tab>("jobs");
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const [jobs, setJobs] = useState<JobFeedRow[]>([]);
  const [people, setPeople] = useState<PersonCard[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    if (!debounced) {
      setJobs([]);
      setPeople([]);
      setError(null);
      return;
    }
    let alive = true;
    setLoading(true);
    Promise.all([fetchFeedPage({ q: debounced }, 0), fetchPeople({ q: debounced })])
      .then(([j, p]) => {
        if (!alive) return;
        setJobs(j.rows.slice(0, 6));
        setPeople(p.rows.slice(0, 6));
        setError(j.error ?? p.error);
        setLoading(false);
      })
      .catch(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [debounced]);

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label="খুঁজুন">
      <div className="overlayBack" onClick={onClose} />
      <div className="searchPanel">
        <div className="searchInputRow">
          <span className="searchInputIcon">
            <IconSearch />
          </span>
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="কাজ, মানুষ বা স্কিল খুঁজুন…"
            aria-label="অনুসন্ধান"
          />
          <button className="iconBtn" onClick={onClose} aria-label="বন্ধ">
            <IconClose />
          </button>
        </div>

        <div className="searchTabs" role="tablist">
          <button role="tab" aria-selected={tab === "jobs"} className={tab === "jobs" ? "active" : ""} onClick={() => setTab("jobs")}>
            কাজ
          </button>
          <button
            role="tab"
            aria-selected={tab === "people"}
            className={tab === "people" ? "active" : ""}
            onClick={() => setTab("people")}
          >
            মানুষ
          </button>
        </div>

        <div className="searchResults">
          {!debounced && <p className="searchFoot">কী খুঁজছেন? যেমন: ডেলিভারি, ঢাকা, ডিজাইন…</p>}
          {loading && <p className="searchFoot">খোঁজা হচ্ছে…</p>}
          {error && <p className="fieldErr">{error}</p>}
          {debounced && !loading && tab === "jobs" && jobs.length === 0 && (
            <p className="searchFoot">কোনো কাজ পাওয়া যায়নি।</p>
          )}
          {debounced && !loading && tab === "people" && people.length === 0 && (
            <p className="searchFoot">কোনো মানুষ পাওয়া যায়নি।</p>
          )}

          {tab === "jobs" &&
            jobs.map((j) => (
              <Link key={j.id} href={`/find-work/${j.id}`} className="searchThumb" onClick={onClose}>
                <span className="trendThumb" aria-hidden>
                  {(j.category_name || j.title).slice(0, 1)}
                </span>
                <span className="trendText">
                  <b>{j.title}</b>
                  <small>
                    {formatBudgetRange(j.budget_min, j.budget_max, j.budget_note)} · {j.location ?? "যেকোনো স্থান"}
                  </small>
                </span>
              </Link>
            ))}

          {tab === "people" &&
            people.map((p) => (
              <Link key={p.id} href={`/profile/${p.id}`} className="searchThumb" onClick={onClose}>
                <Avatar name={p.full_name || "ব্যবহারকারী"} src={p.avatar_url} size={40} />
                <span className="trendText">
                  <b>
                    {p.full_name || "নাম নেই"} {p.is_verified && <VerifyBadge size={13} />}
                  </b>
                  <small>{p.location || p.bio?.slice(0, 50) || "প্রোফাইল"}</small>
                </span>
              </Link>
            ))}
        </div>

        <div className="searchFoot">
          <kbd>Esc</kbd> দিয়ে বন্ধ করুন · ফলাফল সরাসরি ডেটাবেস থেকে
        </div>
      </div>
    </div>
  );
}
