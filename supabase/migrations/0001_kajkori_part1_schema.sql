-- KajKori Part 1: core schema, RLS, storage
-- Applied to Supabase project iykgnxnczistcalgexmn as migration "kajkori_part1_schema".
-- Keep this file in sync with the live database.
create extension if not exists pgcrypto;

create type job_type as enum ('one_time','part_time','full_time','contract','remote');
create type job_status as enum ('draft','open','in_progress','completed','cancelled','closed');
create type contact_request_status as enum ('pending','accepted','rejected','cancelled');
create type application_status as enum ('pending','accepted','rejected','withdrawn');
create type verification_status as enum ('unsubmitted','pending','approved','rejected');
create type doc_type as enum ('nid','passport','driving_license');
create type notification_type as enum ('contact_request','message','job_application','job_status','review','system');
create type report_target as enum ('user','job','message','review');
create type report_status as enum ('open','reviewing','resolved','dismissed');
create type ad_status as enum ('draft','scheduled','active','paused','ended');
create type ad_placement as enum ('right_sidebar','feed','sidebar_banner','mobile_feed');
create type admin_role as enum ('admin','moderator');

-- ============ profiles ============
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique check (username ~ '^[a-z0-9_]{3,24}$'),
  full_name text not null default '',
  avatar_url text,
  cover_url text,
  bio text check (bio is null or char_length(bio) <= 500),
  location text,
  website text,
  role admin_role,
  verification_status verification_status not null default 'unsubmitted',
  is_verified boolean not null default false,
  online_at timestamptz,
  rating numeric(3,2) not null default 0 check (rating >= 0 and rating <= 5),
  review_count integer not null default 0,
  completed_jobs integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profiles_username_idx on profiles (lower(username));
create index profiles_location_idx on profiles (lower(location));

-- ============ job_categories ============
create table job_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_bn text not null,
  name_en text not null,
  icon text,
  sort_order integer not null default 0,
  is_active boolean not null default true
);

-- ============ user_skills ============
create table user_skills (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  skill text not null check (char_length(skill) between 2 and 60),
  created_at timestamptz not null default now(),
  unique (profile_id, skill)
);
create index user_skills_profile_idx on user_skills (profile_id);

-- ============ jobs ============
create table jobs (
  id uuid primary key default gen_random_uuid(),
  publisher_id uuid not null references profiles(id) on delete cascade,
  title text not null check (char_length(title) between 5 and 160),
  description text not null check (char_length(description) between 10 and 5000),
  category_id uuid references job_categories(id) on delete set null,
  budget_min numeric(12,2) check (budget_min is null or budget_min >= 0),
  budget_max numeric(12,2) check (budget_max is null or budget_max >= 0),
  currency text not null default 'BDT' check (char_length(currency) <= 8),
  budget_note text check (budget_note is null or char_length(budget_note) <= 120),
  location text check (location is null or char_length(location) <= 160),
  deadline date,
  job_type job_type not null default 'one_time',
  status job_status not null default 'open',
  is_remote boolean not null default false,
  contact_count integer not null default 0,
  view_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (budget_max is null or budget_min is null or budget_max >= budget_min)
);
create index jobs_feed_idx on jobs (status, created_at desc);
create index jobs_category_idx on jobs (category_id);
create index jobs_publisher_idx on jobs (publisher_id, created_at desc);
create index jobs_location_idx on jobs (lower(location));

-- ============ job_attachments ============
create table job_attachments (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references jobs(id) on delete cascade,
  storage_path text not null,
  mime_type text check (mime_type is null or char_length(mime_type) <= 100),
  alt_text text check (alt_text is null or char_length(alt_text) <= 200),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index job_attachments_job_idx on job_attachments (job_id, sort_order);

-- ============ contact_requests (main marketplace action) ============
create table contact_requests (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references jobs(id) on delete cascade,
  requester_id uuid not null references profiles(id) on delete cascade,
  message text check (message is null or char_length(message) <= 1000),
  status contact_request_status not null default 'pending',
  created_at timestamptz not null default now(),
  responded_at timestamptz
);
create unique index contact_requests_unique_pending on contact_requests (job_id, requester_id) where status = 'pending';
create index contact_requests_requester_idx on contact_requests (requester_id, created_at desc);
create index contact_requests_job_idx on contact_requests (job_id, status);

-- ============ job_applications ============
create table job_applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references jobs(id) on delete cascade,
  applicant_id uuid not null references profiles(id) on delete cascade,
  cover_note text check (cover_note is null or char_length(cover_note) <= 2000),
  status application_status not null default 'pending',
  created_at timestamptz not null default now(),
  responded_at timestamptz
);
create unique index job_applications_unique on job_applications (job_id, applicant_id);
create index job_applications_applicant_idx on job_applications (applicant_id, created_at desc);

