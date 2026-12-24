"use client";

/** Find people — real profiles via fetchPeople with search + skill + verified filters. */
import { useEffect, useState } from "react";
import type { PersonCard } from "@kajkori/shared";
import { fetchPeople } from "../../lib/api";
import AppShell from "../../components/app-shell";
import RightRail from "../../components/right-rail";
import EmptyState from "../../components/empty-state";
import ErrorRetry from "../../components/error-retry";
import { PersonCardItem } from "../../components/feed";
import { FeedSkeleton } from "../../components/skeletons";
import { IconPeople, IconSearch, IconVerified } from "../../components/icons";

export default function FindPeoplePage() {
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const [skill, setSkill] = useState("");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [rows, setRows] = useState<PersonCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q), 350);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    fetchPeople({ q: debounced || undefined, skill: skill || undefined, verifiedOnly }).then(({ rows: data, error: err }) => {
      if (!alive) return;
      if (err) setError(err);
      else {
        setError(null);
        setRows(data);
      }
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [debounced, skill, verifiedOnly]);

  return (
    <AppShell rail={<RightRail />}>
      <div className="pageHead">
        <h1>মানুষ খুঁজুন</h1>
        <p>দক্ষ মানুষ ও কাজদাতাদের প্রোফাইল ঘুরে দেখুন — সব তথ্য সরাসরি ডেটাবেস থেকে।</p>
      </div>

      <section className="card sectionCard" aria-label="সার্চ ও ফিল্টার" style={{ display: "grid", gap: 12 }}>
        <div className="searchInputRow">
          <span className="searchInputIcon">
            <IconSearch />
          </span>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="নাম, ইউজারনেম বা অবস্থান দিয়ে খুঁজুন…"
            aria-label="মানুষ খুঁজুন"
          />
        </div>
        <div className="chipCloud">
          <input
            value={skill}
            onChange={(e) => setSkill(e.target.value)}
            placeholder="স্কিল (যেমন: ফিগমা)"
            aria-label="স্কিল দিয়ে খুঁজুন"
            style={{ maxWidth: 220 }}
          />
          <button
            className={`chip ${verifiedOnly ? "active" : ""}`}
            onClick={() => setVerifiedOnly((v) => !v)}
            aria-pressed={verifiedOnly}
          >
            <IconVerified width={14} height={14} /> শুধু যাচাইকৃত
          </button>
          {(q || skill || verifiedOnly) && (
            <button
              className="chip"
              onClick={() => {
                setQ("");
                setSkill("");
                setVerifiedOnly(false);
              }}
            >
              ফিল্টার মুছুন
            </button>
          )}
        </div>
      </section>

      {error && <ErrorRetry message={error} onRetry={() => setQ((v) => `${v} `.trim())} />}

      {loading ? (
        <FeedSkeleton count={3} />
      ) : rows.length === 0 ? (
        <EmptyState icon={<IconPeople />} title="কোনো মানুষ পাওয়া যায়নি">
          অন্য নাম বা স্কিল দিয়ে খুঁজুন।
        </EmptyState>
      ) : (
        rows.map((p) => <PersonCardItem key={p.id} person={p} />)
      )}
    </AppShell>
  );
}
