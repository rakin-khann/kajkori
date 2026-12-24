"use client";

/**
 * Thin data-access helpers over the Supabase browser client.
 * Every call is authorized by Postgres RLS — no privileged keys here.
 * Returns `null` when the backend is not configured so UI shows honest states.
 */
import type {
  AppNotification,
  ConversationSummary,
  ContactRespondResult,
  Job,
  JobFeedFilters,
  JobFeedRow,
  Message,
  PersonCard,
  Profile,
  ReportWithReporter,
  SponsoredAd,
  UserSkill,
  UserVerification,
  VerificationWithDocs,
} from "@kajkori/shared";
import { FEED_PAGE_SIZE } from "@kajkori/shared";
import { getSupabase } from "./supabase";

export type QueryError = string | null;

function errMsg(e: { message: string } | null): QueryError {
  if (!e) return null;
  return e.message;
}

/* ---------------------------------- jobs ---------------------------------- */

export async function fetchFeedPage(
  filters: JobFeedFilters,
  page: number,
): Promise<{ rows: JobFeedRow[]; error: QueryError }> {
  const sb = getSupabase();
  if (!sb) return { rows: [], error: "ব্যাকএন্ড সংযুক্ত নয়।" };
  let q = sb.from("job_feed").select("*").neq("status", "draft");

  if (filters.q?.trim()) {
    const term = filters.q.trim().replace(/[%_,()]/g, " ");
    q = q.or(`title.ilike.%${term}%,description.ilike.%${term}%`);
  }
  if (filters.categorySlug) q = q.eq("category_slug", filters.categorySlug);
  if (filters.jobType) q = q.eq("job_type", filters.jobType);
  if (filters.remote != null) q = q.eq("is_remote", filters.remote);
  if (filters.location?.trim()) q = q.ilike("location", `%${filters.location.trim()}%`);
  if (filters.budgetMin != null) q = q.gte("budget_max", filters.budgetMin);
  if (filters.budgetMax != null) q = q.lte("budget_min", filters.budgetMax);

  if (filters.sort === "budget") q = q.order("budget_max", { ascending: false, nullsFirst: false });
  else if (filters.sort === "deadline") q = q.order("deadline", { ascending: true, nullsFirst: true });
  else q = q.order("created_at", { ascending: false });

  const from = page * FEED_PAGE_SIZE;
  const { data, error } = await q.range(from, from + FEED_PAGE_SIZE - 1);
  return { rows: (data as JobFeedRow[] | null) ?? [], error: errMsg(error) };
}

export async function fetchJob(id: string): Promise<{ row: JobFeedRow | null; error: QueryError }> {
  const sb = getSupabase();
  if (!sb) return { row: null, error: "ব্যাকএন্ড সংযুক্ত নয়।" };
  const { data, error } = await sb.from("job_feed").select("*").eq("id", id).maybeSingle();
  return { row: (data as JobFeedRow | null) ?? null, error: errMsg(error) };
}

export interface JobDraftInput {
  title: string;
  description: string;
  categoryId: string | null;
  budgetMin: number | null;
  budgetMax: number | null;
  budgetNote: string | null;
  location: string | null;
  deadline: string | null;
  jobType: string;
  isRemote: boolean;
}

export async function insertJob(input: JobDraftInput, publisherId: string): Promise<{ id: string | null; error: QueryError }> {
  const sb = getSupabase();
  if (!sb) return { id: null, error: "ব্যাকএন্ড সংযুক্ত নয়।" };
  const { data, error } = await sb
    .from("jobs")
    .insert({
      publisher_id: publisherId,
      title: input.title.trim(),
      description: input.description.trim(),
      category_id: input.categoryId,
      budget_min: input.budgetMin,
      budget_max: input.budgetMax,
      budget_note: input.budgetNote?.trim() || null,
      location: input.location?.trim() || null,
      deadline: input.deadline || null,
      job_type: input.jobType,
      is_remote: input.isRemote,
      status: "open",
    })
    .select("id")
    .single();
  return { id: (data as { id: string } | null)?.id ?? null, error: errMsg(error) };
}

export async function updateJob(id: string, patch: Partial<JobDraftInput> & { status?: string }): Promise<QueryError> {
  const sb = getSupabase();
  if (!sb) return "ব্যাকএন্ড সংযুক্ত নয়।";
  const { error } = await sb.from("jobs").update(patch).eq("id", id);
  return errMsg(error);
}

export async function deleteJob(id: string): Promise<QueryError> {
  const sb = getSupabase();
  if (!sb) return "ব্যাকএন্ড সংযুক্ত নয়।";
  const { error } = await sb.from("jobs").delete().eq("id", id);
  return errMsg(error);
}

export async function fetchMyJobs(userId: string): Promise<{ rows: JobFeedRow[]; error: QueryError }> {
  const sb = getSupabase();
  if (!sb) return { rows: [], error: "ব্যাকএন্ড সংযুক্ত নয়।" };
  const { data, error } = await sb
    .from("job_feed")
    .select("*")
    .eq("publisher_id", userId)
    .order("created_at", { ascending: false });
  return { rows: (data as JobFeedRow[] | null) ?? [], error: errMsg(error) };
}

