"use client";

/**
 * Data-driven sponsored ad slot — renders only active ads whose schedule
 * covers now() (enforced again by RLS). Tracks impressions/clicks via the
 * restricted RPCs (no billing, no invented stats). Keeps the "স্পন্সরড"
 * label. Renders nothing when no live ad exists (honest empty, no fake ad).
 */
import { useEffect, useRef, useState } from "react";
import { AD_PLACEMENT_LABELS, relativeTimeBn, type AdPlacement, type SponsoredAd } from "@kajkori/shared";
import { fetchLiveAds, trackAdClick, trackAdImpression } from "../lib/api";

export function SponsoredLabel({ compact = false }: { compact?: boolean }) {
  return <span className={`sponsoredLabel ${compact ? "compact" : ""}`}>স্পন্সরড</span>;
}

export default function AdSlot({
  variant,
  className = "",
  max = 2,
}: {
  variant: AdPlacement;
  className?: string;
  max?: number;
}) {
  const [ads, setAds] = useState<SponsoredAd[] | null>(null);
  const seenRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    let alive = true;
    fetchLiveAds(variant).then(({ rows }) => {
      if (alive) setAds(rows.slice(0, max));
    });
    return () => {
      alive = false;
    };
  }, [variant, max]);

  useEffect(() => {
    if (!ads) return;
    for (const ad of ads) {
      if (!seenRef.current.has(ad.id)) {
        seenRef.current.add(ad.id);
        void trackAdImpression(ad.id);
      }
    }
  }, [ads]);

  if (!ads || ads.length === 0) return null;

  async function open(ad: SponsoredAd) {
    await trackAdClick(ad.id);
    window.open(ad.target_url, "_blank", "noopener,noreferrer");
  }

  return (
    <aside className={`adSlot ad-${variant} ${className}`} aria-label={`স্পন্সরড বিজ্ঞাপন (${AD_PLACEMENT_LABELS[variant]})`}>
      <div className="adSlotHead">
        <SponsoredLabel compact />
        <span className="adSlotHint">{AD_PLACEMENT_LABELS[variant]}</span>
      </div>
      {ads.map((ad) => (
        <article key={ad.id} className="adCard">
          <button className="adCardBody" onClick={() => open(ad)}>
            <b>{ad.title}</b>
            {ad.body && <p>{ad.body}</p>}
            <small>{relativeTimeBn(ad.created_at)} · ক্লিক করে দেখুন →</small>
          </button>
        </article>
      ))}
    </aside>
  );
}
