/** KajKori shared domain types — mirrors the Supabase schema (public schema). */

export type JobType = "one_time" | "part_time" | "full_time" | "contract" | "remote";
export type JobStatus = "draft" | "open" | "in_progress" | "completed" | "cancelled" | "closed";
export type ContactRequestStatus = "pending" | "accepted" | "rejected" | "cancelled";
export type ApplicationStatus = "pending" | "accepted" | "rejected" | "withdrawn";
export type VerificationStatus = "unsubmitted" | "pending" | "approved" | "rejected";
export type DocType = "nid" | "passport" | "driving_license";
export type NotificationType =
  | "contact_request"
  | "message"
  | "job_application"
  | "job_status"
  | "review"
  | "system";
export type ReportTarget = "user" | "job" | "message" | "review";
export type ReportStatus = "open" | "reviewing" | "resolved" | "dismissed";
export type AdStatus = "draft" | "scheduled" | "active" | "paused" | "ended";
export type AdPlacement = "right_sidebar" | "feed" | "sidebar_banner" | "mobile_feed";
export type AdminRole = "admin" | "moderator";

export interface Profile {
  id: string;
  username: string | null;
  full_name: string;
  avatar_url: string | null;
  cover_url: string | null;
  bio: string | null;
  location: string | null;
  website: string | null;
  role: AdminRole | null;
  verification_status: VerificationStatus;
  is_verified: boolean;
  online_at: string | null;
  rating: number;
  review_count: number;
  completed_jobs: number;
  created_at: string;
  updated_at: string;
}

export interface JobCategory {
  id: string;
  slug: string;
  name_bn: string;
  name_en: string;
  icon: string | null;
  sort_order: number;
  is_active: boolean;
}

export interface UserSkill {
  id: string;
  profile_id: string;
  skill: string;
  created_at: string;
}

export interface Job {
  id: string;
  publisher_id: string;
  title: string;
  description: string;
  category_id: string | null;
  budget_min: number | null;
  budget_max: number | null;
  currency: string;
  budget_note: string | null;
  location: string | null;
  deadline: string | null;
  job_type: JobType;
  status: JobStatus;
  is_remote: boolean;
  contact_count: number;
  view_count: number;
  created_at: string;
  updated_at: string;
}

export interface JobAttachment {
  id: string;
  job_id: string;
  storage_path: string;
  mime_type: string | null;
  alt_text: string | null;
  sort_order: number;
  created_at: string;
}

export interface ContactRequest {
  id: string;
  job_id: string;
  requester_id: string;
  message: string | null;
  status: ContactRequestStatus;
  created_at: string;
  responded_at: string | null;
}

export interface JobApplication {
  id: string;
  job_id: string;
  applicant_id: string;
  cover_note: string | null;
  status: ApplicationStatus;
  created_at: string;
  responded_at: string | null;
}

export interface Conversation {
  id: string;
  last_message_at: string | null;
  created_at: string;
}

export interface ConversationMember {
  conversation_id: string;
  user_id: string;
  joined_at: string;
  last_read_at: string | null;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
}

export interface AppNotification {
  id: string;
  profile_id: string;
  type: NotificationType;
  title: string;
  body: string | null;
  data: Record<string, unknown>;
  read_at: string | null;
  created_at: string;
}

export interface SavedJob {
  profile_id: string;
  job_id: string;
  created_at: string;
}

export interface UserVerification {
  id: string;
  profile_id: string;
  status: VerificationStatus;
  submitted_at: string | null;
  reviewed_at: string | null;
  reviewer_id: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
}

/** Contains storage paths only — never public URLs, never document numbers. */
export interface VerificationDocument {
  id: string;
  verification_id: string;
  doc_type: DocType;
  storage_path: string;
  created_at: string;
}

export interface Review {
  id: string;
  reviewer_id: string;
  reviewee_id: string;
  job_id: string | null;
  rating: number;
  comment: string | null;
  created_at: string;
}

export interface SponsoredAd {
  id: string;
  placement: AdPlacement;
  title: string;
  body: string | null;
  image_url: string | null;
  target_url: string;
  status: AdStatus;
  starts_at: string | null;
  ends_at: string | null;
  impression_count: number;
  click_count: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Report {
  id: string;
  reporter_id: string;
  target_type: ReportTarget;
  target_id: string;
  reason: string;
  details: string | null;
  status: ReportStatus;
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
}

/** Feed item as rendered by the social feed UI. */
export interface FeedItem {
  id: string;
  kind: "job" | "person" | "sponsored";
  created_at: string;
}

/** Input accepted by the job post composer / validation. */
export interface JobPostInput {
  title: string;
  description: string;
  categorySlug?: string;
  budgetMin?: number | null;
  budgetMax?: number | null;
  budgetNote?: string | null;
  location?: string | null;
  deadline?: string | null;
  jobType: JobType;
  isRemote?: boolean;
}

export interface ProfileInput {
  fullName: string;
  username?: string;
  bio?: string | null;
  location?: string | null;
  website?: string | null;
}
