-- KajKori Part 2 follow-up: fix RLS infinite recursion (42P17) on
-- conversation_members. The original policies self-referenced the table;
-- membership checks now go through a SECURITY DEFINER helper so policy
-- evaluation never re-enters the same table's policies.
-- Applied to project iykgnxnczistcalgexmn as execute_query (post-0002 fix).

create or replace function is_conversation_member(p_conversation_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from conversation_members
    where conversation_id = p_conversation_id and user_id = auth.uid()
  );
$$;

drop policy if exists conversation_members_read on conversation_members;
create policy conversation_members_read on conversation_members for select
  using (user_id = auth.uid() or is_conversation_member(conversation_id));

drop policy if exists conversations_member_read on conversations;
create policy conversations_member_read on conversations for select
  using (is_conversation_member(id));

drop policy if exists messages_member_read on messages;
create policy messages_member_read on messages for select
  using (is_conversation_member(conversation_id));

drop policy if exists messages_send_own on messages;
create policy messages_send_own on messages for insert
  with check (
    sender_id = auth.uid()
    and not is_suspended()
    and is_conversation_member(conversation_id)
  );

-- Security tightening (Part 2 audit):
-- 1. Removed conversation_members_join_self: with_check was only
--    user_id = auth.uid(), letting any user insert themselves into ANY
--    conversation by ID (self-join hole). Members are only ever created by
--    respond_contact_request (SECURITY DEFINER, bypasses RLS). Leaving a
--    conversation stays possible via conversation_members_leave.
drop policy if exists conversation_members_join_self on conversation_members;
-- 2. Users may create their verification row (unsubmitted) or submit it
--    (pending), but never insert themselves straight into approved/rejected.
drop policy if exists verifications_insert_own on user_verifications;
create policy verifications_insert_own on user_verifications for insert
  with check (
    profile_id = auth.uid()
    and status in ('unsubmitted', 'pending')
  );
-- 3. Reports require a real reason (>= 3 chars), details optional.
drop policy if exists reports_insert_own on reports;
create policy reports_insert_own on reports for insert
  with check (
    reporter_id = auth.uid()
    and char_length(reason) between 3 and 300
    and (details is null or char_length(details) <= 2000)
  );

-- CRITICAL: the profile privilege guard compared pg_trigger_depth() > 0,
-- which is always true inside any trigger — so the guard never fired and a
-- user could set is_verified/role/rating on their own profile. Direct user
-- UPDATEs execute the trigger at depth 1; trusted nested invocations
-- (verification approval syncing profiles) run at depth >= 2.
create or replace function trg_protect_profile_privileges() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if pg_trigger_depth() > 1 or auth.uid() is null or coalesce(is_admin(), false) then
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

-- Missing notification_type enum values used by Part 2 triggers
-- (accepted/rejected contact decisions + verification status updates).
alter type notification_type add value if not exists 'contact_accepted';
alter type notification_type add value if not exists 'contact_rejected';
alter type notification_type add value if not exists 'verification_update';

-- profiles.verification_status was never synced from user_verifications
-- (every profile stayed 'unsubmitted'). Keep both in step on every
-- verification status change; the nested profiles UPDATE runs the
-- privilege guard at trigger depth >= 2, which is the trusted path.
create or replace function trg_verification_after_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'approved' and old.status <> 'approved' then
    update profiles set is_verified = true, verification_status = 'approved' where id = new.profile_id;
    insert into notifications (profile_id, type, title, body, data)
    values (new.profile_id, 'system', 'পরিচয় যাচাই সম্পন্ন হয়েছে',
      'আপনার পরিচয় যাচাইকরণ অনুমোদিত হয়েছে। এখন আপনি কাজ পোস্ট ও যোগাযোগের অনুরোধ পাঠাতে পারবেন।',
      jsonb_build_object('verification_id', new.id));
  elsif new.status <> 'approved' and old.status = 'approved' then
    update profiles set is_verified = false, verification_status = new.status where id = new.profile_id;
  elsif new.status = 'rejected' and old.status <> 'rejected' then
    update profiles set verification_status = 'rejected' where id = new.profile_id;
    insert into notifications (profile_id, type, title, body, data)
    values (new.profile_id, 'system', 'যাচাইকরণ প্রত্যাখ্যাত হয়েছে',
      coalesce(new.rejection_reason, 'ডকুমেন্টে সমস্যা পাওয়া গেছে। সংশোধন করে আবার জমা দিন।'),
      jsonb_build_object('verification_id', new.id));
  elsif new.status = 'pending' and old.status <> 'pending' then
    update profiles set verification_status = 'pending' where id = new.profile_id;
    insert into notifications (profile_id, type, title, body, data)
    values (new.profile_id, 'system', 'যাচাইকরণ প্রস্তাবনায়',
      'আপনার ডকুমেন্ট পর্যালোচনার জন্য পাঠানো হয়েছে।',
      jsonb_build_object('verification_id', new.id));
  elsif new.status <> old.status then
    update profiles set verification_status = new.status where id = new.profile_id;
  end if;
  return new;
end;
$$;

-- Reviews: one review per (reviewer, reviewee, job) — the table had no
-- uniqueness, so duplicate reviews could inflate ratings.
create unique index if not exists reviews_unique_pair_job on reviews (reviewer_id, reviewee_id, job_id);

-- respond_contact_request: refuse decisions on jobs that are no longer
-- open/in_progress (closed/completed/cancelled jobs are rejected safely).
create or replace function respond_contact_request(p_request_id uuid, p_accept boolean) returns jsonb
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
    return jsonb_build_object(
      'status', v_req.status,
      'conversation_id', v_req.conversation_id,
      'already_processed', true
    );
  end if;

  if p_accept then
    -- Accepting is only possible while the job is still open/in_progress;
    -- closed/completed/cancelled jobs are refused safely. Reject stays
    -- allowed so owners can clear leftover requests on closed jobs.
    if v_job.status not in ('open', 'in_progress') then
      raise exception 'job_closed';
    end if;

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

revoke all on function respond_contact_request(uuid, boolean) from public;
grant execute on function respond_contact_request(uuid, boolean) to authenticated;

-- Contact requests may only target OPEN jobs (extra safety beyond the RPC).
-- NOTE: never use lexicographic `between '10' and '1000'` on message text —
-- Bengali script sorts after digits and every real message would be blocked.
-- The self-referencing not-exists subquery was also removed: a policy whose
-- subquery scans its own table re-enters policy evaluation (42P17) once the
-- table has rows. Duplicate pending requests are blocked by the partial
-- unique index (job_id, requester_id) where status = 'pending' instead.
drop policy if exists contact_requests_insert_own on contact_requests;
create policy contact_requests_insert_own on contact_requests for insert
  with check (
    requester_id = auth.uid()
    and not is_suspended()
    and is_verified_user()
    and char_length(message) between 10 and 1000
    and exists (
      select 1 from jobs j
      where j.id = job_id
        and j.publisher_id <> auth.uid()
        and j.status = 'open'
    )
  );
