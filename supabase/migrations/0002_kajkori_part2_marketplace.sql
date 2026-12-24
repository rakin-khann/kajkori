-- KajKori Part 2: marketplace workflow, notifications, security hardening.
-- Applied to project iykgnxnczistcalgexmn as migration "kajkori_part2_marketplace".
-- Extends 0001; drops/recreates only the policies listed with an explicit reason.

create extension if not exists pg_trgm;

-- ============ new tables ============
create table if not exists job_likes (
  job_id uuid not null references jobs(id) on delete cascade,
  profile_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (job_id, profile_id)
);

create table if not exists job_comments (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references jobs(id) on delete cascade,
  profile_id uuid not null references profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists job_comments_job_idx on job_comments (job_id, created_at);

create table if not exists follows (
  follower_id uuid not null references profiles(id) on delete cascade,
  followee_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);
create index if not exists follows_followee_idx on follows (followee_id);

-- Admin-managed account suspension (owner-readable, admin-writable only).
create table if not exists account_restrictions (
  profile_id uuid primary key references profiles(id) on delete cascade,
  suspended_at timestamptz,
  reason text check (reason is null or char_length(reason) <= 500),
  restricted_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Denormalised counters for cheap feed reads (maintained by triggers).
alter table jobs add column if not exists like_count integer not null default 0;
alter table jobs add column if not exists comment_count integer not null default 0;

-- Accepted contact requests link to the conversation they created.
alter table contact_requests add column if not exists conversation_id uuid references conversations(id) on delete set null;

-- Duplicate open report prevention.
create unique index if not exists reports_unique_open
  on reports (reporter_id, target_type, target_id) where status = 'open';

-- Full-text friendly trigram indexes (Bengali substring search).
create index if not exists jobs_title_trgm on jobs using gin (title gin_trgm_ops);
create index if not exists jobs_description_trgm on jobs using gin (description gin_trgm_ops);
create index if not exists jobs_location_trgm on jobs using gin (location gin_trgm_ops);
create index if not exists profiles_fullname_trgm on profiles using gin (full_name gin_trgm_ops);

-- ============ helpers ============
create or replace function is_suspended() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from account_restrictions
    where profile_id = auth.uid() and suspended_at is not null
  );
$$;

create or replace function is_verified_user() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from profiles
    where id = auth.uid() and is_verified = true
  ) or coalesce(is_admin(), false);
$$;

-- ============ security hardening triggers ============
-- Privileged profile fields may only change via admin actions or internal
-- triggers (pg_trigger_depth() > 0); users cannot self-verify or self-promote.
create or replace function trg_protect_profile_privileges() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- Client requests always carry auth.uid(); null means a trusted context
  -- (dashboard SQL, service role, migrations) which RLS does not expose.
  if pg_trigger_depth() > 0 or auth.uid() is null or coalesce(is_admin(), false) then
    return new;
  end if;
  if new.role is distinct from old.role
     or new.is_verified is distinct from old.is_verified
     or new.verification_status is distinct from old.verification_status
     or new.rating is distinct from old.rating
     or new.review_count is distinct from old.review_count
     or new.completed_jobs is distinct from old.completed_jobs then
    raise exception 'privileged_profile_fields_protected';
  end if;
  return new;
end;
$$;
drop trigger if exists protect_profile_privileges on profiles;
create trigger protect_profile_privileges
  before update on profiles
  for each row execute function trg_protect_profile_privileges();

-- A user re-inserting their own profile (after deleting it) must not grant
-- themselves verified/admin/rating fields.
create or replace function trg_protect_profile_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and (
    new.is_verified or new.role is not null or new.rating <> 0
    or new.review_count <> 0 or new.completed_jobs <> 0
    or new.verification_status <> 'unsubmitted'
  ) then
    raise exception 'privileged_profile_fields_protected';
  end if;
  return new;
end;
$$;
drop trigger if exists protect_profile_insert on profiles;
create trigger protect_profile_insert
  before insert on profiles
  for each row execute function trg_protect_profile_insert();

