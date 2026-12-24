/**
 * Reserved advertising placements (future revenue system).
 * No real ads are served — these are inert, clearly-labelled placeholders so
 * organic content can never be confused with sponsored content later.
 * "স্পন্সরড" label styles are ready for when admins enable campaigns.
 */

export type AdVariant = "right_sidebar" | "feed" | "sidebar_banner" | "mobile_feed";

const LABEL: Record<AdVariant, string> = {
  right_sidebar: "স্পন্সরড কার্ড",
  feed: "স্পন্সরড পোস্ট",
  sidebar_banner: "ব্যানার স্পেস",
  mobile_feed: "মোবাইল স্পন্সরড",
};

export function SponsoredLabel({ compact = false }: { compact?: boolean }) {
  return <span className={`sponsoredLabel ${compact ? "compact" : ""}`}>স্পন্সরড</span>;
}

export default function AdSlot({ variant, className = "" }: { variant: AdVariant; className?: string }) {
  return (
    <aside
      className={`adSlot ad-${variant} ${className}`}
      aria-label={`বিজ্ঞাপনের সংরক্ষিত স্থান (${LABEL[variant]})`}
    >
      <span className="adSlotTag">{LABEL[variant]}</span>
      <span className="adSlotHint">বিজ্ঞাপনের জায়গা সংরক্ষিত</span>
    </aside>
  );
}
