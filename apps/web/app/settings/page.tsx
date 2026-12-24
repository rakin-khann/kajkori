"use client";

/** Settings foundation: account, notifications, privacy, language tabs. */
import { useState } from "react";
import AppShell from "../../components/app-shell";
import { IconBell, IconGlobe, IconLock, IconUser } from "../../components/icons";

type Tab = "account" | "notifications" | "privacy" | "language";

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: "account", label: "অ্যাকাউন্ট", icon: <IconUser /> },
  { id: "notifications", label: "নোটিফিকেশন", icon: <IconBell /> },
  { id: "privacy", label: "গোপনীয়তা", icon: <IconLock /> },
  { id: "language", label: "ভাষা", icon: <IconGlobe /> },
];

function Switch({ defaultOn = false, label }: { defaultOn?: boolean; label: string }) {
  const [on, setOn] = useState(defaultOn);
  return (
    <button
      className="switch"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => setOn((v) => !v)}
    />
  );
}

export default function SettingsPage() {
  const [tab, setTab] = useState<Tab>("account");

  return (
    <AppShell wide>
      <div className="pageHead card sectionCard">
        <div>
          <h1>সেটিংস</h1>
          <p>অ্যাকাউন্ট, নোটিফিকেশন ও গোপনীয়তা নিয়ন্ত্রণ করুন।</p>
        </div>
      </div>

      <div className="settingsLayout">
        <nav className="settingsNav card" aria-label="সেটিংস বিভাগ">
          {TABS.map((t) => (
            <button key={t.id} className={tab === t.id ? "active" : ""} onClick={() => setTab(t.id)}>
              {t.icon} {t.label}
            </button>
          ))}
        </nav>

        <section className="card sectionCard">
          {tab === "account" && (
            <>
              <h2>অ্যাকাউন্ট</h2>
              <label className="field">
                <span>পূর্ণ নাম</span>
                <input defaultValue="রাকিন খান" />
              </label>
              <label className="field" style={{ marginTop: 12 }}>
                <span>ইউজারনেম</span>
                <input defaultValue="rakin" />
              </label>
              <label className="field" style={{ marginTop: 12 }}>
                <span>ইমেইল</span>
                <input type="email" defaultValue="rakin@example.com" disabled />
              </label>
              <p className="formNote" style={{ marginTop: 14 }}>
                ইমেইল পরিবর্তন ও পাসওয়ার্ড রিসেট Supabase Auth-এ সংযোগের পর চালু হবে। এখন কোনো পরিবর্তন সংরক্ষিত হচ্ছে না।
              </p>
              <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
                <button className="btn btnPrimary">সংরক্ষণ</button>
                <button className="btn btnGhost">বাতিল</button>
              </div>
            </>
          )}

          {tab === "notifications" && (
            <>
              <h2>নোটিফিকেশন</h2>
              <div className="settingRow">
                <div>
                  <b>কন্টাক্ট রিকোয়েস্ট</b>
                  <small>কেউ কাজে আগ্রহ দেখালে জানাবে</small>
                </div>
                <Switch defaultOn label="কন্টাক্ট রিকোয়েস্ট নোটিফিকেশন" />
              </div>
              <div className="settingRow">
                <div>
                  <b>নতুন মেসেজ</b>
                  <small>মেসেজ এলে সতর্কতা পাবেন</small>
                </div>
                <Switch defaultOn label="মেসেজ নোটিফিকেশন" />
              </div>
              <div className="settingRow">
                <div>
                  <b>কাজের সুপারিশ</b>
                  <small>আপনার দক্ষতার সঙ্গে মানানসই কাজ</small>
                </div>
                <Switch label="কাজের সুপারিশ" />
              </div>
              <div className="settingRow">
                <div>
                  <b>ইমেইল ডাইজেস্ট</b>
                  <small>সপ্তাহে একবার সংক্ষিপ্ত সারসংক্ষেপ</small>
                </div>
                <Switch label="ইমেইল ডাইজেস্ট" />
              </div>
            </>
          )}

          {tab === "privacy" && (
            <>
              <h2>গোপনীয়তা ও নিরাপত্তা</h2>
              <div className="settingRow">
                <div>
                  <b>প্রোফাইল সার্চে দেখা যাক</b>
                  <small>অনুসন্ধানে আপনার প্রোফাইল এখানে আসবে</small>
                </div>
                <Switch defaultOn label="সার্চে প্রোফাইল" />
              </div>
              <div className="settingRow">
                <div>
                  <b>অনলাইন অবস্থা দেখান</b>
                  <small>অন্যরা দেখতে পাবেন আপনি অনলাইন আছেন কিনা</small>
                </div>
                <Switch defaultOn label="অনলাইন অবস্থা" />
              </div>
              <div className="settingRow">
                <div>
                  <b>যাচাইকরণ ডকুমেন্ট</b>
                  <small>এনআইডি/পাসপোর্ট সবসময় ব্যক্তিগত ভাণ্ডারে থাকে — কখনো প্রকাশিত হয় না</small>
                </div>
                <span className="chip">🔒 সবসময় ব্যক্তিগত</span>
              </div>
              <div className="settingRow">
                <div>
                  <b>অ্যাকাউন্ট মুছে ফেলা</b>
                  <small>এই কাজটি অপরিবর্তনীয় — Part 2-তে যাচাইসহ চালু হবে</small>
                </div>
                <button className="btn btnGhost btnSm" disabled>
                  মুছে ফেলুন
                </button>
              </div>
            </>
          )}

          {tab === "language" && (
            <>
              <h2>ভাষা</h2>
              <div className="settingRow">
                <div>
                  <b>ইন্টারফেস ভাষা</b>
                  <small>বাংলা প্রাথমিক; ইংরেজি সমর্থনের ভিত্তি তৈরি</small>
                </div>
                <select defaultValue="bn" style={{ padding: "9px 12px", borderRadius: 10, border: "1px solid var(--border-strong)" }}>
                  <option value="bn">বাংলা</option>
                  <option value="en" disabled>
                    English (ভবিষ্যতে)
                  </option>
                </select>
              </div>
              <div className="settingRow">
                <div>
                  <b>সংখ্যা ও মুদ্রা</b>
                  <small>৳ এবং বাংলা সংখ্যা (১২৩ → ১২৩)</small>
                </div>
                <span className="chip">বাংলা</span>
              </div>
            </>
          )}
        </section>
      </div>
    </AppShell>
  );
}
