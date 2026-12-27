-- 어드민에서 고치는 글
create table if not exists public.site_texts (
  key text primary key,
  value text not null default '',
  updated_at timestamptz not null default now()
);
alter table public.site_texts enable row level security;
revoke all on public.site_texts from anon, authenticated;
grant select, insert, update on public.site_texts to service_role;
