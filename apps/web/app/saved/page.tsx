import AppShell from "../../components/app-shell";
import { IconBookmark } from "../../components/icons";

export const metadata = { title: "সেভ করা পোস্ট" };

export default function SavedPage() {
  return (
    <AppShell wide>
      <div className="pageHead card sectionCard">
        <div>
          <h1>সেভ করা পোস্ট</h1>
          <p>পরে দেখার জন্য রাখা কাজের পোস্ট।</p>
        </div>
      </div>

      <div className="emptyState card">
        <span className="emptyIcon">
          <IconBookmark />
        </span>
        <b>এখনো কিছু সেভ করেননি</b>
        <p>ফিডে যেকোনো পোস্টের “সেভ” বাটন চাপলে সেটি এখানে জমা হবে।</p>
        <a className="btn btnPrimary" href="/">
          ফিডে ফিরে যান
        </a>
      </div>
    </AppShell>
  );
}