/* -------------------------------- contact --------------------------------- */

export async function insertContactRequest(
  jobId: string,
  requesterId: string,
  message: string,
): Promise<{ error: QueryError }> {
  const sb = getSupabase();
  if (!sb) return { error: "ব্যাকএন্ড সংযুক্ত নয়।" };
  const { error } = await sb.from("contact_requests").insert({
    job_id: jobId,
    requester_id: requesterId,
    message: message.trim(),
  });
  if (error) {
    if (error.code === "23505") return { error: "এই কাজে আপনার ইতিমধ্যে একটি অনুরোধ পাঠানো আছে।" };
    if (error.code === "42501")
      return { error: "অনুরোধ পাঠানো যায়নি — যাচাইকৃত অ্যাকাউন্ট থেকে খোলা কাজেই অনুরোধ দিন।" };
    return { error: error.message };
  }
  return { error: null };
}

export async function respondContactRequest(
  requestId: string,
  accept: boolean,
): Promise<{ result: ContactRespondResult | null; error: QueryError }> {
  const sb = getSupabase();
  if (!sb) return { result: null, error: "ব্যাকএন্ড সংযুক্ত নয়।" };
  const { data, error } = await sb.rpc("respond_contact_request", {
    p_request_id: requestId,
    p_accept: accept,
  });
  if (error) {
    const map: Record<string, string> = {
      not_authorized: "শুধু কাজের মালিক সিদ্ধান্ত নিতে পারবেন।",
      job_closed: "কাজটি বন্ধ হয়ে গেছে — এখন গ্রহণ করা যাচ্ছে না।",
      request_not_found: "অনুরোধটি খুঁজে পাওয়া যায়নি।",
      not_authenticated: "লগ ইন প্রয়োজন।",
    };
    return { result: null, error: map[error.message] ?? error.message };
  }
  return { result: (data as ContactRespondResult) ?? null, error: null };
}

export async function fetchIncomingRequests(userId: string): Promise<
  {
    id: string;
    status: string;
    message: string | null;
    created_at: string;
    job_id: string;
    job_title: string | null;
    job_status: string | null;
    requester_id: string;
    requester_name: string | null;
    requester_avatar: string | null;
    requester_verified: boolean;
    conversation_id: string | null;
  }[]
> {
  const sb = getSupabase();
  if (!sb) return [];
  const { data } = await sb
    .from("contact_requests")
    .select(
      "id, status, message, created_at, job_id, conversation_id, requester_id, jobs(title,status, publisher_id), requester:profiles!contact_requests_requester_id_fkey(id, full_name, avatar_url, is_verified)",
    )
    .order("created_at", { ascending: false });
  const rows = (data ?? []) as unknown as {
    id: string;
    status: string;
    message: string | null;
    created_at: string;
    job_id: string;
    conversation_id: string | null;
    requester_id: string;
    jobs: { title: string; status: string; publisher_id: string } | null;
    requester: { full_name: string | null; avatar_url: string | null; is_verified: boolean } | null;
  }[];
  return rows
    .filter((r) => r.jobs?.publisher_id === userId)
    .map((r) => ({
      id: r.id,
      status: r.status,
      message: r.message,
      created_at: r.created_at,
      job_id: r.job_id,
      job_title: r.jobs?.title ?? null,
      job_status: r.jobs?.status ?? null,
      requester_id: r.requester_id,
      requester_name: r.requester?.full_name ?? null,
      requester_avatar: r.requester?.avatar_url ?? null,
      requester_verified: Boolean(r.requester?.is_verified),
      conversation_id: r.conversation_id,
    }));
}

/* -------------------------------- messages -------------------------------- */

