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

/* ------------------------- Part 2: live backend validators ------------------------- */

import { ALLOWED_DOC_MIME_TYPES, ALLOWED_IMAGE_MIME_TYPES, LIMITS } from "./constants";
import type {
  AdFormInput,
  AuthLoginInput,
  AuthSignupInput,
  ContactMessageInput,
  MessageFormInput,
  PasswordChangeInput,
  PasswordResetInput,
  ReportFormInput,
  SkillFormInput,
  UploadFileDescriptor,
  VerificationSubmitInput,
} from "./types";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateLogin(input: AuthLoginInput): FieldErrors<"email" | "password"> {
  const errors: FieldErrors<"email" | "password"> = {};
  if (!EMAIL_RE.test(input.email.trim())) errors.email = "সঠিক ইমেইল ঠিকানা দিন।";
  if (!input.password) errors.password = "পাসওয়ার্ড লিখুন।";
  else if (input.password.length < LIMITS.passwordMin)
    errors.password = `পাসওয়ার্ড কমপক্ষে ${LIMITS.passwordMin} অক্ষরের হতে হবে।`;
  return errors;
}

export function validateSignup(input: AuthSignupInput): FieldErrors<"email" | "password" | "fullName" | "username"> {
  const errors = validateLogin({ email: input.email, password: input.password }) as FieldErrors<
    "email" | "password" | "fullName" | "username"
  >;
  const fullName = input.fullName.trim();
  if (fullName.length < 2) errors.fullName = "পূর্ণ নাম লিখুন।";
  else if (fullName.length > LIMITS.fullNameMax) errors.fullName = `নাম সর্বোচ্চ ${LIMITS.fullNameMax} অক্ষরের হতে পারে।`;
  if (!/^[a-z0-9_]{3,24}$/.test(input.username))
    errors.username = "ইউজারনেম ৩–২৪টি ছোট হাতের ইংরেজি অক্ষর, সংখ্যা বা আন্ডারস্কোর হতে পারে।";
  return errors;
}

export function validatePasswordReset(input: PasswordResetInput): FieldErrors<"email"> {
  const errors: FieldErrors<"email"> = {};
  if (!EMAIL_RE.test(input.email.trim())) errors.email = "সঠিক ইমেইল ঠিকানা দিন।";
  return errors;
}

export function validatePasswordChange(input: PasswordChangeInput): FieldErrors<"password"> {
  const errors: FieldErrors<"password"> = {};
  if (input.password.length < LIMITS.passwordMin)
    errors.password = `নতুন পাসওয়ার্ড কমপক্ষে ${LIMITS.passwordMin} অক্ষরের হতে হবে।`;
  return errors;
}

export function validateContactMessage(input: ContactMessageInput): FieldErrors<"message"> {
  const errors: FieldErrors<"message"> = {};
  const message = input.message.trim();
  if (message.length < LIMITS.contactMsgMin)
    errors.message = `বার্তা কমপক্ষে ${LIMITS.contactMsgMin} অক্ষরের হতে হবে।`;
  else if (message.length > LIMITS.contactMsgMax)
    errors.message = `বার্তা সর্বোচ্চ ${LIMITS.contactMsgMax} অক্ষরের হতে পারে।`;
  return errors;
}

export function validateMessage(input: MessageFormInput): FieldErrors<"body"> {
  const errors: FieldErrors<"body"> = {};
  const body = input.body.trim();
  if (!body) errors.body = "খালি বার্তা পাঠানো যায় না।";
  else if (body.length > LIMITS.messageMax) errors.body = `বার্তা সর্বোচ্চ ${LIMITS.messageMax} অক্ষরের হতে পারে।`;
  return errors;
}

export function validateReport(input: ReportFormInput): FieldErrors<"reason" | "details"> {
  const errors: FieldErrors<"reason" | "details"> = {};
  const reason = input.reason.trim();
  if (reason.length < LIMITS.reportReasonMin) errors.reason = "কারণ লিখুন (কমপক্ষে ৩ অক্ষর)।";
  else if (reason.length > LIMITS.reportReasonMax) errors.reason = `কারণ সর্বোচ্চ ${LIMITS.reportReasonMax} অক্ষরের হতে পারে।`;
  if (input.details && input.details.length > LIMITS.reportDetailsMax)
    errors.details = `বিস্তারিত সর্বোচ্চ ${LIMITS.reportDetailsMax} অক্ষরের হতে পারে।`;
  return errors;
}

/** Client-side gate that mirrors the storage bucket limits + DB expectations. */
export function validateVerificationDoc(input: VerificationSubmitInput): FieldErrors<"file"> {
  const errors: FieldErrors<"file"> = {};
  const { file } = input;
  if (!file.name) errors.file = "একটি ফাইল নির্বাচন করুন।";
  else if (file.size <= 0) errors.file = "ফাইলটি খালি বা অকেজো।";
  else if (file.size > LIMITS.docMaxBytes)
    errors.file = `ফাইল সর্বোচ্চ ${(LIMITS.docMaxBytes / (1024 * 1024)).toFixed(0)} মেগাবাইট হতে পারে।`;
  else if (!(ALLOWED_DOC_MIME_TYPES as readonly string[]).includes(file.type))
    errors.file = "শুধু JPEG, PNG, WebP ছবি বা PDF ফাইল দেওয়া যাবে।";
  return errors;
}

export function validateImageUpload(file: UploadFileDescriptor, maxBytes = LIMITS.avatarMaxBytes): FieldErrors<"file"> {
  const errors: FieldErrors<"file"> = {};
  if (!file.name) errors.file = "একটি ছবি নির্বাচন করুন।";
  else if (file.size > maxBytes) errors.file = `ছবি সর্বোচ্চ ${(maxBytes / (1024 * 1024)).toFixed(0)} মেগাবাইট হতে পারে।`;
  else if (!(ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(file.type))
    errors.file = "শুধু JPEG, PNG বা WebP ছবি দেওয়া যাবে।";
  return errors;
}

export function validateSkill(input: SkillFormInput): FieldErrors<"skill"> {
  const errors: FieldErrors<"skill"> = {};
  const skill = input.skill.trim();
  if (skill.length < 2) errors.skill = "স্কিল লিখুন।";
  else if (skill.length > LIMITS.skillMax) errors.skill = `স্কিল সর্বোচ্চ ${LIMITS.skillMax} অক্ষরের হতে পারে।`;
  return errors;
}

export function validateAd(input: AdFormInput): FieldErrors<"title" | "body" | "targetUrl" | "dates"> {
  const errors: FieldErrors<"title" | "body" | "targetUrl" | "dates"> = {};
  if (!input.title.trim()) errors.title = "বিজ্ঞাপনের শিরোনাম লিখুন।";
  else if (input.title.length > LIMITS.adTitleMax) errors.title = `শিরোনাম সর্বোচ্চ ${LIMITS.adTitleMax} অক্ষরের হতে পারে।`;
  if (input.body && input.body.length > LIMITS.adBodyMax)
    errors.body = `বর্ণনা সর্বোচ্চ ${LIMITS.adBodyMax} অক্ষরের হতে পারে।`;
  try {
    const u = new URL(input.targetUrl.startsWith("http") ? input.targetUrl : `https://${input.targetUrl}`);
    if (!u.hostname.includes(".")) errors.targetUrl = "সঠিক লিংক দিন।";
  } catch {
    errors.targetUrl = "সঠিক লিংক দিন।";
  }
  if (input.startsAt && input.endsAt && new Date(input.startsAt) > new Date(input.endsAt))
    errors.dates = "শুরুর তারিখ শেষের তারিখের আগে হতে হবে।";
  return errors;
}
