import AppShell from "../../components/app-shell";
import Avatar from "../../components/avatar";
import RightRail from "../../components/right-rail";
import { DEMO_PEOPLE, DEMO_JOBS, toBnDigits } from "@kajkori/shared";
import { IconEdit, IconLocation, IconVerified } from "../../components/icons";

export const metadata = { title: "প্রোফাইল" };

const me = DEMO_PEOPLE[0];

export default function ProfilePage() {
  return (
    <AppShell rail={<RightRail />}>
      <section className="profileCard card">
        <div className="profileCover" />
        <div className="profileMain">
          <span className="profileAvatar">
            <Avatar name={me.name} size={112} />
          </span>
          <h1 className="profileName">
            {me.name}
            <IconVerified width={20} height={20} />
          </h1>
          <div className="profileHandle">@{me.username}</div>
          <p className="profileBio">
            {me.headline}। ছোট ও মাঝারি ব্যবসার জন্য ওয়েবসাইট ও ইউআই ডিজাইন করি। কাজ নিয়ে সৎ ও সময়নিষ্ঠ — বাংলাদেশের
            যেকোনো প্রান্তে রিমোটে কাজ করা যায়।
          </p>
          <div className="profileMeta">
            <span>
              <IconLocation width={15} height={15} /> {me.location}
            </span>
            <span>🌐 {me.skills.join(" · ")}</span>
            <span>📅 যোগদান: জানুয়ারি ২০২৬</span>
          </div>
          <div className="profileStats">
            <div>
              <b>{toBnDigits(18)}</b>
              <small>সম্পন্ন কাজ</small>
            </div>
            <div>
              <b>৪.৯ ★</b>
              <small>রেটিং (২৩)</small>
            </div>
            <div>
              <b>{toBnDigits(312)}</b>
              <small>ফলোয়ার</small>
            </div>
            <div>
              <b>{toBnDigits(86)}</b>
              <small>ফলোয়িং</small>
            </div>
          </div>
          <div className="profileActions">
            <button className="btn btnPrimary">
              <IconEdit /> প্রোফাইল সম্পাদনা
            </button>
            <button className="btn btnGhost">শেয়ার</button>
          </div>
        </div>
      </section>

      <div className="tabBar card" role="tablist">
        <button role="tab" aria-selected="true" className="active">
          পোস্ট
        </button>
        <button role="tab">পরিচিতি</button>
        <button role="tab">স্কিল</button>
        <button role="tab">রিভিউ ({toBnDigits(23)})</button>
      </div>

      <section className="card sectionCard">
        <h2>দক্ষতা ও সেবা</h2>
        <div className="skillRow">
          {["UI/UX ডিজাইন", "React", "SEO", "ল্যান্ডিং পেজ", "ওয়ার্ডপ্রেস", "বাংলা টাইপোগ্রাফি"].map((s) => (
            <span key={s} className="chip">
              {s}
            </span>
          ))}
        </div>
      </section>

      <section className="card sectionCard">
        <h2>সাম্প্রতিক পোস্ট</h2>
        <p style={{ color: "var(--muted)", fontSize: 13.5 }}>
          {DEMO_JOBS[0].title} — {DEMO_JOBS[0].budgetLabel}
        </p>
      </section>

      <p className="statusLine" style={{ textAlign: "center" }}>
        প্রোফাইলটি ইন্টারফেস প্রিভিউ। সম্পাদনা ও রিভিউ সিস্টেম Part 2-তে লাইভ হবে।
      </p>
    </AppShell>
  );
}