export async function fetchConversations(userId: string): Promise<{ rows: ConversationSummary[]; error: QueryError }> {
  const sb = getSupabase();
  if (!sb) return { rows: [], error: "ব্যাকএন্ড সংযুক্ত নয়।" };
  const { data: memberships, error } = await sb
    .from("conversation_members")
    .select("conversation_id, joined_at, last_read_at, conversations(id, last_message_at, created_at)")
    .eq("user_id", userId);
  if (error) return { rows: [], error: errMsg(error) };
  const rows = (memberships ?? []) as unknown as {
    conversation_id: string;
    last_read_at: string | null;
    conversations: { id: string; last_message_at: string | null; created_at: string } | null;
  }[];
  const convIds = rows.map((r) => r.conversation_id);
  if (convIds.length === 0) return { rows: [], error: null };

  const [{ data: others }, { data: lastMsgs }] = await Promise.all([
    sb
      .from("conversation_members")
      .select("conversation_id, user_id, profiles(id, full_name, avatar_url, is_verified)")
      .in("conversation_id", convIds)
      .neq("user_id", userId),
    sb
      .from("messages")
      .select("conversation_id, body, created_at, sender_id")
      .in("conversation_id", convIds)
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  const otherByConv = new Map<string, { id: string; full_name: string | null; avatar_url: string | null; is_verified: boolean }>();
  for (const o of (others ?? []) as unknown as {
    conversation_id: string;
    profiles: { id: string; full_name: string | null; avatar_url: string | null; is_verified: boolean } | null;
  }[]) {
    if (o.profiles) otherByConv.set(o.conversation_id, o.profiles);
  }

  const msgs = (lastMsgs ?? []) as unknown as {
    conversation_id: string;
    body: string;
    created_at: string;
    sender_id: string;
  }[];
  const lastByConv = new Map<string, (typeof msgs)[number]>();
  for (const m of msgs) if (!lastByConv.has(m.conversation_id)) lastByConv.set(m.conversation_id, m);

  const summaries: ConversationSummary[] = rows
    .map((r) => {
      const other = otherByConv.get(r.conversation_id);
      const last = lastByConv.get(r.conversation_id);
      const unread = msgs.filter(
        (m) => m.conversation_id === r.conversation_id && m.sender_id !== userId && (!r.last_read_at || m.created_at > r.last_read_at),
      ).length;
      return {
        id: r.conversation_id,
        last_message_at: r.conversations?.last_message_at ?? null,
        created_at: r.conversations?.created_at ?? new Date().toISOString(),
        other_user_id: other?.id ?? "",
        other_name: other?.full_name ?? null,
        other_avatar: other?.avatar_url ?? null,
        other_verified: Boolean(other?.is_verified),
        last_message_body: last?.body ?? null,
        unread_count: unread,
      };
    })
    .sort((a, b) => (b.last_message_at ?? b.created_at).localeCompare(a.last_message_at ?? a.created_at));

  return { rows: summaries, error: null };
}

export async function fetchMessages(conversationId: string): Promise<{ rows: Message[]; error: QueryError }> {
  const sb = getSupabase();
  if (!sb) return { rows: [], error: "ব্যাকএন্ড সংযুক্ত নয়।" };
  const { data, error } = await sb
    .from("messages")
    .select("*")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true })
    .limit(500);
  return { rows: (data as Message[] | null) ?? [], error: errMsg(error) };
}

export async function sendMessage(
  conversationId: string,
  senderId: string,
  body: string,
): Promise<{ error: QueryError }> {
  const sb = getSupabase();
  if (!sb) return { error: "ব্যাকএন্ড সংযুক্ত নয়।" };
  const { error } = await sb.from("messages").insert({
    conversation_id: conversationId,
    sender_id: senderId,
    body: body.trim(),
  });
  if (error && error.code === "42501") return { error: "এই কথোপকথনে পাঠানোর অনুমতি নেই।" };
  return { error: errMsg(error) };
}

export async function markConversationRead(conversationId: string): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  await sb
    .from("conversation_members")
    .update({ last_read_at: new Date().toISOString() })
    .eq("conversation_id", conversationId);
}

export async function markMessagesRead(conversationId: string): Promise<void> {
  // Read state lives on conversation_members.last_read_at (see markConversationRead).
  await markConversationRead(conversationId);
}

/* ------------------------------ notifications ------------------------------ */

