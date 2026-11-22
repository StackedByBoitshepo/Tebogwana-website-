import { readFile, readdir, writeFile } from "node:fs/promises";
const target = process.argv[2];
if (!target || !target.startsWith("supabase/shared/"))
  throw new Error("Pass a CLI-created migration under supabase/shared/");
let sql = "";
for (const name of (await readdir("supabase/migrations")).sort()) {
  if (name.includes("community_roles")) continue;
  let part = await readFile(`supabase/migrations/${name}`, "utf8");
  part = part.replace(/^begin;\s*|^commit;\s*/gm, "");
  part = part.replace(
    /create function private\.new_user\(\)[\s\S]*?create trigger on_auth_user_created[^;]*;/,
    "-- Shared Auth trigger belongs to Braintiq and is intentionally untouched.",
  );
  part = part.replace(
    "('super_admin','school_admin','educator');",
    "('super_admin','school_admin','educator','learner','parent');",
  );
  part = part
    .replaceAll("public.", "tebogwana.")
    .replaceAll("private.", "tebogwana_private.");
  part = part.replace(
    /schema (if not exists )?private\b/g,
    "schema $1tebogwana_private",
  );
  part = part.replace(/schema public\b/g, "schema tebogwana");
  for (const bucket of [
    "public-media",
    "restricted-media",
    "teaching-materials",
  ])
    part = part.replaceAll(`'${bucket}'`, `'tebogwana-${bucket}'`);
  part = part.replace(
    /create policy (\w+) on storage\.objects/g,
    "create policy tebogwana_$1 on storage.objects",
  );
  part = part.replaceAll(
    "pg_advisory_xact_lock(88701)",
    "pg_advisory_xact_lock(208742021, 1)",
  );
  part = part.replace(
    "perform tebogwana_private.anonymous_budget_take();\n insert into tebogwana_private.safety_reports",
    "if not tebogwana.reporting_ready() then raise exception 'Online reporting closed'; end if;\n perform tebogwana_private.anonymous_budget_take();\n insert into tebogwana_private.safety_reports",
  );
  sql += `\n-- Source: ${name}\n${part}`;
}
sql = `-- Additive school installation for the existing Braintiq project.
-- No changes to existing public tables, Auth triggers, settings or other buckets.
begin;
create schema tebogwana;
revoke all on schema tebogwana from public;
grant usage on schema tebogwana to anon,authenticated,service_role;
${sql}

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
`;
await writeFile(target, sql);
console.log(`Wrote ${target} (${sql.length} characters)`);
