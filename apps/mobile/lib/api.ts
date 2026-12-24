/**
 * Mobile data layer — real Supabase queries (same tables/RPCs as web).
 * Every function returns an honest error string when the backend is missing.
 */
import type {
  AppNotification,
  ConversationSummary,
  JobFeedRow,
  Message,
  PersonCard,
  Profile,
} from "@kajkori/shared";

export interface MobileJobDraft {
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
import { queryErrorMessage, supabase } from "./supabase";

type Res<T> = { rows: T[]; error: string | null };

function errMsg(e: { message?: string } | null): string | null {
  if (!e) return null;
  return queryErrorMessage(e.message ?? "অজানা ত্রুটি।");
}

export async function fetchFeed(q?: string, limit = 30): Promise<Res<JobFeedRow>> {
  if (!supabase) return { rows: [], error: "ব্যাকএন্ড সংযুক্ত নয়।" };
  let query = supabase.from("job_feed").select("*").order("created_at", { ascending: false }).limit(limit);
  if (q?.trim()) {
    const term = q.trim().replace(/[%_,()]/g, " ");
    query = query.or(`title.ilike.%${term}%,description.ilike.%${term}%,location.ilike.%${term}%`);
  }
  const { data, error } = await query;
  if (error) return { rows: [], error: errMsg(error) };
  return { rows: (data as JobFeedRow[]) ?? [], error: null };
}

export async function fetchPeople(q?: string, limit = 30): Promise<Res<PersonCard>> {
  if (!supabase) return { rows: [], error: "ব্যাকএন্ড সংযুক্ত নয়।" };
  let query = supabase.from("profiles").select("*").order("created_at", { ascending: false }).limit(limit);
  if (q?.trim()) {
    const term = q.trim().replace(/[%_,()]/g, " ");
    query = query.or(`full_name.ilike.%${term}%,username.ilike.%${term}%,location.ilike.%${term}%`);
  }
  const { data, error } = await query;
  if (error) return { rows: [], error: errMsg(error) };
  const profiles = (data as Profile[]) ?? [];
  const ids = profiles.map((p) => p.id);
  const { data: skills } = await supabase.from("user_skills").select("profile_id, skill").in("profile_id", ids);
  const byProfile = new Map<string, string[]>();
  for (const s of (skills as { profile_id: string; skill: string }[] | null) ?? []) {
    const arr = byProfile.get(s.profile_id) ?? [];
    arr.push(s.skill);
    byProfile.set(s.profile_id, arr);
  }
  return {
    rows: profiles.map((p) => ({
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

export async function publishJob(input: MobileJobDraft, publisherId: string): Promise<string | null> {
  if (!supabase) return "ব্যাকএন্ড সংযুক্ত নয়।";
  const { error } = await supabase.from("jobs").insert({
    title: input.title.trim(),
    description: input.description.trim(),
    category_id: input.categoryId || null,
    budget_min: input.budgetMin ?? null,
    budget_max: input.budgetMax ?? null,
    budget_note: input.budgetNote || null,
    location: input.location || null,
    is_remote: input.isRemote,
    job_type: input.jobType,
    deadline: input.deadline || null,
    status: "open",
    publisher_id: publisherId,
  });
  if (error?.code === "42501") return "কাজ পোস্ট করতে পরিচয় যাচাই সম্পন্ন করতে হবে।";
  return errMsg(error);
}

export async function fetchConversations(userId: string): Promise<Res<ConversationSummary>> {
  if (!supabase) return { rows: [], error: "ব্যাকএন্ড সংযুক্ত নয়।" };
  const { data: members, error } = await supabase
    .from("conversation_members")
    .select("conversation_id, last_read_at")
    .eq("profile_id", userId);
  if (error) return { rows: [], error: errMsg(error) };
  const rows = (members as { conversation_id: string; last_read_at: string | null }[] | null) ?? [];
  if (!rows.length) return { rows: [], error: null };
  const convIds = rows.map((r) => r.conversation_id);
  const readBy = new Map(rows.map((r) => [r.conversation_id, r.last_read_at]));

  const { data: convs } = await supabase.from("conversations").select("id, job_id, created_at").in("id", convIds);
  const { data: otherMembers } = await supabase
    .from("conversation_members")
    .select("conversation_id, profile_id")
    .in("conversation_id", convIds)
    .neq("profile_id", userId);
  const otherByConv = new Map(
    ((otherMembers as { conversation_id: string; profile_id: string }[] | null) ?? []).map((m) => [
      m.conversation_id,
      m.profile_id,
    ]),
  );
  const otherIds = [...new Set(otherByConv.values())];
  const { data: others } = otherIds.length
    ? await supabase.from("profiles").select("id, full_name, avatar_url, is_verified").in("id", otherIds)
    : { data: [] };
  const profileByConv = new Map<string, Profile>();
  for (const p of (others as Profile[] | null) ?? []) {
    for (const [conv, pid] of otherByConv) if (pid === p.id) profileByConv.set(conv, p);
  }

  const { data: lastMsgs } = await supabase
    .from("messages")
    .select("id, conversation_id, sender_id, body, created_at")
    .in("conversation_id", convIds)
    .order("created_at", { ascending: false })
    .limit(100);

  const latest = new Map<string, { body: string; created_at: string; sender_id: string }>();
  for (const m of (lastMsgs as Message[] | null) ?? []) {
    const cur = latest.get(m.conversation_id);
    if (!cur || m.created_at > cur.created_at) {
      latest.set(m.conversation_id, { body: m.body, created_at: m.created_at, sender_id: m.sender_id });
    }
  }

  const summaries: ConversationSummary[] = [];
  for (const c of (convs as { id: string; job_id: string | null; created_at: string }[] | null) ?? []) {
    const other = profileByConv.get(c.id);
    const lm = latest.get(c.id);
    const readAt = readBy.get(c.id);
    const unread = lm && lm.sender_id !== userId && (!readAt || lm.created_at > readAt) ? 1 : 0;
    summaries.push({
      id: c.id,
      last_message_at: lm?.created_at ?? null,
      created_at: c.created_at,
      other_user_id: other?.id ?? "",
      other_name: other?.full_name ?? null,
      other_avatar: other?.avatar_url ?? null,
      other_verified: Boolean(other?.is_verified),
      last_message_body: lm?.body ?? null,
      unread_count: unread,
    });
  }
  summaries.sort((a, b) => (b.last_message_at ?? b.created_at).localeCompare(a.last_message_at ?? a.created_at));
  return { rows: summaries, error: null };
}

export async function fetchMessages(conversationId: string): Promise<Res<Message>> {
  if (!supabase) return { rows: [], error: "ব্যাকএন্ড সংযুক্ত নয়।" };
  const { data, error } = await supabase
    .from("messages")
    .select("*")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true })
    .limit(200);
  if (error) return { rows: [], error: errMsg(error) };
  return { rows: (data as Message[]) ?? [], error: null };
}

export async function sendMessage(conversationId: string, senderId: string, body: string): Promise<string | null> {
  if (!supabase) return "ব্যাকএন্ড সংযুক্ত নয়।";
  const { error } = await supabase.from("messages").insert({
    conversation_id: conversationId,
    sender_id: senderId,
    body: body.trim(),
  });
  if (error?.code === "42501") return "এই কথোপকথনে পাঠানোর অনুমতি নেই।";
  return errMsg(error);
}

export async function markConversationRead(conversationId: string): Promise<void> {
  if (!supabase) return;
  await supabase
    .from("conversation_members")
    .update({ last_read_at: new Date().toISOString() })
    .eq("conversation_id", conversationId);
}

export async function fetchNotifications(userId: string): Promise<Res<AppNotification>> {
  if (!supabase) return { rows: [], error: "ব্যাকএন্ড সংযুক্ত নয়।" };
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .eq("profile_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) return { rows: [], error: errMsg(error) };
  return { rows: (data as AppNotification[]) ?? [], error: null };
}

export async function markAllNotificationsRead(userId: string): Promise<string | null> {
  if (!supabase) return "ব্যাকএন্ড সংযুক্ত নয়।";
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("profile_id", userId)
    .is("read_at", null);
  return errMsg(error);
}

export async function fetchMyProfile(userId: string): Promise<{ row: Profile | null; error: string | null }> {
  if (!supabase) return { row: null, error: "ব্যাকএন্ড সংযুক্ত নয়।" };
  const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
  if (error) return { row: null, error: errMsg(error) };
  return { row: (data as Profile | null) ?? null, error: null };
}

export async function fetchMySkills(profileId: string): Promise<{ id: string; skill: string }[]> {
  if (!supabase) return [];
  const { data } = await supabase
    .from("user_skills")
    .select("id, skill")
    .eq("profile_id", profileId)
    .order("created_at");
  return (data as { id: string; skill: string }[]) ?? [];
}

export async function fetchLiveAds(placement: string): Promise<Res<{ id: string; title: string; body: string | null; target_url: string }>> {
  if (!supabase) return { rows: [], error: null };
  const nowIso = new Date().toISOString();
  const { data, error } = await supabase
    .from("sponsored_ads")
    .select("id, title, body, target_url")
    .eq("status", "active")
    .eq("placement", placement)
    .lte("starts_at", nowIso)
    .gte("ends_at", nowIso)
    .limit(2);
  if (error) return { rows: [], error: errMsg(error) };
  return { rows: (data as { id: string; title: string; body: string | null; target_url: string }[]) ?? [], error: null };
}

export async function trackAdImpression(adId: string): Promise<void> {
  if (!supabase) return;
  await supabase.rpc("track_ad_impression", { p_ad_id: adId });
}

export async function trackAdClick(adId: string): Promise<void> {
  if (!supabase) return;
  await supabase.rpc("track_ad_click", { p_ad_id: adId });
}

export async function fetchJob(id: string): Promise<{ row: JobFeedRow | null; error: string | null }> {
  if (!supabase) return { row: null, error: "ব্যাকএন্ড সংযুক্ত নয়।" };
  const { data, error } = await supabase.from("job_feed").select("*").eq("id", id).maybeSingle();
  if (error) return { row: null, error: errMsg(error) };
  return { row: (data as JobFeedRow | null) ?? null, error: null };
}

export async function insertContactRequest(
  jobId: string,
  requesterId: string,
  message: string,
): Promise<{ id: string | null; error: string | null; already?: boolean }> {
  if (!supabase) return { id: null, error: "ব্যাকএন্ড সংযুক্ত নয়।" };
  const { data, error } = await supabase
    .from("contact_requests")
    .insert({ job_id: jobId, requester_id: requesterId, message: message.trim(), status: "pending" })
    .select("id")
    .single();
  if (error && error.code === "23505") return { id: null, error: null, already: true };
  if (error?.code === "42501") return { id: null, error: "এই কাজে অনুরোধ পাঠানোর অনুমতি নেই।" };
  if (error) return { id: null, error: errMsg(error) };
  return { id: (data as { id: string } | null)?.id ?? null, error: null };
}

export async function fetchFollowingPeople(userId: string): Promise<Res<PersonCard>> {
  if (!supabase) return { rows: [], error: "ব্যাকএন্ড সংযুক্ত নয়।" };
  const { data: follows, error } = await supabase.from("follows").select("followee_id").eq("follower_id", userId);
  if (error) return { rows: [], error: errMsg(error) };
  const ids = ((follows as { followee_id: string }[] | null) ?? []).map((f) => f.followee_id);
  if (!ids.length) return { rows: [], error: null };
  const { data: profiles } = await supabase.from("profiles").select("*").in("id", ids);
  const rows = (profiles as Profile[]) ?? [];
  const { data: skills } = await supabase.from("user_skills").select("profile_id, skill").in("profile_id", ids);
  const byProfile = new Map<string, string[]>();
  for (const s of (skills as { profile_id: string; skill: string }[] | null) ?? []) {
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

export async function toggleFollow(userId: string, otherId: string): Promise<{ following: boolean; error: string | null }> {
  if (!supabase) return { following: false, error: "ব্যাকএন্ড সংযুক্ত নয়।" };
  const { data: existing } = await supabase
    .from("follows")
    .select("followee_id")
    .eq("follower_id", userId)
    .eq("followee_id", otherId)
    .maybeSingle();
  if (existing) {
    const { error } = await supabase.from("follows").delete().eq("follower_id", userId).eq("followee_id", otherId);
    return { following: false, error: errMsg(error) };
  }
  const { error } = await supabase.from("follows").insert({ follower_id: userId, followee_id: otherId });
  if (error?.code === "23505") return { following: true, error: null };
  if (error?.code === "23514") return { following: false, error: "নিজেকে ফলো করা যায় না।" };
  return { following: !error, error: errMsg(error) };
}

export async function fetchFollowState(userId: string, otherId: string): Promise<boolean> {
  if (!supabase) return false;
  const { data } = await supabase
    .from("follows")
    .select("followee_id")
    .eq("follower_id", userId)
    .eq("followee_id", otherId)
    .maybeSingle();
  return Boolean(data);
}

export async function unreadCounts(userId: string): Promise<{ notifications: number; messages: number }> {
  if (!supabase) return { notifications: 0, messages: 0 };
  const [n, c] = await Promise.all([
    supabase.from("notifications").select("id", { count: "exact", head: true }).eq("profile_id", userId).is("read_at", null),
    supabase.from("conversation_members").select("conversation_id, last_read_at").eq("profile_id", userId),
  ]);
  const members = (c.data as { conversation_id: string; last_read_at: string | null }[] | null) ?? [];
  let messages = 0;
  for (const m of members) {
    let query = supabase
      .from("messages")
      .select("id", { count: "exact", head: true })
      .eq("conversation_id", m.conversation_id)
      .neq("sender_id", userId);
    if (m.last_read_at) query = query.gt("created_at", m.last_read_at);
    const { count } = await query;
    messages += count ?? 0;
  }
  return { notifications: n.count ?? 0, messages };
}

export async function fetchCategories(): Promise<{ id: string; slug: string }[]> {
  if (!supabase) return [];
  const { data } = await supabase.from("job_categories").select("id, slug");
  return (data as { id: string; slug: string }[]) ?? [];
}

export async function isJobSaved(userId: string, jobId: string): Promise<boolean> {
  if (!supabase) return false;
  const { data } = await supabase
    .from("saved_jobs")
    .select("job_id")
    .eq("profile_id", userId)
    .eq("job_id", jobId)
    .maybeSingle();
  return Boolean(data);
}