-- ============ verification workflow triggers ============
-- Status transitions: only admins approve/reject; submitting requires at least
-- one document; submitted_at is stamped server-side.
create or replace function trg_verification_before_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if auth.uid() is not null and (new.status <> 'unsubmitted' or new.profile_id <> auth.uid()) then
      raise exception 'verification_insert_not_allowed';
    end if;
    return new;
  end if;

  if new.status = 'pending' and old.status <> 'pending' then
    if not exists (
      select 1 from verification_documents vd where vd.verification_id = new.id
    ) then
      raise exception 'verification_documents_required';
    end if;
    new.submitted_at = now();
    new.rejection_reason = null;
  end if;

  if new.status = 'approved' and auth.uid() is not null and not coalesce(is_admin(), false) then
    raise exception 'only_admin_can_approve';
  end if;
  if new.status = 'rejected' and auth.uid() is not null and not coalesce(is_admin(), false) then
    raise exception 'only_admin_can_reject';
  end if;
  return new;
end;
$$;
drop trigger if exists verification_before_change on user_verifications;
create trigger verification_before_change
  before insert or update on user_verifications
  for each row execute function trg_verification_before_change();

-- Approval/rejection syncs profiles.is_verified and notifies the user.
create or replace function trg_verification_after_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'approved' and old.status <> 'approved' then
    update profiles set is_verified = true where id = new.profile_id;
    insert into notifications (profile_id, type, title, body, data)
    values (new.profile_id, 'system', 'পরিচয় যাচাই সম্পন্ন হয়েছে',
      'আপনার পরিচয় যাচাইকরণ অনুমোদিত হয়েছে। এখন আপনি কাজ পোস্ট ও যোগাযোগের অনুরোধ পাঠাতে পারেন।',
      jsonb_build_object('verification_id', new.id));
  elsif new.status <> 'approved' and old.status = 'approved' then
    update profiles set is_verified = false where id = new.profile_id;
  elsif new.status = 'rejected' and old.status <> 'rejected' then
    insert into notifications (profile_id, type, title, body, data)
    values (new.profile_id, 'system', 'যাচাইকরণ প্রত্যাখ্যাত হয়েছে',
      coalesce(new.rejection_reason, 'ডকুমেন্টে সমস্যা পাওয়া গেছে। সংশোধন করে আবার জমা দিন।'),
      jsonb_build_object('verification_id', new.id));
  elsif new.status = 'pending' and old.status <> 'pending' then
    insert into notifications (profile_id, type, title, body, data)
    values (new.profile_id, 'system', 'যাচাইকরণ পর্যালোচনায়',
      'আপনার ডকুমেন্ট পর্যালোচনার জন্য পাঠানো হয়েছে।',
      jsonb_build_object('verification_id', new.id));
  end if;
  return new;
end;
$$;
drop trigger if exists verification_after_change on user_verifications;
create trigger verification_after_change
  after update on user_verifications
  for each row execute function trg_verification_after_change();

-- ============ notification triggers (server-side only) ============
create or replace function trg_notify_contact_request_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_owner uuid;
  v_title text;
begin
  select publisher_id, title into v_owner, v_title from jobs where id = new.job_id;
  if v_owner is not null and v_owner <> new.requester_id then
    insert into notifications (profile_id, type, title, body, data)
    values (v_owner, 'contact_request', 'নতুন যোগাযোগের অনুরোধ',
      coalesce(left(new.message, 160), v_title),
      jsonb_build_object('job_id', new.job_id, 'request_id', new.id, 'requester_id', new.requester_id));
  end if;
  return new;
end;
$$;
drop trigger if exists notify_contact_request_insert on contact_requests;
create trigger notify_contact_request_insert
  after insert on contact_requests
  for each row execute function trg_notify_contact_request_insert();

create or replace function trg_notify_contact_request_status() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_title text;
begin
  if new.status in ('accepted', 'rejected') and old.status = 'pending' then
    select title into v_title from jobs where id = new.job_id;
    insert into notifications (profile_id, type, title, body, data)
    values (
      new.requester_id,
      'contact_request',
      case when new.status = 'accepted' then 'অনুরোধ গৃহীত হয়েছে' else 'অনুরোধ বাতিল হয়েছে' end,
      v_title,
      jsonb_build_object('job_id', new.job_id, 'request_id', new.id, 'status', new.status,
                         'conversation_id', new.conversation_id));
  end if;
  return new;
end;
$$;
drop trigger if exists notify_contact_request_status on contact_requests;
create trigger notify_contact_request_status
  after update on contact_requests
  for each row execute function trg_notify_contact_request_status();

