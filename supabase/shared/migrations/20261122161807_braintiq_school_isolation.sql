-- Additive school installation for the existing Braintiq project.
-- No changes to existing public tables, Auth triggers, settings or other buckets.
begin;
create schema tebogwana;
revoke all on schema tebogwana from public;
grant usage on schema tebogwana to anon,authenticated,service_role;

-- Source: 202610170001_platform.sql
-- Tebogwana platform. Apply through Supabase migrations; never from the browser.
create schema if not exists tebogwana_private;
revoke all on schema tebogwana_private from public;
create type tebogwana.platform_role as enum ('super_admin','school_admin','educator','learner','parent');
create table tebogwana.roles (name tebogwana.platform_role primary key, description text not null);
insert into tebogwana.roles values ('super_admin','Full platform and access administration'),('school_admin','School content administration'),('educator','Own profile and draft submissions');
create table tebogwana.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null default '', active boolean not null default true,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table tebogwana.user_roles (
 id uuid primary key default gen_random_uuid(), user_id uuid not null unique references tebogwana.profiles(id) on delete cascade,
 role tebogwana.platform_role not null references tebogwana.roles(name), created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create function tebogwana.my_role() returns text language sql stable security definer set search_path='' as $$
 select r.role::text from tebogwana.user_roles r join tebogwana.profiles p on p.id=r.user_id where r.user_id=auth.uid() and p.active;
$$;
create function tebogwana_private.is_admin() returns boolean language sql stable security definer set search_path='' as $$
 select coalesce(tebogwana.my_role() in ('super_admin','school_admin') and auth.jwt()->>'aal'='aal2',false);
$$;
create function tebogwana_private.is_super() returns boolean language sql stable security definer set search_path='' as $$
 select coalesce(tebogwana.my_role()='super_admin' and auth.jwt()->>'aal'='aal2',false);
$$;
create function tebogwana_private.is_educator() returns boolean language sql stable security definer set search_path='' as $$
 select coalesce(tebogwana.my_role()='educator',false);
$$;
create function tebogwana.active_educator_count() returns bigint language plpgsql stable security definer set search_path='' as $$
begin
 if not tebogwana_private.is_admin() then raise exception 'Forbidden'; end if;
 return (select count(*) from tebogwana.user_roles r join tebogwana.profiles p on p.id=r.user_id where r.role='educator' and p.active);
end; $$;
revoke all on function tebogwana.active_educator_count() from public,anon;
grant execute on function tebogwana.active_educator_count() to authenticated;
-- Shared Auth trigger belongs to Braintiq and is intentionally untouched.
create table tebogwana.audit_logs (
 id uuid primary key default gen_random_uuid(), actor_id uuid references auth.users(id) on delete set null,
 action text not null, table_name text not null, record_id text, changed_fields text[] not null default '{}', created_at timestamptz not null default now()
);
create function tebogwana_private.audit() returns trigger language plpgsql security definer set search_path='' as $$
declare fields text[];
begin
 if TG_OP='UPDATE' then select array_agg(n.key) into fields from jsonb_each(to_jsonb(new)) n where (to_jsonb(old)->n.key) is distinct from n.value;
 else select array_agg(key) into fields from jsonb_object_keys(case when TG_OP='DELETE' then to_jsonb(old) else to_jsonb(new) end) key; end if;
 insert into tebogwana.audit_logs(actor_id,action,table_name,record_id,changed_fields)
 values(auth.uid(),TG_OP,TG_TABLE_NAME,case when TG_OP='DELETE' then old.id::text else new.id::text end,coalesce(fields,'{}'));
 return case when TG_OP='DELETE' then old else new end;
end; $$;
create function tebogwana_private.touch() returns trigger language plpgsql set search_path='' as $$
begin new.updated_at=now(); return new; end; $$;
create function tebogwana_private.protect_last_super() returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform pg_advisory_xact_lock(208742021, 1);
 if TG_TABLE_NAME='user_roles' then
  if old.role='super_admin' and (TG_OP='DELETE' or new.role<>'super_admin') and
    (select count(*) from tebogwana.user_roles r join tebogwana.profiles p on p.id=r.user_id where r.role='super_admin' and p.active)<=1
  then raise exception 'Keep at least one active super administrator'; end if;
 elsif old.active and not new.active and exists(select 1 from tebogwana.user_roles where user_id=old.id and role='super_admin') and
    (select count(*) from tebogwana.user_roles r join tebogwana.profiles p on p.id=r.user_id where r.role='super_admin' and p.active)<=1
 then raise exception 'Keep at least one active super administrator'; end if;
 return case when TG_OP='DELETE' then old else new end;
end; $$;
create trigger protect_last_super before update or delete on tebogwana.user_roles for each row execute function tebogwana_private.protect_last_super();
create trigger protect_last_active_super before update on tebogwana.profiles for each row execute function tebogwana_private.protect_last_super();
create table tebogwana.media_assets (
 id uuid primary key default gen_random_uuid(), title text not null,
 bucket text not null check(bucket in ('tebogwana-public-media','tebogwana-restricted-media')), path text not null unique,
 mime_type text not null check(mime_type in ('image/jpeg','image/png','image/webp','application/pdf','video/mp4')),
 size_bytes bigint not null check(size_bytes>0 and size_bytes<=20971520),
 consent_confirmed boolean not null default false,
 owner_id uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check(bucket<>'tebogwana-public-media' or consent_confirmed)
);
create table tebogwana.departments (
 id uuid primary key default gen_random_uuid(), title text not null, body text not null default '',
 status text not null default 'draft' check(status in ('draft','published')), visibility text not null default 'public' check(visibility in ('public','restricted')),
 author_id uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table tebogwana.project_categories (
 id uuid primary key default gen_random_uuid(), title text not null unique,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
insert into tebogwana.project_categories(title) values ('Mechanical Engineering'),('Electrical Engineering'),('Robotics'),('Artificial Intelligence'),('Renewable Energy'),('Science and Technology');
create table tebogwana.content_pages (id uuid primary key default gen_random_uuid(), title text not null check(length(title) between 1 and 300), body text not null default '' check(length(body)<=30000),
 status text not null default 'draft' check(status in ('draft','published')), visibility text not null default 'public' check(visibility in ('public','restricted')),
 author_id uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), slug text not null unique check(slug ~ '^[a-z0-9-]+$'));
create table tebogwana.announcements (id uuid primary key default gen_random_uuid(), title text not null check(length(title) between 1 and 300), body text not null default '' check(length(body)<=30000),
 status text not null default 'draft' check(status in ('draft','published')), visibility text not null default 'public' check(visibility in ('public','restricted')),
 author_id uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), category text not null default '', media_id uuid references tebogwana.media_assets(id) on delete restrict, publication_date timestamptz);
create table tebogwana.events (id uuid primary key default gen_random_uuid(), title text not null check(length(title) between 1 and 300), body text not null default '' check(length(body)<=30000),
 status text not null default 'draft' check(status in ('draft','published')), visibility text not null default 'public' check(visibility in ('public','restricted')),
 author_id uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), category text not null default '', starts_at timestamptz not null, ends_at timestamptz, location text not null, check(ends_at is null or ends_at>=starts_at));
create table tebogwana.educators (id uuid primary key default gen_random_uuid(), title text not null check(length(title) between 1 and 300), body text not null default '' check(length(body)<=30000),
 status text not null default 'draft' check(status in ('draft','published')), visibility text not null default 'public' check(visibility in ('public','restricted')),
 author_id uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), user_id uuid unique references tebogwana.profiles(id) on delete set null, department_id uuid references tebogwana.departments(id) on delete set null, position text not null default '', subjects text not null default '', official_email text not null default '', media_id uuid references tebogwana.media_assets(id) on delete restrict, active boolean not null default true);
