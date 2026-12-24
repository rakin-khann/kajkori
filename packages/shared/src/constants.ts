import type { AdStatus, DocType, ReportStatus, ReportTarget, VerificationStatus } from "./types";

/** KajKori shared constants: categories, enums, design tokens, nav labels. */

export const BRAND = {
  name: "KajKori",
  nameBn: "কাজকরি",
  taglineBn: "কাজ হোক সহজে",
} as const;

export interface CategoryDef {
  slug: string;
  nameBn: string;
  nameEn: string;
  icon: string;
}

/** Mirrors the seed rows in job_categories. */
export const JOB_CATEGORIES: CategoryDef[] = [
  { slug: "delivery", nameBn: "ডেলিভারি", nameEn: "Delivery", icon: "package" },
  { slug: "home-repair", nameBn: "বাসা ও মেরামত", nameEn: "Home & Repair", icon: "wrench" },
  { slug: "education", nameBn: "শিক্ষা", nameEn: "Education", icon: "book" },
  { slug: "design", nameBn: "ডিজাইন", nameEn: "Design", icon: "palette" },
  { slug: "technology", nameBn: "প্রযুক্তি", nameEn: "Technology", icon: "cpu" },
  { slug: "transport", nameBn: "পরিবহন", nameEn: "Transport", icon: "truck" },
  { slug: "personal-care", nameBn: "ব্যক্তিগত কাজ", nameEn: "Personal Errands", icon: "user" },
  { slug: "business", nameBn: "ব্যবসা", nameEn: "Business", icon: "briefcase" },
  { slug: "events", nameBn: "ইভেন্ট", nameEn: "Events", icon: "calendar" },
  { slug: "creative", nameBn: "ক্রিয়েটিভ", nameEn: "Creative", icon: "film" },
];

export const JOB_TYPE_LABELS: Record<string, string> = {
  one_time: "এককালীন",
  part_time: "পার্ট টাইম",
  full_time: "ফুল টাইম",
  contract: "কন্ট্রাক্ট",
  remote: "রিমোট",
};

export const JOB_STATUS_LABELS: Record<string, string> = {
  draft: "খসড়া",
  open: "খোলা",
  in_progress: "চলছে",
  completed: "সম্পন্ন",
  cancelled: "বাতিল",
  closed: "বন্ধ",
};

/** Reserved future ad placements — never serve real ads until admin-enabled. */
export const AD_PLACEMENTS = ["right_sidebar", "feed", "sidebar_banner", "mobile_feed"] as const;

/** Design tokens shared by web (CSS) and React Native. */
export const tokens = {
  color: {
    primary: "#2B54F6",
    primaryDark: "#1E3FD8",
    primarySoft: "#EEF2FF",
    ink: "#0F1B33",
    inkSoft: "#3D4A63",
    muted: "#6B7A93",
    border: "#E6EAF2",
    borderStrong: "#D7DDE9",
    surface: "#FFFFFF",
    canvas: "#F3F5FA",
    success: "#0EA472",
    successSoft: "#E5F7F0",
    warning: "#D9821E",
    warningSoft: "#FFF4E5",
    danger: "#DC3B3B",
    dangerSoft: "#FDECEC",
    gold: "#F5B301",
    indigo: "#5B54E8",
  },
  radius: { sm: 8, md: 12, lg: 16, xl: 22, full: 999 },
  space: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 },
  shadow: {
    card: "0 1px 2px rgba(15,27,51,0.06), 0 6px 18px rgba(15,27,51,0.06)",
    pop: "0 12px 32px rgba(15,27,51,0.14)",
  },
  font: {
    bn: "'Hind Siliguri', 'Noto Sans Bengali', sans-serif",
    ui: "Inter, 'Hind Siliguri', sans-serif",
  },
} as const;

/** Left sidebar navigation — shared labels (web + mobile parity). */
export const NAV_ITEMS = [
  { href: "/", labelBn: "হোম", labelEn: "Home", icon: "home" },
  { href: "/find-work", labelBn: "কাজ খুঁজুন", labelEn: "Find Work", icon: "search" },
  { href: "/find-people", labelBn: "মানুষ খুঁজুন", labelEn: "Find People", icon: "people" },
  { href: "/my-jobs", labelBn: "আমার কাজ", labelEn: "My Jobs", icon: "briefcase" },
  { href: "/messages", labelBn: "মেসেজ", labelEn: "Messages", icon: "chat", badge: 3 },
  { href: "/notifications", labelBn: "নোটিফিকেশন", labelEn: "Notifications", icon: "bell", badge: 5 },
  { href: "/saved", labelBn: "সেভ করা পোস্ট", labelEn: "Saved Posts", icon: "bookmark" },
  { href: "/profile", labelBn: "আমার প্রোফাইল", labelEn: "My Profile", icon: "avatar" },
  { href: "/settings", labelBn: "সেটিংস", labelEn: "Settings", icon: "settings" },
  { href: "/help", labelBn: "সাহায্য ও সাপোর্ট", labelEn: "Help & Support", icon: "help" },
] as const;

