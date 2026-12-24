import AppShell from "../../components/app-shell";
import RightRail from "../../components/right-rail";
import PostComposer from "../../components/post-composer";
import Feed from "../../components/feed";
import { JOB_CATEGORIES } from "@kajkori/shared";

export const metadata = { title: "কাজ খুঁজুন" };

export default function FindWorkPage() {
  return (
    <AppShell rail={<RightRail />}>
      <div className="pageHead card sectionCard">
        <div>
          <h1>কাজ খুঁজুন</h1>
          <p>আপনার দক্ষতা ও এলাকার সঙ্গে মানানসই কাজ খুঁজে নিন।</p>
        </div>
        <a className="btn btnPrimary" href="/">
          + কাজ পোস্ট করুন
        </a>
      </div>

      <section className="card sectionCard" aria-label="ক্যাটাগরি ফিল্টার">
        <h2>ক্যাটাগরি</h2>
        <div className="chipCloud">
          <button className="chip" style={{ background: "var(--primary)", color: "#fff" }}>
            সব
          </button>
          {JOB_CATEGORIES.map((c) => (
            <button key={c.slug} className="chip">
              {c.nameBn}
            </button>
          ))}
        </div>
      </section>

      <PostComposer />
      <Feed />
    </AppShell>
  );
}
