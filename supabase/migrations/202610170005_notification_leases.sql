begin;
alter table public.notification_outbox add column claim_token uuid, add column claimed_until timestamptz;
create function public.claim_notifications(p_limit integer default 20)
returns table(id uuid,enquiry_id uuid,attempts integer,claim_token uuid)
language plpgsql security definer set search_path='' as $$
begin
 if p_limit is null or p_limit<1 or p_limit>20 then raise exception 'Invalid batch size' using errcode='22023'; end if;
 return query
 with due as (
  select n.id from public.notification_outbox n where n.delivered_at is null and n.next_attempt_at<=now() and (n.claimed_until is null or n.claimed_until<=now())
  order by n.created_at,n.id for update skip locked limit p_limit
 ) update public.notification_outbox n set claim_token=gen_random_uuid(),claimed_until=now()+interval '10 minutes',attempts=n.attempts+1
 from due where n.id=due.id returning n.id,n.enquiry_id,n.attempts,n.claim_token;
end; $$;
create function public.finish_notification(p_id uuid,p_claim_token uuid,p_delivered boolean)
returns boolean language plpgsql security definer set search_path='' as $$
declare affected integer;
begin
 update public.notification_outbox n set
  delivered_at=case when p_delivered then now() else null end,
  last_error=case when p_delivered then null else 'Provider delivery failed' end,
  next_attempt_at=case when p_delivered then n.next_attempt_at else now()+make_interval(secs=>least(3600,60*power(2,least(n.attempts-1,6)))::integer) end,
  claim_token=null,claimed_until=null
 where n.id=p_id and n.claim_token=p_claim_token and n.delivered_at is null;
 get diagnostics affected=row_count;return affected=1;
end; $$;
revoke all on function public.claim_notifications(integer),public.finish_notification(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function public.claim_notifications(integer),public.finish_notification(uuid,uuid,boolean) to service_role;
commit;