create or replace function trg_notify_new_message() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update conversations set last_message_at = new.created_at where id = new.conversation_id;

  insert into notifications (profile_id, type, title, body, data)
  select m.user_id, 'message', 'নতুন মেসেজ', left(new.body, 160),
    jsonb_build_object('conversation_id', new.conversation_id, 'message_id', new.id)
  from conversation_members m
  where m.conversation_id = new.conversation_id
    and m.user_id <> new.sender_id
    and (m.last_read_at is null or m.last_read_at < new.created_at);

  return new;
end;
$$;
drop trigger if exists notify_new_message on messages;
create trigger notify_new_message
  after insert on messages
  for each row execute function trg_notify_new_message();

-- ============ counters & ratings ============
create or replace function trg_like_count() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update jobs set like_count = like_count + 1 where id = new.job_id;
  elsif tg_op = 'DELETE' then
    update jobs set like_count = greatest(like_count - 1, 0) where id = old.job_id;
  end if;
  return coalesce(new, old);
end;
$$;
drop trigger if exists like_count on job_likes;
create trigger like_count after insert or delete on job_likes
  for each row execute function trg_like_count();

create or replace function trg_comment_count() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update jobs set comment_count = comment_count + 1 where id = new.job_id;
  elsif tg_op = 'DELETE' then
    update jobs set comment_count = greatest(comment_count - 1, 0) where id = old.job_id;
  end if;
  return coalesce(new, old);
end;
$$;
drop trigger if exists comment_count on job_comments;
create trigger comment_count after insert or delete on job_comments
  for each row execute function trg_comment_count();

create or replace function trg_recompute_rating() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
begin
  foreach v_id in array array[
    case when tg_op in ('UPDATE','DELETE') then old.reviewee_id end,
    case when tg_op in ('INSERT','UPDATE') then new.reviewee_id end
  ] loop
    if v_id is not null then
      update profiles p set
        rating = coalesce((select round(avg(r.rating)::numeric, 2) from reviews r where r.reviewee_id = v_id), 0),
        review_count = (select count(*) from reviews r where r.reviewee_id = v_id)
      where p.id = v_id;
    end if;
  end loop;
  return coalesce(new, old);
end;
$$;
drop trigger if exists recompute_rating on reviews;
create trigger recompute_rating after insert or update or delete on reviews
  for each row execute function trg_recompute_rating();

-- ============ secure RPCs ============
-- Accept/reject a contact request atomically; creates the conversation exactly
-- once (status guard + row lock). Authorization: job owner only.
create or replace function respond_contact_request(p_request_id uuid, p_accept boolean)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_req contact_requests%rowtype;
  v_job jobs%rowtype;
  v_conv uuid;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;
  if p_request_id is null or p_accept is null then
    raise exception 'invalid_arguments';
  end if;

  select * into v_req from contact_requests where id = p_request_id for update;
  if not found then
    raise exception 'request_not_found';
  end if;

  select * into v_job from jobs where id = v_req.job_id;
  if not found or v_job.publisher_id <> auth.uid() then
    raise exception 'not_authorized';
  end if;

  if v_req.status <> 'pending' then
    -- Already processed: return current state; never create a second conversation.
    return jsonb_build_object(
      'status', v_req.status,
      'conversation_id', v_req.conversation_id,
      'already_processed', true
    );
  end if;

  if p_accept then
    -- Create the conversation first, then flip status atomically; the notify
    -- trigger fires on the status update and can include the conversation id.
    insert into conversations (last_message_at) values (now())
      returning id into v_conv;
    insert into conversation_members (conversation_id, user_id)
      values (v_conv, v_job.publisher_id), (v_conv, v_req.requester_id)
      on conflict do nothing;

    update contact_requests
      set status = 'accepted', responded_at = now(), conversation_id = v_conv
      where id = p_request_id and status = 'pending';

    return jsonb_build_object('status', 'accepted', 'conversation_id', v_conv);
  else
    update contact_requests
      set status = 'rejected', responded_at = now()
      where id = p_request_id and status = 'pending';
    return jsonb_build_object('status', 'rejected', 'conversation_id', null);
  end if;
end;
$$;
revoke execute on function respond_contact_request(uuid, boolean) from public, anon;
grant execute on function respond_contact_request(uuid, boolean) to authenticated;

