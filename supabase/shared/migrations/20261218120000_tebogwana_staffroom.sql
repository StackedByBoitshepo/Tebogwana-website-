-- Staffroom: one shared channel for school staff, posts and replies.
-- Additive, inside the tebogwana schema. Nothing here touches Braintiq, the
-- auth schema, or any public table.
--
-- Not public in any sense: both tables are readable only by an account that
-- holds an active school staff role, which is enforced in the policies rather
-- than in the application.

create table tebogwana.staff_posts(
 id uuid primary key default gen_random_uuid(),
 author_id uuid not null references tebogwana.profiles(id) on delete cascade,
 body text not null check(length(btrim(body)) between 1 and 4000),
 pinned boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index staff_posts_recent on tebogwana.staff_posts(pinned desc, created_at desc);

create table tebogwana.staff_replies(
 id uuid primary key default gen_random_uuid(),
 post_id uuid not null references tebogwana.staff_posts(id) on delete cascade,
 author_id uuid not null references tebogwana.profiles(id) on delete cascade,
 body text not null check(length(btrim(body)) between 1 and 2000),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index staff_replies_thread on tebogwana.staff_replies(post_id, created_at);

create trigger touch_updated before update on tebogwana.staff_posts for each row execute function tebogwana_private.touch();
create trigger touch_updated before update on tebogwana.staff_replies for each row execute function tebogwana_private.touch();

alter table tebogwana.staff_posts enable row level security;
alter table tebogwana.staff_replies enable row level security;
grant select,insert,update,delete on tebogwana.staff_posts to authenticated;
grant select,insert,update,delete on tebogwana.staff_replies to authenticated;

-- Any active staff member reads the room. Learners and parents never can,
-- whatever the application does.
create function tebogwana_private.is_staff() returns boolean language sql stable security definer set search_path='' as $$
 select coalesce(tebogwana.my_role() in ('super_admin','school_admin','educator'),false);
$$;

create policy staffroom_read on tebogwana.staff_posts for select to authenticated
 using(tebogwana_private.is_staff());
create policy staffroom_write on tebogwana.staff_posts for insert to authenticated
 with check(tebogwana_private.is_staff() and author_id=auth.uid());
-- You may edit your own post. An administrator may also pin or remove one.
create policy staffroom_edit on tebogwana.staff_posts for update to authenticated
 using(tebogwana_private.is_staff() and (author_id=auth.uid() or tebogwana_private.is_admin()))
 with check(tebogwana_private.is_staff() and (author_id=auth.uid() or tebogwana_private.is_admin()));
create policy staffroom_remove on tebogwana.staff_posts for delete to authenticated
 using(tebogwana_private.is_staff() and (author_id=auth.uid() or tebogwana_private.is_admin()));

create policy staffroom_reply_read on tebogwana.staff_replies for select to authenticated
 using(tebogwana_private.is_staff());
create policy staffroom_reply_write on tebogwana.staff_replies for insert to authenticated
 with check(tebogwana_private.is_staff() and author_id=auth.uid());
create policy staffroom_reply_edit on tebogwana.staff_replies for update to authenticated
 using(tebogwana_private.is_staff() and author_id=auth.uid())
 with check(tebogwana_private.is_staff() and author_id=auth.uid());
create policy staffroom_reply_remove on tebogwana.staff_replies for delete to authenticated
 using(tebogwana_private.is_staff() and (author_id=auth.uid() or tebogwana_private.is_admin()));

-- Public API bridges, same generator the installation migration used.
do $bridges$
declare r record; role_name text; privilege_name text;
begin
 for r in select c.oid,c.relname from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='tebogwana' and c.relkind='r' and c.relname in ('staff_posts','staff_replies') loop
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
notify pgrst,'reload schema';
