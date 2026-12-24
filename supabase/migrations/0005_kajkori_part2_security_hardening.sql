-- KajKori Part 2 correction pass — SECURITY DEFINER execution-permission
-- hardening + test-ad deactivation. Applied live to project
-- iykgnxnczistcalgexmn as migration `kajkori_part2_security_hardening`
-- (this file mirrors that registration; idempotent).
--
-- Principle: EXECUTE only for roles that genuinely need it.
--   * trigger-only functions: owner/system roles only (trigger fires are not
--     re-checked against the ACL, so DML keeps working after these revokes —
--     verified by batch N2a/N2b)
--   * RLS policy helpers: anon + authenticated (policies evaluate as the
--     caller role) + service_role
--   * account deletion: authenticated only (auth.uid() validated inside)
--   * ad tracking: anon + authenticated (logged-out visitors see ads)
-- Every function already carries `SET search_path TO 'public'` (pg_catalog
-- is implicitly searched first — left exactly as-is on purpose).

-- 1. Self account deletion: never callable by anon/PUBLIC.
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated, service_role;

-- 2. Ad tracking: PUBLIC revoked; explicit anon + authenticated grants.
revoke execute on function public.track_ad_impression(p_ad_id uuid) from public;
revoke execute on function public.track_ad_click(p_ad_id uuid) from public;
grant execute on function public.track_ad_impression(p_ad_id uuid) to anon, authenticated, service_role;
grant execute on function public.track_ad_click(p_ad_id uuid) to anon, authenticated, service_role;

-- 3. Trigger-only functions: no client execution.
revoke execute on function public.bump_job_contact_count() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.set_updated_at() from public, anon, authenticated;
-- GoTrue (supabase_auth_admin) inserts auth.users on signup; grant explicitly
-- so the signup -> profile trigger keeps working without PUBLIC execute.
grant execute on function public.handle_new_user() to supabase_auth_admin;

-- 4. RLS policy helpers: PUBLIC revoked, anon + authenticated kept.
revoke execute on function public.is_admin() from public;
revoke execute on function public.is_suspended() from public;
revoke execute on function public.is_verified_user() from public;
revoke execute on function public.is_conversation_member(p_conversation_id uuid) from public;
grant execute on function public.is_admin() to anon, authenticated, service_role;
grant execute on function public.is_suspended() to anon, authenticated, service_role;
grant execute on function public.is_verified_user() to anon, authenticated, service_role;
grant execute on function public.is_conversation_member(p_conversation_id uuid) to anon, authenticated, service_role;

-- 5. Test advertisement (fixture admin@kajkori.test) -> draft, record kept.
--    No-op on a fresh database (row does not exist there).
update sponsored_ads
set status = 'draft'
where title = 'স্পন্সরড: কোর্স সেন্টার'
  and placement = 'right_sidebar'
  and created_by = 'a0000001-0000-0000-0000-000000000001'
  and status = 'active';
