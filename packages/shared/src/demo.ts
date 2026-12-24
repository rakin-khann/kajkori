/**
 * Demo feed content for UI development ONLY.
 * This is clearly-labelled sample data — it is never presented as real user
 * activity. When Supabase is connected the feed loads real rows instead.
 */
import type { FeedItem } from "./types";

export interface DemoPerson {
  id: string;
  name: string;
  username: string;
  headline: string;
  location: string;
  verified: boolean;
  skills: string[];
  online: boolean;
}

export interface DemoJobPost {
  id: string;
  author: DemoPerson;
  createdAt: string;
  title: string;
  description: string;
  categorySlug: string;
  categoryName: string;
  budgetLabel: string;
  location: string;
  deadlineLabel: string;
  jobTypeLabel: string;
  imagePrompt?: string;
  reactions: number;
  comments: number;
  shares: number;
}

export const DEMO_PEOPLE: DemoPerson[] = [
  { id: "p1", name: "তানজিম হাসান", username: "tanzim", headline: "ওয়েব ডিজাইনার ও ডেভেলপার", location: "ঢাকা", verified: true, skills: ["UI/UX", "React", "SEO"], online: true },
  { id: "p2", name: "নুসরাত জাহান", username: "nusrat", headline: "ক্লিনিং ও হাউস সার্ভিস", location: "মিরপুর, ঢাকা", verified: true, skills: ["বাসা পরিষ্কার", "সংগঠন"], online: true },
  { id: "p3", name: "রাকিব হোসেন", username: "rakib", headline: "ফ্রিল্যান্স ভিডিও এডিটর", location: "উত্তরা, ঢাকা", verified: false, skills: ["Premiere Pro", "মোশন গ্রাফিক্স"], online: true },
  { id: "p4", name: "সাবিহা আক্তার", username: "sabiha", headline: "ম্যাথ টিউটর — ক্লাস ৬–১০", location: "মোহাম্মদপুর, ঢাকা", verified: true, skills: ["গণিত", "পরীক্ষা প্রস্তুতি"], online: false },
  { id: "p5", name: "মাহিন রহমান", username: "mahin", headline: "লোগো ও ব্র্যান্ড ডিজাইনার", location: "গুলশান, ঢাকা", verified: false, skills: ["Illustrator", "ব্র্যান্ডিং"], online: true },
  { id: "p6", name: "ফাহিম উদ্দিন", username: "fahim", headline: "ডেলিভারি পার্টনার", location: "ধানমন্ডি, ঢাকা", verified: true, skills: ["ডেলিভারি", "নেভিগেশন"], online: true },
];

