-- Tebogwana platform. Apply through Supabase migrations; never from the browser.
begin;
create schema if not exists private;
revoke all on schema private from public;
create type public.platform_role as enum ('super_admin','school_admin','educator');
create table public.roles (name public.platform_role primary key, description text not null);
insert into public.roles values ('super_admin','Full platform and access administration'),('school_admin','School content administration'),('educator','Own profile and draft submissions');
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null default '', active boolean not null default true,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.user_roles (
 id uuid primary key default gen_random_uuid(), user_id uuid not null unique references public.profiles(id) on delete cascade,
 role public.platform_role not null references public.roles(name), created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create function public.my_role() returns text language sql stable security definer set search_path='' as $$
 select r.role::text from public.user_roles r join public.profiles p on p.id=r.user_id where r.user_id=auth.uid() and p.active;
$$;
create function private.is_admin() returns boolean language sql stable security definer set search_path='' as $$
 select coalesce(public.my_role() in ('super_admin','school_admin') and auth.jwt()->>'aal'='aal2',false);
$$;
create function private.is_super() returns boolean language sql stable security definer set search_path='' as $$
 select coalesce(public.my_role()='super_admin' and auth.jwt()->>'aal'='aal2',false);
$$;
create function private.is_educator() returns boolean language sql stable security definer set search_path='' as $$
 select coalesce(public.my_role()='educator',false);
$$;
create function public.active_educator_count() returns bigint language plpgsql stable security definer set search_path='' as $$
begin
 if not private.is_admin() then raise exception 'Forbidden'; end if;
 return (select count(*) from public.user_roles r join public.profiles p on p.id=r.user_id where r.role='educator' and p.active);
end; $$;
revoke all on function public.active_educator_count() from public,anon;
grant execute on function public.active_educator_count() to authenticated;
create function private.new_user() returns trigger language plpgsql security definer set search_path='' as $$
begin insert into public.profiles(id,display_name) values(new.id,coalesce(new.raw_user_meta_data->>'display_name','')); return new; end; $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function private.new_user();
create table public.audit_logs (
 id uuid primary key default gen_random_uuid(), actor_id uuid references auth.users(id) on delete set null,
 action text not null, table_name text not null, record_id text, changed_fields text[] not null default '{}', created_at timestamptz not null default now()
);
create function private.audit() returns trigger language plpgsql security definer set search_path='' as $$
declare fields text[];
begin
 if TG_OP='UPDATE' then select array_agg(n.key) into fields from jsonb_each(to_jsonb(new)) n where (to_jsonb(old)->n.key) is distinct from n.value;
 else select array_agg(key) into fields from jsonb_object_keys(case when TG_OP='DELETE' then to_jsonb(old) else to_jsonb(new) end) key; end if;
 insert into public.audit_logs(actor_id,action,table_name,record_id,changed_fields)
 values(auth.uid(),TG_OP,TG_TABLE_NAME,case when TG_OP='DELETE' then old.id::text else new.id::text end,coalesce(fields,'{}'));
 return case when TG_OP='DELETE' then old else new end;
end; $$;
create function private.touch() returns trigger language plpgsql set search_path='' as $$
begin new.updated_at=now(); return new; end; $$;
create function private.protect_last_super() returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform pg_advisory_xact_lock(88701);
 if TG_TABLE_NAME='user_roles' then
  if old.role='super_admin' and (TG_OP='DELETE' or new.role<>'super_admin') and
    (select count(*) from public.user_roles r join public.profiles p on p.id=r.user_id where r.role='super_admin' and p.active)<=1
  then raise exception 'Keep at least one active super administrator'; end if;
 elsif old.active and not new.active and exists(select 1 from public.user_roles where user_id=old.id and role='super_admin') and
    (select count(*) from public.user_roles r join public.profiles p on p.id=r.user_id where r.role='super_admin' and p.active)<=1
 then raise exception 'Keep at least one active super administrator'; end if;
 return case when TG_OP='DELETE' then old else new end;
end; $$;
create trigger protect_last_super before update or delete on public.user_roles for each row execute function private.protect_last_super();
create trigger protect_last_active_super before update on public.profiles for each row execute function private.protect_last_super();
create table public.media_assets (
 id uuid primary key default gen_random_uuid(), title text not null,
 bucket text not null check(bucket in ('public-media','restricted-media')), path text not null unique,
 mime_type text not null check(mime_type in ('image/jpeg','image/png','image/webp','application/pdf','video/mp4')),
 size_bytes bigint not null check(size_bytes>0 and size_bytes<=20971520),
 consent_confirmed boolean not null default false,
 owner_id uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check(bucket<>'public-media' or consent_confirmed)
);
create table public.departments (
 id uuid primary key default gen_random_uuid(), title text not null, body text not null default '',
 status text not null default 'draft' check(status in ('draft','published')), visibility text not null default 'public' check(visibility in ('public','restricted')),
 author_id uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.project_categories (
 id uuid primary key default gen_random_uuid(), title text not null unique,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
insert into public.project_categories(title) values ('Mechanical Engineering'),('Electrical Engineering'),('Robotics'),('Artificial Intelligence'),('Renewable Energy'),('Science and Technology');
create table public.content_pages (id uuid primary key default gen_random_uuid(), title text not null check(length(title) between 1 and 300), body text not null default '' check(length(body)<=30000),
 status text not null default 'draft' check(status in ('draft','published')), visibility text not null default 'public' check(visibility in ('public','restricted')),
 author_id uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), slug text not null unique check(slug ~ '^[a-z0-9-]+$'));
create table public.announcements (id uuid primary key default gen_random_uuid(), title text not null check(length(title) between 1 and 300), body text not null default '' check(length(body)<=30000),
 status text not null default 'draft' check(status in ('draft','published')), visibility text not null default 'public' check(visibility in ('public','restricted')),
 author_id uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), category text not null default '', media_id uuid references public.media_assets(id) on delete restrict, publication_date timestamptz);
create table public.events (id uuid primary key default gen_random_uuid(), title text not null check(length(title) between 1 and 300), body text not null default '' check(length(body)<=30000),
 status text not null default 'draft' check(status in ('draft','published')), visibility text not null default 'public' check(visibility in ('public','restricted')),
 author_id uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), category text not null default '', starts_at timestamptz not null, ends_at timestamptz, location text not null, check(ends_at is null or ends_at>=starts_at));