-- ============ conversations ============
create table conversations (
  id uuid primary key default gen_random_uuid(),
  last_message_at timestamptz,
  created_at timestamptz not null default now()
);

create table conversation_members (
  conversation_id uuid not null references conversations(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  last_read_at timestamptz,
  primary key (conversation_id, user_id)
);
create index conversation_members_user_idx on conversation_members (user_id);

create table messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  sender_id uuid not null references profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index messages_conversation_idx on messages (conversation_id, created_at desc);

-- ============ notifications ============
create table notifications (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  type notification_type not null,
  title text not null check (char_length(title) <= 200),
  body text check (body is null or char_length(body) <= 500),
  data jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_profile_idx on notifications (profile_id, created_at desc);

-- ============ saved_jobs ============
create table saved_jobs (
  profile_id uuid not null references profiles(id) on delete cascade,
  job_id uuid not null references jobs(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (profile_id, job_id)
);
create index saved_jobs_job_idx on saved_jobs (job_id);

-- ============ verification (sensitive: private docs only) ============
create table user_verifications (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references profiles(id) on delete cascade,
  status verification_status not null default 'unsubmitted',
  submitted_at timestamptz,
  reviewed_at timestamptz,
  reviewer_id uuid references profiles(id) on delete set null,
  rejection_reason text check (rejection_reason is null or char_length(rejection_reason) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table verification_documents (
  id uuid primary key default gen_random_uuid(),
  verification_id uuid not null references user_verifications(id) on delete cascade,
  doc_type doc_type not null,
  storage_path text not null, -- private bucket path only; never a public URL
  created_at timestamptz not null default now()
);
create index verification_documents_verification_idx on verification_documents (verification_id);

-- ============ reviews ============
create table reviews (
  id uuid primary key default gen_random_uuid(),
  reviewer_id uuid not null references profiles(id) on delete cascade,
  reviewee_id uuid not null references profiles(id) on delete cascade,
  job_id uuid references jobs(id) on delete set null,
  rating integer not null check (rating between 1 and 5),
  comment text check (comment is null or char_length(comment) <= 2000),
  created_at timestamptz not null default now(),
  check (reviewer_id <> reviewee_id)
);
create unique index reviews_unique on reviews (reviewer_id, reviewee_id, coalesce(job_id, '00000000-0000-0000-0000-000000000000'::uuid));
create index reviews_reviewee_idx on reviews (reviewee_id, created_at desc);

-- ============ sponsored ads (future revenue; admin-controlled) ============
create table sponsored_ads (
  id uuid primary key default gen_random_uuid(),
  placement ad_placement not null,
  title text not null check (char_length(title) <= 160),
  body text check (body is null or char_length(body) <= 500),
  image_url text,
  target_url text not null,
  status ad_status not null default 'draft',
  starts_at timestamptz,
  ends_at timestamptz,
  impression_count integer not null default 0,
  click_count integer not null default 0,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index sponsored_ads_active_idx on sponsored_ads (placement, status, starts_at, ends_at);

-- ============ reports ============
create table reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references profiles(id) on delete cascade,
  target_type report_target not null,
  target_id uuid not null,
  reason text not null check (char_length(reason) <= 300),
  details text check (details is null or char_length(details) <= 2000),
  status report_status not null default 'open',
  resolved_by uuid references profiles(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);
create index reports_status_idx on reports (status, created_at desc);

-- ============ admin_roles ============
create table admin_roles (
  profile_id uuid primary key references profiles(id) on delete cascade,
  role admin_role not null default 'moderator',
  granted_by uuid references profiles(id) on delete set null,
  granted_at timestamptz not null default now()
);

-- ============ helpers & triggers ============
create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admin_roles where profile_id = auth.uid());
$$;

create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, username, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', 'user_' || left(md5(new.id::text), 8)),
    coalesce(new.raw_user_meta_data->>'full_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

create or replace function set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at before update on profiles for each row execute function set_updated_at();
create trigger jobs_updated_at before update on jobs for each row execute function set_updated_at();
create trigger user_verifications_updated_at before update on user_verifications for each row execute function set_updated_at();
create trigger sponsored_ads_updated_at before update on sponsored_ads for each row execute function set_updated_at();

create or replace function bump_job_contact_count() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' and new.status = 'pending' then
    update jobs set contact_count = contact_count + 1 where id = new.job_id;
  elsif tg_op = 'UPDATE' and old.status = 'pending' and new.status <> 'pending' then
    update jobs set contact_count = greatest(contact_count - 1, 0) where id = new.job_id;
  end if;
  return coalesce(new, old);
end;
$$;

create trigger contact_requests_count
  after insert or update on contact_requests
  for each row execute function bump_job_contact_count();

-- ============ seed categories ============
insert into job_categories (slug, name_bn, name_en, icon, sort_order) values
  ('delivery','ডেলিভারি','Delivery','package',10),
  ('home-repair','বাসা ও মেরামত','Home & Repair','wrench',20),
  ('education','শিক্ষা','Education','book',30),
  ('design','ডিজাইন','Design','palette',40),
  ('technology','প্রযুক্তি','Technology','cpu',50),
  ('transport','পরিবহন','Transport','truck',60),
  ('personal-care','ব্যক্তিগত কাজ','Personal Errands','user',70),
  ('business','ব্যবসা','Business','briefcase',80),
  ('events','ইভেন্ট','Events','calendar',90),
  ('creative','ক্রিয়েটিভ','Creative','film',100);

-- ============ Row Level Security ============
alter table profiles enable row level security;
alter table job_categories enable row level security;
alter table user_skills enable row level security;
alter table jobs enable row level security;
alter table job_attachments enable row level security;
alter table contact_requests enable row level security;
alter table job_applications enable row level security;
alter table conversations enable row level security;
alter table conversation_members enable row level security;
alter table messages enable row level security;
alter table notifications enable row level security;
alter table saved_jobs enable row level security;
alter table user_verifications enable row level security;
alter table verification_documents enable row level security;
alter table reviews enable row level security;
alter table sponsored_ads enable row level security;
alter table reports enable row level security;
alter table admin_roles enable row level security;

-- profiles
create policy "profiles_public_read" on profiles for select using (true);
create policy "profiles_insert_own" on profiles for insert with check (id = auth.uid());
create policy "profiles_update_own" on profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy "profiles_delete_own" on profiles for delete using (id = auth.uid());

-- categories
create policy "categories_public_read" on job_categories for select using (true);
create policy "categories_admin_write" on job_categories for all using (is_admin()) with check (is_admin());

-- skills
create policy "skills_public_read" on user_skills for select using (true);
create policy "skills_write_own" on user_skills for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());

-- jobs
create policy "jobs_public_read" on jobs for select using (status <> 'draft' or publisher_id = auth.uid() or is_admin());
create policy "jobs_insert_own" on jobs for insert with check (publisher_id = auth.uid());
create policy "jobs_update_own" on jobs for update using (publisher_id = auth.uid() or is_admin()) with check (publisher_id = auth.uid() or is_admin());
create policy "jobs_delete_own" on jobs for delete using (publisher_id = auth.uid() or is_admin());

-- job attachments
create policy "job_attachments_public_read" on job_attachments for select using (true);
create policy "job_attachments_owner_write" on job_attachments for all
  using (exists (select 1 from jobs j where j.id = job_id and j.publisher_id = auth.uid()) or is_admin())
  with check (exists (select 1 from jobs j where j.id = job_id and j.publisher_id = auth.uid()));

-- contact requests
create policy "contact_requests_visible" on contact_requests for select
  using (requester_id = auth.uid() or exists (select 1 from jobs j where j.id = job_id and j.publisher_id = auth.uid()) or is_admin());
create policy "contact_requests_insert_own" on contact_requests for insert
  with check (requester_id = auth.uid() and exists (select 1 from jobs j where j.id = job_id and j.status = 'open'));
create policy "contact_requests_respond" on contact_requests for update
  using (exists (select 1 from jobs j where j.id = job_id and j.publisher_id = auth.uid()) or (requester_id = auth.uid() and status = 'pending'))
  with check (requester_id = auth.uid() or exists (select 1 from jobs j where j.id = job_id and j.publisher_id = auth.uid()));

-- job applications
create policy "applications_visible" on job_applications for select
  using (applicant_id = auth.uid() or exists (select 1 from jobs j where j.id = job_id and j.publisher_id = auth.uid()) or is_admin());
create policy "applications_insert_own" on job_applications for insert
  with check (applicant_id = auth.uid() and exists (select 1 from jobs j where j.id = job_id and j.status = 'open'));
create policy "applications_update" on job_applications for update
  using (applicant_id = auth.uid() or exists (select 1 from jobs j where j.id = job_id and j.publisher_id = auth.uid()))
  with check (applicant_id = auth.uid() or exists (select 1 from jobs j where j.id = job_id and j.publisher_id = auth.uid()));

-- conversations
create policy "conversations_member_read" on conversations for select
  using (exists (select 1 from conversation_members m where m.conversation_id = id and m.user_id = auth.uid()));
create policy "conversations_insert_auth" on conversations for insert with check (auth.uid() is not null);

create policy "conversation_members_read" on conversation_members for select
  using (user_id = auth.uid() or exists (
    select 1 from conversation_members m2 where m2.conversation_id = conversation_members.conversation_id and m2.user_id = auth.uid()));
create policy "conversation_members_join_self" on conversation_members for insert with check (user_id = auth.uid());
create policy "conversation_members_leave" on conversation_members for delete using (user_id = auth.uid());

-- messages
create policy "messages_member_read" on messages for select
  using (exists (select 1 from conversation_members m where m.conversation_id = messages.conversation_id and m.user_id = auth.uid()));
create policy "messages_send_own" on messages for insert
  with check (sender_id = auth.uid() and exists (
    select 1 from conversation_members m where m.conversation_id = messages.conversation_id and m.user_id = auth.uid()));
create policy "messages_delete_own" on messages for delete using (sender_id = auth.uid() or is_admin());

-- notifications
create policy "notifications_read_own" on notifications for select using (profile_id = auth.uid());
create policy "notifications_update_own" on notifications for update using (profile_id = auth.uid()) with check (profile_id = auth.uid());

-- saved jobs
create policy "saved_jobs_all_own" on saved_jobs for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());

-- verifications
create policy "verifications_visible" on user_verifications for select
  using (profile_id = auth.uid() or is_admin());
create policy "verifications_insert_own" on user_verifications for insert with check (profile_id = auth.uid());
create policy "verifications_update" on user_verifications for update
  using (profile_id = auth.uid() or is_admin()) with check (profile_id = auth.uid() or is_admin());

-- verification documents: owner + admin only, never anon
create policy "verification_docs_owner_read" on verification_documents for select to authenticated
  using (exists (
    select 1 from user_verifications v
    where v.id = verification_id and (v.profile_id = auth.uid() or is_admin())));
create policy "verification_docs_owner_write" on verification_documents for insert to authenticated
  with check (exists (
    select 1 from user_verifications v where v.id = verification_id and v.profile_id = auth.uid()));
create policy "verification_docs_owner_delete" on verification_documents for delete to authenticated
  using (exists (
    select 1 from user_verifications v where v.id = verification_id and (v.profile_id = auth.uid() or is_admin())));

-- reviews
create policy "reviews_public_read" on reviews for select using (true);
create policy "reviews_insert_own" on reviews for insert with check (reviewer_id = auth.uid());
create policy "reviews_update_own" on reviews for update using (reviewer_id = auth.uid()) with check (reviewer_id = auth.uid());
create policy "reviews_delete_own" on reviews for delete using (reviewer_id = auth.uid() or is_admin());

-- sponsored ads: public sees only live ads; admins manage
create policy "sponsored_ads_live_read" on sponsored_ads for select
  using ((status = 'active'
    and (starts_at is null or starts_at <= now())
    and (ends_at is null or ends_at >= now())) or is_admin());
create policy "sponsored_ads_admin_write" on sponsored_ads for all using (is_admin()) with check (is_admin());

-- reports
create policy "reports_visible" on reports for select using (reporter_id = auth.uid() or is_admin());
create policy "reports_insert_own" on reports for insert with check (reporter_id = auth.uid());
create policy "reports_admin_update" on reports for update using (is_admin()) with check (is_admin());

-- admin roles
create policy "admin_roles_read" on admin_roles for select using (profile_id = auth.uid() or is_admin());
create policy "admin_roles_manage" on admin_roles for all using (is_admin()) with check (is_admin());

-- ============ storage buckets ============
insert into storage.buckets (id, name, public) values
  ('profile-media', 'profile-media', true),
  ('job-attachments', 'job-attachments', true),
  ('verification-docs', 'verification-docs', false)
on conflict (id) do update set public = excluded.public;

create policy "profile_media_public_read" on storage.objects for select using (bucket_id = 'profile-media');
create policy "profile_media_auth_upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'profile-media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "profile_media_owner_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'profile-media' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "job_media_public_read" on storage.objects for select using (bucket_id = 'job-attachments');
create policy "job_media_auth_upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'job-attachments' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "job_media_owner_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'job-attachments' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "verification_docs_owner_read" on storage.objects for select to authenticated
  using (bucket_id = 'verification-docs' and ((storage.foldername(name))[1] = auth.uid()::text or is_admin()));
create policy "verification_docs_owner_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'verification-docs' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "verification_docs_owner_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'verification-docs' and (storage.foldername(name))[1] = auth.uid()::text);