export const DEMO_JOBS: DemoJobPost[] = [
  {
    id: "j1",
    author: DEMO_PEOPLE[0],
    createdAt: "2026-12-24T06:30:00Z",
    title: "ওয়েবসাইট ডিজাইন করতে হবে",
    description:
      "একটি আধুনিক বিজনেস ওয়েবসাইট ডিজাইন করতে হবে। রেসপন্সিভ এবং SEO ফ্রেন্ডলি হতে হবে। কাজ শুরু করার আগে পূর্বের কাজের স্যাম্পল দেখাতে হবে।",
    categorySlug: "design",
    categoryName: "ডিজাইন",
    budgetLabel: "৳ ১৫,০০০ – ২৫,০০০",
    location: "ঢাকা",
    deadlineLabel: "৭ দিন সময়",
    jobTypeLabel: "কন্ট্রাক্ট",
    reactions: 24,
    comments: 12,
    shares: 8,
  },
  {
    id: "j2",
    author: DEMO_PEOPLE[1],
    createdAt: "2026-12-24T05:00:00Z",
    title: "বাসা পরিষ্কার করার জন্য একজন লাগবে",
    description:
      "মিরপুর এলাকায় বাসা পরিষ্কার করার জন্য একজন নির্ভরযোগ্য মানুষ লাগবে। অভিজ্ঞতা থাকলে অগ্রাধিকার দেওয়া হবে। আজই কাজ শুরু করা যাবে।",
    categorySlug: "personal-care",
    categoryName: "ব্যক্তিগত কাজ",
    budgetLabel: "৳ ৫০০ – ৭০০",
    location: "মিরপুর, ঢাকা",
    deadlineLabel: "আজ",
    jobTypeLabel: "এককালীন",
    reactions: 11,
    comments: 4,
    shares: 2,
  },
  {
    id: "j3",
    author: DEMO_PEOPLE[2],
    createdAt: "2026-12-24T03:15:00Z",
    title: "ভিডিও এডিট করতে হবে",
    description:
      "ইউটিউব চ্যানেলের জন্য প্রতি ভিডিও এডিট করতে হবে। কাটিং, সাবটাইটেল ও মিউজিক যোগ করা থাকবে। বাংলা কনটেন্ট হবে।",
    categorySlug: "creative",
    categoryName: "ক্রিয়েটিভ",
    budgetLabel: "৳ ৮০০",
    location: "উত্তরা, ঢাকা",
    deadlineLabel: "৩ দিন সময়",
    jobTypeLabel: "পার্ট টাইম",
    reactions: 9,
    comments: 3,
    shares: 1,
  },
  {
    id: "j4",
    author: DEMO_PEOPLE[3],
    createdAt: "2026-12-23T14:00:00Z",
    title: "টিউশন লাগবে (গণিত)",
    description:
      "ক্লাস ৮-এর ছাত্রের জন্য গণিতের নিয়মিত টিউশন লাগবে। সপ্তাহে ৪ দিন, বিকেলে। শিক্ষক হলে ভালো, অভিজ্ঞ টিউটরও হতে পারেন।",
    categorySlug: "education",
    categoryName: "শিক্ষা",
    budgetLabel: "৳ ৪০০",
    location: "মোহাম্মদপুর, ঢাকা",
    deadlineLabel: "এই সপ্তাহে",
    jobTypeLabel: "পার্ট টাইম",
    reactions: 17,
    comments: 6,
    shares: 3,
  },
  {
    id: "j5",
    author: DEMO_PEOPLE[4],
    createdAt: "2026-12-23T10:30:00Z",
    title: "একটি ছোট ডেলিভারি করতে হবে",
    description:
      "ধানমন্ডি থেকে মোহাম্মদপুর একটি পার্সেল পৌঁছে দিতে হবে। পার্সেল ছোট, সাইকেল বা রিকশায় নেওয়া যায়। সময়মতো পৌঁছে দিলে বোনাস।",
    categorySlug: "delivery",
    categoryName: "ডেলিভারি",
    budgetLabel: "৳ ৫০",
    location: "ধানমন্ডি → মোহাম্মদপুর",
    deadlineLabel: "আজ",
    jobTypeLabel: "এককালীন",
    reactions: 6,
    comments: 2,
    shares: 0,
  },
  {
    id: "j6",
    author: DEMO_PEOPLE[5],
    createdAt: "2026-12-23T08:00:00Z",
    title: "লোগো ডিজাইন করাতে হবে",
    description:
      "নতুন একটি অনলাইন ব্যবসার জন্য প্রফেশনাল লোগো দরকার। ব্র্যান্ডের নাম ও রঙ আলাদা করে দেওয়া আছে। সর্বোচ্চ ৩ বার রিভিশন চাওয়া হবে।",
    categorySlug: "design",
    categoryName: "ডিজাইন",
    budgetLabel: "৳ ২,০০০",
    location: "অনলাইন",
    deadlineLabel: "৫ দিন সময়",
    jobTypeLabel: "এককালীন",
    reactions: 31,
    comments: 9,
    shares: 5,
  },
];

export const DEMO_FEED_IDS = DEMO_JOBS.map((j) => j.id);

export function isDemoFeedItem(_item: FeedItem): boolean {
  return true; // Everything rendered from this module is demo content.
}