create table public.educators (id uuid primary key default gen_random_uuid(), title text not null check(length(title) between 1 and 300), body text not null default '' check(length(body)<=30000),
 status text not null default 'draft' check(status in ('draft','published')), visibility text not null default 'public' check(visibility in ('public','restricted')),
 author_id uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), user_id uuid unique references public.profiles(id) on delete set null, department_id uuid references public.departments(id) on delete set null, position text not null default '', subjects text not null default '', official_email text not null default '', media_id uuid references public.media_assets(id) on delete restrict, active boolean not null default true);
create table public.school_projects (id uuid primary key default gen_random_uuid(), title text not null check(length(title) between 1 and 300), body text not null default '' check(length(body)<=30000),
 status text not null default 'draft' check(status in ('draft','published')), visibility text not null default 'public' check(visibility in ('public','restricted')),
 author_id uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), category_id uuid references public.project_categories(id) on delete set null, media_id uuid references public.media_assets(id) on delete restrict, development_status text not null default 'Planning' check(development_status in ('Planning','In development','Completed')), video_url text check(video_url is null or video_url ~ '^https://'));
create table public.gallery_items (id uuid primary key default gen_random_uuid(), title text not null check(length(title) between 1 and 300), body text not null default '' check(length(body)<=30000),
 status text not null default 'draft' check(status in ('draft','published')), visibility text not null default 'public' check(visibility in ('public','restricted')),
 author_id uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), media_id uuid not null references public.media_assets(id) on delete restrict, consent_confirmed boolean not null default false, check(status<>'published' or consent_confirmed));
create table public.documents (id uuid primary key default gen_random_uuid(), title text not null check(length(title) between 1 and 300), body text not null default '' check(length(body)<=30000),
 status text not null default 'draft' check(status in ('draft','published')), visibility text not null default 'public' check(visibility in ('public','restricted')),
 author_id uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), category text not null default '', media_id uuid not null references public.media_assets(id) on delete restrict);

