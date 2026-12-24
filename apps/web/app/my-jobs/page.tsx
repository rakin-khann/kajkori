import AppShell from "../../components/app-shell";
import RightRail from "../../components/right-rail";
import { DEMO_JOBS } from "@kajkori/shared";
import { IconBriefcase } from "../../components/icons";

export const metadata = { title: "আমার কাজ" };

export default function MyJobsPage() {
  return (
    <AppShell rail={<RightRail />}>
      <div className="pageHead card sectionCard">
        <div>
          <h1>আমার কাজ</h1>
          <p>আপনার পোস্ট করা কাজ ও চলমান কাজের স্ট্যাটাস এক জায়গায়।</p>
        </div>
        <a className="btn btnPrimary" href="/">
          + নতুন কাজ পোস্ট
        </a>
      </div>

      <div className="tabBar card" role="tablist">
        <button role="tab" aria-selected="true" className="active">
          পোস্ট করা কাজ (০)
        </button>
        <button role="tab">চলমান (০)</button>
        <button role="tab">সম্পন্ন (০)</button>
        <button role="tab">আবেদন (০)</button>
      </div>

      <div className="emptyState card">
        <span className="emptyIcon">
          <IconBriefcase />
        </span>
        <b>এখনো কোনো কাজ পোস্ট করেননি</b>
        <p>
          একটা ছোট পোস্ট দিয়ে শুরু করুন — কাজের শিরোনাম, বাজেট ও লোকেশন দিলে বেশি মানুষ সাড়া দেয়। নিচের নমুনা
          পোস্টগুলো ফিডেও দেখা যায়।
        </p>
        <a className="btn btnPrimary" href="/">
          কাজ পোস্ট করুন
        </a>
      </div>

      <h2 style={{ fontSize: 16, margin: "4px 2px" }}>সাম্প্রতিক নমুনা কাজ</h2>
      {DEMO_JOBS.slice(0, 3).map((j) => (
        <article key={j.id} className="card sectionCard" style={{ marginBottom: 0 }}>
          <b>{j.title}</b>
          <p style={{ color: "var(--muted)", fontSize: 13, marginTop: 4 }}>
            {j.budgetLabel} · {j.location} · {j.categoryName}
          </p>
        </article>
      ))}
    </AppShell>
  );
}
