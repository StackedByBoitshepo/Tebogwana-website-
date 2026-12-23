-- The sign-in page tells people whose address is not on the invite list, and
-- who to contact. Left open, that would let anybody test addresses until they
-- knew who works here. So the plain answer is limited: ten an hour from one
-- place, and forty an hour altogether, because a place can be faked. Past
-- that the page says the same thing for every address.
--
-- Additive, service role only, and confined to the school schemas. The place
-- arrives as a keyed hash, never as a network address.
create function tebogwana.may_say_unlisted(p_source text) returns boolean
language plpgsql security definer set search_path='' as $$
declare n integer;
begin
 if p_source is null or p_source !~ '^[a-f0-9]{64}$' then raise exception 'Invalid source'; end if;
 delete from tebogwana_private.rate_limits
 where key like 'unlisted:%' and window_start<now()-interval '1 hour';
 insert into tebogwana_private.rate_limits as r(key,hits) values('unlisted:'||p_source,1)
 on conflict(key) do update set hits=r.hits+1 returning hits into n;
 -- One busy place must not use up everybody else's share.
 if n>10 then return false; end if;
 insert into tebogwana_private.rate_limits as r(key,hits) values('unlisted:everyone',1)
 on conflict(key) do update set hits=r.hits+1 returning hits into n;
 return n<=40;
end;$$;
revoke all on function tebogwana.may_say_unlisted(text) from public,anon,authenticated;
grant execute on function tebogwana.may_say_unlisted(text) to service_role;
create function public.tebogwana_may_say_unlisted(p_source text) returns boolean
language sql volatile security invoker set search_path='' as $$select tebogwana.may_say_unlisted($1)$$;
revoke all on function public.tebogwana_may_say_unlisted(text) from public,anon,authenticated;
grant execute on function public.tebogwana_may_say_unlisted(text) to service_role;
notify pgrst,'reload schema';