create table public.website_settings (
 id uuid primary key default gen_random_uuid(), key text not null unique check(key in ('homepage','contact','theme','email')),
 value jsonb not null check(jsonb_typeof(value)='object'),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.contact_enquiries (
 id uuid primary key default gen_random_uuid(), name text not null check(length(name) between 2 and 120),
 email text not null check(length(email)<=254), subject text not null check(length(subject) between 3 and 200),
 message text not null check(length(message) between 10 and 5000),
 status text not null default 'pending' check(status in ('pending','resolved')),
 consent_at timestamptz not null default now(),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.notification_outbox (
 id uuid primary key default gen_random_uuid(), enquiry_id uuid not null references public.contact_enquiries(id) on delete cascade,
 attempts integer not null default 0, delivered_at timestamptz, last_error text, next_attempt_at timestamptz not null default now(),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table private.rate_limits (key text primary key, window_start timestamptz not null default now(), hits integer not null);
create function public.submit_enquiry(p_name text,p_email text,p_subject text,p_message text,p_rate_key text) returns uuid
language plpgsql security definer set search_path='' as $$
declare enquiry uuid; hit_count integer;
begin
 if length(p_rate_key)<32 then raise exception 'Invalid rate key'; end if;
 insert into private.rate_limits(key,hits) values(p_rate_key,1)
 on conflict(key) do update set
 hits=case when private.rate_limits.window_start<now()-interval '1 hour' then 1 else private.rate_limits.hits+1 end,
 window_start=case when private.rate_limits.window_start<now()-interval '1 hour' then now() else private.rate_limits.window_start end
 returning hits into hit_count;
 if hit_count>5 then raise exception 'RATE_LIMIT'; end if;
 insert into public.contact_enquiries(name,email,subject,message) values(p_name,p_email,p_subject,p_message) returning id into enquiry;
 insert into public.notification_outbox(enquiry_id) values(enquiry);
 return enquiry;
end; $$;
revoke all on function public.submit_enquiry(text,text,text,text,text) from public,anon,authenticated;
grant execute on function public.submit_enquiry(text,text,text,text,text) to service_role;
create function public.delete_enquiry(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin if not private.is_admin() then raise exception 'Forbidden'; end if; delete from public.contact_enquiries where id=p_id; end; $$;
create function public.cleanup_rate_limits() returns void language sql security definer set search_path='' as $$
 delete from private.rate_limits where window_start<now()-interval '2 days';
$$;
revoke all on function public.cleanup_rate_limits() from public,anon,authenticated;
grant execute on function public.cleanup_rate_limits() to service_role;
-- Enforce educator review and ownership even for requests sent directly to PostgREST.
create function private.educator_changes() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if private.is_educator() and TG_TABLE_NAME='educators' then
  if TG_OP<>'UPDATE' or old.user_id<>auth.uid() or
   (to_jsonb(new)-array['body','subjects','updated_at']) is distinct from (to_jsonb(old)-array['body','subjects','updated_at'])
  then raise exception 'Educators may update only their biography and subjects'; end if;
 elsif private.is_educator() then
  if new.status<>'draft' or new.author_id<>auth.uid() then raise exception 'Educator submissions require review'; end if;
 end if;
 return new;
end; $$;
create trigger educator_profile_guard before insert or update on public.educators for each row execute function private.educator_changes();
create trigger educator_news_guard before insert or update on public.announcements for each row execute function private.educator_changes();
create trigger educator_resource_guard before insert or update on public.documents for each row execute function private.educator_changes();
-- Published content cannot reference a restricted or missing asset.
create function private.validate_public_media() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.status='published' and new.visibility='public' and new.media_id is not null and
 not exists(select 1 from public.media_assets where id=new.media_id and bucket='public-media' and consent_confirmed)
 then raise exception 'Public content requires authorised public media'; end if;
 return new;
end; $$;
create trigger public_media_guard before insert or update on public.announcements for each row execute function private.validate_public_media();
create trigger public_media_guard before insert or update on public.educators for each row execute function private.validate_public_media();
create trigger public_media_guard before insert or update on public.school_projects for each row execute function private.validate_public_media();
create trigger public_media_guard before insert or update on public.gallery_items for each row execute function private.validate_public_media();
create trigger public_media_guard before insert or update on public.documents for each row execute function private.validate_public_media();
alter table public.roles enable row level security;
revoke all on public.roles from anon,authenticated;
grant select on public.roles to authenticated;
create policy super_manage on public.roles for all to authenticated using(private.is_super()) with check(private.is_super());
alter table public.profiles enable row level security;
revoke all on public.profiles from anon,authenticated;
grant select on public.profiles to authenticated;
grant insert,update,delete on public.profiles to authenticated;
create trigger touch_updated before update on public.profiles for each row execute function private.touch();
create trigger audit_change after insert or update or delete on public.profiles for each row execute function private.audit();
create policy super_manage on public.profiles for all to authenticated using(private.is_super()) with check(private.is_super());
create policy own_profile_read on public.profiles for select to authenticated using(id=auth.uid());
create index profiles_created_idx on public.profiles(created_at desc);
alter table public.user_roles enable row level security;
revoke all on public.user_roles from anon,authenticated;
grant select on public.user_roles to authenticated;
grant insert,update,delete on public.user_roles to authenticated;
create trigger touch_updated before update on public.user_roles for each row execute function private.touch();
create trigger audit_change after insert or update or delete on public.user_roles for each row execute function private.audit();
create policy super_manage on public.user_roles for all to authenticated using(private.is_super()) with check(private.is_super());
create index user_roles_created_idx on public.user_roles(created_at desc);
alter table public.audit_logs enable row level security;
revoke all on public.audit_logs from anon,authenticated;
grant select on public.audit_logs to authenticated;
create policy admin_read on public.audit_logs for select to authenticated using(private.is_admin());
create index audit_logs_created_idx on public.audit_logs(created_at desc);
alter table public.media_assets enable row level security;
revoke all on public.media_assets from anon,authenticated;
grant select on public.media_assets to authenticated;
grant insert,update,delete on public.media_assets to authenticated;
create trigger touch_updated before update on public.media_assets for each row execute function private.touch();
create trigger audit_change after insert or update or delete on public.media_assets for each row execute function private.audit();
create policy admin_manage on public.media_assets for all to authenticated using(private.is_admin()) with check(private.is_admin());
create policy educator_media_read on public.media_assets for select to authenticated using(private.is_educator() and owner_id=auth.uid());
create policy educator_media_insert on public.media_assets for insert to authenticated with check(private.is_educator() and owner_id=auth.uid() and bucket='restricted-media');
create index media_assets_created_idx on public.media_assets(created_at desc);
alter table public.departments enable row level security;
revoke all on public.departments from anon,authenticated;
grant select on public.departments to authenticated;
grant insert,update,delete on public.departments to authenticated;
create trigger touch_updated before update on public.departments for each row execute function private.touch();
create trigger audit_change after insert or update or delete on public.departments for each row execute function private.audit();
create policy admin_manage on public.departments for all to authenticated using(private.is_admin()) with check(private.is_admin());
create index departments_created_idx on public.departments(created_at desc);
alter table public.project_categories enable row level security;
revoke all on public.project_categories from anon,authenticated;
grant select on public.project_categories to authenticated;
grant insert,update,delete on public.project_categories to authenticated;
create trigger touch_updated before update on public.project_categories for each row execute function private.touch();
create trigger audit_change after insert or update or delete on public.project_categories for each row execute function private.audit();
create policy admin_manage on public.project_categories for all to authenticated using(private.is_admin()) with check(private.is_admin());
create index project_categories_created_idx on public.project_categories(created_at desc);
alter table public.content_pages enable row level security;
revoke all on public.content_pages from anon,authenticated;
grant select on public.content_pages to authenticated;
grant insert,update,delete on public.content_pages to authenticated;
create trigger touch_updated before update on public.content_pages for each row execute function private.touch();
create trigger audit_change after insert or update or delete on public.content_pages for each row execute function private.audit();
create policy admin_manage on public.content_pages for all to authenticated using(private.is_admin()) with check(private.is_admin());
create index content_pages_created_idx on public.content_pages(created_at desc);
alter table public.announcements enable row level security;
revoke all on public.announcements from anon,authenticated;
grant select on public.announcements to authenticated;
grant insert,update,delete on public.announcements to authenticated;
create trigger touch_updated before update on public.announcements for each row execute function private.touch();
create trigger audit_change after insert or update or delete on public.announcements for each row execute function private.audit();
create policy admin_manage on public.announcements for all to authenticated using(private.is_admin()) with check(private.is_admin());
create policy educator_drafts on public.announcements for all to authenticated using(private.is_educator() and author_id=auth.uid() and status='draft') with check(private.is_educator() and author_id=auth.uid() and status='draft');
create index announcements_created_idx on public.announcements(created_at desc);
alter table public.events enable row level security;
revoke all on public.events from anon,authenticated;
grant select on public.events to authenticated;
grant insert,update,delete on public.events to authenticated;
create trigger touch_updated before update on public.events for each row execute function private.touch();
create trigger audit_change after insert or update or delete on public.events for each row execute function private.audit();
create policy admin_manage on public.events for all to authenticated using(private.is_admin()) with check(private.is_admin());
create index events_created_idx on public.events(created_at desc);
alter table public.educators enable row level security;
revoke all on public.educators from anon,authenticated;
grant select on public.educators to authenticated;
grant insert,update,delete on public.educators to authenticated;
create trigger touch_updated before update on public.educators for each row execute function private.touch();
create trigger audit_change after insert or update or delete on public.educators for each row execute function private.audit();
create policy admin_manage on public.educators for all to authenticated using(private.is_admin()) with check(private.is_admin());
create policy educator_own on public.educators for select to authenticated using(private.is_educator() and user_id=auth.uid());
create policy educator_own_update on public.educators for update to authenticated using(private.is_educator() and user_id=auth.uid()) with check(private.is_educator() and user_id=auth.uid());
create index educators_created_idx on public.educators(created_at desc);
alter table public.school_projects enable row level security;
revoke all on public.school_projects from anon,authenticated;
grant select on public.school_projects to authenticated;
grant insert,update,delete on public.school_projects to authenticated;
create trigger touch_updated before update on public.school_projects for each row execute function private.touch();
create trigger audit_change after insert or update or delete on public.school_projects for each row execute function private.audit();
create policy admin_manage on public.school_projects for all to authenticated using(private.is_admin()) with check(private.is_admin());
create index school_projects_created_idx on public.school_projects(created_at desc);
alter table public.gallery_items enable row level security;
revoke all on public.gallery_items from anon,authenticated;
grant select on public.gallery_items to authenticated;
grant insert,update,delete on public.gallery_items to authenticated;
create trigger touch_updated before update on public.gallery_items for each row execute function private.touch();
create trigger audit_change after insert or update or delete on public.gallery_items for each row execute function private.audit();
create policy admin_manage on public.gallery_items for all to authenticated using(private.is_admin()) with check(private.is_admin());
create index gallery_items_created_idx on public.gallery_items(created_at desc);
alter table public.documents enable row level security;
revoke all on public.documents from anon,authenticated;
grant select on public.documents to authenticated;
grant insert,update,delete on public.documents to authenticated;
create trigger touch_updated before update on public.documents for each row execute function private.touch();
create trigger audit_change after insert or update or delete on public.documents for each row execute function private.audit();
create policy admin_manage on public.documents for all to authenticated using(private.is_admin()) with check(private.is_admin());
create policy educator_drafts on public.documents for all to authenticated using(private.is_educator() and author_id=auth.uid() and status='draft') with check(private.is_educator() and author_id=auth.uid() and status='draft');
create index documents_created_idx on public.documents(created_at desc);
alter table public.website_settings enable row level security;
revoke all on public.website_settings from anon,authenticated;
grant select on public.website_settings to authenticated;
grant insert,update,delete on public.website_settings to authenticated;
create trigger touch_updated before update on public.website_settings for each row execute function private.touch();
create trigger audit_change after insert or update or delete on public.website_settings for each row execute function private.audit();
create policy super_manage on public.website_settings for all to authenticated using(private.is_super()) with check(private.is_super());
create index website_settings_created_idx on public.website_settings(created_at desc);
alter table public.contact_enquiries enable row level security;
revoke all on public.contact_enquiries from anon,authenticated;
grant select on public.contact_enquiries to authenticated;
grant insert,update,delete on public.contact_enquiries to authenticated;
create trigger touch_updated before update on public.contact_enquiries for each row execute function private.touch();
create trigger audit_change after insert or update or delete on public.contact_enquiries for each row execute function private.audit();
create policy admin_manage on public.contact_enquiries for all to authenticated using(private.is_admin()) with check(private.is_admin());
create index contact_enquiries_created_idx on public.contact_enquiries(created_at desc);
alter table public.notification_outbox enable row level security;
revoke all on public.notification_outbox from anon,authenticated;
grant select on public.notification_outbox to authenticated;
grant insert,update,delete on public.notification_outbox to authenticated;
create trigger touch_updated before update on public.notification_outbox for each row execute function private.touch();
create trigger audit_change after insert or update or delete on public.notification_outbox for each row execute function private.audit();
create policy admin_read on public.notification_outbox for select to authenticated using(private.is_admin());
create index notification_outbox_created_idx on public.notification_outbox(created_at desc);
create index content_pages_published_idx on public.content_pages(status,visibility);
create view public.public_content_pages with (security_barrier=true) as select id,title,body,created_at,slug from public.content_pages where status='published' and visibility='public';
grant select on public.public_content_pages to anon,authenticated;
create index announcements_published_idx on public.announcements(status,visibility);
create view public.public_announcements with (security_barrier=true) as select id,title,body,created_at,category,media_id,publication_date from public.announcements where status='published' and visibility='public' and (publication_date is null or publication_date<=now());
grant select on public.public_announcements to anon,authenticated;
create index events_published_idx on public.events(status,visibility);
create view public.public_events with (security_barrier=true) as select id,title,body,created_at,category,starts_at,ends_at,location from public.events where status='published' and visibility='public';
grant select on public.public_events to anon,authenticated;
create index educators_published_idx on public.educators(status,visibility);
create view public.public_educators with (security_barrier=true) as select id,title,body,created_at,department_id,position,subjects,official_email,media_id from public.educators where status='published' and visibility='public' and active;
grant select on public.public_educators to anon,authenticated;
create index departments_published_idx on public.departments(status,visibility);
create view public.public_departments with (security_barrier=true) as select id,title,body,created_at from public.departments where status='published' and visibility='public';
grant select on public.public_departments to anon,authenticated;
create index school_projects_published_idx on public.school_projects(status,visibility);
create view public.public_school_projects with (security_barrier=true) as select id,title,body,created_at,category_id,media_id,development_status,video_url from public.school_projects where status='published' and visibility='public';
grant select on public.public_school_projects to anon,authenticated;
create index gallery_items_published_idx on public.gallery_items(status,visibility);
create view public.public_gallery_items with (security_barrier=true) as select id,title,body,created_at,media_id from public.gallery_items where status='published' and visibility='public';
grant select on public.public_gallery_items to anon,authenticated;
create index documents_published_idx on public.documents(status,visibility);
create view public.public_documents with (security_barrier=true) as select id,title,body,created_at,category,media_id from public.documents where status='published' and visibility='public';
grant select on public.public_documents to anon,authenticated;

create index events_starts_idx on public.events(starts_at);
create index enquiries_status_idx on public.contact_enquiries(status,created_at);
create index outbox_pending_idx on public.notification_outbox(next_attempt_at) where delivered_at is null;
create index educators_department_idx on public.educators(department_id);
create index projects_category_idx on public.school_projects(category_id);
create view public.public_settings with (security_barrier=true) as select key,value from public.website_settings where key in ('homepage','contact','theme');
grant select on public.public_settings to anon,authenticated;
create view public.public_media with (security_barrier=true) as select id,title,path,mime_type,size_bytes from public.media_assets where bucket='public-media' and consent_confirmed;
grant select on public.public_media to anon,authenticated;
-- No browser may write notification delivery/audit data or rate limits.
revoke all on public.audit_logs,public.notification_outbox from anon;
grant usage on schema private to authenticated;
grant execute on function private.is_admin(),private.is_super(),private.is_educator() to authenticated;
revoke execute on all functions in schema private from public,anon;
revoke all on function public.my_role() from public,anon;
grant execute on function public.my_role() to authenticated;
revoke all on function public.delete_enquiry(uuid) from public,anon;
grant execute on function public.delete_enquiry(uuid) to authenticated;
-- Storage separates irrevocably public files from authenticated, signed downloads.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('public-media','public-media',true,20971520,array['image/jpeg','image/png','image/webp','application/pdf','video/mp4']),
 ('restricted-media','restricted-media',false,20971520,array['image/jpeg','image/png','image/webp','application/pdf','video/mp4']);
create policy admin_storage on storage.objects for all to authenticated
 using(bucket_id in ('public-media','restricted-media') and private.is_admin())
 with check(bucket_id in ('public-media','restricted-media') and private.is_admin());
create policy educator_storage_insert on storage.objects for insert to authenticated
 with check(bucket_id='restricted-media' and private.is_educator() and (storage.foldername(name))[1]=auth.uid()::text);
create policy educator_storage_read on storage.objects for select to authenticated
 using(bucket_id='restricted-media' and private.is_educator() and (storage.foldername(name))[1]=auth.uid()::text);
commit;
