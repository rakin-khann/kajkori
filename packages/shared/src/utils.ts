/** Formatting helpers shared by web and mobile (Bengali-first). */

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

/** Convert ASCII digits inside a string to Bengali numerals. */
export function toBnDigits(value: string | number): string {
  return String(value).replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)]);
}

/** Format an amount as ৳ price with Bengali numerals, e.g. 1500 -> "৳ ১,৫০০". */
export function formatBdt(amount: number): string {
  const grouped = Math.round(amount)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `৳ ${toBnDigits(grouped)}`;
}

/** Budget range display for job cards. */
export function formatBudgetRange(min: number | null | undefined, max: number | null | undefined, note?: string | null): string {
  if (min != null && max != null) {
    if (min === max) return formatBdt(min);
    return `${formatBdt(min)} – ${formatBdt(max).replace("৳ ", "")}`;
  }
  if (min != null) return `${formatBdt(min)}+`;
  if (max != null) return `${formatBdt(max)} পর্যন্ত`;
  if (note) return note;
  return "আলোচনা সাপেক্ষে";
}

/** Bengali relative time: "২ ঘণ্টা আগে", "আজ", "গতকাল". */
export function relativeTimeBn(iso: string, now: Date = new Date()): string {
  const then = new Date(iso);
  const diffMs = now.getTime() - then.getTime();
  const min = Math.floor(diffMs / 60000);
  if (min < 1) return "এইমাত্র";
  if (min < 60) return `${toBnDigits(min)} মিনিট আগে`;
  const hours = Math.floor(min / 60);
  if (hours < 24) return `${toBnDigits(hours)} ঘণ্টা আগে`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "গতকাল";
  if (days < 7) return `${toBnDigits(days)} দিন আগে`;
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return `${toBnDigits(weeks)} সপ্তাহ আগে`;
  return then.toLocaleDateString("bn-BD", { year: "numeric", month: "long", day: "numeric" });
}

/** Initials for avatar fallbacks (first letter of each word, Latin or Bengali). */
export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2);
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

/** Deterministic avatar background hue from a string (stable per user). */
export function colorForKey(key: string): string {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return `hsl(${h % 360}, 62%, 92%)`;
}

export function colorInkFor(key: string): string {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return `hsl(${h % 360}, 55%, 34%)`;
}

/* ------------------------- Part 2: live backend helpers ------------------------- */

import type { AppNotification, NotificationType } from "./types";

/** Route a notification should open when clicked (data-driven, honest targets). */
export function notificationRoute(n: Pick<AppNotification, "type" | "data">): string {
  const data = (n.data ?? {}) as Record<string, unknown>;
  switch (n.type as NotificationType) {
    case "contact_request":
      if (data.status === "accepted" || data.status === "rejected") return "/my-jobs";
      return data.job_id ? `/find-work/${String(data.job_id)}` : "/my-jobs";
    case "message":
      return "/messages";
    case "job_application":
    case "job_status":
      return data.job_id ? `/my-jobs` : "/my-jobs";
    case "review":
      return "/profile";
    case "system":
    default:
      return "/notifications";
  }
}

/** Bengali date, e.g. "২৪ ডিসেম্বর ২০২৬". */
export function formatDateBn(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("bn-BD", { year: "numeric", month: "long", day: "numeric" });
}

/** Notification type → short Bengali label used by the UI icon/aria. */
export const NOTIFICATION_TYPE_LABELS: Record<NotificationType, string> = {
  contact_request: "যোগাযোগের অনুরোধ",
  message: "নতুন বার্তা",
  job_application: "কাজের আবেদন",
  job_status: "কাজের আপডেট",
  review: "নতুন রিভিউ",
  system: "সিস্টেম বিজ্ঞপ্তি",
};

export function countUnread(notifications: Pick<AppNotification, "read_at">[]): number {
  return notifications.filter((n) => !n.read_at).length;
}
