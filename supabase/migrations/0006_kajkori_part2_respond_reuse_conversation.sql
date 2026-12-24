-- KajKori Part 2 correction pass — prevent duplicate conversations in
-- respond_contact_request. Applied live to project iykgnxnczistcalgexmn as
-- migration `kajkori_part2_respond_reuse_conversation` (this file mirrors
-- that registration; idempotent via create or replace).
--
-- Bug: every accept created a NEW conversation even between a pair that
-- already had one (the fixture held three duplicate a2<->a4 conversations,
-- proving it). Fix: reuse the existing 1:1 conversation between publisher
-- and requester; only create when none exists. The raise contract
-- (not_authenticated / invalid_arguments / request_not_found / not_authorized
-- / job_closed) and JSON returns are unchanged.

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

    -- Reuse an existing 1:1 conversation between the pair (no duplicates).
    select c.id into v_conv
    from conversations c
    where exists (
        select 1 from conversation_members m
        where m.conversation_id = c.id and m.user_id = v_job.publisher_id
      )
      and exists (
        select 1 from conversation_members m
        where m.conversation_id = c.id and m.user_id = v_req.requester_id
      )
      and (
        select count(*) from conversation_members m
        where m.conversation_id = c.id
      ) = 2
    order by c.created_at
    limit 1;

    if v_conv is null then
      insert into conversations (last_message_at) values (now())
        returning id into v_conv;
      insert into conversation_members (conversation_id, user_id)
        values (v_conv, v_job.publisher_id), (v_conv, v_req.requester_id)
        on conflict do nothing;
    end if;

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
revoke execute on function respond_contact_request(uuid, boolean) from anon;
grant execute on function respond_contact_request(uuid, boolean) to authenticated;
grant execute on function respond_contact_request(uuid, boolean) to service_role;