export async function fetchNotifications(userId: string): Promise<{ rows: AppNotification[]; error: QueryError }> {
  const sb = getSupabase();
  if (!sb) return { rows: [], error: "ব্যাকএন্ড সংযুক্ত নয়।" };
  const { data, error } = await sb
    .from("notifications")
    .select("*")
    .eq("profile_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);
  return { rows: (data as AppNotification[] | null) ?? [], error: errMsg(error) };
}

export async function markNotificationRead(id: string): Promise<QueryError> {
  const sb = getSupabase();
  if (!sb) return "ব্যাকএন্ড সংযুক্ত নয়।";
  const { error } = await sb.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", id);
  return errMsg(error);
}

export async function markAllNotificationsRead(userId: string): Promise<QueryError> {
  const sb = getSupabase();
  if (!sb) return "ব্যাকএন্ড সংযুক্ত নয়।";
  const { error } = await sb
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("profile_id", userId)
    .is("read_at", null);
  return errMsg(error);
}

/* -------------------------------- profiles -------------------------------- */

export async function fetchPeople(filters: { q?: string; location?: string; skill?: string; verifiedOnly?: boolean }, excludeId?: string): Promise<{
  rows: PersonCard[];
  error: QueryError;
}> {
  const sb = getSupabase();
  if (!sb) return { rows: [], error: "ব্যাকএন্ড সংযুক্ত নয়।" };
  let q = sb.from("profiles").select("*");
  if (excludeId) q = q.neq("id", excludeId);
  if (filters.q?.trim()) {
    const term = filters.q.trim().replace(/[%_,()]/g, " ");
    q = q.or(`full_name.ilike.%${term}%,username.ilike.%${term}%,bio.ilike.%${term}%`);
  }
  if (filters.location?.trim()) q = q.ilike("location", `%${filters.location.trim()}%`);
  if (filters.verifiedOnly) q = q.eq("is_verified", true);
  const { data, error } = await q.limit(50);
  if (error) return { rows: [], error: errMsg(error) };
  let rows = (data as Profile[] | null) ?? [];
  if (filters.skill?.trim()) {
    const term = filters.skill.trim();
    const { data: skills } = await sb.from("user_skills").select("profile_id, skill").ilike("skill", `%${term}%`);
    const ids = new Set((skills as UserSkill[] | null)?.map((s) => s.profile_id) ?? []);
    rows = rows.filter((r) => ids.has(r.id));
  }
  const ids = rows.map((r) => r.id);
  const skillsByProfile = new Map<string, string[]>();
  if (ids.length) {
    const { data: skills } = await sb.from("user_skills").select("profile_id, skill").in("profile_id", ids);
    for (const s of (skills as UserSkill[] | null) ?? []) {
      const arr = skillsByProfile.get(s.profile_id) ?? [];
      arr.push(s.skill);
      skillsByProfile.set(s.profile_id, arr);
    }
  }
  return {
    rows: rows.map((p) => ({
      id: p.id,
      full_name: p.full_name,
      username: p.username,
      avatar_url: p.avatar_url,
      bio: p.bio,
      location: p.location,
      is_verified: p.is_verified,
      rating: p.rating,
      review_count: p.review_count,
      completed_jobs: p.completed_jobs,
      skills: skillsByProfile.get(p.id) ?? [],
    })),
    error: null,
  };
}

export async function fetchProfile(id: string): Promise<{ row: Profile | null; error: QueryError }> {
  const sb = getSupabase();
  if (!sb) return { row: null, error: "ব্যাকএন্ড সংযুক্ত নয়।" };
  const { data, error } = await sb.from("profiles").select("*").eq("id", id).maybeSingle();
  return { row: (data as Profile | null) ?? null, error: errMsg(error) };
}

export async function fetchProfileSkills(id: string): Promise<string[]> {
  const sb = getSupabase();
  if (!sb) return [];
  const { data } = await sb.from("user_skills").select("skill").eq("profile_id", id).order("created_at");
  return ((data as { skill: string }[] | null) ?? []).map((s) => s.skill);
}

export async function fetchProfileReviews(id: string): Promise<
  { id: string; rating: number; comment: string | null; created_at: string; reviewer_name: string | null; reviewer_avatar: string | null }[]
> {
  const sb = getSupabase();
  if (!sb) return [];
  const { data } = await sb
    .from("reviews")
    .select("id, rating, comment, created_at, reviewer:profiles!reviews_reviewer_id_fkey(full_name, avatar_url)")
    .eq("reviewee_id", id)
    .order("created_at", { ascending: false })
    .limit(50);
  return ((data ?? []) as unknown as {
    id: string;
    rating: number;
    comment: string | null;
    created_at: string;
    reviewer: { full_name: string | null; avatar_url: string | null } | null;
  }[]).map((r) => ({
    id: r.id,
    rating: r.rating,
    comment: r.comment,
    created_at: r.created_at,
    reviewer_name: r.reviewer?.full_name ?? null,
    reviewer_avatar: r.reviewer?.avatar_url ?? null,
  }));
}

export async function updateOwnProfile(userId: string, patch: Partial<Profile>): Promise<QueryError> {
  const sb = getSupabase();
  if (!sb) return "ব্যাকএন্ড সংযুক্ত নয়।";
  const { error } = await sb.from("profiles").update(patch).eq("id", userId);
  if (error && error.code === "42501") return "প্রিভিলেজড ঘরগুলো পরিবর্তন করা যায় না।";
  if (error?.message.includes("privileged_profile_fields_protected"))
    return "যাচাই, রেটিং বা ভূমিকা ঘর পরিবর্তন করা যায় না।";
  return errMsg(error);
}

export async function addSkill(profileId: string, skill: string): Promise<QueryError> {
  const sb = getSupabase();
  if (!sb) return "ব্যাকএন্ড সংযুক্ত নয়।";
  const { error } = await sb.from("user_skills").insert({ profile_id: profileId, skill: skill.trim() });
  if (error?.code === "23505") return "এই স্কিল ইতিমধ্যে যোগ করা আছে।";
  return errMsg(error);
}

export async function removeSkill(id: string): Promise<QueryError> {
  const sb = getSupabase();
  if (!sb) return "ব্যাকএন্ড সংযুক্ত নয়।";
  const { error } = await sb.from("user_skills").delete().eq("id", id);
  return errMsg(error);
}

export async function fetchMySkills(profileId: string): Promise<{ id: string; skill: string }[]> {
  const sb = getSupabase();
  if (!sb) return [];
  const { data } = await sb.from("user_skills").select("id, skill").eq("profile_id", profileId).order("created_at");
  return (data as { id: string; skill: string }[] | null) ?? [];
}

/* ------------------------------- verification ------------------------------ */

export async function fetchMyVerification(profileId: string): Promise<{
  row: (UserVerification & { documents: { id: string; doc_type: string; storage_path: string; created_at: string }[] }) | null;
  error: QueryError;
}> {
  const sb = getSupabase();
  if (!sb) return { row: null, error: "ব্যাকএন্ড সংযুক্ত নয়।" };
  const { data, error } = await sb
    .from("user_verifications")
    .select("*, verification_documents(id, doc_type, storage_path, created_at)")
    .eq("profile_id", profileId)
    .maybeSingle();
  if (error) return { row: null, error: errMsg(error) };
  return { row: (data as (UserVerification & { documents: [] }) | null) ?? null, error: null };
}

export async function createVerification(profileId: string): Promise<{ id: string | null; error: QueryError }> {
  const sb = getSupabase();
  if (!sb) return { id: null, error: "ব্যাকএন্ড সংযুক্ত নয়।" };
  const { data, error } = await sb
    .from("user_verifications")
    .insert({ profile_id: profileId, status: "unsubmitted" })
    .select("id")
    .single();
  if (error && error.code === "23505") {
    const existing = await fetchMyVerification(profileId);
    return { id: existing.row?.id ?? null, error: null };
  }
  return { id: (data as { id: string } | null)?.id ?? null, error: errMsg(error) };
}

export async function uploadVerificationDoc(
  verificationId: string,
  profileId: string,
  docType: string,
  file: File,
): Promise<{ error: QueryError }> {
  const sb = getSupabase();
  if (!sb) return { error: "ব্যাকএন্ড সংযুক্ত নয়।" };
  const ext = file.name.split(".").pop()?.toLowerCase() || "bin";
  const path = `${profileId}/${verificationId}-${Date.now()}.${ext}`;
  const { error: upErr } = await sb.storage.from("verification-docs").upload(path, file, {
    contentType: file.type,
    upsert: false,
  });
  if (upErr) return { error: `আপলোড ব্যর্থ: ${upErr.message}` };
  const { error } = await sb.from("verification_documents").insert({
    verification_id: verificationId,
    doc_type: docType,
    storage_path: path,
  });
  return { error: errMsg(error) };
}

export async function submitVerification(verificationId: string): Promise<QueryError> {
  const sb = getSupabase();
  if (!sb) return "ব্যাকএন্ড সংযুক্ত নয়।";
  const { error } = await sb.from("user_verifications").update({ status: "pending" }).eq("id", verificationId);
  if (error?.message.includes("verification_documents_required"))
    return "কমপক্ষে একটি ডকুমেন্ট আপলোড করে তারপর জমা দিন।";
  return errMsg(error);
}

export async function createSignedDocUrl(path: string): Promise<{ url: string | null; error: QueryError }> {
  const sb = getSupabase();
  if (!sb) return { url: null, error: "ব্যাকএন্ড সংযুক্ত নয়।" };
  const { data, error } = await sb.storage.from("verification-docs").createSignedUrl(path, 300);
  return { url: data?.signedUrl ?? null, error: errMsg(error) };
}

/* --------------------------------- saved ---------------------------------- */

export async function fetchSavedJobs(userId: string): Promise<{ rows: JobFeedRow[]; error: QueryError }> {
  const sb = getSupabase();
  if (!sb) return { rows: [], error: "ব্যাকএন্ড সংযুক্ত নয়।" };
  const { data: saved, error } = await sb.from("saved_jobs").select("job_id").eq("profile_id", userId);
  if (error) return { rows: [], error: errMsg(error) };
  const ids = ((saved as { job_id: string }[] | null) ?? []).map((s) => s.job_id);
  if (!ids.length) return { rows: [], error: null };
  const { data: jobs, error: jErr } = await sb.from("job_feed").select("*").in("id", ids);
  return { rows: (jobs as JobFeedRow[] | null) ?? [], error: errMsg(jErr) };
}

export async function isJobSaved(userId: string, jobId: string): Promise<boolean> {
  const sb = getSupabase();
  if (!sb) return false;
  const { data } = await sb
    .from("saved_jobs")
    .select("job_id")
    .eq("profile_id", userId)
    .eq("job_id", jobId)
    .maybeSingle();
  return Boolean(data);
}

export async function toggleSaveJob(userId: string, jobId: string): Promise<{ saved: boolean; error: QueryError }> {
  const sb = getSupabase();
  if (!sb) return { saved: false, error: "ব্যাকএন্ড সংযুক্ত নয়।" };
  const existing = await isJobSaved(userId, jobId);
  if (existing) {
    const { error } = await sb.from("saved_jobs").delete().eq("profile_id", userId).eq("job_id", jobId);
    return { saved: false, error: errMsg(error) };
  }
  const { error } = await sb.from("saved_jobs").insert({ profile_id: userId, job_id: jobId });
  return { saved: !error, error: errMsg(error) };
}

/* --------------------------------- likes ---------------------------------- */

export async function toggleLike(userId: string, jobId: string): Promise<{ liked: boolean; error: QueryError }> {
  const sb = getSupabase();
  if (!sb) return { liked: false, error: "ব্যাকএন্ড সংযুক্ত নয়।" };
  const { data: existing } = await sb
    .from("job_likes")
    .select("job_id")
    .eq("profile_id", userId)
    .eq("job_id", jobId)
    .maybeSingle();
  if (existing) {
    const { error } = await sb.from("job_likes").delete().eq("profile_id", userId).eq("job_id", jobId);
    return { liked: false, error: errMsg(error) };
  }
  const { error } = await sb.from("job_likes").insert({ profile_id: userId, job_id: jobId });
  if (error?.code === "23505") return { liked: true, error: null };
  return { liked: !error, error: errMsg(error) };
}

export async function hasLiked(userId: string, jobId: string): Promise<boolean> {
  const sb = getSupabase();
  if (!sb) return false;
  const { data } = await sb.from("job_likes").select("job_id").eq("profile_id", userId).eq("job_id", jobId).maybeSingle();
  return Boolean(data);
}

/* -------------------------------- reports --------------------------------- */

export async function insertReport(input: {
  reporterId: string;
  targetType: string;
  targetId: string;
  reason: string;
  details?: string | null;
}): Promise<QueryError> {
  const sb = getSupabase();
  if (!sb) return "ব্যাকএন্ড সংযুক্ত নয়।";
  const { error } = await sb.from("reports").insert({
    reporter_id: input.reporterId,
    target_type: input.targetType,
    target_id: input.targetId,
    reason: input.reason.trim(),
    details: input.details?.trim() || null,
  });
  if (error?.code === "23505") return "এই বিষয়ে ইতিমধ্যে একটি খোলা অভিযোগ আছে।";
  return errMsg(error);
}

/* ----------------------------------- ads ---------------------------------- */

export async function fetchLiveAds(placement: string): Promise<{ rows: SponsoredAd[]; error: QueryError }> {
  const sb = getSupabase();
  if (!sb) return { rows: [], error: null }; // no backend → quietly no ads (honest empty)
  const nowIso = new Date().toISOString();
  const { data, error } = await sb
    .from("sponsored_ads")
    .select("*")
    .eq("placement", placement)
    .eq("status", "active")
    .lte("starts_at", nowIso)
    .gte("ends_at", nowIso)
    .limit(4);
  return { rows: (data as SponsoredAd[] | null) ?? [], error: errMsg(error) };
}

export async function trackAdImpression(adId: string): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  await sb.rpc("track_ad_impression", { p_ad_id: adId });
}