create table tebogwana.school_projects (id uuid primary key default gen_random_uuid(), title text not null check(length(title) between 1 and 300), body text not null default '' check(length(body)<=30000),
 status text not null default 'draft' check(status in ('draft','published')), visibility text not null default 'public' check(visibility in ('public','restricted')),
 author_id uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), category_id uuid references tebogwana.project_categories(id) on delete set null, media_id uuid references tebogwana.media_assets(id) on delete restrict, development_status text not null default 'Planning' check(development_status in ('Planning','In development','Completed')), video_url text check(video_url is null or video_url ~ '^https://'));
create table tebogwana.gallery_items (id uuid primary key default gen_random_uuid(), title text not null check(length(title) between 1 and 300), body text not null default '' check(length(body)<=30000),
 status text not null default 'draft' check(status in ('draft','published')), visibility text not null default 'public' check(visibility in ('public','restricted')),
 author_id uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), media_id uuid not null references tebogwana.media_assets(id) on delete restrict, consent_confirmed boolean not null default false, check(status<>'published' or consent_confirmed));
create table tebogwana.documents (id uuid primary key default gen_random_uuid(), title text not null check(length(title) between 1 and 300), body text not null default '' check(length(body)<=30000),
 status text not null default 'draft' check(status in ('draft','published')), visibility text not null default 'public' check(visibility in ('public','restricted')),
 author_id uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), category text not null default '', media_id uuid not null references tebogwana.media_assets(id) on delete restrict);

