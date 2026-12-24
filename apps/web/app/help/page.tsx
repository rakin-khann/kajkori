"use client";

/** Help & support — honest static content, no backend needed. */
import Link from "next/link";
import AppShell from "../../components/app-shell";
import { IconHelp } from "../../components/icons";

const FAQ: { q: string; a: string }[] = [
  {
    q: "কাজকরি কী?",
    a: "কাজকরি বাংলাদেশের জন্য একটি সামাজিক জব মার্কেটপ্লেস — এখানে কাজ পোস্ট করা যায়, কাজ খোঁজা যায় এবং মানুষের সঙ্গে সরাসরি যোগাযোগ করা যায়। কোনো মধ্যস্বত্বভোগী নেই।",
  },
  {
    q: "পরিচয় যাচাই কীভাবে করব?",
    a: "প্রোফাইল → পরিচয় যাচাই অংশে NID, পাসপোর্ট বা ড্রাইভিং লাইসেন্সের ছবি/PDF জমা দিন। অ্যাডমিন যাচাই করলে নোটিফিকেশন পাবেন। ডকুমেন্ট শুধু আপনি ও অ্যাডমিন দেখতে পারেন।",
  },
  {
    q: "যোগাযোগ কীভাবে শুরু হয়?",
    a: "কাজের পেজে “কাজটি করতে চাই” চাপুন। কাজের মালিক গ্রহণ করলে একটি কথোপকথন খুলবে এবং মেসেজে কথা বলা যাবে।",
  },
  {
    q: "কাজ পোস্ট করতে কি টাকা লাগে?",
    a: "না। কাজ পোস্ট ও কাজ খোঁজা সম্পূর্ণ বিনামূল্যে। কোনো পেইড প্ল্যান বা চার্জ নেই।",
  },
  {
    q: "অভিযোগ কোথায় জানাব?",
    a: "যেকোনো পোস্ট বা প্রোফাইলের “অভিযোগ” অপশন ব্যবহার করুন। অ্যাডমিন রিভিউ করে সিদ্ধান্ত নেন।",
  },
  {
    q: "ডেটা কোথায় সংরক্ষিত হয়?",
    a: "Supabase (PostgreSQL + Storage) সার্ভারে। কোনো তৃতীয় পক্ষের বিজ্ঞাপন নেটওয়ার্ক বা ট্র্যাকার নেই।",
  },
];

export default function HelpPage() {
  return (
    <AppShell wide>
      <div className="pageHead">
        <h1>সাহায্য ও সাপোর্ট</h1>
        <p>সাধারণ প্রশ্নের উত্তর — সমস্যা হলে অ্যাডমিনের কাছে অভিযোগ পাঠান।</p>
      </div>

      <section className="card sectionCard">
        <h2 className="sectionTitle">
          <IconHelp width={18} height={18} /> সাধারণ প্রশ্ন
        </h2>
        <div className="faqList">
          {FAQ.map((item) => (
            <details key={item.q} className="faqItem">
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="card sectionCard">
        <h2 className="sectionTitle">যোগাযোগ</h2>
        <p className="formNote">
          প্ল্যাটফর্ম সংক্রান্ত সমস্যায় অ্যাডমিন ড্যাশবোর্ড থেকে রিপোর্ট রিভিউ করা হয়। জরুরি নয় — সাধারণ সমস্যায় প্রথমে এই
          পাতাটি পড়ুন।
        </p>
        <div className="postActions">
          <Link href="/find-work" className="btn btnSoft">
            কাজ খুঁজুন
          </Link>
          <Link href="/" className="btn btnGhost">
            হোম
          </Link>
        </div>
      </section>
    </AppShell>
  );
}