export async function trackAdClick(adId: string): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  await sb.rpc("track_ad_click", { p_ad_id: adId });
}

/* ---------------------------------- admin --------------------------------- */

export async function adminOverview(): Promise<{ data: import("@kajkori/shared").AdminOverview | null; error: QueryError }> {
  const sb = getSupabase();
  if (!sb) return { data: null, error: "ব্যাকএন্ড সংযুক্ত নয়।" };
  const [users, verified, jobs, openJobs, reports, verifs, ads, requests] = await Promise.all([
    sb.from("profiles").select("id", { count: "exact", head: true }),
    sb.from("profiles").select("id", { count: "exact", head: true }).eq("is_verified", true),
    sb.from("jobs").select("id", { count: "exact", head: true }),
    sb.from("jobs").select("id", { count: "exact", head: true }).eq("status", "open"),
    sb.from("reports").select("id", { count: "exact", head: true }).eq("status", "open"),
    sb.from("user_verifications").select("id", { count: "exact", head: true }).eq("status", "pending"),
    sb.from("sponsored_ads").select("id", { count: "exact", head: true }).eq("status", "active"),
    sb.from("contact_requests").select("id", { count: "exact", head: true }).eq("status", "pending"),
  ]);
  const firstErr = [users, verified, jobs, openJobs, reports, verifs, ads, requests].find((r) => r.error)?.error;
  if (firstErr) return { data: null, error: errMsg(firstErr) };
  return {
    data: {
      totalUsers: users.count ?? 0,
      verifiedUsers: verified.count ?? 0,
      totalJobs: jobs.count ?? 0,
      openJobs: openJobs.count ?? 0,
      openReports: reports.count ?? 0,
      pendingVerifications: verifs.count ?? 0,
      activeAds: ads.count ?? 0,
      pendingContactRequests: requests.count ?? 0,
    },
    error: null,
  };
}