-- Admin-only suspension with audit fields; never self-suspend.
create or replace function admin_set_suspension(
  p_profile_id uuid, p_suspend boolean, p_reason text
) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not coalesce(is_admin(), false) then
    raise exception 'not_authorized';
  end if;
  if p_profile_id is null or p_suspend is null then
    raise exception 'invalid_arguments';
  end if;
  if p_profile_id = auth.uid() then
    raise exception 'cannot_suspend_self';
  end if;
  if p_suspend and (p_reason is null or length(trim(p_reason)) < 3) then
    raise exception 'reason_required';
  end if;

  if p_suspend then
    insert into account_restrictions (profile_id, suspended_at, reason, restricted_by)
    values (p_profile_id, now(), left(trim(p_reason), 500), auth.uid())
    on conflict (profile_id) do update
      set suspended_at = now(), reason = excluded.reason, restricted_by = excluded.restricted_by;
  else
    insert into account_restrictions (profile_id, suspended_at, reason, restricted_by)
    values (p_profile_id, null, null, auth.uid())
    on conflict (profile_id) do update
      set suspended_at = null, reason = null, restricted_by = excluded.restricted_by;
  end if;
end;
$$;
revoke execute on function admin_set_suspension(uuid, boolean, text) from public, anon;
grant execute on function admin_set_suspension(uuid, boolean, text) to authenticated;

-- Soft ad metrics: increment only for live, scheduled ads. Validated server-side;
-- not billing-grade analytics (documented).
create or replace function track_ad_impression(p_ad_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_ad_id is null then return; end if;
  update sponsored_ads
    set impression_count = impression_count + 1
    where id = p_ad_id and status = 'active'
      and (starts_at is null or starts_at <= now())
      and (ends_at is null or ends_at >= now());
end;
$$;

create or replace function track_ad_click(p_ad_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_ad_id is null then return; end if;
  update sponsored_ads
    set click_count = click_count + 1
    where id = p_ad_id and status = 'active'
      and (starts_at is null or starts_at <= now())
      and (ends_at is null or ends_at >= now());
end;
$$;

-- Trigger functions must NOT be callable through the API.
revoke execute on function trg_protect_profile_privileges() from public, anon, authenticated;
revoke execute on function trg_protect_profile_insert() from public, anon, authenticated;
revoke execute on function trg_verification_before_change() from public, anon, authenticated;
revoke execute on function trg_verification_after_change() from public, anon, authenticated;
revoke execute on function trg_notify_contact_request_insert() from public, anon, authenticated;
revoke execute on function trg_notify_contact_request_status() from public, anon, authenticated;
revoke execute on function trg_notify_new_message() from public, anon, authenticated;
revoke execute on function trg_like_count() from public, anon, authenticated;
revoke execute on function trg_comment_count() from public, anon, authenticated;
revoke execute on function trg_recompute_rating() from public, anon, authenticated;

-- ============ RLS policy changes ============
-- DROP/RECREATE with reasons:
-- 1) jobs_insert_own: Part 1 allowed any user to publish; Part 2 requires a
--    verified, non-suspended account.
drop policy if exists jobs_insert_own on jobs;
create policy jobs_insert_own on jobs for insert
  with check (
    publisher_id = auth.uid()
    and (is_verified_user() and not is_suspended())
  );

-- 2) contact_requests_insert_own: verified, non-suspended requester; cannot
--    request own job; job must be open.
drop policy if exists contact_requests_insert_own on contact_requests;
create policy contact_requests_insert_own on contact_requests for insert
  with check (
    requester_id = auth.uid()
    and exists (select 1 from jobs j where j.id = job_id and j.status = 'open')
    and not exists (select 1 from jobs j where j.id = job_id and j.publisher_id = auth.uid())
    and is_verified_user()
    and not is_suspended()
  );

-- 3) verifications_update: Part 1 let owners set any status (incl. approved).
--    Split: owners may only move unsubmitted/pending/rejected -> unsubmitted/
--    pending (resubmission); admins may set any status.
drop policy if exists verifications_update on user_verifications;
create policy verifications_update_own on user_verifications for update
  using (profile_id = auth.uid() and status in ('unsubmitted', 'pending', 'rejected'))
  with check (profile_id = auth.uid() and status in ('unsubmitted', 'pending'));
create policy verifications_update_admin on user_verifications for update
  using (coalesce(is_admin(), false)) with check (coalesce(is_admin(), false));

-- 4) verification documents: uploads only while unsubmitted/rejected (i.e.
--    before a decision), owner or admin only.
drop policy if exists verification_docs_owner_write on verification_documents;
create policy verification_docs_owner_write on verification_documents for insert
  with check (
    exists (
      select 1 from user_verifications v
      where v.id = verification_id
        and v.profile_id = auth.uid()
        and v.status in ('unsubmitted', 'rejected')
    )
  );
