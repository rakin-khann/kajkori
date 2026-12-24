"use client";

/**
 * Full-screen search experience (Ctrl/Cmd+K) with Jobs / People / Skills tabs.
 * Searches the local demo dataset for now; the same UI is wired to Supabase
 * full-text search once Part 2 connects live data.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { DEMO_JOBS, DEMO_PEOPLE, JOB_CATEGORIES, toBnDigits } from "@kajkori/shared";
import Avatar from "./avatar";
import { IconClose, IconSearch } from "./icons";

type Tab = "jobs" | "people" | "skills";

export default function SearchOverlay({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<Tab>("jobs");
  const [q, setQ] = useState("");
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

  const query = q.trim().toLowerCase();

  const jobResults = useMemo(
    () =>
      query.length === 0
        ? DEMO_JOBS.slice(0, 4)
        : DEMO_JOBS.filter(
            (j) =>
              j.title.toLowerCase().includes(query) ||
              j.description.toLowerCase().includes(query) ||
              j.categoryName.includes(query) ||
              j.location.toLowerCase().includes(query),
          ),
    [query],
  );

  const peopleResults = useMemo(
    () =>
      query.length === 0
        ? DEMO_PEOPLE.slice(0, 4)
        : DEMO_PEOPLE.filter(
            (p) =>
              p.name.toLowerCase().includes(query) ||
              p.username.toLowerCase().includes(query) ||
              p.headline.toLowerCase().includes(query) ||
              p.skills.some((s) => s.toLowerCase().includes(query)),
          ),
    [query],
  );

  const skillResults = useMemo(() => {
    const all = new Map<string, string>();
    JOB_CATEGORIES.forEach((c) => all.set(c.slug, `${c.nameBn} · ক্যাটাগরি`));
    DEMO_PEOPLE.forEach((p) => p.skills.forEach((s) => all.set(s, `${s} · স্কিল`)));
    const entries = [...all.entries()];
    return query.length === 0
      ? entries.slice(0, 6)
      : entries.filter(([k, v]) => k.toLowerCase().includes(query) || v.toLowerCase().includes(query)).slice(0, 8);
  }, [query]);

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label="অনুসন্ধান">
      <button className="overlayBack" onClick={onClose} aria-label="বন্ধ করুন" tabIndex={-1} />
      <div className="searchPanel">
        <div className="searchInputRow">
          <IconSearch className="searchInputIcon" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="কাজ, মানুষ বা স্কিল খুঁজুন…"
            aria-label="অনুসন্ধান"
          />
          <button className="iconBtn" onClick={onClose} aria-label="বন্ধ করুন">
            <IconClose />
          </button>
        </div>

        <div className="searchTabs" role="tablist">
          {(
            [
              ["jobs", "কাজ"],
              ["people", "মানুষ"],
              ["skills", "স্কিল"],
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
        </div>

        <div className="searchResults">
          {tab === "jobs" && (
            <ul>
              {jobResults.length === 0 && <li className="searchEmpty">কোনো কাজ পাওয়া যায়নি।</li>}
              {jobResults.map((j) => (
                <li key={j.id}>
                  <Link href="/find-work" onClick={onClose}>
                    <span className="searchThumb" aria-hidden>
                      {j.categoryName.slice(0, 1)}
                    </span>
                    <span>
                      <b>{j.title}</b>
                      <small>
                        {j.budgetLabel} · {j.location}
                      </small>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {tab === "people" && (
            <ul>
              {peopleResults.length === 0 && <li className="searchEmpty">কোনো মানুষ পাওয়া যায়নি।</li>}
              {peopleResults.map((p) => (
                <li key={p.id}>
                  <Link href="/find-people" onClick={onClose}>
                    <Avatar name={p.name} size={38} />
                    <span>
                      <b>{p.name}</b>
                      <small>
                        {p.headline} · {p.location}
                      </small>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {tab === "skills" && (
            <ul>
              {skillResults.length === 0 && <li className="searchEmpty">কোনো স্কিল পাওয়া যায়নি।</li>}
              {skillResults.map(([k, v]) => (
                <li key={k}>
                  <Link href="/find-work" onClick={onClose}>
                    <span className="searchThumb" aria-hidden>
                      #
                    </span>
                    <span>
                      <b>{k}</b>
                      <small>{v}</small>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <p className="searchFoot">
          {toBnDigits(jobResults.length)}টি কাজ · {toBnDigits(peopleResults.length)}টি প্রোফাইল দেখানো হয়েছে — ডেমো ডেটা
        </p>
      </div>
    </div>
  );
}