export async function adminPendingVerifications(): Promise<{ rows: VerificationWithDocs[]; error: QueryError }> {
  const sb = getSupabase();
  if (!sb) return { rows: [], error: "ব্যাকএন্ড সংযুক্ত নয়।" };
  const { data, error } = await sb
    .from("user_verifications")
    .select(
      "id, profile_id, status, submitted_at, reviewed_at, rejection_reason, created_at, verification_documents(id, doc_type, storage_path, created_at), profile:profiles!user_verifications_profile_id_fkey(full_name, username)",
    )
    .in("status", ["pending", "approved", "rejected"])
    .order("submitted_at", { ascending: true, nullsFirst: true })
    .limit(50);
  if (error) return { rows: [], error: errMsg(error) };
  const rows = (data ?? []) as unknown as {
    id: string;
    profile_id: string;
    status: string;
    submitted_at: string | null;
    reviewed_at: string | null;
    rejection_reason: string | null;
    created_at: string;
    verification_documents: { id: string; doc_type: string; storage_path: string; created_at: string }[];
    profile: { full_name: string | null; username: string | null } | null;
  }[];
  return {
    rows: rows.map((r) => ({
      id: r.id,
      profile_id: r.profile_id,
      status: r.status as import("@kajkori/shared").VerificationStatus,
      submitted_at: r.submitted_at,
      reviewed_at: r.reviewed_at,
      rejection_reason: r.rejection_reason,
      created_at: r.created_at,
      profile_name: r.profile?.full_name ?? null,
      profile_username: r.profile?.username ?? null,
      documents: r.verification_documents as unknown as import("@kajkori/shared").VerificationDocument[],
    })),
    error: null,
  };
}

