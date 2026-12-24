-- KajKori Part 2 — final live-sync fixes (storage limits + self account deletion)
-- Mirrors the values verified live on project iykgnxnczistcalgexmn:
--   job-attachments : 2 MB, jpeg/png/webp, public
--   profile-media   : 2 MB, jpeg/png/webp, public
--   verification-docs: 5 MB, jpeg/png/webp + pdf, private
-- and the delete_my_account() RPC (SECURITY DEFINER, authenticated only)
-- verified by batch M (8/8): own-row delete cascades profiles/skills,
-- raises without a JWT, and never touches other users.

update storage.buckets
set file_size_limit = 2097152,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
where id in ('job-attachments', 'profile-media');

update storage.buckets
set file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
where id = 'verification-docs';

create or replace function public.delete_my_account()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
-- Self account deletion (spec G): removes the auth user; marketplace rows
-- cascade from auth.users -> profiles. No admin/service key required.
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'লগইন প্রয়োজন।';
  end if;
  delete from auth.users where id = v_uid;
  return true;
end;
$$;

revoke execute on function public.delete_my_account() from anon;
grant execute on function public.delete_my_account() to authenticated;
grant execute on function public.delete_my_account() to service_role;
