-- Small corrections found by using the portal as each kind of person.
-- School schemas only.

-- Staff could read only their own profile, so every message in the Staffroom
-- came from "A staff member". This gives staff the names behind the messages
-- they can already read, and nothing else about anyone.
create function tebogwana.staff_names(p_ids uuid[]) returns jsonb
language sql stable security definer set search_path='' as $$
 select case when tebogwana_private.is_staff() then
  coalesce((select jsonb_object_agg(p.id,p.display_name) from tebogwana.profiles p
   where p.id=any(p_ids) and (
    exists(select 1 from tebogwana.staff_posts s where s.author_id=p.id)
    or exists(select 1 from tebogwana.staff_replies r where r.author_id=p.id))),'{}'::jsonb)
 else '{}'::jsonb end;
$$;

-- People can correct their own name. Role, grade and access stay out of reach.
create function tebogwana.set_my_name(p_name text) returns void
language plpgsql security definer set search_path='' as $$
declare cleaned text=btrim(regexp_replace(coalesce(p_name,''),'\s+',' ','g'));
begin
 if tebogwana.my_role() is null then raise exception 'Forbidden' using errcode='42501'; end if;
 if length(cleaned) not between 2 and 120 then raise exception 'Enter a name between 2 and 120 letters'; end if;
 update tebogwana.profiles set display_name=cleaned where id=auth.uid();
end;$$;

-- Someone who asked for access can see that the request is still waiting.
create function tebogwana.my_access_request() returns text
language sql stable security definer set search_path='' as $$
 select status::text from tebogwana.registration_requests where user_id=auth.uid() order by created_at desc limit 1;
$$;

-- The site lets only administrators pin, but the database let any author pin
-- their own message, and let an administrator rewrite somebody else's words.
-- Pinning is now the only change possible, by an administrator.
drop policy staffroom_edit on tebogwana.staff_posts;
create policy staffroom_pin on tebogwana.staff_posts for update to authenticated
 using(tebogwana_private.is_admin()) with check(tebogwana_private.is_admin());
drop policy staffroom_reply_edit on tebogwana.staff_replies;
revoke update on tebogwana.staff_posts,tebogwana.staff_replies from authenticated;
revoke update on public.tebogwana_staff_posts,public.tebogwana_staff_replies from authenticated;
grant update(pinned) on tebogwana.staff_posts to authenticated;
grant update(pinned) on public.tebogwana_staff_posts to authenticated;

-- A removed message leaves a trace of who removed it, never what it said.
create trigger audit_removal after delete on tebogwana.staff_posts for each row execute function tebogwana_private.audit();
create trigger audit_removal after delete on tebogwana.staff_replies for each row execute function tebogwana_private.audit();

revoke all on function tebogwana_private.is_staff() from public,anon;
grant execute on function tebogwana_private.is_staff() to authenticated;

revoke all on function tebogwana.staff_names(uuid[]),tebogwana.set_my_name(text),tebogwana.my_access_request() from public,anon;
grant execute on function tebogwana.staff_names(uuid[]),tebogwana.set_my_name(text),tebogwana.my_access_request() to authenticated;
create function public.tebogwana_staff_names(p_ids uuid[]) returns jsonb
language sql stable security invoker set search_path='' as $$select tebogwana.staff_names($1)$$;
create function public.tebogwana_set_my_name(p_name text) returns void
language sql volatile security invoker set search_path='' as $$select tebogwana.set_my_name($1)$$;
create function public.tebogwana_my_access_request() returns text
language sql stable security invoker set search_path='' as $$select tebogwana.my_access_request()$$;
revoke all on function public.tebogwana_staff_names(uuid[]),public.tebogwana_set_my_name(text),public.tebogwana_my_access_request() from public,anon;
grant execute on function public.tebogwana_staff_names(uuid[]),public.tebogwana_set_my_name(text),public.tebogwana_my_access_request() to authenticated;
notify pgrst,'reload schema';
