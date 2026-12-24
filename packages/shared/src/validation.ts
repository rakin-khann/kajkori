/** Lightweight dependency-free validation shared by web and mobile. */
import type { JobPostInput, ProfileInput } from "./types";

export type FieldErrors<T extends string> = Partial<Record<T, string>>;

const TITLE_MIN = 5;
const TITLE_MAX = 160;
const DESC_MIN = 10;
const DESC_MAX = 5000;

export function validateJobPost(input: JobPostInput): FieldErrors<"title" | "description" | "budget" | "deadline" | "location"> {
  const errors: FieldErrors<"title" | "description" | "budget" | "deadline" | "location"> = {};
  const title = input.title.trim();
  const description = input.description.trim();

  if (title.length < TITLE_MIN) errors.title = `শিরোনাম কমপক্ষে ${TITLE_MIN} অক্ষরের হতে হবে।`;
  else if (title.length > TITLE_MAX) errors.title = `শিরোনাম সর্বোচ্চ ${TITLE_MAX} অক্ষরের হতে পারে।`;

  if (description.length < DESC_MIN) errors.description = `বিবরণ কমপক্ষে ${DESC_MIN} অক্ষরের হতে হবে।`;
  else if (description.length > DESC_MAX) errors.description = `বিবরণ সর্বোচ্চ ${DESC_MAX} অক্ষরের হতে পারে।`;

  const { budgetMin, budgetMax, budgetNote } = input;
  if (budgetMin != null && budgetMin < 0) errors.budget = "বাজেট ঋণাত্মক হতে পারে না।";
  if (budgetMax != null && budgetMax < 0) errors.budget = "বাজেট ঋণাত্মক হতে পারে না।";
  if (budgetMin != null && budgetMax != null && budgetMax < budgetMin)
    errors.budget = "সর্বোচ্চ বাজেট সর্বনিম্ন বাজেটের চেয়ে কম হতে পারে না।";
  if (!budgetMin && !budgetMax && !budgetNote?.trim() && !errors.budget)
    errors.budget = "বাজেট লিখুন অথবা “আলোচনা সাপেক্ষে” নির্দেশ করুন।";

  if (input.deadline) {
    const d = new Date(input.deadline);
    if (Number.isNaN(d.getTime())) errors.deadline = "সঠিক তারিখ দিন।";
    else {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (d < today) errors.deadline = "ডেডলাইন অতীতের তারিখ হতে পারে না।";
    }
  }

  if (input.location && input.location.length > 160)
    errors.location = "অবস্থান সর্বোচ্চ ১৬০ অক্ষরের হতে পারে।";

  return errors;
}

export function validateProfile(input: ProfileInput): FieldErrors<"fullName" | "username" | "bio" | "website"> {
  const errors: FieldErrors<"fullName" | "username" | "bio" | "website"> = {};
  const fullName = input.fullName.trim();
  if (fullName.length < 2) errors.fullName = "পূর্ণ নাম লিখুন।";
  else if (fullName.length > 80) errors.fullName = "নাম সর্বোচ্চ ৮০ অক্ষরের হতে পারে।";

  if (input.username != null && input.username !== "") {
    if (!/^[a-z0-9_]{3,24}$/.test(input.username))
      errors.username = "ইউজারনেম ৩–২৪টি ছোট হাতের ইংরেজি অক্ষর, সংখ্যা বা আন্ডারস্কোর হতে পারে।";
  }

  if (input.bio && input.bio.length > 500) errors.bio = "জীবনবৃত্ত সর্বোচ্চ ৫০০ অক্ষরের হতে পারে।";

  if (input.website) {
    try {
      const u = new URL(input.website.startsWith("http") ? input.website : `https://${input.website}`);
      if (!u.hostname.includes(".")) errors.website = "সঠিক ওয়েবসাইট লিংক দিন।";
    } catch {
      errors.website = "সঠিক ওয়েবসাইট লিংক দিন।";
    }
  }
  return errors;
}

export function hasErrors(errors: Record<string, string | undefined>): boolean {
  return Object.values(errors).some(Boolean);
}
