-- Additive staff invitation flow for the existing Braintiq project.
-- Invitation by allowlist only: an address cannot be sent a code, and cannot
-- redeem one, unless a super administrator has recorded it here first.
--
-- Nothing in this file touches Braintiq. No auth schema objects, no Auth
-- triggers, no email templates, no settings, no public tables and no other
-- school's data. Creating or locating the Auth account happens in the
-- tebogwana-staff-invite Edge Function, which holds the service credentials;
-- these functions only keep the allowlist and grant school roles.

create table tebogwana.staff_invitations(
 id uuid primary key default gen_random_uuid(),
 email text not null unique check(email=lower(email) and length(email) between 3 and 254),
 display_name text not null check(length(display_name) between 1 and 120),
 role tebogwana.platform_role not null check(role::text in ('super_admin','school_admin','educator')),
 code_hash text check(code_hash ~ '^[a-f0-9]{64}$'),
 code_expires_at timestamptz,
 attempts integer not null default 0 check(attempts between 0 and 50),
 sent_at timestamptz,
 accepted_at timestamptz,
 user_id uuid references tebogwana.profiles(id) on delete set null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create trigger touch_updated before update on tebogwana.staff_invitations for each row execute function tebogwana_private.touch();
create trigger audit_change after insert or update or delete on tebogwana.staff_invitations for each row execute function tebogwana_private.audit();
alter table tebogwana.staff_invitations enable row level security;
grant select on tebogwana.staff_invitations to authenticated;
-- Administrators read the list through PostgREST; every write goes through the
-- functions below so the code hash is never set from a browser session.
create policy admin_staff_invitations on tebogwana.staff_invitations for select to authenticated using(tebogwana_private.is_super());

-- Record an address on the allowlist. Super administrator only.
create function tebogwana.invite_staff(p_email text,p_name text,p_role text) returns uuid language plpgsql security definer set search_path='' as $$
declare mail text; invitation uuid;
begin
 if not tebogwana_private.is_super() then raise exception 'Forbidden' using errcode='42501'; end if;
 if p_role not in ('super_admin','school_admin','educator') then raise exception 'Unsupported role'; end if;
 mail=lower(trim(p_email));
 if mail !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then raise exception 'Enter a valid email address'; end if;
 insert into tebogwana.staff_invitations as si(email,display_name,role)
 values(mail,trim(p_name),p_role::tebogwana.platform_role)
 on conflict(email) do update set display_name=excluded.display_name,role=excluded.role,
  code_hash=null,code_expires_at=null,attempts=0
 where si.accepted_at is null
 returning si.id into invitation;
 if invitation is null then raise exception 'That address has already accepted an invitation'; end if;
 return invitation;
end;$$;
revoke all on function tebogwana.invite_staff(text,text,text) from public,anon;
grant execute on function tebogwana.invite_staff(text,text,text) to authenticated;

-- Remove an address from the allowlist. Any unused code dies with it.
create function tebogwana.revoke_staff_invitation(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if not tebogwana_private.is_super() then raise exception 'Forbidden' using errcode='42501'; end if;
 delete from tebogwana.staff_invitations where id=p_id and accepted_at is null;
 if not found then raise exception 'That invitation cannot be withdrawn'; end if;
end;$$;
revoke all on function tebogwana.revoke_staff_invitation(uuid) from public,anon;
grant execute on function tebogwana.revoke_staff_invitation(uuid) to authenticated;

-- The one-time opening move: allowed only while the school has no super
-- administrator at all. It cannot be used to add a second one.
create function tebogwana.bootstrap_staff_invitation(p_email text,p_name text) returns uuid language plpgsql security definer set search_path='' as $$
declare mail text; invitation uuid;
begin
 if exists(select 1 from tebogwana.user_roles where role='super_admin') then
  raise exception 'A super administrator already exists. Invite further staff from the portal.';
 end if;
 mail=lower(trim(p_email));
 if mail !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then raise exception 'Enter a valid email address'; end if;
 insert into tebogwana.staff_invitations as si(email,display_name,role)
 values(mail,trim(p_name),'super_admin')
 on conflict(email) do update set display_name=excluded.display_name,role='super_admin',
  code_hash=null,code_expires_at=null,attempts=0
 where si.accepted_at is null
 returning si.id into invitation;
 if invitation is null then raise exception 'That address has already accepted an invitation'; end if;
 return invitation;
end;$$;
revoke all on function tebogwana.bootstrap_staff_invitation(text,text) from public,anon,authenticated;
grant execute on function tebogwana.bootstrap_staff_invitation(text,text) to service_role;

-- Is this address allowed a code, and under what name? Service role only, so
-- the answer never reaches a browser and cannot be used to probe the list.
-- Returns json rather than a table so the bridge generator sees no OUT
-- parameters, which would clash with the generated result type.
create function tebogwana.staff_invitation_open(p_email text) returns json
language sql stable security definer set search_path='' as $$
 select json_build_object('display_name',i.display_name,'role',i.role::text)
 from tebogwana.staff_invitations i
 where i.email=lower(trim(p_email)) and i.accepted_at is null;
$$;
revoke all on function tebogwana.staff_invitation_open(text) from public,anon,authenticated;
grant execute on function tebogwana.staff_invitation_open(text) to service_role;

-- Store the hash of a freshly generated code. Never the code itself.
create function tebogwana.set_staff_code(p_email text,p_hash text,p_minutes integer) returns void language plpgsql security definer set search_path='' as $$
begin
 if p_minutes is null or p_minutes < 1 or p_minutes > 60 then raise exception 'Unsupported validity'; end if;
 update tebogwana.staff_invitations
 set code_hash=p_hash,code_expires_at=now()+make_interval(mins=>p_minutes),attempts=0,sent_at=now()
 where email=lower(trim(p_email)) and accepted_at is null;
 if not found then raise exception 'That address is not on the invitation list'; end if;
end;$$;
revoke all on function tebogwana.set_staff_code(text,text,integer) from public,anon,authenticated;
grant execute on function tebogwana.set_staff_code(text,text,integer) to service_role;

-- Count a wrong code against the five-attempt ceiling.
create function tebogwana.fail_staff_code(p_email text) returns void language plpgsql security definer set search_path='' as $$
begin
 update tebogwana.staff_invitations set attempts=least(attempts+1,50)
 where email=lower(trim(p_email)) and accepted_at is null;
end;$$;
revoke all on function tebogwana.fail_staff_code(text) from public,anon,authenticated;
grant execute on function tebogwana.fail_staff_code(text) to service_role;

-- Accept the invitation: check the code, then grant the school role. p_user is
-- the Auth account the Edge Function located or created for this address.
-- Only tebogwana.profiles and tebogwana.user_roles are written.
create function tebogwana.redeem_staff_code(p_email text,p_hash text,p_user uuid) returns text language plpgsql security definer set search_path='' as $$
declare invitation tebogwana.staff_invitations;
begin
 select * into invitation from tebogwana.staff_invitations
 where email=lower(trim(p_email)) and accepted_at is null for update;
 if invitation.id is null then raise exception 'That address is not on the invitation list'; end if;
 if invitation.attempts >= 5 then raise exception 'Too many incorrect codes. Ask for a new invitation.'; end if;
 if invitation.code_hash is null or invitation.code_expires_at is null or invitation.code_expires_at <= now() then
  raise exception 'That code has expired. Ask for a new one.';
 end if;
 if invitation.code_hash <> p_hash then
  update tebogwana.staff_invitations set attempts=attempts+1 where id=invitation.id;
  raise exception 'That code is not correct.';
 end if;
 if exists(select 1 from tebogwana.user_roles where user_id=p_user) then
  raise exception 'That account already has a school role.';
 end if;
 insert into tebogwana.profiles as pr(id,display_name) values(p_user,invitation.display_name)
 on conflict(id) do update set display_name=excluded.display_name,active=true
 where pr.id=p_user;
 insert into tebogwana.user_roles(user_id,role) values(p_user,invitation.role);
 update tebogwana.staff_invitations
 set accepted_at=now(),user_id=p_user,code_hash=null,code_expires_at=null,attempts=0
 where id=invitation.id;
 return invitation.role::text;
end;$$;
revoke all on function tebogwana.redeem_staff_code(text,text,uuid) from public,anon,authenticated;
grant execute on function tebogwana.redeem_staff_code(text,text,uuid) to service_role;

-- Public API bridges for the objects added above, using the same generator as
-- the installation migration so the project's exposed-schema list is unchanged.
-- Invoker views preserve the underlying RLS and column privileges.
do $bridges$
declare r record; role_name text; privilege_name text; args text; identity_args text; result_type text; call_args text;
begin
 for r in select c.oid,c.relname from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='tebogwana' and c.relkind='r' and c.relname='staff_invitations' loop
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
 for r in select p.* from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='tebogwana' and p.proname in
   ('invite_staff','revoke_staff_invitation','bootstrap_staff_invitation',
    'staff_invitation_open','set_staff_code','fail_staff_code','redeem_staff_code') loop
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