export async function adminReviewVerification(
  id: string,
  action: "approve" | "reject",
  reason?: string,
): Promise<QueryError> {
  const sb = getSupabase();
  if (!sb) return "ব্যাকএন্ড সংযুক্ত নয়।";
  const patch =
    action === "approve"
      ? { status: "approved", reviewed_at: new Date().toISOString(), rejection_reason: null }
      : { status: "rejected", reviewed_at: new Date().toISOString(), rejection_reason: reason?.trim() || null };
  const { error } = await sb.from("user_verifications").update(patch).eq("id", id);
  if (error?.message.includes("only_admin_can")) return "শুধু অ্যাডমিন এটি করতে পারবেন।";
  if (error?.message.includes("verification_documents_required")) return "ডকুমেন্ট ছাড়া অনুমোদন করা যায় না।";
  return errMsg(error);
}

export async function adminReports(status?: string): Promise<{ rows: ReportWithReporter[]; error: QueryError }> {
  const sb = getSupabase();
  if (!sb) return { rows: [], error: "ব্যাকএন্ড সংযুক্ত নয়।" };
  let q = sb
    .from("reports")
    .select("*, reporter:profiles!reports_reporter_id_fkey(full_name)")
    .order("created_at", { ascending: false })
    .limit(100);
  if (status) q = q.eq("status", status);
  const { data, error } = await q;
  if (error) return { rows: [], error: errMsg(error) };
  const rows = (data ?? []) as unknown as (import("@kajkori/shared").Report & {
    reporter: { full_name: string | null } | null;
  })[];
  return {
    rows: rows.map((r) => ({ ...r, reporter_name: r.reporter?.full_name ?? null })),
    error: null,
  };
}

export async function adminUpdateReportStatus(id: string, status: string): Promise<QueryError> {
  const sb = getSupabase();
  if (!sb) return "ব্যাকএন্ড সংযুক্ত নয়।";
  const patch: Record<string, unknown> = { status };
  if (status === "resolved" || status === "dismissed") patch.resolved_at = new Date().toISOString();
  const { error } = await sb.from("reports").update(patch).eq("id", id);
  return errMsg(error);
}

export async function adminSetSuspension(profileId: string, suspend: boolean, reason: string | null): Promise<QueryError> {
  const sb = getSupabase();
  if (!sb) return "ব্যাকএন্ড সংযুক্ত নয়।";
  const { error } = await sb.rpc("admin_set_suspension", {
    p_profile_id: profileId,
    p_suspend: suspend,
    p_reason: reason,
  });
  if (error) {
    if (error.message.includes("not_authorized")) return "শুধু অ্যাডমিন সাসপেনশন দিতে পারবেন।";
    if (error.message.includes("cannot suspend")) return "নিজের নিজের সাসপেনশন দেওয়া যায় না।";
    if (error.message.includes("reason")) return "কারণ কমপক্ষে ৩ অক্ষরের হতে হবে।";
    return error.message;
  }
  return null;
}

export async function adminModerationUsers(q?: string): Promise<{
  rows: (Profile & { suspended: boolean })[];
  error: QueryError;
}> {
  const sb = getSupabase();
  if (!sb) return { rows: [], error: "ব্যাকএন্ড সংযুক্ত নয়।" };
  let query = sb.from("profiles").select("*").order("created_at", { ascending: false }).limit(50);
  if (q?.trim()) {
    const term = q.trim().replace(/[%_,()]/g, " ");
    query = query.or(`full_name.ilike.%${term}%,username.ilike.%${term}%`);
  }
  const { data, error } = await query;
  if (error) return { rows: [], error: errMsg(error) };
  const rows = (data as Profile[] | null) ?? [];
  const ids = rows.map((r) => r.id);
  const { data: restrictions } = await sb
    .from("account_restrictions")
    .select("profile_id, suspended_at")
    .in("profile_id", ids)
    .not("suspended_at", "is", null);
  const suspendedSet = new Set(((restrictions as { profile_id: string }[] | null) ?? []).map((r) => r.profile_id));
  return { rows: rows.map((r) => ({ ...r, suspended: suspendedSet.has(r.id) })), error: null };
}

export async function adminJobs(q?: string): Promise<{ rows: JobFeedRow[]; error: QueryError }> {
  const sb = getSupabase();
  if (!sb) return { rows: [], error: "ব্যাকএন্ড সংযুক্ত নয়।" };
  let query = sb.from("job_feed").select("*").order("created_at", { ascending: false }).limit(50);
  if (q?.trim()) {
    const term = q.trim().replace(/[%_,()]/g, " ");
    query = query.ilike("title", `%${term}%`);
  }
  const { data, error } = await query;
  return { rows: (data as JobFeedRow[] | null) ?? [], error: errMsg(error) };
}

export async function adminAds(): Promise<{ rows: SponsoredAd[]; error: QueryError }> {
  const sb = getSupabase();
  if (!sb) return { rows: [], error: "ব্যাকএন্ড সংযুক্ত নয়।" };
  const { data, error } = await sb.from("sponsored_ads").select("*").order("created_at", { ascending: false });
  return { rows: (data as SponsoredAd[] | null) ?? [], error: errMsg(error) };
}

