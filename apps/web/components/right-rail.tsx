/**
 * Right rail: trending jobs, people online, suggested people, popular
 * categories and reserved ad placements. Server-rendered static content.
 */
import Link from "next/link";
import { DEMO_JOBS, DEMO_PEOPLE, JOB_CATEGORIES, toBnDigits } from "@kajkori/shared";
import Avatar from "./avatar";
import AdSlot, { SponsoredLabel } from "./ad-slot";
import { IconArrowRight, IconFlame, IconVerified } from "./icons";

export default function RightRail() {
  const trending = DEMO_JOBS.slice(0, 5);
  const online = DEMO_PEOPLE.filter((p) => p.online);
  const suggested = DEMO_PEOPLE.filter((p) => !p.online).concat(DEMO_PEOPLE.slice(0, 2)).slice(0, 3);

  return (
    <div className="railInner">
      <section className="railCard card">
        <h2 className="railTitle">
          <IconFlame width={18} height={18} /> ট্রেন্ডিং কাজ
        </h2>
        <ul className="trendList">
          {trending.map((j) => (
            <li key={j.id}>
              <Link href="/find-work">
                <span className="trendThumb" aria-hidden>
                  {j.categoryName.slice(0, 1)}
                </span>
                <span className="trendText">
                  <b>{j.title}</b>
                  <small>
                    {j.budgetLabel} · {j.location}
                  </small>
                </span>
                <IconArrowRight className="trendArrow" width={16} height={16} />
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/find-work" className="railMore">
          আরও দেখুন <span aria-hidden>→</span>
        </Link>
      </section>

      <section className="railCard card">
        <h2 className="railTitle">
          <span className="liveDot" aria-hidden /> অনলাইন এখন
        </h2>
        <div className="onlineRow">
          {online.map((p) => (
            <Link href="/find-people" key={p.id} title={p.name}>
              <Avatar name={p.name} size={40} online />
            </Link>
          ))}
          <span className="onlineMore">+{toBnDigits(42)}</span>
        </div>
      </section>

      <section className="railCard card">
        <h2 className="railTitle">প্রস্তাবিত মানুষ</h2>
        <ul className="suggestList">
          {suggested.map((p) => (
            <li key={p.id}>
              <Avatar name={p.name} size={42} />
              <span>
                <b>
                  {p.name}
                  {p.verified && <IconVerified width={13} height={13} className="inlineVerified" />}
                </b>
                <small>{p.headline}</small>
              </span>
              <button className="btn btnSoft btnSm">ফলো</button>
            </li>
          ))}
        </ul>
      </section>

      <section className="railCard card">
        <h2 className="railTitle">জনপ্রিয় ক্যাটাগরি</h2>
        <div className="chipCloud">
          {JOB_CATEGORIES.slice(0, 8).map((c) => (
            <Link href="/find-work" key={c.slug} className="chip">
              {c.nameBn}
            </Link>
          ))}
        </div>
      </section>

      <section className="railCard card adRail">
        <div className="railAdHead">
          <SponsoredLabel compact />
        </div>
        <AdSlot variant="right_sidebar" />
      </section>

      <section className="railCard adBannerWrap">
        <AdSlot variant="sidebar_banner" />
      </section>

      <p className="railFoot">
        <b>KajKori</b> · কাজ হোক সহজে · <Link href="/help">সাহায্য</Link> ·{" "}
        <Link href="/settings">গোপনীয়তা</Link>
      </p>
    </div>
  );
}
