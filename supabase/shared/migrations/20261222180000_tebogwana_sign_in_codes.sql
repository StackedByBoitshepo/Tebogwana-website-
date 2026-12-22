-- One emailed code for both jobs: accepting an invitation, and signing in
-- again afterwards. Additive, and confined to the school schemas. Braintiq's
-- accounts are read to match an address, never written.
--
-- This also closes a hole. redeem_staff_code counted a wrong code and then
-- raised, and raising rolls the count back, so the five-attempt ceiling never
-- applied. The check below reports a wrong code as a result instead, which
-- lets the count stand.

create table tebogwana_private.sign_in_codes(
 email text primary key check(email=lower(email) and length(email) between 3 and 254),
 code_hash text check(code_hash ~ '^[a-f0-9]{64}$'),
 expires_at timestamptz,
 attempts integer not null default 0,
 last_issued_at timestamptz not null default now(),
 window_started_at timestamptz not null default now(),
 issued_in_window integer not null default 1
);
alter table tebogwana_private.sign_in_codes enable row level security;
revoke all on tebogwana_private.sign_in_codes from public,anon,authenticated;

-- Who is this address to the school? Null means nobody, and nobody is sent a
-- code. A disabled account, or one whose role was removed, is nobody.
create function tebogwana_private.school_address(p_email text) returns jsonb
language sql stable security definer set search_path='' as $$
 with account as (
  select u.id,u.email_confirmed_at is not null as confirmed
  from auth.users u where lower(u.email)=lower(trim(p_email)) limit 1
 )
 select coalesce(
  (select jsonb_build_object('kind','invite','display_name',i.display_name,
    'user_id',(select id from account),'confirmed',(select confirmed from account))
   from tebogwana.staff_invitations i
   where i.email=lower(trim(p_email)) and i.accepted_at is null),
  (select jsonb_build_object('kind','sign_in','display_name',p.display_name,
    'user_id',a.id,'confirmed',true,'role',r.role::text)
   from account a
   join tebogwana.profiles p on p.id=a.id and p.active
   join tebogwana.user_roles r on r.user_id=a.id
   where a.confirmed)
 );
$$;
revoke all on function tebogwana_private.school_address(text) from public,anon,authenticated;

-- Store the hash of a new code, at most one every 45 seconds and ten a day, so
-- nobody can flood an inbox or buy more guesses by asking for more codes.
create function tebogwana.issue_school_code(p_email text,p_hash text,p_minutes integer) returns jsonb
language plpgsql security definer set search_path='' as $$
declare mail text; target jsonb; current tebogwana_private.sign_in_codes;
begin
 if p_minutes is null or p_minutes < 1 or p_minutes > 60 then raise exception 'Unsupported validity'; end if;
 if p_hash is null then raise exception 'A code is required'; end if;
 mail=lower(trim(p_email));
 target=tebogwana_private.school_address(mail);
 if target is null then return null; end if;
 select * into current from tebogwana_private.sign_in_codes where email=mail for update;
 if current.email is not null then
  if current.last_issued_at > now()-interval '45 seconds' then
   return jsonb_build_object('status','wait');
  end if;
  if current.window_started_at > now()-interval '24 hours' and current.issued_in_window >= 10 then
   return jsonb_build_object('status','limit');
  end if;
 end if;
 insert into tebogwana_private.sign_in_codes as c(email,code_hash,expires_at)
 values(mail,p_hash,now()+make_interval(mins=>p_minutes))
 on conflict(email) do update set code_hash=excluded.code_hash,expires_at=excluded.expires_at,
  attempts=0,last_issued_at=now(),
  issued_in_window=case when c.window_started_at > now()-interval '24 hours' then c.issued_in_window+1 else 1 end,
  window_started_at=case when c.window_started_at > now()-interval '24 hours' then c.window_started_at else now() end;
 return target||jsonb_build_object('status','issued');
end;$$;

-- Recorded only once the email provider has accepted the message, so the
-- invitation list never claims a code went out when it did not.
create function tebogwana.mark_school_code_sent(p_email text,p_minutes integer) returns void
language sql security definer set search_path='' as $$
 update tebogwana.staff_invitations
 set sent_at=now(),code_expires_at=now()+make_interval(mins=>p_minutes)
 where email=lower(trim(p_email)) and accepted_at is null;
$$;