create table tebogwana.website_settings (
 id uuid primary key default gen_random_uuid(), key text not null unique check(key in ('homepage','contact','theme','email')),
 value jsonb not null check(jsonb_typeof(value)='object'),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table tebogwana.contact_enquiries (
 id uuid primary key default gen_random_uuid(), name text not null check(length(name) between 2 and 120),
 email text not null check(length(email)<=254), subject text not null check(length(subject) between 3 and 200),
 message text not null check(length(message) between 10 and 5000),
 status text not null default 'pending' check(status in ('pending','resolved')),
 consent_at timestamptz not null default now(),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table tebogwana.notification_outbox (
 id uuid primary key default gen_random_uuid(), enquiry_id uuid not null references tebogwana.contact_enquiries(id) on delete cascade,
 attempts integer not null default 0, delivered_at timestamptz, last_error text, next_attempt_at timestamptz not null default now(),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table tebogwana_private.rate_limits (key text primary key, window_start timestamptz not null default now(), hits integer not null);
create function tebogwana.submit_enquiry(p_name text,p_email text,p_subject text,p_message text,p_rate_key text) returns uuid
language plpgsql security definer set search_path='' as $$
declare enquiry uuid; hit_count integer;
begin
 if length(p_rate_key)<32 then raise exception 'Invalid rate key'; end if;
 insert into tebogwana_private.rate_limits(key,hits) values(p_rate_key,1)
 on conflict(key) do update set
 hits=case when tebogwana_private.rate_limits.window_start<now()-interval '1 hour' then 1 else tebogwana_private.rate_limits.hits+1 end,
 window_start=case when tebogwana_private.rate_limits.window_start<now()-interval '1 hour' then now() else tebogwana_private.rate_limits.window_start end
 returning hits into hit_count;
 if hit_count>5 then raise exception 'RATE_LIMIT'; end if;
 insert into tebogwana.contact_enquiries(name,email,subject,message) values(p_name,p_email,p_subject,p_message) returning id into enquiry;
 insert into tebogwana.notification_outbox(enquiry_id) values(enquiry);
 return enquiry;
end; $$;
revoke all on function tebogwana.submit_enquiry(text,text,text,text,text) from public,anon,authenticated;
grant execute on function tebogwana.submit_enquiry(text,text,text,text,text) to service_role;
create function tebogwana.delete_enquiry(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin if not tebogwana_private.is_admin() then raise exception 'Forbidden'; end if; delete from tebogwana.contact_enquiries where id=p_id; end; $$;
create function tebogwana.cleanup_rate_limits() returns void language sql security definer set search_path='' as $$
 delete from tebogwana_private.rate_limits where window_start<now()-interval '2 days';
$$;
revoke all on function tebogwana.cleanup_rate_limits() from public,anon,authenticated;
grant execute on function tebogwana.cleanup_rate_limits() to service_role;
-- Enforce educator review and ownership even for requests sent directly to PostgREST.
create function tebogwana_private.educator_changes() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tebogwana_private.is_educator() and TG_TABLE_NAME='educators' then
  if TG_OP<>'UPDATE' or old.user_id<>auth.uid() or
   (to_jsonb(new)-array['body','subjects','updated_at']) is distinct from (to_jsonb(old)-array['body','subjects','updated_at'])
  then raise exception 'Educators may update only their biography and subjects'; end if;
 elsif tebogwana_private.is_educator() then
  if new.status<>'draft' or new.author_id<>auth.uid() then raise exception 'Educator submissions require review'; end if;
 end if;
 return new;
end; $$;
create trigger educator_profile_guard before insert or update on tebogwana.educators for each row execute function tebogwana_private.educator_changes();
create trigger educator_news_guard before insert or update on tebogwana.announcements for each row execute function tebogwana_private.educator_changes();
create trigger educator_resource_guard before insert or update on tebogwana.documents for each row execute function tebogwana_private.educator_changes();
-- Published content cannot reference a restricted or missing asset.
create function tebogwana_private.validate_public_media() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.status='published' and new.visibility='public' and new.media_id is not null and
 not exists(select 1 from tebogwana.media_assets where id=new.media_id and bucket='tebogwana-public-media' and consent_confirmed)
 then raise exception 'Public content requires authorised public media'; end if;
 return new;
end; $$;
create trigger public_media_guard before insert or update on tebogwana.announcements for each row execute function tebogwana_private.validate_public_media();
create trigger public_media_guard before insert or update on tebogwana.educators for each row execute function tebogwana_private.validate_public_media();
create trigger public_media_guard before insert or update on tebogwana.school_projects for each row execute function tebogwana_private.validate_public_media();
create trigger public_media_guard before insert or update on tebogwana.gallery_items for each row execute function tebogwana_private.validate_public_media();
create trigger public_media_guard before insert or update on tebogwana.documents for each row execute function tebogwana_private.validate_public_media();
alter table tebogwana.roles enable row level security;
revoke all on tebogwana.roles from anon,authenticated;
grant select on tebogwana.roles to authenticated;
create policy super_manage on tebogwana.roles for all to authenticated using(tebogwana_private.is_super()) with check(tebogwana_private.is_super());
alter table tebogwana.profiles enable row level security;
revoke all on tebogwana.profiles from anon,authenticated;
grant select on tebogwana.profiles to authenticated;
grant insert,update,delete on tebogwana.profiles to authenticated;
create trigger touch_updated before update on tebogwana.profiles for each row execute function tebogwana_private.touch();
create trigger audit_change after insert or update or delete on tebogwana.profiles for each row execute function tebogwana_private.audit();
create policy super_manage on tebogwana.profiles for all to authenticated using(tebogwana_private.is_super()) with check(tebogwana_private.is_super());
create policy own_profile_read on tebogwana.profiles for select to authenticated using(id=auth.uid());
create index profiles_created_idx on tebogwana.profiles(created_at desc);
alter table tebogwana.user_roles enable row level security;
revoke all on tebogwana.user_roles from anon,authenticated;
grant select on tebogwana.user_roles to authenticated;
grant insert,update,delete on tebogwana.user_roles to authenticated;
create trigger touch_updated before update on tebogwana.user_roles for each row execute function tebogwana_private.touch();
create trigger audit_change after insert or update or delete on tebogwana.user_roles for each row execute function tebogwana_private.audit();
create policy super_manage on tebogwana.user_roles for all to authenticated using(tebogwana_private.is_super()) with check(tebogwana_private.is_super());
create index user_roles_created_idx on tebogwana.user_roles(created_at desc);
alter table tebogwana.audit_logs enable row level security;
revoke all on tebogwana.audit_logs from anon,authenticated;
grant select on tebogwana.audit_logs to authenticated;
create policy admin_read on tebogwana.audit_logs for select to authenticated using(tebogwana_private.is_admin());
create index audit_logs_created_idx on tebogwana.audit_logs(created_at desc);
alter table tebogwana.media_assets enable row level security;
revoke all on tebogwana.media_assets from anon,authenticated;
grant select on tebogwana.media_assets to authenticated;
grant insert,update,delete on tebogwana.media_assets to authenticated;
create trigger touch_updated before update on tebogwana.media_assets for each row execute function tebogwana_private.touch();
create trigger audit_change after insert or update or delete on tebogwana.media_assets for each row execute function tebogwana_private.audit();
create policy admin_manage on tebogwana.media_assets for all to authenticated using(tebogwana_private.is_admin()) with check(tebogwana_private.is_admin());
create policy educator_media_read on tebogwana.media_assets for select to authenticated using(tebogwana_private.is_educator() and owner_id=auth.uid());
create policy educator_media_insert on tebogwana.media_assets for insert to authenticated with check(tebogwana_private.is_educator() and owner_id=auth.uid() and bucket='tebogwana-restricted-media');
create index media_assets_created_idx on tebogwana.media_assets(created_at desc);
alter table tebogwana.departments enable row level security;
revoke all on tebogwana.departments from anon,authenticated;
grant select on tebogwana.departments to authenticated;
grant insert,update,delete on tebogwana.departments to authenticated;
create trigger touch_updated before update on tebogwana.departments for each row execute function tebogwana_private.touch();
create trigger audit_change after insert or update or delete on tebogwana.departments for each row execute function tebogwana_private.audit();
create policy admin_manage on tebogwana.departments for all to authenticated using(tebogwana_private.is_admin()) with check(tebogwana_private.is_admin());
create index departments_created_idx on tebogwana.departments(created_at desc);
alter table tebogwana.project_categories enable row level security;
revoke all on tebogwana.project_categories from anon,authenticated;
grant select on tebogwana.project_categories to authenticated;
grant insert,update,delete on tebogwana.project_categories to authenticated;
create trigger touch_updated before update on tebogwana.project_categories for each row execute function tebogwana_private.touch();
create trigger audit_change after insert or update or delete on tebogwana.project_categories for each row execute function tebogwana_private.audit();
create policy admin_manage on tebogwana.project_categories for all to authenticated using(tebogwana_private.is_admin()) with check(tebogwana_private.is_admin());
create index project_categories_created_idx on tebogwana.project_categories(created_at desc);
alter table tebogwana.content_pages enable row level security;
revoke all on tebogwana.content_pages from anon,authenticated;
grant select on tebogwana.content_pages to authenticated;
grant insert,update,delete on tebogwana.content_pages to authenticated;
create trigger touch_updated before update on tebogwana.content_pages for each row execute function tebogwana_private.touch();
create trigger audit_change after insert or update or delete on tebogwana.content_pages for each row execute function tebogwana_private.audit();
create policy admin_manage on tebogwana.content_pages for all to authenticated using(tebogwana_private.is_admin()) with check(tebogwana_private.is_admin());
create index content_pages_created_idx on tebogwana.content_pages(created_at desc);
alter table tebogwana.announcements enable row level security;
revoke all on tebogwana.announcements from anon,authenticated;
grant select on tebogwana.announcements to authenticated;
grant insert,update,delete on tebogwana.announcements to authenticated;
create trigger touch_updated before update on tebogwana.announcements for each row execute function tebogwana_private.touch();
create trigger audit_change after insert or update or delete on tebogwana.announcements for each row execute function tebogwana_private.audit();
create policy admin_manage on tebogwana.announcements for all to authenticated using(tebogwana_private.is_admin()) with check(tebogwana_private.is_admin());
create policy educator_drafts on tebogwana.announcements for all to authenticated using(tebogwana_private.is_educator() and author_id=auth.uid() and status='draft') with check(tebogwana_private.is_educator() and author_id=auth.uid() and status='draft');
create index announcements_created_idx on tebogwana.announcements(created_at desc);
alter table tebogwana.events enable row level security;
revoke all on tebogwana.events from anon,authenticated;
grant select on tebogwana.events to authenticated;
grant insert,update,delete on tebogwana.events to authenticated;
create trigger touch_updated before update on tebogwana.events for each row execute function tebogwana_private.touch();
create trigger audit_change after insert or update or delete on tebogwana.events for each row execute function tebogwana_private.audit();
create policy admin_manage on tebogwana.events for all to authenticated using(tebogwana_private.is_admin()) with check(tebogwana_private.is_admin());
create index events_created_idx on tebogwana.events(created_at desc);
alter table tebogwana.educators enable row level security;
revoke all on tebogwana.educators from anon,authenticated;
grant select on tebogwana.educators to authenticated;
grant insert,update,delete on tebogwana.educators to authenticated;
create trigger touch_updated before update on tebogwana.educators for each row execute function tebogwana_private.touch();
create trigger audit_change after insert or update or delete on tebogwana.educators for each row execute function tebogwana_private.audit();
create policy admin_manage on tebogwana.educators for all to authenticated using(tebogwana_private.is_admin()) with check(tebogwana_private.is_admin());
create policy educator_own on tebogwana.educators for select to authenticated using(tebogwana_private.is_educator() and user_id=auth.uid());
create policy educator_own_update on tebogwana.educators for update to authenticated using(tebogwana_private.is_educator() and user_id=auth.uid()) with check(tebogwana_private.is_educator() and user_id=auth.uid());
create index educators_created_idx on tebogwana.educators(created_at desc);
alter table tebogwana.school_projects enable row level security;
revoke all on tebogwana.school_projects from anon,authenticated;
grant select on tebogwana.school_projects to authenticated;
grant insert,update,delete on tebogwana.school_projects to authenticated;
create trigger touch_updated before update on tebogwana.school_projects for each row execute function tebogwana_private.touch();
create trigger audit_change after insert or update or delete on tebogwana.school_projects for each row execute function tebogwana_private.audit();
create policy admin_manage on tebogwana.school_projects for all to authenticated using(tebogwana_private.is_admin()) with check(tebogwana_private.is_admin());
create index school_projects_created_idx on tebogwana.school_projects(created_at desc);
alter table tebogwana.gallery_items enable row level security;
revoke all on tebogwana.gallery_items from anon,authenticated;
grant select on tebogwana.gallery_items to authenticated;
grant insert,update,delete on tebogwana.gallery_items to authenticated;
create trigger touch_updated before update on tebogwana.gallery_items for each row execute function tebogwana_private.touch();
create trigger audit_change after insert or update or delete on tebogwana.gallery_items for each row execute function tebogwana_private.audit();
create policy admin_manage on tebogwana.gallery_items for all to authenticated using(tebogwana_private.is_admin()) with check(tebogwana_private.is_admin());
create index gallery_items_created_idx on tebogwana.gallery_items(created_at desc);
alter table tebogwana.documents enable row level security;
revoke all on tebogwana.documents from anon,authenticated;
grant select on tebogwana.documents to authenticated;
grant insert,update,delete on tebogwana.documents to authenticated;
create trigger touch_updated before update on tebogwana.documents for each row execute function tebogwana_private.touch();
create trigger audit_change after insert or update or delete on tebogwana.documents for each row execute function tebogwana_private.audit();
create policy admin_manage on tebogwana.documents for all to authenticated using(tebogwana_private.is_admin()) with check(tebogwana_private.is_admin());
create policy educator_drafts on tebogwana.documents for all to authenticated using(tebogwana_private.is_educator() and author_id=auth.uid() and status='draft') with check(tebogwana_private.is_educator() and author_id=auth.uid() and status='draft');
create index documents_created_idx on tebogwana.documents(created_at desc);
alter table tebogwana.website_settings enable row level security;
revoke all on tebogwana.website_settings from anon,authenticated;
grant select on tebogwana.website_settings to authenticated;
grant insert,update,delete on tebogwana.website_settings to authenticated;
create trigger touch_updated before update on tebogwana.website_settings for each row execute function tebogwana_private.touch();
create trigger audit_change after insert or update or delete on tebogwana.website_settings for each row execute function tebogwana_private.audit();
create policy super_manage on tebogwana.website_settings for all to authenticated using(tebogwana_private.is_super()) with check(tebogwana_private.is_super());
create index website_settings_created_idx on tebogwana.website_settings(created_at desc);
alter table tebogwana.contact_enquiries enable row level security;
revoke all on tebogwana.contact_enquiries from anon,authenticated;
grant select on tebogwana.contact_enquiries to authenticated;
grant insert,update,delete on tebogwana.contact_enquiries to authenticated;
create trigger touch_updated before update on tebogwana.contact_enquiries for each row execute function tebogwana_private.touch();
create trigger audit_change after insert or update or delete on tebogwana.contact_enquiries for each row execute function tebogwana_private.audit();
create policy admin_manage on tebogwana.contact_enquiries for all to authenticated using(tebogwana_private.is_admin()) with check(tebogwana_private.is_admin());
create index contact_enquiries_created_idx on tebogwana.contact_enquiries(created_at desc);
alter table tebogwana.notification_outbox enable row level security;
revoke all on tebogwana.notification_outbox from anon,authenticated;
grant select on tebogwana.notification_outbox to authenticated;
grant insert,update,delete on tebogwana.notification_outbox to authenticated;
create trigger touch_updated before update on tebogwana.notification_outbox for each row execute function tebogwana_private.touch();
create trigger audit_change after insert or update or delete on tebogwana.notification_outbox for each row execute function tebogwana_private.audit();
create policy admin_read on tebogwana.notification_outbox for select to authenticated using(tebogwana_private.is_admin());
create index notification_outbox_created_idx on tebogwana.notification_outbox(created_at desc);
create index content_pages_published_idx on tebogwana.content_pages(status,visibility);
create view tebogwana.public_content_pages with (security_barrier=true) as select id,title,body,created_at,slug from tebogwana.content_pages where status='published' and visibility='public';
grant select on tebogwana.public_content_pages to anon,authenticated;
create index announcements_published_idx on tebogwana.announcements(status,visibility);
create view tebogwana.public_announcements with (security_barrier=true) as select id,title,body,created_at,category,media_id,publication_date from tebogwana.announcements where status='published' and visibility='public' and (publication_date is null or publication_date<=now());
grant select on tebogwana.public_announcements to anon,authenticated;
create index events_published_idx on tebogwana.events(status,visibility);
create view tebogwana.public_events with (security_barrier=true) as select id,title,body,created_at,category,starts_at,ends_at,location from tebogwana.events where status='published' and visibility='public';
grant select on tebogwana.public_events to anon,authenticated;
create index educators_published_idx on tebogwana.educators(status,visibility);
create view tebogwana.public_educators with (security_barrier=true) as select id,title,body,created_at,department_id,position,subjects,official_email,media_id from tebogwana.educators where status='published' and visibility='public' and active;
grant select on tebogwana.public_educators to anon,authenticated;
create index departments_published_idx on tebogwana.departments(status,visibility);
create view tebogwana.public_departments with (security_barrier=true) as select id,title,body,created_at from tebogwana.departments where status='published' and visibility='public';
grant select on tebogwana.public_departments to anon,authenticated;
create index school_projects_published_idx on tebogwana.school_projects(status,visibility);
create view tebogwana.public_school_projects with (security_barrier=true) as select id,title,body,created_at,category_id,media_id,development_status,video_url from tebogwana.school_projects where status='published' and visibility='public';
grant select on tebogwana.public_school_projects to anon,authenticated;
create index gallery_items_published_idx on tebogwana.gallery_items(status,visibility);
create view tebogwana.public_gallery_items with (security_barrier=true) as select id,title,body,created_at,media_id from tebogwana.gallery_items where status='published' and visibility='public';
grant select on tebogwana.public_gallery_items to anon,authenticated;
create index documents_published_idx on tebogwana.documents(status,visibility);
create view tebogwana.public_documents with (security_barrier=true) as select id,title,body,created_at,category,media_id from tebogwana.documents where status='published' and visibility='public';
grant select on tebogwana.public_documents to anon,authenticated;

create index events_starts_idx on tebogwana.events(starts_at);
create index enquiries_status_idx on tebogwana.contact_enquiries(status,created_at);
create index outbox_pending_idx on tebogwana.notification_outbox(next_attempt_at) where delivered_at is null;
create index educators_department_idx on tebogwana.educators(department_id);
create index projects_category_idx on tebogwana.school_projects(category_id);
create view tebogwana.public_settings with (security_barrier=true) as select key,value from tebogwana.website_settings where key in ('homepage','contact','theme');
grant select on tebogwana.public_settings to anon,authenticated;
create view tebogwana.public_media with (security_barrier=true) as select id,title,path,mime_type,size_bytes from tebogwana.media_assets where bucket='tebogwana-public-media' and consent_confirmed;
grant select on tebogwana.public_media to anon,authenticated;
-- No browser may write notification delivery/audit data or rate limits.
revoke all on tebogwana.audit_logs,tebogwana.notification_outbox from anon;
grant usage on schema tebogwana_private to authenticated;
grant execute on function tebogwana_private.is_admin(),tebogwana_private.is_super(),tebogwana_private.is_educator() to authenticated;
revoke execute on all functions in schema tebogwana_private from public,anon;
revoke all on function tebogwana.my_role() from public,anon;
grant execute on function tebogwana.my_role() to authenticated;
revoke all on function tebogwana.delete_enquiry(uuid) from public,anon;
grant execute on function tebogwana.delete_enquiry(uuid) to authenticated;
-- Storage separates irrevocably public files from authenticated, signed downloads.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('tebogwana-public-media','tebogwana-public-media',true,20971520,array['image/jpeg','image/png','image/webp','application/pdf','video/mp4']),
 ('tebogwana-restricted-media','tebogwana-restricted-media',false,20971520,array['image/jpeg','image/png','image/webp','application/pdf','video/mp4']);
create policy tebogwana_admin_storage on storage.objects for all to authenticated
 using(bucket_id in ('tebogwana-public-media','tebogwana-restricted-media') and tebogwana_private.is_admin())
 with check(bucket_id in ('tebogwana-public-media','tebogwana-restricted-media') and tebogwana_private.is_admin());
create policy tebogwana_educator_storage_insert on storage.objects for insert to authenticated
 with check(bucket_id='tebogwana-restricted-media' and tebogwana_private.is_educator() and (storage.foldername(name))[1]=auth.uid()::text);
create policy tebogwana_educator_storage_read on storage.objects for select to authenticated
 using(bucket_id='tebogwana-restricted-media' and tebogwana_private.is_educator() and (storage.foldername(name))[1]=auth.uid()::text);

-- Source: 202610170002_project_media.sql
create table tebogwana.project_media (
 id uuid primary key default gen_random_uuid(),
 title text not null check(length(title) between 1 and 300),
 project_id uuid not null references tebogwana.school_projects(id) on delete cascade,
 media_id uuid not null references tebogwana.media_assets(id) on delete restrict,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(project_id,media_id)
);
alter table tebogwana.project_media enable row level security;
revoke all on tebogwana.project_media from anon,authenticated;
grant select,insert,update,delete on tebogwana.project_media to authenticated;
create policy admin_manage on tebogwana.project_media for all to authenticated using(tebogwana_private.is_admin()) with check(tebogwana_private.is_admin());
create index project_media_project_idx on tebogwana.project_media(project_id);
create trigger touch_updated before update on tebogwana.project_media for each row execute function tebogwana_private.touch();
create trigger audit_change after insert or update or delete on tebogwana.project_media for each row execute function tebogwana_private.audit();
create function tebogwana_private.validate_attachment() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select 1 from tebogwana.school_projects where id=new.project_id and status='published' and visibility='public') and
 not exists(select 1 from tebogwana.media_assets where id=new.media_id and bucket='tebogwana-public-media' and consent_confirmed)
 then raise exception 'Public projects require authorised public attachments'; end if;
 return new;
end; $$;
create trigger validate_attachment before insert or update on tebogwana.project_media for each row execute function tebogwana_private.validate_attachment();
create function tebogwana_private.validate_project_attachments() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.status='published' and new.visibility='public' and exists(select 1 from tebogwana.project_media a join tebogwana.media_assets m on m.id=a.media_id where a.project_id=new.id and (m.bucket<>'tebogwana-public-media' or not m.consent_confirmed))
 then raise exception 'Remove restricted project attachments before publishing'; end if;
 return new;
end; $$;
create trigger validate_project_attachments before insert or update on tebogwana.school_projects for each row execute function tebogwana_private.validate_project_attachments();
create view tebogwana.public_project_media with(security_barrier=true) as
 select a.id,a.title,a.project_id,a.media_id,m.mime_type media_mime_type
 from tebogwana.project_media a join tebogwana.school_projects p on p.id=a.project_id join tebogwana.media_assets m on m.id=a.media_id
 where p.status='published' and p.visibility='public' and m.bucket='tebogwana-public-media' and m.consent_confirmed;
grant select on tebogwana.public_project_media to anon,authenticated;
create or replace view tebogwana.public_announcements with (security_barrier=true) as select id,title,body,created_at,category,media_id,publication_date,(select mime_type from tebogwana.media_assets where id=announcements.media_id) media_mime_type from tebogwana.announcements where status='published' and visibility='public' and (publication_date is null or publication_date<=now());
create or replace view tebogwana.public_educators with (security_barrier=true) as select id,title,body,created_at,department_id,position,subjects,official_email,media_id,(select mime_type from tebogwana.media_assets where id=educators.media_id) media_mime_type from tebogwana.educators where status='published' and visibility='public' and active;
create or replace view tebogwana.public_school_projects with (security_barrier=true) as select id,title,body,created_at,category_id,media_id,development_status,video_url,(select mime_type from tebogwana.media_assets where id=school_projects.media_id) media_mime_type,(select title from tebogwana.project_categories where id=school_projects.category_id) category from tebogwana.school_projects where status='published' and visibility='public';
create or replace view tebogwana.public_gallery_items with (security_barrier=true) as select id,title,body,created_at,media_id,(select mime_type from tebogwana.media_assets where id=gallery_items.media_id) media_mime_type from tebogwana.gallery_items where status='published' and visibility='public';
create or replace view tebogwana.public_documents with (security_barrier=true) as select id,title,body,created_at,category,media_id,(select mime_type from tebogwana.media_assets where id=documents.media_id) media_mime_type from tebogwana.documents where status='published' and visibility='public';
-- Roles may be reassigned only by replacing the assignment, protecting its subject.
create function tebogwana_private.immutable_role_subject() returns trigger language plpgsql set search_path='' as $$
begin if new.user_id<>old.user_id then raise exception 'A role assignment cannot be transferred to a different account'; end if;return new;end; $$;
create trigger immutable_role_subject before update on tebogwana.user_roles for each row execute function tebogwana_private.immutable_role_subject();
revoke all on function tebogwana_private.validate_attachment(),tebogwana_private.validate_project_attachments(),tebogwana_private.immutable_role_subject() from public,anon,authenticated;
-- Explicit service grants do not depend on project-level default privileges.
grant select,insert,update,delete on tebogwana.profiles,tebogwana.roles,tebogwana.user_roles,tebogwana.educators,tebogwana.departments,tebogwana.school_projects,tebogwana.project_categories,tebogwana.announcements,tebogwana.events,tebogwana.gallery_items,tebogwana.documents,tebogwana.contact_enquiries,tebogwana.website_settings,tebogwana.media_assets,tebogwana.audit_logs,tebogwana.content_pages,tebogwana.notification_outbox,tebogwana.project_media to service_role;

-- Source: 202610170003_email_directory.sql
create table tebogwana.educator_email_accounts (
 id uuid primary key default gen_random_uuid(),
 title text not null unique check(length(title)<=254 and position('@' in title)>1),
 educator_id uuid references tebogwana.educators(id) on delete set null,
 provider text not null check(provider in ('Microsoft 365 Education','Google Workspace for Education')),
 provisioning_status text not null default 'planned' check(provisioning_status in ('planned','active','suspended','deactivated')),
 notes text not null default '' check(length(notes)<=3000),
 created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
alter table tebogwana.educator_email_accounts enable row level security;
revoke all on tebogwana.educator_email_accounts from anon,authenticated;
grant select,insert,update,delete on tebogwana.educator_email_accounts to authenticated,service_role;
create policy admin_manage on tebogwana.educator_email_accounts for all to authenticated using(tebogwana_private.is_admin()) with check(tebogwana_private.is_admin());
create trigger touch_updated before update on tebogwana.educator_email_accounts for each row execute function tebogwana_private.touch();
create trigger audit_change after insert or update or delete on tebogwana.educator_email_accounts for each row execute function tebogwana_private.audit();
create index educator_email_educator_idx on tebogwana.educator_email_accounts(educator_id);
create index educator_email_created_idx on tebogwana.educator_email_accounts(created_at desc);

-- Source: 202610170004_public_browsing.sql
-- Public browsing operates only on projections that already enforce publication.
create function tebogwana.browse_content(p_collection text,p_query text default '',p_category text default '',p_page integer default 1,p_month text default null)
returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare
 view_name text; category_expr text; predicate text; sort_expr text;
 total_count bigint; actual_page integer; per_page integer; records jsonb; categories jsonb;
 month_start timestamptz; month_end timestamptz;
begin
 if p_collection not in ('announcements','events','educators','departments','school_projects','gallery_items','documents') then raise exception 'Unsupported collection' using errcode='22023'; end if;
 if p_page is null or p_page<1 or p_page>100000 or length(coalesce(p_query,''))>200 or length(coalesce(p_category,''))>100 then raise exception 'Invalid browsing filters' using errcode='22023'; end if;
 if p_month is not null then
  if p_collection<>'events' or p_month!~'^(19|20|21)[0-9]{2}-(0[1-9]|1[0-2])$' then raise exception 'Invalid calendar month' using errcode='22023'; end if;
  month_start=(p_month||'-01T00:00:00+02:00')::timestamptz;
  month_end=((month_start at time zone 'Africa/Johannesburg')+interval '1 month') at time zone 'Africa/Johannesburg';
 end if;
 view_name='public_'||p_collection;
 category_expr=case when p_collection in ('announcements','events','school_projects','documents') then 'v.category' else '''''::text' end;
 predicate=format('($1='''' or to_tsvector(''simple'',coalesce(v.title,'''')||'' ''||coalesce(v.body,'''')) @@ websearch_to_tsquery(''simple'',$1)) and ($2='''' or lower(btrim(%s))=lower(btrim($2)))',category_expr);
 if p_collection='events' then predicate=predicate||' and ($3::timestamptz is null or (v.starts_at<$4 and coalesce(v.ends_at,v.starts_at)>=$3))'; end if;
 execute format('select count(*) from tebogwana.%I v where %s',view_name,predicate) into total_count using coalesce(p_query,''),coalesce(p_category,''),month_start,month_end;
 per_page=case when p_month is not null then 100 else 12 end;
 actual_page=least(p_page,greatest(1,ceil(total_count::numeric/per_page)::integer));
 sort_expr=case when p_collection='events' then 'v.starts_at asc,v.id asc' else 'v.created_at desc,v.id desc' end;
 execute format('select coalesce(jsonb_agg(t.record),''[]''::jsonb) from (select to_jsonb(v) record from tebogwana.%I v where %s order by %s limit $5 offset $6) t',view_name,predicate,sort_expr)
 into records using coalesce(p_query,''),coalesce(p_category,''),month_start,month_end,per_page,(actual_page-1)*per_page;
 execute format('select coalesce(jsonb_agg(c.category order by c.category),''[]''::jsonb) from (select distinct %s category from tebogwana.%I v where coalesce(%s,'''')<>'''' limit 100) c',category_expr,view_name,category_expr) into categories;
 return jsonb_build_object('records',records,'total',total_count,'page',actual_page,'pageSize',per_page,'categories',categories);
end; $$;
revoke all on function tebogwana.browse_content(text,text,text,integer,text) from public;
grant execute on function tebogwana.browse_content(text,text,text,integer,text) to anon,authenticated;
create index announcements_search_idx on tebogwana.announcements using gin(to_tsvector('simple',coalesce(title,'')||' '||coalesce(body,'')));
create index projects_search_idx on tebogwana.school_projects using gin(to_tsvector('simple',coalesce(title,'')||' '||coalesce(body,'')));
create index documents_search_idx on tebogwana.documents using gin(to_tsvector('simple',coalesce(title,'')||' '||coalesce(body,'')));
create index events_range_idx on tebogwana.events(starts_at,ends_at);

-- Source: 202610170005_notification_leases.sql
alter table tebogwana.notification_outbox add column claim_token uuid, add column claimed_until timestamptz;
create function tebogwana.claim_notifications(p_limit integer default 20)
returns table(id uuid,enquiry_id uuid,attempts integer,claim_token uuid)
language plpgsql security definer set search_path='' as $$
begin
 if p_limit is null or p_limit<1 or p_limit>20 then raise exception 'Invalid batch size' using errcode='22023'; end if;
 return query
 with due as (
  select n.id from tebogwana.notification_outbox n where n.delivered_at is null and n.next_attempt_at<=now() and (n.claimed_until is null or n.claimed_until<=now())
  order by n.created_at,n.id for update skip locked limit p_limit
 ) update tebogwana.notification_outbox n set claim_token=gen_random_uuid(),claimed_until=now()+interval '10 minutes',attempts=n.attempts+1
 from due where n.id=due.id returning n.id,n.enquiry_id,n.attempts,n.claim_token;
end; $$;
create function tebogwana.finish_notification(p_id uuid,p_claim_token uuid,p_delivered boolean)
returns boolean language plpgsql security definer set search_path='' as $$
declare affected integer;
begin
 update tebogwana.notification_outbox n set
  delivered_at=case when p_delivered then now() else null end,
  last_error=case when p_delivered then null else 'Provider delivery failed' end,
  next_attempt_at=case when p_delivered then n.next_attempt_at else now()+make_interval(secs=>least(3600,60*power(2,least(n.attempts-1,6)))::integer) end,
  claim_token=null,claimed_until=null
 where n.id=p_id and n.claim_token=p_claim_token and n.delivered_at is null;
 get diagnostics affected=row_count;return affected=1;
end; $$;
revoke all on function tebogwana.claim_notifications(integer),tebogwana.finish_notification(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function tebogwana.claim_notifications(integer),tebogwana.finish_notification(uuid,uuid,boolean) to service_role;

-- Source: 202610170006_educator_reviewed_resources.sql
-- Authors may follow their own reviewed submissions; publication remains an administrator action.
create policy educator_own_submissions_read on tebogwana.announcements for select to authenticated
 using(tebogwana_private.is_educator() and author_id=auth.uid());
create policy educator_own_resources_read on tebogwana.documents for select to authenticated
 using(tebogwana_private.is_educator() and author_id=auth.uid());
-- Drafts cannot grant access to another owner's file. A school administrator must publish the reference first.
create policy educator_approved_media_read on tebogwana.media_assets for select to authenticated using(
 tebogwana_private.is_educator() and (
  exists(select 1 from tebogwana.documents d where d.media_id=media_assets.id and d.author_id=auth.uid() and d.status='published') or
  exists(select 1 from tebogwana.announcements a where a.media_id=media_assets.id and a.author_id=auth.uid() and a.status='published')
 )
);
create policy tebogwana_educator_approved_storage_read on storage.objects for select to authenticated using(
 bucket_id='tebogwana-restricted-media' and tebogwana_private.is_educator() and exists(
  select 1 from tebogwana.media_assets m where m.bucket=objects.bucket_id and m.path=objects.name and (
   exists(select 1 from tebogwana.documents d where d.media_id=m.id and d.author_id=auth.uid() and d.status='published') or
   exists(select 1 from tebogwana.announcements a where a.media_id=m.id and a.author_id=auth.uid() and a.status='published')
  )
 )
);

-- Source: 202611220002_safeguarding_and_learning.sql
insert into tebogwana.roles values ('learner','Approved learner: read-only learning library'),('parent','Approved parent: read-only learning library');
alter table tebogwana.profiles add column grade integer check(grade between 8 and 12);

-- No reporter identity, network address, session, user-agent or original filename.
create table tebogwana_private.safety_reports(
 id uuid primary key default gen_random_uuid(), reference_hash text not null unique check(reference_hash ~ '^[a-f0-9]{64}$'),
 incident_type text not null check(incident_type in ('physical','verbal','cyberbullying','other')),
 location text not null check(length(location) between 1 and 300), happened text not null check(length(happened) between 1 and 200),
 involved text not null default '' check(length(involved)<=1000), description text not null check(length(description) between 10 and 6000),
 evidence text check(length(evidence)<=1400000), status text not null default 'New' check(status in ('New','In progress','Closed')),
 reply text not null default '' check(length(reply)<=4000), version integer not null default 1,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table tebogwana_private.safety_reports enable row level security;
create table tebogwana.safety_members(user_id uuid primary key references tebogwana.profiles(id) on delete cascade, created_at timestamptz not null default now());
alter table tebogwana.safety_members enable row level security;
grant select,insert,delete on tebogwana.safety_members to authenticated;
create policy appoint on tebogwana.safety_members for all to authenticated using(tebogwana_private.is_super()) with check(tebogwana_private.is_super());
create function tebogwana_private.safety_access() returns boolean language sql stable security definer set search_path='' as $$
 select coalesce(auth.jwt()->>'aal'='aal2' and tebogwana.my_role() in ('super_admin','school_admin','educator') and exists(select 1 from tebogwana.safety_members where user_id=auth.uid()),false);
$$;
revoke all on function tebogwana_private.safety_access() from public,anon;
grant execute on function tebogwana_private.safety_access() to authenticated;
create table tebogwana_private.safety_actions(id uuid primary key default gen_random_uuid(),report_id uuid not null references tebogwana_private.safety_reports(id) on delete cascade,actor_id uuid references tebogwana.profiles(id),status text not null,created_at timestamptz not null default now());
alter table tebogwana_private.safety_actions enable row level security;
-- A shared, bounded abuse budget avoids creating identifiers from IP addresses.
create table tebogwana_private.anonymous_budget(window_start timestamptz primary key,used integer not null);
alter table tebogwana_private.anonymous_budget enable row level security;
create function tebogwana_private.anonymous_budget_take() returns void language plpgsql security definer set search_path='' as $$
declare n integer;
begin
 delete from tebogwana_private.anonymous_budget where window_start<now()-interval '2 hours';
 insert into tebogwana_private.anonymous_budget values(date_trunc('hour',now()),1) on conflict(window_start) do update set used=tebogwana_private.anonymous_budget.used+1 returning used into n;
 if n>100 then raise exception 'Submission service busy'; end if;
end;$$;
create function tebogwana.submit_safety_report(p_hash text,p_type text,p_location text,p_happened text,p_involved text,p_description text,p_evidence text default null) returns uuid language plpgsql security definer set search_path='' as $$
declare report uuid;
begin
 if not tebogwana.reporting_ready() then raise exception 'Online reporting closed'; end if;
 perform tebogwana_private.anonymous_budget_take();
 insert into tebogwana_private.safety_reports(reference_hash,incident_type,location,happened,involved,description,evidence) values(p_hash,p_type,p_location,p_happened,p_involved,p_description,p_evidence) returning id into report;
 return report;
end;$$;
create function tebogwana.check_safety_reply(p_hash text) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('status',status,'reply',reply,'updated_at',updated_at) from tebogwana_private.safety_reports where reference_hash=p_hash;
$$;
revoke all on function tebogwana.submit_safety_report(text,text,text,text,text,text,text),tebogwana.check_safety_reply(text) from public,anon,authenticated;
grant execute on function tebogwana.submit_safety_report(text,text,text,text,text,text,text),tebogwana.check_safety_reply(text) to service_role;
create function tebogwana.safety_inbox(p_page integer default 0) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not tebogwana_private.safety_access() then raise exception 'Forbidden' using errcode='42501'; end if;
 if p_page<0 or p_page>100000 then raise exception 'Invalid page'; end if;
 return coalesce((select jsonb_agg(r order by created_at desc,id desc) from (select id,incident_type,location,happened,involved,description,status,reply,version,created_at,updated_at,evidence is not null as has_evidence from tebogwana_private.safety_reports order by created_at desc,id desc limit 50 offset p_page*50) r),'[]');
end;$$;
create function tebogwana.safety_update(p_id uuid,p_version integer,p_status text,p_reply text) returns void language plpgsql security definer set search_path='' as $$
begin
 if not tebogwana_private.safety_access() then raise exception 'Forbidden' using errcode='42501'; end if;
 update tebogwana_private.safety_reports set status=p_status,reply=p_reply,version=version+1,updated_at=now() where id=p_id and version=p_version;
 if not found then raise exception 'Report changed; refresh first' using errcode='40001'; end if;
 insert into tebogwana_private.safety_actions(report_id,actor_id,status) values(p_id,auth.uid(),p_status);
end;$$;
create function tebogwana.safety_evidence(p_id uuid) returns text language plpgsql stable security definer set search_path='' as $$
begin
 if not tebogwana_private.safety_access() then raise exception 'Forbidden' using errcode='42501'; end if;
 return(select evidence from tebogwana_private.safety_reports where id=p_id);
end;$$;
revoke all on function tebogwana.safety_inbox(integer),tebogwana.safety_update(uuid,integer,text,text),tebogwana.safety_evidence(uuid) from public,anon;
grant execute on function tebogwana.safety_inbox(integer),tebogwana.safety_update(uuid,integer,text,text),tebogwana.safety_evidence(uuid) to authenticated;

create table tebogwana.school_access_codes(
 id uuid primary key default gen_random_uuid(),code_hash text not null unique check(code_hash ~ '^[a-f0-9]{64}$'),
 role tebogwana.platform_role not null check(role::text in ('learner','parent')),grade integer not null check(grade between 8 and 12),
 expires_at timestamptz not null default now()+interval '14 days',used boolean not null default false,created_at timestamptz not null default now()
);
create table tebogwana.registration_requests(
 id uuid primary key default gen_random_uuid(),email text not null unique check(length(email)<=254),
 code_id uuid not null unique references tebogwana.school_access_codes(id),status text not null default 'Pending' check(status in ('Pending','Approved','Declined')),
 user_id uuid references tebogwana.profiles(id),created_at timestamptz not null default now()
);
alter table tebogwana.school_access_codes enable row level security;
alter table tebogwana.registration_requests enable row level security;
grant select,insert,delete on tebogwana.school_access_codes to authenticated;
grant select on tebogwana.registration_requests to authenticated;
create policy admin_codes on tebogwana.school_access_codes for all to authenticated using(tebogwana_private.is_super()) with check(tebogwana_private.is_super());
create policy admin_registrations on tebogwana.registration_requests for select to authenticated using(tebogwana_private.is_super());
create function tebogwana.request_school_access(p_hash text,p_email text) returns void language plpgsql security definer set search_path='' as $$
declare code uuid;
begin
 perform tebogwana_private.anonymous_budget_take();
 update tebogwana.school_access_codes set used=true where code_hash=p_hash and not used and expires_at>now() returning id into code;
 if code is null then raise exception 'Invalid or expired code'; end if;
 insert into tebogwana.registration_requests(email,code_id) values(lower(p_email),code);
end;$$;
revoke all on function tebogwana.request_school_access(text,text) from public,anon,authenticated;
grant execute on function tebogwana.request_school_access(text,text) to service_role;
create function tebogwana.approve_school_access(p_request uuid,p_user uuid) returns void language plpgsql security definer set search_path='' as $$
declare c tebogwana.school_access_codes; r tebogwana.registration_requests;
begin
 if not tebogwana_private.is_super() then raise exception 'Forbidden' using errcode='42501'; end if;
 select * into r from tebogwana.registration_requests where id=p_request for update;
 if r.id is null or r.status<>'Pending' then raise exception 'Not pending'; end if;
 if exists(select 1 from tebogwana.user_roles where user_id=p_user) then raise exception 'Account already has a role'; end if;
 select * into c from tebogwana.school_access_codes where id=r.code_id;
 update tebogwana.profiles set grade=c.grade where id=p_user;
 insert into tebogwana.user_roles(user_id,role) values(p_user,c.role);
 update tebogwana.registration_requests set status='Approved',user_id=p_user where id=p_request;
end;$$;
revoke all on function tebogwana.approve_school_access(uuid,uuid) from public,anon;
grant execute on function tebogwana.approve_school_access(uuid,uuid) to authenticated;
create function tebogwana.stage_school_invitation(p_request uuid,p_user uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if not tebogwana_private.is_super() then raise exception 'Forbidden' using errcode='42501'; end if;
 update tebogwana.registration_requests set user_id=p_user where id=p_request and status='Pending' and(user_id is null or user_id=p_user);
 if not found then raise exception 'Not pending'; end if;
end;$$;
create function tebogwana.decline_school_access(p_request uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if not tebogwana_private.is_super() then raise exception 'Forbidden' using errcode='42501'; end if;
 update tebogwana.registration_requests set status='Declined' where id=p_request and status='Pending';
end;$$;
revoke all on function tebogwana.stage_school_invitation(uuid,uuid),tebogwana.decline_school_access(uuid) from public,anon;
grant execute on function tebogwana.stage_school_invitation(uuid,uuid),tebogwana.decline_school_access(uuid) to authenticated;

create table tebogwana.teaching_materials(
 id uuid primary key default gen_random_uuid(),title text not null check(length(title) between 1 and 200),
 grade integer not null check(grade between 8 and 12),subject text not null check(length(subject) between 1 and 120),term integer not null check(term between 1 and 4),
 kind text not null check(kind in ('Notes','Past paper','Assignment','Homework','Timetable')),
 description text not null default '' check(length(description)<=4000),path text not null unique,
 owner_id uuid not null references tebogwana.profiles(id),published boolean not null default true,created_at timestamptz not null default now()
);
alter table tebogwana.teaching_materials enable row level security;
create function tebogwana_private.library_access(p_grade integer) returns boolean language sql stable security definer set search_path='' as $$
 select coalesce(tebogwana_private.is_admin() or tebogwana_private.is_educator() or(tebogwana.my_role() in ('learner','parent') and exists(select 1 from tebogwana.profiles where id=auth.uid() and active and grade=p_grade)),false);
$$;
revoke all on function tebogwana_private.library_access(integer) from public,anon;
grant execute on function tebogwana_private.library_access(integer) to authenticated;
grant select,insert,delete on tebogwana.teaching_materials to authenticated;
create policy library_read on tebogwana.teaching_materials for select to authenticated using((published and tebogwana_private.library_access(grade)) or(tebogwana_private.is_educator() and owner_id=auth.uid()) or tebogwana_private.is_admin());
create policy library_create on tebogwana.teaching_materials for insert to authenticated with check((tebogwana_private.is_admin() or tebogwana_private.is_educator()) and owner_id=auth.uid() and path ~ ('^'||auth.uid()::text||'/[a-f0-9-]{36}\.pdf$'));
create policy library_delete on tebogwana.teaching_materials for delete to authenticated using(tebogwana_private.is_admin() or(tebogwana_private.is_educator() and owner_id=auth.uid()));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('tebogwana-teaching-materials','tebogwana-teaching-materials',false,20971520,array['application/pdf']);
create policy tebogwana_teaching_upload on storage.objects for insert to authenticated with check(bucket_id='tebogwana-teaching-materials' and(tebogwana_private.is_admin() or tebogwana_private.is_educator()) and(storage.foldername(name))[1]=auth.uid()::text);
create policy tebogwana_teaching_read on storage.objects for select to authenticated using(bucket_id='tebogwana-teaching-materials' and exists(select 1 from tebogwana.teaching_materials m where m.path=name));
create policy tebogwana_teaching_remove on storage.objects for delete to authenticated using(bucket_id='tebogwana-teaching-materials' and(tebogwana_private.is_admin() or(tebogwana_private.is_educator() and(storage.foldername(name))[1]=auth.uid()::text)));
create index teaching_filter on tebogwana.teaching_materials(grade,subject,term,created_at desc);
revoke all on all tables in schema tebogwana_private from anon,authenticated;
revoke execute on function tebogwana_private.anonymous_budget_take() from public,anon,authenticated;


-- Closed by default, independently of the web host's environment variables.
create table tebogwana_private.safety_config(singleton boolean primary key default true check(singleton),enabled boolean not null default false,policy_url text,retention_days integer check(retention_days between 7 and 730));
alter table tebogwana_private.safety_config enable row level security;
insert into tebogwana_private.safety_config(singleton) values(true);
create function tebogwana.reporting_ready() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from tebogwana_private.safety_config where enabled and policy_url like 'https://%' and retention_days is not null) and exists(select 1 from tebogwana.safety_members m join tebogwana.profiles p on p.id=m.user_id join tebogwana.user_roles r on r.user_id=m.user_id where p.active and r.role in ('super_admin','school_admin','educator'));
$$;
revoke all on function tebogwana.reporting_ready() from public;
grant execute on function tebogwana.reporting_ready() to anon,authenticated,service_role;

-- Verified shared accounts request a school role; an Auth account alone grants nothing.
create function tebogwana.request_shared_school_access(p_hash text) returns void
language plpgsql security definer set search_path='' as $$
declare uid uuid=auth.uid(); mail text; code uuid;
begin
 if uid is null then raise exception 'Sign in first' using errcode='42501'; end if;
 select lower(email) into mail from auth.users where id=uid and email_confirmed_at is not null and coalesce(is_anonymous,false)=false;
 if mail is null then raise exception 'Verify your email first' using errcode='42501'; end if;
 if exists(select 1 from tebogwana.user_roles where user_id=uid) then raise exception 'Account already has school access'; end if;
 perform tebogwana_private.anonymous_budget_take();
 update tebogwana.school_access_codes set used=true where code_hash=p_hash and not used and expires_at>now() returning id into code;
 if code is null then raise exception 'Invalid or expired code'; end if;
 insert into tebogwana.profiles(id) values(uid) on conflict(id) do nothing;
 insert into tebogwana.registration_requests(email,code_id,user_id) values(mail,code,uid);
end;$$;
revoke all on function tebogwana.request_shared_school_access(text) from public,anon;
grant execute on function tebogwana.request_shared_school_access(text) to authenticated;

-- Prevent approval from swapping the verified applicant for a different account.
create function tebogwana_private.match_registration_user() returns trigger language plpgsql set search_path='' as $$
begin
 if old.user_id is not null and new.user_id is distinct from old.user_id then raise exception 'Applicant identity cannot change'; end if;
 return new;
end;$$;
revoke all on function tebogwana_private.match_registration_user() from public,anon,authenticated;
create trigger match_registration_user before update on tebogwana.registration_requests for each row execute function tebogwana_private.match_registration_user();

-- Lock onboarding-specific service RPCs: shared accounts use the verified path.
revoke execute on function tebogwana.request_school_access(text,text),tebogwana.stage_school_invitation(uuid,uuid) from authenticated,anon,service_role;
grant usage on schema tebogwana_private to service_role;
grant all on all tables in schema tebogwana to service_role;

-- School staff membership never alters or deletes a shared Auth user.
create function tebogwana.assign_shared_staff(p_email text,p_name text,p_role text) returns void
language plpgsql security definer set search_path='' as $$
declare uid uuid;
begin
 if not tebogwana_private.is_super() then raise exception 'Forbidden' using errcode='42501'; end if;
 if p_role not in ('super_admin','school_admin','educator') or length(p_name) not between 2 and 120 then raise exception 'Invalid staff details'; end if;
 select id into uid from auth.users where lower(email)=lower(p_email) and email_confirmed_at is not null and coalesce(is_anonymous,false)=false;
 if uid is null then raise exception 'Staff member must first create and verify a Braintiq account'; end if;
 insert into tebogwana.profiles(id,display_name) values(uid,p_name) on conflict(id) do nothing;
 insert into tebogwana.user_roles(user_id,role) values(uid,p_role::tebogwana.platform_role);
end;$$;
revoke all on function tebogwana.assign_shared_staff(text,text,text) from public,anon;
grant execute on function tebogwana.assign_shared_staff(text,text,text) to authenticated;

-- Public API bridges do not require changing the project's exposed-schema list.
-- Invoker views preserve every underlying table's RLS and column privileges.
do $bridges$
declare r record; role_name text; privilege_name text; args text; identity_args text; result_type text; call_args text;
begin
 for r in select c.oid,c.relname,c.relkind from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='tebogwana' and c.relkind in ('r','v') loop
  execute format('create view public.%I with (security_invoker=true) as select * from tebogwana.%I','tebogwana_'||r.relname,r.relname);
  execute format('revoke all on public.%I from public,anon,authenticated,service_role','tebogwana_'||r.relname);
  foreach role_name in array array['anon','authenticated','service_role'] loop
   foreach privilege_name in array array['SELECT','INSERT','UPDATE','DELETE'] loop
    if has_table_privilege(role_name,r.oid,privilege_name) then
     execute format('grant %s on public.%I to %I',privilege_name,'tebogwana_'||r.relname,role_name);
    end if;
   end loop;
  end loop;
 end loop;
 for r in select p.* from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='tebogwana' loop
  args=pg_get_function_arguments(r.oid);identity_args=pg_get_function_identity_arguments(r.oid);result_type=pg_get_function_result(r.oid);
  select string_agg(format('$%s',i),',') into call_args from generate_series(1,r.pronargs) i;
  execute format('create function public.%I(%s) returns %s language sql %s security invoker set search_path='''' as %L','tebogwana_'||r.proname,args,result_type,case r.provolatile when 's' then 'stable' when 'i' then 'immutable' else 'volatile' end,format('select * from tebogwana.%I(%s)',r.proname,coalesce(call_args,'')));
  execute format('revoke all on function public.%I(%s) from public,anon,authenticated,service_role','tebogwana_'||r.proname,identity_args);
  foreach role_name in array array['anon','authenticated','service_role'] loop
   if has_function_privilege(role_name,r.oid,'EXECUTE') then execute format('grant execute on function public.%I(%s) to %I','tebogwana_'||r.proname,identity_args,role_name);end if;
  end loop;
 end loop;
end;$bridges$;
notify pgrst,'reload schema';
commit;