drop policy if exists verification_docs_owner_delete on verification_documents;
create policy verification_docs_owner_delete on verification_documents for delete
  using (
    exists (
      select 1 from user_verifications v
      where v.id = verification_id
        and ((v.profile_id = auth.uid() and v.status in ('unsubmitted', 'rejected')) or is_admin())
    )
  );

-- 5) reviews_insert_own: only a real completed-work relationship (completed
--    job + accepted contact request between the two parties).
drop policy if exists reviews_insert_own on reviews;
create policy reviews_insert_own on reviews for insert
  with check (
    reviewer_id = auth.uid()
    and job_id is not null
    and exists (
      select 1 from jobs j
      where j.id = job_id
        and j.status = 'completed'
        and (
          (j.publisher_id = auth.uid()
            and exists (select 1 from contact_requests cr
                        where cr.job_id = j.id and cr.requester_id = reviewee_id
                          and cr.status = 'accepted'))
          or
          (reviewee_id = j.publisher_id
            and exists (select 1 from contact_requests cr
                        where cr.job_id = j.id and cr.requester_id = auth.uid()
                          and cr.status = 'accepted'))
        )
    )
  );

-- 6) profiles insert: privileged fields cannot be set by the user directly.
drop policy if exists profiles_insert_own on profiles;
create policy profiles_insert_own on profiles for insert
  with check (
    id = auth.uid()
    and is_verified = false
    and role is null
    and verification_status = 'unsubmitted'
    and rating = 0
    and review_count = 0
    and completed_jobs = 0
  );

-- 7) messages: suspended accounts cannot write.
drop policy if exists messages_send_own on messages;
create policy messages_send_own on messages for insert
  with check (
    sender_id = auth.uid()
    and not is_suspended()
    and exists (
      select 1 from conversation_members m
      where m.conversation_id = conversation_id and m.user_id = auth.uid()
    )
  );

-- ============ new policies ============
alter table job_likes enable row level security;
alter table job_comments enable row level security;
alter table follows enable row level security;
alter table account_restrictions enable row level security;

create policy job_likes_public_read on job_likes for select using (true);
create policy job_likes_insert_own on job_likes for insert
  with check (profile_id = auth.uid() and not is_suspended());
create policy job_likes_delete_own on job_likes for delete using (profile_id = auth.uid());

create policy job_comments_public_read on job_comments for select using (true);
create policy job_comments_insert_verified on job_comments for insert
  with check (
    profile_id = auth.uid()
    and is_verified_user()
    and not is_suspended()
    and exists (select 1 from jobs j where j.id = job_id and j.status <> 'draft')
  );
create policy job_comments_delete_own on job_comments for delete
  using (
    profile_id = auth.uid()
    or coalesce(is_admin(), false)
    or exists (select 1 from jobs j where j.id = job_id and j.publisher_id = auth.uid())
  );

create policy follows_public_read on follows for select using (true);
create policy follows_insert_own on follows for insert
  with check (follower_id = auth.uid() and not is_suspended());
create policy follows_delete_own on follows for delete using (follower_id = auth.uid());

create policy account_restrictions_read_own on account_restrictions for select
  using (profile_id = auth.uid() or coalesce(is_admin(), false));
create policy account_restrictions_admin_write on account_restrictions for all
  using (coalesce(is_admin(), false)) with check (coalesce(is_admin(), false));

-- conversation members: owner updates last_read_at (read receipts).
create policy conversation_members_update_own on conversation_members for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ============ job_feed view (RLS-aware) ============
create or replace view job_feed
with (security_invoker = on) as
select
  j.id, j.publisher_id, j.title, j.description, j.category_id,
  j.budget_min, j.budget_max, j.currency, j.budget_note, j.location,
  j.deadline, j.job_type, j.status, j.is_remote,
  j.like_count, j.comment_count, j.contact_count, j.view_count,
  j.created_at, j.updated_at,
  p.full_name as author_name,
  p.username as author_username,
  p.avatar_url as author_avatar,
  p.is_verified as author_verified,
  p.location as author_location,
  p.rating as author_rating,
  c.slug as category_slug,
  c.name_bn as category_name
from jobs j
join profiles p on p.id = j.publisher_id
left join job_categories c on c.id = j.category_id;
grant select on job_feed to anon, authenticated;

-- ============ realtime publication ============
do $$
declare
  t text;
begin
  foreach t in array array['messages', 'notifications', 'contact_requests', 'conversations'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
