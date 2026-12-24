import AppShell from "../../components/app-shell";
import Avatar from "../../components/avatar";
import { DEMO_PEOPLE, relativeTimeBn } from "@kajkori/shared";
import { IconBell, IconSend, IconVerified } from "../../components/icons";

export const metadata = { title: "নোটিফিকেশন" };

const NOTIFS = [
  { id: 1, who: 0, text: "“ওয়েবসাইট ডিজাইন করতে হবে” পোস্টে একজন আগ্রহ দেখিয়েছেন।", time: "2026-12-24T06:45:00Z", unread: true, kind: "contact" as const },
  { id: 2, who: 1, text: "নুসরাত জাহান আপনার প্রোফাইল ফলো করেছেন।", time: "2026-12-24T05:20:00Z", unread: true, kind: "follow" as const },
  { id: 3, who: 2, text: "ভিডিও এডিট কাজটি নিয়ে নতুন একটি মন্তব্য এসেছে।", time: "2026-12-23T18:10:00Z", unread: true, kind: "comment" as const },
  { id: 4, who: 3, text: "আপনার সেভ করা কাজের সময়সীমা আজ শেষ হচ্ছে।", time: "2026-12-23T09:00:00Z", unread: false, kind: "system" as const },
  { id: 5, who: 4, text: "মাহিন রহমান আপনার কন্টাক্ট রিকোয়েস্ট গ্রহণ করেছেন।", time: "2026-12-22T15:30:00Z", unread: false, kind: "contact" as const },
];

export default function NotificationsPage() {
  return (
    <AppShell wide>
      <div className="pageHead card sectionCard">
        <div>
          <h1>নোটিফিকেশন</h1>
          <p>কন্টাক্ট রিকোয়েস্ট, মেসেজ ও কাজের আপডেট।</p>
        </div>
        <button className="btn btnGhost btnSm">সব পড়া হয়েছে</button>
      </div>

      <ul className="notifList card">
        {NOTIFS.map((n) => {
          const p = DEMO_PEOPLE[n.who];
          return (
            <li key={n.id} className={n.unread ? "unread" : ""}>
              <span className="notifIcon">{n.kind === "contact" ? <IconSend /> : n.kind === "follow" ? <IconVerified /> : <IconBell />}</span>
              <div className="notifText">
                <b>{p.name}</b>
                <p>{n.text}</p>
                <small>{relativeTimeBn(n.time)}</small>
              </div>
              <Avatar name={p.name} size={38} />
            </li>
          );
        })}
      </ul>
      <p className="statusLine" style={{ textAlign: "center" }}>
        এগুলো ইন্টারফেস নমুনা — প্রকৃত নোটিফিকেশন Supabase সংযোগের পর আসবে।
      </p>
    </AppShell>
  );
}
