begin;
create table public.educator_email_accounts (
 id uuid primary key default gen_random_uuid(),
 title text not null unique check(length(title)<=254 and position('@' in title)>1),
 educator_id uuid references public.educators(id) on delete set null,
 provider text not null check(provider in ('Microsoft 365 Education','Google Workspace for Education')),
 provisioning_status text not null default 'planned' check(provisioning_status in ('planned','active','suspended','deactivated')),
 notes text not null default '' check(length(notes)<=3000),
 created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
alter table public.educator_email_accounts enable row level security;
revoke all on public.educator_email_accounts from anon,authenticated;
grant select,insert,update,delete on public.educator_email_accounts to authenticated,service_role;
create policy admin_manage on public.educator_email_accounts for all to authenticated using(private.is_admin()) with check(private.is_admin());
create trigger touch_updated before update on public.educator_email_accounts for each row execute function private.touch();
create trigger audit_change after insert or update or delete on public.educator_email_accounts for each row execute function private.audit();
create index educator_email_educator_idx on public.educator_email_accounts(educator_id);
create index educator_email_created_idx on public.educator_email_accounts(created_at desc);
commit;
