-- Office documents, editable library entries, opportunities, staff channels
-- and a shared task board. Additive and confined to the school schemas and
-- the school's own storage buckets. Nothing here touches Braintiq.

-- 1. Files ---------------------------------------------------------------
-- Teachers work in Word, PowerPoint and Excel. The macro-free formats are
-- added; the older ones and the macro ones stay out.
update storage.buckets set allowed_mime_types=array[
 'image/jpeg','image/png','image/webp','application/pdf','video/mp4',
 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']
where id in ('tebogwana-public-media','tebogwana-restricted-media');
-- No video in the library: a link does that job without filling the storage.
update storage.buckets set allowed_mime_types=array[
 'image/jpeg','image/png','image/webp','application/pdf',
 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']
where id='tebogwana-teaching-materials';
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('tebogwana-staff-files','tebogwana-staff-files',false,20971520,array[
 'image/jpeg','image/png','image/webp','application/pdf',
 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']);

alter table tebogwana.media_assets drop constraint media_assets_mime_type_check;
alter table tebogwana.media_assets add constraint media_assets_mime_type_check check(mime_type in (
 'image/jpeg','image/png','image/webp','application/pdf','video/mp4',
 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'));

-- Staff may open a file they have just sent, so that it can be checked before
-- it is listed anywhere.
create policy tebogwana_teaching_own_read on storage.objects for select to authenticated
 using(bucket_id='tebogwana-teaching-materials' and tebogwana_private.is_staff() and (storage.foldername(name))[1]=auth.uid()::text);
create policy tebogwana_staff_files_read on storage.objects for select to authenticated
 using(bucket_id='tebogwana-staff-files' and tebogwana_private.is_staff());
create policy tebogwana_staff_files_upload on storage.objects for insert to authenticated
 with check(bucket_id='tebogwana-staff-files' and tebogwana_private.is_staff() and (storage.foldername(name))[1]=auth.uid()::text);
create policy tebogwana_staff_files_remove on storage.objects for delete to authenticated
 using(bucket_id='tebogwana-staff-files' and (tebogwana_private.is_admin() or (tebogwana_private.is_staff() and (storage.foldername(name))[1]=auth.uid()::text)));

-- 2. Learning library ----------------------------------------------------
-- An entry is a file, a link, or both, and can be corrected afterwards.
alter table tebogwana.teaching_materials alter column path drop not null;
alter table tebogwana.teaching_materials
 add column link_url text check(link_url ~ '^https://' and length(link_url)<=2000),
 add column mime_type text not null default 'application/pdf',
 add column size_bytes bigint,
 add column updated_at timestamptz not null default now(),
 add constraint teaching_materials_something check(path is not null or link_url is not null);
create trigger touch_updated before update on tebogwana.teaching_materials for each row execute function tebogwana_private.touch();
drop policy library_create on tebogwana.teaching_materials;
create policy library_create on tebogwana.teaching_materials for insert to authenticated
 with check((tebogwana_private.is_admin() or tebogwana_private.is_educator()) and owner_id=auth.uid()
 and (path is null or path ~ ('^'||auth.uid()::text||'/[a-f0-9-]{36}\.(pdf|docx|pptx|xlsx|jpg|png|webp)$')));
-- The columns are limited below, so an edit cannot change whose it is.
create policy library_edit on tebogwana.teaching_materials for update to authenticated
 using(tebogwana_private.is_admin() or (tebogwana_private.is_educator() and owner_id=auth.uid()))
 with check((tebogwana_private.is_admin() or (tebogwana_private.is_educator() and owner_id=auth.uid()))
 and (path is null or path ~ ('^('||auth.uid()::text||'|'||owner_id::text||')/[a-f0-9-]{36}\.(pdf|docx|pptx|xlsx|jpg|png|webp)$')));
grant update(title,grade,subject,term,kind,description,link_url,path,mime_type,size_bytes) on tebogwana.teaching_materials to authenticated;
create or replace view public.tebogwana_teaching_materials with (security_invoker=true) as select * from tebogwana.teaching_materials;
grant update(title,grade,subject,term,kind,description,link_url,path,mime_type,size_bytes) on public.tebogwana_teaching_materials to authenticated;

-- 3. Opportunities -------------------------------------------------------
create table tebogwana.opportunities(
 id uuid primary key default gen_random_uuid(), title text not null check(length(title) between 1 and 300), body text not null default '' check(length(body)<=30000),
 status text not null default 'draft' check(status in ('draft','published')), visibility text not null default 'public' check(visibility in ('public','restricted')),
 author_id uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 category text not null check(category in ('NSFAS','Bursary','Scholarship','University application','College application','Learnership','Internship','Apprenticeship','Other')),
 provider text not null default '' check(length(provider)<=300),
 audience text not null default 'Everyone' check(audience in ('Everyone','Matric candidates','Grade 10 to 12 learners','Out of school')),
 link_url text check(link_url ~ '^https://' and length(link_url)<=2000),
 opens_on date, closes_on date, media_id uuid references tebogwana.media_assets(id) on delete restrict,
 check(closes_on is null or opens_on is null or closes_on>=opens_on));
alter table tebogwana.opportunities enable row level security;
revoke all on tebogwana.opportunities from anon,authenticated;
grant select,insert,update,delete on tebogwana.opportunities to authenticated;
create trigger touch_updated before update on tebogwana.opportunities for each row execute function tebogwana_private.touch();
create trigger audit_change after insert or update or delete on tebogwana.opportunities for each row execute function tebogwana_private.audit();
create trigger educator_opportunity_guard before insert or update on tebogwana.opportunities for each row execute function tebogwana_private.educator_changes();
create trigger public_media_guard before insert or update on tebogwana.opportunities for each row execute function tebogwana_private.validate_public_media();
create policy admin_manage on tebogwana.opportunities for all to authenticated using(tebogwana_private.is_admin()) with check(tebogwana_private.is_admin());
create policy educator_drafts on tebogwana.opportunities for all to authenticated
 using(tebogwana_private.is_educator() and author_id=auth.uid() and status='draft')
 with check(tebogwana_private.is_educator() and author_id=auth.uid() and status='draft');
create policy educator_own_opportunities_read on tebogwana.opportunities for select to authenticated
 using(tebogwana_private.is_educator() and author_id=auth.uid());
create index opportunities_created_idx on tebogwana.opportunities(created_at desc);
create index opportunities_published_idx on tebogwana.opportunities(status,visibility,closes_on);
create index opportunities_search_idx on tebogwana.opportunities using gin(to_tsvector('simple',coalesce(title,'')||' '||coalesce(body,'')));
create view tebogwana.public_opportunities with (security_barrier=true) as
 select id,title,body,created_at,category,provider,audience,link_url,opens_on,closes_on,media_id,
  (select mime_type from tebogwana.media_assets where id=opportunities.media_id) as media_mime_type
 from tebogwana.opportunities where status='published' and visibility='public';
grant select on tebogwana.public_opportunities to anon,authenticated;

-- The same search the other public lists use. Applications that are still
-- open come first, soonest closing date at the top.
create or replace function tebogwana.browse_content(p_collection text,p_query text default '',p_category text default '',p_page integer default 1,p_month text default null)
returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare
 view_name text; category_expr text; predicate text; sort_expr text;
 total_count bigint; actual_page integer; per_page integer; records jsonb; categories jsonb;
 month_start timestamptz; month_end timestamptz;
begin
 if p_collection not in ('announcements','events','educators','departments','school_projects','gallery_items','documents','opportunities') then raise exception 'Unsupported collection' using errcode='22023'; end if;
 if p_page is null or p_page<1 or p_page>100000 or length(coalesce(p_query,''))>200 or length(coalesce(p_category,''))>100 then raise exception 'Invalid browsing filters' using errcode='22023'; end if;
 if p_month is not null then
  if p_collection<>'events' or p_month!~'^(19|20|21)[0-9]{2}-(0[1-9]|1[0-2])$' then raise exception 'Invalid calendar month' using errcode='22023'; end if;
  month_start=(p_month||'-01T00:00:00+02:00')::timestamptz;
  month_end=((month_start at time zone 'Africa/Johannesburg')+interval '1 month') at time zone 'Africa/Johannesburg';
 end if;
 view_name='public_'||p_collection;
 category_expr=case when p_collection in ('announcements','events','school_projects','documents','opportunities') then 'v.category' else '''''::text' end;
 predicate=format('($1='''' or to_tsvector(''simple'',coalesce(v.title,'''')||'' ''||coalesce(v.body,'''')) @@ websearch_to_tsquery(''simple'',$1)) and ($2='''' or lower(btrim(%s))=lower(btrim($2)))',category_expr);
 if p_collection='events' then predicate=predicate||' and ($3::timestamptz is null or (v.starts_at<$4 and coalesce(v.ends_at,v.starts_at)>=$3))'; end if;
 execute format('select count(*) from tebogwana.%I v where %s',view_name,predicate) into total_count using coalesce(p_query,''),coalesce(p_category,''),month_start,month_end;
 per_page=case when p_month is not null then 100 else 12 end;
 actual_page=least(p_page,greatest(1,ceil(total_count::numeric/per_page)::integer));
 sort_expr=case p_collection
  when 'events' then 'v.starts_at asc,v.id asc'
  when 'opportunities' then '(coalesce(v.closes_on,''9999-12-31''::date)<(now() at time zone ''Africa/Johannesburg'')::date) asc,v.closes_on asc nulls last,v.created_at desc,v.id desc'
  else 'v.created_at desc,v.id desc' end;
 execute format('select coalesce(jsonb_agg(t.record),''[]''::jsonb) from (select to_jsonb(v) record from tebogwana.%I v where %s order by %s limit $5 offset $6) t',view_name,predicate,sort_expr)
 into records using coalesce(p_query,''),coalesce(p_category,''),month_start,month_end,per_page,(actual_page-1)*per_page;
 execute format('select coalesce(jsonb_agg(c.category order by c.category),''[]''::jsonb) from (select distinct %s category from tebogwana.%I v where coalesce(%s,'''')<>'''' limit 100) c',category_expr,view_name,category_expr) into categories;
 return jsonb_build_object('records',records,'total',total_count,'page',actual_page,'pageSize',per_page,'categories',categories);
end; $$;

-- 4. Staffroom channels, files, edits and reactions ----------------------
create table tebogwana.staff_channels(
 id uuid primary key default gen_random_uuid(),
 name text not null check(length(btrim(name)) between 2 and 40),
 description text not null default '' check(length(description)<=200),
 position integer not null default 100, archived boolean not null default false,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create unique index staff_channels_name on tebogwana.staff_channels(lower(btrim(name)));
insert into tebogwana.staff_channels(id,name,description,position) values
 ('00000000-0000-4000-8000-000000000001','General','Anything for all staff',1),
 ('00000000-0000-4000-8000-000000000002','Meetings','Dates, agendas and minutes',2),
 ('00000000-0000-4000-8000-000000000003','Teaching & learning','Lesson ideas, notes and past papers',3),
 ('00000000-0000-4000-8000-000000000004','Learner opportunities','Bursaries, NSFAS and applications to share',4);
create trigger touch_updated before update on tebogwana.staff_channels for each row execute function tebogwana_private.touch();
alter table tebogwana.staff_channels enable row level security;
grant select,insert,update on tebogwana.staff_channels to authenticated;
create policy channels_read on tebogwana.staff_channels for select to authenticated using(tebogwana_private.is_staff());
create policy channels_add on tebogwana.staff_channels for insert to authenticated with check(tebogwana_private.is_admin());
create policy channels_edit on tebogwana.staff_channels for update to authenticated using(tebogwana_private.is_admin()) with check(tebogwana_private.is_admin());

-- The default keeps the version of the site that is live while this is
-- applied working: it does not know about channels.
alter table tebogwana.staff_posts
 add column channel_id uuid not null default '00000000-0000-4000-8000-000000000001' references tebogwana.staff_channels(id) on delete restrict,
 add column file_path text, add column file_name text check(length(file_name) between 1 and 200),
 add column file_type text, add column file_size bigint, add column edited_at timestamptz;
alter table tebogwana.staff_replies add column edited_at timestamptz;
alter table tebogwana.staff_posts drop constraint staff_posts_body_check;
alter table tebogwana.staff_posts add constraint staff_posts_body_check check(length(body)<=4000 and (length(btrim(body))>=1 or file_path is not null));
alter table tebogwana.staff_posts add constraint staff_posts_file_check check(file_path is null or (file_path ~ ('^'||author_id::text||'/[a-f0-9-]{36}\.(pdf|docx|pptx|xlsx|jpg|png|webp)$') and file_name is not null and file_type is not null));
create index staff_posts_channel on tebogwana.staff_posts(channel_id,created_at desc);

-- People may change their own words again. An administrator may pin or remove
-- somebody else's message, but not put words in their mouth, and nobody else
-- may pin, whichever way the request arrives.
create function tebogwana_private.own_words() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='INSERT' then
  if auth.uid() is not null then
   new.created_at=now(); new.edited_at=null;
   if tg_table_name='staff_posts' then
    if new.pinned and not tebogwana_private.is_admin() then raise exception 'Only administrators may pin' using errcode='42501'; end if;
   end if;
  end if;
  return new;
 end if;
 if new.author_id is distinct from old.author_id then raise exception 'A message keeps its author' using errcode='42501'; end if;
 if new.body is distinct from old.body then
  if auth.uid() is distinct from old.author_id then raise exception 'Only the author may change a message' using errcode='42501'; end if;
  new.edited_at=now();
 end if;
 if tg_table_name='staff_posts' then
  if new.pinned is distinct from old.pinned and not tebogwana_private.is_admin() then raise exception 'Only administrators may pin' using errcode='42501'; end if;
 end if;
 return new;
end;$$;
revoke all on function tebogwana_private.own_words() from public,anon,authenticated;
create trigger own_words before insert or update on tebogwana.staff_posts for each row execute function tebogwana_private.own_words();
create trigger own_words before insert or update on tebogwana.staff_replies for each row execute function tebogwana_private.own_words();
create policy staffroom_own_edit on tebogwana.staff_posts for update to authenticated
 using(tebogwana_private.is_staff() and author_id=auth.uid()) with check(tebogwana_private.is_staff() and author_id=auth.uid());
create policy staffroom_reply_own_edit on tebogwana.staff_replies for update to authenticated
 using(tebogwana_private.is_staff() and author_id=auth.uid()) with check(tebogwana_private.is_staff() and author_id=auth.uid());
grant update(body) on tebogwana.staff_posts to authenticated;
grant update(body) on tebogwana.staff_replies to authenticated;

create table tebogwana.staff_reactions(
 post_id uuid not null references tebogwana.staff_posts(id) on delete cascade,
 user_id uuid not null references tebogwana.profiles(id) on delete cascade,
 kind text not null check(kind in ('seen','like')),
 created_at timestamptz not null default now(), primary key(post_id,user_id,kind));
alter table tebogwana.staff_reactions enable row level security;
grant select,insert,delete on tebogwana.staff_reactions to authenticated;
create policy reactions_read on tebogwana.staff_reactions for select to authenticated using(tebogwana_private.is_staff());
create policy reactions_add on tebogwana.staff_reactions for insert to authenticated with check(tebogwana_private.is_staff() and user_id=auth.uid());
create policy reactions_remove on tebogwana.staff_reactions for delete to authenticated using(tebogwana_private.is_staff() and user_id=auth.uid());

create table tebogwana.staff_reads(
 user_id uuid not null references tebogwana.profiles(id) on delete cascade,
 channel_id uuid not null references tebogwana.staff_channels(id) on delete cascade,
 read_at timestamptz not null default now(), primary key(user_id,channel_id));
alter table tebogwana.staff_reads enable row level security;
-- Written only by the function below, and nobody can look up who read what.
create function tebogwana.mark_channel_read(p_channel uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if not tebogwana_private.is_staff() then raise exception 'Forbidden' using errcode='42501'; end if;
 insert into tebogwana.staff_reads(user_id,channel_id,read_at) values(auth.uid(),p_channel,now())
 on conflict(user_id,channel_id) do update set read_at=now();
end;$$;
create function tebogwana.staff_unread() returns jsonb language sql stable security definer set search_path='' as $$
 select case when tebogwana_private.is_staff() then coalesce((select jsonb_object_agg(channel_id,n) from (
  select m.channel_id,count(*)::integer n from (
   select p.channel_id,p.created_at,p.author_id from tebogwana.staff_posts p
   union all
   select p.channel_id,r.created_at,r.author_id from tebogwana.staff_replies r join tebogwana.staff_posts p on p.id=r.post_id
  ) m join tebogwana.staff_channels c on c.id=m.channel_id and not c.archived
  left join tebogwana.staff_reads s on s.channel_id=m.channel_id and s.user_id=auth.uid()
  where m.author_id<>auth.uid() and m.created_at>coalesce(s.read_at,'-infinity'::timestamptz)
  group by m.channel_id) q),'{}'::jsonb) end;
$$;

-- 5. Tasks ---------------------------------------------------------------
create table tebogwana.staff_tasks(
 id uuid primary key default gen_random_uuid(),
 title text not null check(length(btrim(title)) between 1 and 200), notes text not null default '' check(length(notes)<=4000),
 status text not null default 'todo' check(status in ('todo','doing','done')),
 priority text not null default 'normal' check(priority in ('normal','high')),
 due_on date, assignee_id uuid references tebogwana.profiles(id) on delete set null,
 author_id uuid not null references tebogwana.profiles(id) on delete cascade,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index staff_tasks_board on tebogwana.staff_tasks(status,due_on);
create trigger touch_updated before update on tebogwana.staff_tasks for each row execute function tebogwana_private.touch();
alter table tebogwana.staff_tasks enable row level security;
revoke all on tebogwana.staff_tasks from anon,authenticated;
grant select,insert,delete on tebogwana.staff_tasks to authenticated;
grant update(title,notes,status,priority,due_on,assignee_id) on tebogwana.staff_tasks to authenticated;
create policy tasks_read on tebogwana.staff_tasks for select to authenticated using(tebogwana_private.is_staff());
create policy tasks_add on tebogwana.staff_tasks for insert to authenticated with check(tebogwana_private.is_staff() and author_id=auth.uid());
create policy tasks_edit on tebogwana.staff_tasks for update to authenticated using(tebogwana_private.is_staff()) with check(tebogwana_private.is_staff());
create policy tasks_remove on tebogwana.staff_tasks for delete to authenticated using(tebogwana_private.is_staff() and (author_id=auth.uid() or tebogwana_private.is_admin()));

-- Names and roles of current staff, for "who is this for". No addresses.
create function tebogwana.staff_directory() returns jsonb language sql stable security definer set search_path='' as $$
 select case when tebogwana_private.is_staff() then coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'name',coalesce(nullif(btrim(p.display_name),''),'A staff member'),'role',r.role) order by lower(p.display_name))
  from tebogwana.profiles p join tebogwana.user_roles r on r.user_id=p.id
  where p.active and r.role in ('super_admin','school_admin','educator')),'[]'::jsonb) end;
$$;
revoke all on function tebogwana.mark_channel_read(uuid),tebogwana.staff_unread(),tebogwana.staff_directory() from public,anon;
grant execute on function tebogwana.mark_channel_read(uuid),tebogwana.staff_unread(),tebogwana.staff_directory() to authenticated;

-- 6. Public API bridges --------------------------------------------------
create or replace view public.tebogwana_staff_posts with (security_invoker=true) as select * from tebogwana.staff_posts;
create or replace view public.tebogwana_staff_replies with (security_invoker=true) as select * from tebogwana.staff_replies;
do $bridges$
declare r record; role_name text; privilege_name text;
begin
 for r in select c.oid,c.relname from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='tebogwana' and c.relname in ('opportunities','public_opportunities','staff_channels','staff_reactions','staff_tasks') loop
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
end;$bridges$;
grant update(title,notes,status,priority,due_on,assignee_id) on public.tebogwana_staff_tasks to authenticated;
grant update(body) on public.tebogwana_staff_posts to authenticated;
grant update(body) on public.tebogwana_staff_replies to authenticated;
create function public.tebogwana_mark_channel_read(p_channel uuid) returns void language sql volatile security invoker set search_path='' as $$select tebogwana.mark_channel_read($1)$$;
create function public.tebogwana_staff_unread() returns jsonb language sql stable security invoker set search_path='' as $$select tebogwana.staff_unread()$$;
create function public.tebogwana_staff_directory() returns jsonb language sql stable security invoker set search_path='' as $$select tebogwana.staff_directory()$$;
revoke all on function public.tebogwana_mark_channel_read(uuid),public.tebogwana_staff_unread(),public.tebogwana_staff_directory() from public,anon;
grant execute on function public.tebogwana_mark_channel_read(uuid),public.tebogwana_staff_unread(),public.tebogwana_staff_directory() to authenticated;
notify pgrst,'reload schema';