export async function adminSaveAd(
  input: import("@kajkori/shared").AdFormInput & { id?: string; createdBy: string },
): Promise<{ error: QueryError }> {
  const sb = getSupabase();
  if (!sb) return { error: "ব্যাকএন্ড সংযুক্ত নয়।" };
  const row = {
    placement: input.placement,
    title: input.title.trim(),
    body: input.body?.trim() || null,
    target_url: input.targetUrl.trim(),
    image_url: input.imageUrl || null,
    status: input.status,
    starts_at: input.startsAt || null,
    ends_at: input.endsAt || null,
  };
  if (input.id) {
    const { error } = await sb.from("sponsored_ads").update(row).eq("id", input.id);
    return { error: errMsg(error) };
  }
  const { error } = await sb.from("sponsored_ads").insert({ ...row, created_by: input.createdBy });
  return { error: errMsg(error) };
}

export async function adminDeleteAd(id: string): Promise<QueryError> {
  const sb = getSupabase();
  if (!sb) return "ব্যাকএন্ড সংযুক্ত নয়।";
  const { error } = await sb.from("sponsored_ads").delete().eq("id", id);
  return errMsg(error);
}

/* ------------------------------- follows/feed ------------------------------ */

export async function fetchFollowingPeople(userId: string): Promise<{ rows: PersonCard[]; error: QueryError }> {
  const sb = getSupabase();
  if (!sb) return { rows: [], error: "ব্যাকএন্ড সংযুক্ত নয়।" };
  const { data: follows, error } = await sb.from("follows").select("followee_id").eq("follower_id", userId);
  if (error) return { rows: [], error: errMsg(error) };
  const ids = ((follows as { followee_id: string }[] | null) ?? []).map((f) => f.followee_id);
  if (!ids.length) return { rows: [], error: null };
  const { data: profiles, error: pErr } = await sb.from("profiles").select("*").in("id", ids);
  if (pErr) return { rows: [], error: errMsg(pErr) };
  const rows = (profiles as Profile[] | null) ?? [];
  const { data: skills } = await sb.from("user_skills").select("profile_id, skill").in("profile_id", ids);
  const byProfile = new Map<string, string[]>();
  for (const s of (skills as UserSkill[] | null) ?? []) {
    const arr = byProfile.get(s.profile_id) ?? [];
    arr.push(s.skill);
    byProfile.set(s.profile_id, arr);
  }
  return {
    rows: rows.map((p) => ({
      id: p.id,
      full_name: p.full_name,
      username: p.username,
      avatar_url: p.avatar_url,
      bio: p.bio,
      location: p.location,
      is_verified: p.is_verified,
      rating: p.rating,
      review_count: p.review_count,
      completed_jobs: p.completed_jobs,
      skills: byProfile.get(p.id) ?? [],
    })),
    error: null,
  };
}

export async function fetchFollowState(userId: string, otherId: string): Promise<boolean> {
  const sb = getSupabase();
  if (!sb) return false;
  const { data } = await sb
    .from("follows")
    .select("followee_id")
    .eq("follower_id", userId)
    .eq("followee_id", otherId)
    .maybeSingle();
  return Boolean(data);
}

export async function toggleFollow(userId: string, otherId: string): Promise<{ following: boolean; error: QueryError }> {
  const sb = getSupabase();
  if (!sb) return { following: false, error: "ব্যাকএন্ড সংযুক্ত নয়।" };
  const existing = await fetchFollowState(userId, otherId);
  if (existing) {
    const { error } = await sb.from("follows").delete().eq("follower_id", userId).eq("followee_id", otherId);
    return { following: false, error: errMsg(error) };
  }
  const { error } = await sb.from("follows").insert({ follower_id: userId, followee_id: otherId });
  if (error?.code === "23505") return { following: true, error: null };
  if (error?.code === "23514") return { following: false, error: "নিজেকে ফলো করা যায় না।" };
  return { following: !error, error: errMsg(error) };
}

export async function fetchJobLikeCount(jobId: string): Promise<number> {
  const sb = getSupabase();
  if (!sb) return 0;
  const { count } = await sb.from("job_likes").select("job_id", { count: "exact", head: true }).eq("job_id", jobId);
  return count ?? 0;
}

/* -------------------------------- home stats -------------------------------- */

export async function fetchHomeStats(): Promise<{
  openJobs: number;
  categories: number;
  verifiedUsers: number;
}> {
  const sb = getSupabase();
  if (!sb) return { openJobs: 0, categories: 0, verifiedUsers: 0 };
  const [jobs, cats, users] = await Promise.all([
    sb.from("jobs").select("id", { count: "exact", head: true }).eq("status", "open"),
    sb.from("job_categories").select("id", { count: "exact", head: true }),
    sb.from("profiles").select("id", { count: "exact", head: true }).eq("is_verified", true),
  ]);
  return {
    openJobs: jobs.count ?? 0,
    categories: cats.count ?? 0,
    verifiedUsers: users.count ?? 0,
  };
}
