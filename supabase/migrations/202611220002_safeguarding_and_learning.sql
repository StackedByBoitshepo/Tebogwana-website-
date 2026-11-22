begin;
insert into public.roles values ('learner','Approved learner: read-only learning library'),('parent','Approved parent: read-only learning library');
alter table public.profiles add column grade integer check(grade between 8 and 12);

-- No reporter identity, network address, session, user-agent or original filename.
create table private.safety_reports(
 id uuid primary key default gen_random_uuid(), reference_hash text not null unique check(reference_hash ~ '^[a-f0-9]{64}$'),
 incident_type text not null check(incident_type in ('physical','verbal','cyberbullying','other')),
 location text not null check(length(location) between 1 and 300), happened text not null check(length(happened) between 1 and 200),
 involved text not null default '' check(length(involved)<=1000), description text not null check(length(description) between 10 and 6000),
 evidence text check(length(evidence)<=1400000), status text not null default 'New' check(status in ('New','In progress','Closed')),
 reply text not null default '' check(length(reply)<=4000), version integer not null default 1,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table private.safety_reports enable row level security;
create table public.safety_members(user_id uuid primary key references public.profiles(id) on delete cascade, created_at timestamptz not null default now());
alter table public.safety_members enable row level security;
grant select,insert,delete on public.safety_members to authenticated;
create policy appoint on public.safety_members for all to authenticated using(private.is_super()) with check(private.is_super());
create function private.safety_access() returns boolean language sql stable security definer set search_path='' as $$
 select coalesce(auth.jwt()->>'aal'='aal2' and public.my_role() in ('super_admin','school_admin','educator') and exists(select 1 from public.safety_members where user_id=auth.uid()),false);
$$;
revoke all on function private.safety_access() from public,anon;
grant execute on function private.safety_access() to authenticated;
create table private.safety_actions(id uuid primary key default gen_random_uuid(),report_id uuid not null references private.safety_reports(id) on delete cascade,actor_id uuid references public.profiles(id),status text not null,created_at timestamptz not null default now());
alter table private.safety_actions enable row level security;
-- A shared, bounded abuse budget avoids creating identifiers from IP addresses.
create table private.anonymous_budget(window_start timestamptz primary key,used integer not null);
alter table private.anonymous_budget enable row level security;
create function private.anonymous_budget_take() returns void language plpgsql security definer set search_path='' as $$
declare n integer;
begin
 delete from private.anonymous_budget where window_start<now()-interval '2 hours';
 insert into private.anonymous_budget values(date_trunc('hour',now()),1) on conflict(window_start) do update set used=private.anonymous_budget.used+1 returning used into n;
 if n>100 then raise exception 'Submission service busy'; end if;
end;$$;
create function public.submit_safety_report(p_hash text,p_type text,p_location text,p_happened text,p_involved text,p_description text,p_evidence text default null) returns uuid language plpgsql security definer set search_path='' as $$
declare report uuid;
begin
 perform private.anonymous_budget_take();
 insert into private.safety_reports(reference_hash,incident_type,location,happened,involved,description,evidence) values(p_hash,p_type,p_location,p_happened,p_involved,p_description,p_evidence) returning id into report;
 return report;
end;$$;
create function public.check_safety_reply(p_hash text) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('status',status,'reply',reply,'updated_at',updated_at) from private.safety_reports where reference_hash=p_hash;
$$;
revoke all on function public.submit_safety_report(text,text,text,text,text,text,text),public.check_safety_reply(text) from public,anon,authenticated;
grant execute on function public.submit_safety_report(text,text,text,text,text,text,text),public.check_safety_reply(text) to service_role;
create function public.safety_inbox(p_page integer default 0) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not private.safety_access() then raise exception 'Forbidden' using errcode='42501'; end if;
 if p_page<0 or p_page>100000 then raise exception 'Invalid page'; end if;
 return coalesce((select jsonb_agg(r order by created_at desc,id desc) from (select id,incident_type,location,happened,involved,description,status,reply,version,created_at,updated_at,evidence is not null as has_evidence from private.safety_reports order by created_at desc,id desc limit 50 offset p_page*50) r),'[]');
end;$$;
create function public.safety_update(p_id uuid,p_version integer,p_status text,p_reply text) returns void language plpgsql security definer set search_path='' as $$
begin
 if not private.safety_access() then raise exception 'Forbidden' using errcode='42501'; end if;
 update private.safety_reports set status=p_status,reply=p_reply,version=version+1,updated_at=now() where id=p_id and version=p_version;
 if not found then raise exception 'Report changed; refresh first' using errcode='40001'; end if;
 insert into private.safety_actions(report_id,actor_id,status) values(p_id,auth.uid(),p_status);
end;$$;
create function public.safety_evidence(p_id uuid) returns text language plpgsql stable security definer set search_path='' as $$
begin
 if not private.safety_access() then raise exception 'Forbidden' using errcode='42501'; end if;
 return(select evidence from private.safety_reports where id=p_id);
end;$$;
revoke all on function public.safety_inbox(integer),public.safety_update(uuid,integer,text,text),public.safety_evidence(uuid) from public,anon;
grant execute on function public.safety_inbox(integer),public.safety_update(uuid,integer,text,text),public.safety_evidence(uuid) to authenticated;

create table public.school_access_codes(
 id uuid primary key default gen_random_uuid(),code_hash text not null unique check(code_hash ~ '^[a-f0-9]{64}$'),
 role public.platform_role not null check(role::text in ('learner','parent')),grade integer not null check(grade between 8 and 12),
 expires_at timestamptz not null default now()+interval '14 days',used boolean not null default false,created_at timestamptz not null default now()
);
create table public.registration_requests(
 id uuid primary key default gen_random_uuid(),email text not null unique check(length(email)<=254),
 code_id uuid not null unique references public.school_access_codes(id),status text not null default 'Pending' check(status in ('Pending','Approved','Declined')),
 user_id uuid references public.profiles(id),created_at timestamptz not null default now()
);
alter table public.school_access_codes enable row level security;
alter table public.registration_requests enable row level security;
grant select,insert,delete on public.school_access_codes to authenticated;
grant select on public.registration_requests to authenticated;
create policy admin_codes on public.school_access_codes for all to authenticated using(private.is_super()) with check(private.is_super());
create policy admin_registrations on public.registration_requests for select to authenticated using(private.is_super());
create function public.request_school_access(p_hash text,p_email text) returns void language plpgsql security definer set search_path='' as $$
declare code uuid;
begin
 perform private.anonymous_budget_take();
 update public.school_access_codes set used=true where code_hash=p_hash and not used and expires_at>now() returning id into code;
 if code is null then raise exception 'Invalid or expired code'; end if;
 insert into public.registration_requests(email,code_id) values(lower(p_email),code);
end;$$;
revoke all on function public.request_school_access(text,text) from public,anon,authenticated;
grant execute on function public.request_school_access(text,text) to service_role;
create function public.approve_school_access(p_request uuid,p_user uuid) returns void language plpgsql security definer set search_path='' as $$
declare c public.school_access_codes; r public.registration_requests;
begin
 if not private.is_super() then raise exception 'Forbidden' using errcode='42501'; end if;
 select * into r from public.registration_requests where id=p_request for update;
 if r.id is null or r.status<>'Pending' then raise exception 'Not pending'; end if;
 if exists(select 1 from public.user_roles where user_id=p_user) then raise exception 'Account already has a role'; end if;
 select * into c from public.school_access_codes where id=r.code_id;
 update public.profiles set grade=c.grade where id=p_user;
 insert into public.user_roles(user_id,role) values(p_user,c.role);
 update public.registration_requests set status='Approved',user_id=p_user where id=p_request;
end;$$;
revoke all on function public.approve_school_access(uuid,uuid) from public,anon;
grant execute on function public.approve_school_access(uuid,uuid) to authenticated;
create function public.stage_school_invitation(p_request uuid,p_user uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if not private.is_super() then raise exception 'Forbidden' using errcode='42501'; end if;
 update public.registration_requests set user_id=p_user where id=p_request and status='Pending' and(user_id is null or user_id=p_user);
 if not found then raise exception 'Not pending'; end if;
end;$$;
create function public.decline_school_access(p_request uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if not private.is_super() then raise exception 'Forbidden' using errcode='42501'; end if;
 update public.registration_requests set status='Declined' where id=p_request and status='Pending';
end;$$;
revoke all on function public.stage_school_invitation(uuid,uuid),public.decline_school_access(uuid) from public,anon;
grant execute on function public.stage_school_invitation(uuid,uuid),public.decline_school_access(uuid) to authenticated;

create table public.teaching_materials(
 id uuid primary key default gen_random_uuid(),title text not null check(length(title) between 1 and 200),
 grade integer not null check(grade between 8 and 12),subject text not null check(length(subject) between 1 and 120),term integer not null check(term between 1 and 4),
 kind text not null check(kind in ('Notes','Past paper','Assignment','Homework','Timetable')),
 description text not null default '' check(length(description)<=4000),path text not null unique,
 owner_id uuid not null references public.profiles(id),published boolean not null default true,created_at timestamptz not null default now()
);
alter table public.teaching_materials enable row level security;
create function private.library_access(p_grade integer) returns boolean language sql stable security definer set search_path='' as $$
 select coalesce(private.is_admin() or private.is_educator() or(public.my_role() in ('learner','parent') and exists(select 1 from public.profiles where id=auth.uid() and active and grade=p_grade)),false);
$$;
revoke all on function private.library_access(integer) from public,anon;
grant execute on function private.library_access(integer) to authenticated;
grant select,insert,delete on public.teaching_materials to authenticated;
create policy library_read on public.teaching_materials for select to authenticated using((published and private.library_access(grade)) or(private.is_educator() and owner_id=auth.uid()) or private.is_admin());
create policy library_create on public.teaching_materials for insert to authenticated with check((private.is_admin() or private.is_educator()) and owner_id=auth.uid() and path ~ ('^'||auth.uid()::text||'/[a-f0-9-]{36}\.pdf$'));
create policy library_delete on public.teaching_materials for delete to authenticated using(private.is_admin() or(private.is_educator() and owner_id=auth.uid()));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('teaching-materials','teaching-materials',false,20971520,array['application/pdf']);
create policy teaching_upload on storage.objects for insert to authenticated with check(bucket_id='teaching-materials' and(private.is_admin() or private.is_educator()) and(storage.foldername(name))[1]=auth.uid()::text);
create policy teaching_read on storage.objects for select to authenticated using(bucket_id='teaching-materials' and exists(select 1 from public.teaching_materials m where m.path=name));
create policy teaching_remove on storage.objects for delete to authenticated using(bucket_id='teaching-materials' and(private.is_admin() or(private.is_educator() and(storage.foldername(name))[1]=auth.uid()::text)));
create index teaching_filter on public.teaching_materials(grade,subject,term,created_at desc);
revoke all on all tables in schema private from anon,authenticated;
revoke execute on function private.anonymous_budget_take() from public,anon,authenticated;
commit;
