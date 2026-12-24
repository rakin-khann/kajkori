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
