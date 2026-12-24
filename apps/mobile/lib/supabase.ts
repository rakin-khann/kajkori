/**
 * Supabase client for the native app. Uses the publishable key only
 * (never a service-role key); session persisted via AsyncStorage.
 */
import { createClient } from "@supabase/supabase-js";
import AsyncStorage from "@react-native-async-storage/async-storage";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const backendConfigured = Boolean(url && key);

export const supabase = backendConfigured
  ? createClient(url as string, key as string, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : null;

/** Bengali error mapping for auth failures (mirrors web authErrorBn). */
export function authErrorBn(message: string | null | undefined): string | null {
  if (!message) return null;
  const m = message.toLowerCase();
  if (m.includes("invalid login")) return "ইমেইল বা পাসওয়ার্ড সঠিক নয়।";
  if (m.includes("already registered")) return "এই ইমেইল দিয়ে ইতিমধ্যে অ্যাকাউন্ট আছে।";
  if (m.includes("password")) return "পাসওয়ার্ডের শর্ত পূরণ হয়নি (কমপক্ষে ৮ অক্ষর, বড়-ছোট হাতের অক্ষর ও সংখ্যা)।";
  if (m.includes("rate limit") || m.includes("email")) return "ইমেইল পাঠানোর সীমা শেষ — কিছুক্ষণ পর আবার চেষ্টা করুন।";
  if (m.includes("network")) return "নেটওয়ার্ক সংযোগ নেই — ইন্টারনেট চালু করে আবার চেষ্টা করুন।";
  return message;
}

export function queryErrorMessage(message: string | null | undefined): string | null {
  if (!message) return null;
  if (message.includes("row-level security") || message.includes("RLS") || message.includes("permission"))
    return "এই তথ্য দেখার বা সম্পাদনার অনুমতি নেই।";
  if (message.includes("Failed to fetch") || message.includes("Network"))
    return "সার্ভারে পৌঁছানো যায়নি — সংযোগ পরীক্ষা করুন।";
  return message;
}
