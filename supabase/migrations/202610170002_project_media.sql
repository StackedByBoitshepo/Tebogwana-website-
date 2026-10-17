begin;
create table public.project_media (
 id uuid primary key default gen_random_uuid(),
 title text not null check(length(title) between 1 and 300),
 project_id uuid not null references public.school_projects(id) on delete cascade,
 media_id uuid not null references public.media_assets(id) on delete restrict,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(project_id,media_id)
);
alter table public.project_media enable row level security;
revoke all on public.project_media from anon,authenticated;
grant select,insert,update,delete on public.project_media to authenticated;
create policy admin_manage on public.project_media for all to authenticated using(private.is_admin()) with check(private.is_admin());
create index project_media_project_idx on public.project_media(project_id);
create trigger touch_updated before update on public.project_media for each row execute function private.touch();
create trigger audit_change after insert or update or delete on public.project_media for each row execute function private.audit();
create function private.validate_attachment() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select 1 from public.school_projects where id=new.project_id and status='published' and visibility='public') and
 not exists(select 1 from public.media_assets where id=new.media_id and bucket='public-media' and consent_confirmed)
 then raise exception 'Public projects require authorised public attachments'; end if;
 return new;
end; $$;
create trigger validate_attachment before insert or update on public.project_media for each row execute function private.validate_attachment();
create function private.validate_project_attachments() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.status='published' and new.visibility='public' and exists(select 1 from public.project_media a join public.media_assets m on m.id=a.media_id where a.project_id=new.id and (m.bucket<>'public-media' or not m.consent_confirmed))
 then raise exception 'Remove restricted project attachments before publishing'; end if;
 return new;
end; $$;
create trigger validate_project_attachments before insert or update on public.school_projects for each row execute function private.validate_project_attachments();
create view public.public_project_media with(security_barrier=true) as
 select a.id,a.title,a.project_id,a.media_id,m.mime_type media_mime_type
 from public.project_media a join public.school_projects p on p.id=a.project_id join public.media_assets m on m.id=a.media_id
 where p.status='published' and p.visibility='public' and m.bucket='public-media' and m.consent_confirmed;
grant select on public.public_project_media to anon,authenticated;
create or replace view public.public_announcements with (security_barrier=true) as select id,title,body,created_at,category,media_id,publication_date,(select mime_type from public.media_assets where id=announcements.media_id) media_mime_type from public.announcements where status='published' and visibility='public' and (publication_date is null or publication_date<=now());
create or replace view public.public_educators with (security_barrier=true) as select id,title,body,created_at,department_id,position,subjects,official_email,media_id,(select mime_type from public.media_assets where id=educators.media_id) media_mime_type from public.educators where status='published' and visibility='public' and active;
create or replace view public.public_school_projects with (security_barrier=true) as select id,title,body,created_at,category_id,media_id,development_status,video_url,(select mime_type from public.media_assets where id=school_projects.media_id) media_mime_type,(select title from public.project_categories where id=school_projects.category_id) category from public.school_projects where status='published' and visibility='public';
create or replace view public.public_gallery_items with (security_barrier=true) as select id,title,body,created_at,media_id,(select mime_type from public.media_assets where id=gallery_items.media_id) media_mime_type from public.gallery_items where status='published' and visibility='public';
create or replace view public.public_documents with (security_barrier=true) as select id,title,body,created_at,category,media_id,(select mime_type from public.media_assets where id=documents.media_id) media_mime_type from public.documents where status='published' and visibility='public';
-- Roles may be reassigned only by replacing the assignment, protecting its subject.
create function private.immutable_role_subject() returns trigger language plpgsql set search_path='' as $$
begin if new.user_id<>old.user_id then raise exception 'A role assignment cannot be transferred to a different account'; end if;return new;end; $$;
create trigger immutable_role_subject before update on public.user_roles for each row execute function private.immutable_role_subject();
revoke all on function private.validate_attachment(),private.validate_project_attachments(),private.immutable_role_subject() from public,anon,authenticated;
-- Explicit service grants do not depend on project-level default privileges.
grant select,insert,update,delete on public.profiles,public.roles,public.user_roles,public.educators,public.departments,public.school_projects,public.project_categories,public.announcements,public.events,public.gallery_items,public.documents,public.contact_enquiries,public.website_settings,public.media_assets,public.audit_logs,public.content_pages,public.notification_outbox,public.project_media to service_role;
commit;
