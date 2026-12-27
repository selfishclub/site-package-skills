-- 문의와 신청: 이름과 연락처가 들어가요. 브라우저에서는 읽을 수 없고 내 사이트 서버만 읽어요.
create table if not exists public.leads (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text not null,
  contact text not null,
  message text not null default '',
  status text not null default 'new' check (status in ('new', 'contacted', 'done')),
  agreed_at timestamptz not null default now(), -- 개인정보 수집에 동의한 때
  kind text not null,
  source text not null,
  medium text not null default '',
  campaign text not null default ''
);
create index if not exists leads_created_at_idx on public.leads (created_at desc);
alter table public.leads enable row level security;
revoke all on public.leads from anon, authenticated;
grant select, insert, update, delete on public.leads to service_role;

-- 1분에 10개까지만 받아요. 넘으면 저장하지 않고 false를 돌려줘요
create or replace function public.add_lead(
  p_name text, p_contact text, p_message text, p_kind text, p_source text, p_medium text, p_campaign text
) returns boolean language plpgsql security invoker set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('add_lead'));
  if (select count(*) from public.leads where created_at > now() - interval '1 minute') >= 10 then return false; end if;
  insert into public.leads (name, contact, message, kind, source, medium, campaign)
  values (p_name, p_contact, p_message, p_kind, p_source, p_medium, p_campaign);
  return true;
end;
$$;
revoke execute on function public.add_lead(text, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.add_lead(text, text, text, text, text, text, text) to service_role;