-- Check a code. Never raises for a wrong one: that would undo the count. A
-- correct code is spent here, before anything is granted on the strength of it.
create function tebogwana.check_school_code(p_email text,p_hash text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare mail text; target jsonb; current tebogwana_private.sign_in_codes;
begin
 mail=lower(trim(p_email));
 select * into current from tebogwana_private.sign_in_codes where email=mail for update;
 if current.code_hash is null or current.expires_at is null or current.expires_at <= now() then
  return jsonb_build_object('status','expired');
 end if;
 if current.attempts >= 5 then return jsonb_build_object('status','locked'); end if;
 if p_hash is null or current.code_hash <> p_hash then
  update tebogwana_private.sign_in_codes set attempts=attempts+1 where email=mail;
  return jsonb_build_object('status','wrong');
 end if;
 update tebogwana_private.sign_in_codes set code_hash=null,expires_at=null where email=mail;
 -- Asked again rather than remembered: an invitation withdrawn, or an account
 -- disabled, since the code was sent must not get in on the old answer.
 target=tebogwana_private.school_address(mail);
 if target is null then return jsonb_build_object('status','expired'); end if;
 return target||jsonb_build_object('status','ok');
end;$$;

-- Grant the invited role to the account that proved the address.
create function tebogwana.accept_staff_invitation(p_email text,p_user uuid) returns text
language plpgsql security definer set search_path='' as $$
declare invitation tebogwana.staff_invitations; held text;
begin
 select * into invitation from tebogwana.staff_invitations
 where email=lower(trim(p_email)) and accepted_at is null for update;
 if invitation.id is null then raise exception 'That address is not on the invitation list'; end if;
 if not exists(select 1 from auth.users where id=p_user and lower(email)=invitation.email) then
  raise exception 'That account does not belong to this address';
 end if;
 select role::text into held from tebogwana.user_roles where user_id=p_user;
 if held in ('learner','parent') then raise exception 'That account already has a school role.'; end if;
 insert into tebogwana.profiles as pr(id,display_name) values(p_user,invitation.display_name)
 on conflict(id) do update set display_name=excluded.display_name,active=true
 where pr.id=p_user;
 -- Someone who is already staff keeps the role they hold.
 if held is null then
  insert into tebogwana.user_roles(user_id,role) values(p_user,invitation.role);
  held=invitation.role::text;
 end if;
 update tebogwana.staff_invitations
 set accepted_at=now(),user_id=p_user,code_hash=null,code_expires_at=null,attempts=0
 where id=invitation.id;
 return held;
end;$$;

-- Someone whose access was removed could never be invited again, because their
-- old acceptance blocked it. An acceptance now blocks only while its role lives.
create or replace function tebogwana.invite_staff(p_email text,p_name text,p_role text) returns uuid language plpgsql security definer set search_path='' as $$
declare mail text; invitation uuid;
begin
 if not tebogwana_private.is_super() then raise exception 'Forbidden' using errcode='42501'; end if;
 if p_role not in ('super_admin','school_admin','educator') then raise exception 'Unsupported role'; end if;
 mail=lower(trim(p_email));
 if mail !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then raise exception 'Enter a valid email address'; end if;
 insert into tebogwana.staff_invitations as si(email,display_name,role)
 values(mail,trim(p_name),p_role::tebogwana.platform_role)
 on conflict(email) do update set display_name=excluded.display_name,role=excluded.role,
  code_hash=null,code_expires_at=null,attempts=0,accepted_at=null,user_id=null
 where si.accepted_at is null
  or not exists(select 1 from tebogwana.user_roles r where r.user_id=si.user_id)
 returning si.id into invitation;
 if invitation is null then raise exception 'That address has already accepted an invitation'; end if;
 return invitation;
end;$$;

-- May this signed-in person open the safety inbox once they verify? Used to
-- show the link to the people who need it and nobody else.
create function tebogwana.is_safety_member() returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from tebogwana.safety_members where user_id=auth.uid());
$$;

-- Service role only, apart from the last, with public bridges in the same shape
-- as the rest of the school API.
revoke all on function tebogwana.issue_school_code(text,text,integer) from public,anon,authenticated;
revoke all on function tebogwana.mark_school_code_sent(text,integer) from public,anon,authenticated;
revoke all on function tebogwana.check_school_code(text,text) from public,anon,authenticated;
revoke all on function tebogwana.accept_staff_invitation(text,uuid) from public,anon,authenticated;
revoke all on function tebogwana.is_safety_member() from public,anon;
grant execute on function tebogwana.issue_school_code(text,text,integer) to service_role;
grant execute on function tebogwana.mark_school_code_sent(text,integer) to service_role;
grant execute on function tebogwana.check_school_code(text,text) to service_role;
grant execute on function tebogwana.accept_staff_invitation(text,uuid) to service_role;
grant execute on function tebogwana.is_safety_member() to authenticated;

create function public.tebogwana_issue_school_code(p_email text,p_hash text,p_minutes integer) returns jsonb
language sql volatile security invoker set search_path='' as $$select tebogwana.issue_school_code($1,$2,$3)$$;
create function public.tebogwana_mark_school_code_sent(p_email text,p_minutes integer) returns void
language sql volatile security invoker set search_path='' as $$select tebogwana.mark_school_code_sent($1,$2)$$;
create function public.tebogwana_check_school_code(p_email text,p_hash text) returns jsonb
language sql volatile security invoker set search_path='' as $$select tebogwana.check_school_code($1,$2)$$;
create function public.tebogwana_accept_staff_invitation(p_email text,p_user uuid) returns text
language sql volatile security invoker set search_path='' as $$select tebogwana.accept_staff_invitation($1,$2)$$;
create function public.tebogwana_is_safety_member() returns boolean
language sql stable security invoker set search_path='' as $$select tebogwana.is_safety_member()$$;
revoke all on function public.tebogwana_issue_school_code(text,text,integer) from public,anon,authenticated;
revoke all on function public.tebogwana_mark_school_code_sent(text,integer) from public,anon,authenticated;
revoke all on function public.tebogwana_check_school_code(text,text) from public,anon,authenticated;
revoke all on function public.tebogwana_accept_staff_invitation(text,uuid) from public,anon,authenticated;
revoke all on function public.tebogwana_is_safety_member() from public,anon;
grant execute on function public.tebogwana_issue_school_code(text,text,integer) to service_role;
grant execute on function public.tebogwana_mark_school_code_sent(text,integer) to service_role;
grant execute on function public.tebogwana_check_school_code(text,text) to service_role;
grant execute on function public.tebogwana_accept_staff_invitation(text,uuid) to service_role;
grant execute on function public.tebogwana_is_safety_member() to authenticated;
notify pgrst,'reload schema';