export const FEED_TABS = [
  { id: "all", labelBn: "সব পোস্ট" },
  { id: "jobs", labelBn: "কাজ" },
  { id: "people", labelBn: "মানুষ" },
  { id: "following", labelBn: "ফলোয়িং" },
] as const;

export type FeedTabId = (typeof FEED_TABS)[number]["id"];

/* ------------------------- Part 2: live backend constants ------------------------- */

/** Bengali labels for ad placements (4 reserved slots, data-driven from sponsored_ads). */
export const AD_PLACEMENT_LABELS: Record<(typeof AD_PLACEMENTS)[number], string> = {
  right_sidebar: "ডান সাইডবার",
  feed: "ফিড পোস্ট",
  sidebar_banner: "সাইডবার ব্যানার",
  mobile_feed: "মোবাইল ফিড",
};

export const VERIFICATION_STATUS_LABELS: Record<VerificationStatus, string> = {
  unsubmitted: "জমা দেওয়া হয়নি",
  pending: "যাচাইয়ের অপেক্ষায়",
  approved: "যাচাইকৃত",
  rejected: "প্রত্যাখ্যাত",
};

export const DOC_TYPE_LABELS: Record<DocType, string> = {
  nid: "জাতীয় পরিচয়পত্র",
  passport: "পাসপোর্ট",
  driving_license: "ড্রাইভিং লাইসেন্স",
};

export const REPORT_TARGET_LABELS: Record<ReportTarget, string> = {
  user: "ব্যবহারকারী",
  job: "কাজের পোস্ট",
  message: "বার্তা",
  review: "রিভিউ",
};

/** Suggested report reasons (free text is also allowed, min length enforced). */
export const REPORT_REASON_OPTIONS: string[] = [
  "স্প্যাম বা প্রতারণা",
  "অনুচিত বা আপত্তিকর বিষয়বস্তু",
  "ভুয়া কাজ বা ভুয়া প্রোফাইল",
  "হয়রানি বা হুমকি",
  "অন্যান্য",
];

export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  open: "খোলা",
  reviewing: "পর্যালোচনায়",
  resolved: "সমাধান হয়েছে",
  dismissed: "খারিজ করা হয়েছে",
};

export const AD_STATUS_LABELS: Record<AdStatus, string> = {
  draft: "খসড়া",
  scheduled: "নির্ধারিত",
  active: "সক্রিয়",
  paused: "বিরতিত",
  ended: "শেষ",
};

/** Hard limits mirrored by DB checks/policies — validated client-side too. */
export const LIMITS = {
  jobTitleMin: 5,
  jobTitleMax: 160,
  jobDescMin: 10,
  jobDescMax: 5000,
  contactMsgMin: 10,
  contactMsgMax: 1000,
  messageMax: 4000,
  reportReasonMin: 3,
  reportReasonMax: 300,
  reportDetailsMax: 2000,
  passwordMin: 6,
  bioMax: 500,
  fullNameMax: 80,
  skillMax: 60,
  adTitleMax: 160,
  adBodyMax: 500,
  rejectionReasonMax: 500,
  docMaxBytes: 5 * 1024 * 1024,
  avatarMaxBytes: 2 * 1024 * 1024,
} as const;

export const ALLOWED_DOC_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;

export const ALLOWED_IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

/** Feed page size for pagination / infinite scroll. */
export const FEED_PAGE_SIZE = 10;

/** Supabase Auth error messages mapped to Bengali (only known codes translated). */
export function authErrorBn(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return "ইমেইল বা পাসওয়ার্ড মিলছে না।";
  if (m.includes("email not confirmed")) return "ইমেইল এখনো যাচাই হয়নি। ইনবক্স থেকে লিংকটি যাচাই করুন।";
  if (m.includes("already registered")) return "এই ইমেইল দিয়ে ইতিমধ্যে অ্যাকাউন্ট খোলা হয়েছে।";
  if (m.includes("password should be")) return `পাসওয়ার্ড কমপক্ষে ${LIMITS.passwordMin} অক্ষরের হতে হবে।`;
  if (m.includes("rate limit")) return "অল্প সময়ে অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।";
  if (m.includes("signup")) return "নতুন অ্যাকাউন্ট খোলা যায়নি — পরে আবার চেষ্টা করুন।";
  if (m.includes("network")) return "নেটওয়ার্ক সমস্যা হচ্ছে — সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।";
  return message;
}
