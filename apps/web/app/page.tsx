"use client";

/**
 * Kajkori home — hero, live stats, post composer, real job feed, right rail.
 * Stats come from the database (open jobs, categories, verified users);
 * zero is shown honestly when the table is empty.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "../lib/auth";
import { fetchHomeStats } from "../lib/api";
import Feed from "../components/feed";
import RightRail from "../components/right-rail";
import PostComposer from "../components/post-composer";
import AppShell from "../components/app-shell";
import { toBnDigits } from "@kajkori/shared";
import { IconBriefcase, IconPeople, IconVerified, IconShield } from "../components/icons";

export default function HomePage() {
  const { isAdmin } = useAuth();
  const [stats, setStats] = useState<{ openJobs: number; categories: number; verifiedUsers: number } | null>(null);

  useEffect(() => {
    fetchHomeStats().then(setStats);
  }, []);

  return (
    <AppShell rail={<RightRail />}>
      <section className="hero card">
        <div>
          <span className="chip chipSoft">সম্পূর্ণ বিনামূল্যে · ফ্রি মার্কেটপ্লেস</span>
          <h1>
            স্থানীয় কাজ খুঁজুন, কর্মী খুঁজুন — <span className="brandGradient">কাজকরি</span>-তে
          </h1>
          <p>
            ডেলিভারি, ডিজাইন, প্রোগ্রামিং, পার্টটাইম রাইড — আপনার এলাকার কাজ এক জায়গায়। পরিচয় যাচাই, সরাসরি
            যোগাযোগ, কোনো মধ্যস্বত্বভোগী নেই।
          </p>
          <div className="heroActions">
            <Link href="/find-work" className="btn btnPrimary btnLg">
              <IconBriefcase width={18} height={18} /> কাজ খুঁজুন
            </Link>
            <Link href="/find-people" className="btn btnGhost btnLg">
              <IconPeople width={18} height={18} /> মানুষ খুঁজুন
            </Link>
          </div>
        </div>
        <div className="statsCard" aria-label="পরিসংখ্যান">
          <div>
            <b>{stats ? toBnDigits(stats.openJobs) : "—"}</b>
            <small>খোলা কাজ</small>
          </div>
          <div>
            <b>{stats ? toBnDigits(stats.categories) : "—"}</b>
            <small>ক্যাটাগরি</small>
          </div>
          <div>
            <b>{stats ? toBnDigits(stats.verifiedUsers) : "—"}</b>
            <small>যাচাইকৃত ব্যবহারকারী</small>
          </div>
        </div>
      </section>

      <PostComposer />
      <Feed />

      {isAdmin && (
        <Link href="/admin" className="adminFab" aria-label="অ্যাডমিন প্যানেল">
          <IconShield /> অ্যাডমিন
        </Link>
      )}
    </AppShell>
  );
}
