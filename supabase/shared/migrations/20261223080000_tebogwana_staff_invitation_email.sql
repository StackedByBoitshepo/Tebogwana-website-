-- An invitation is its own email now, without a code. The page it opens asks
-- for the address and then sends a fresh code, so a code in the invitation
-- could never be used: asking for the new one cancelled it.
--
-- Additive, service role only, and confined to the school schemas. It shares
-- the ten a day limit with the codes, but leaves the 45 second pause between
-- codes alone, so somebody who opens the invitation at once gets their code.
create function tebogwana.issue_staff_invitation(p_email text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare mail text; invitation tebogwana.staff_invitations; current tebogwana_private.sign_in_codes;
begin
 mail=lower(trim(p_email));
 select * into invitation from tebogwana.staff_invitations
 where email=mail and accepted_at is null for update;
 if invitation.id is null then return null; end if;
 if invitation.sent_at > now()-interval '45 seconds' then
  return jsonb_build_object('status','wait');
 end if;
 select * into current from tebogwana_private.sign_in_codes where email=mail for update;
 if current.email is not null and current.window_started_at > now()-interval '24 hours'
  and current.issued_in_window >= 10 then
  return jsonb_build_object('status','limit');
 end if;
 insert into tebogwana_private.sign_in_codes as c(email,last_issued_at)
 values(mail,now()-interval '1 minute')
 on conflict(email) do update set
  issued_in_window=case when c.window_started_at > now()-interval '24 hours' then c.issued_in_window+1 else 1 end,
  window_started_at=case when c.window_started_at > now()-interval '24 hours' then c.window_started_at else now() end;
 return jsonb_build_object('status','issued','display_name',invitation.display_name,'role',invitation.role::text);
end;$$;
revoke all on function tebogwana.issue_staff_invitation(text) from public,anon,authenticated;
grant execute on function tebogwana.issue_staff_invitation(text) to service_role;
create function public.tebogwana_issue_staff_invitation(p_email text) returns jsonb
language sql volatile security invoker set search_path='' as $$select tebogwana.issue_staff_invitation($1)$$;
revoke all on function public.tebogwana_issue_staff_invitation(text) from public,anon,authenticated;
grant execute on function public.tebogwana_issue_staff_invitation(text) to service_role;
notify pgrst,'reload schema';
