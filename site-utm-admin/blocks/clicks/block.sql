-- 버튼 누름: 어느 버튼을, 어디서 온 손님이 눌렀는지. 이름이나 연락처는 없어요.
create table if not exists public.clicks (
  id bigint generated always as identity primary key,
  clicked_at timestamptz not null default now(),
  label text not null,
  path text not null,
  kind text not null,
  source text not null,
  medium text not null default '',
  campaign text not null default ''
);
create index if not exists clicks_clicked_at_idx on public.clicks (clicked_at desc);
alter table public.clicks enable row level security;
revoke all on public.clicks from anon, authenticated;
grant select, insert on public.clicks to service_role;

create or replace function public.click_summary(p_days int default 30)
returns json language sql stable security invoker set search_path = '' as $$
  with c as (
    select * from public.clicks where p_days <= 0 or clicked_at > now() - make_interval(days => p_days)
  ), v as (
    select kind, source, medium, count(*)::int as visits from public.visits
    where p_days <= 0 or visited_at > now() - make_interval(days => p_days) group by 1, 2, 3
  ), cs as (select kind, source, medium, count(*)::int as clicks from c group by 1, 2, 3)
  select json_build_object(
    'buttons', coalesce((select json_agg(t) from (
      select label, count(*)::int as clicks, max(clicked_at) as last from c group by 1 order by 2 desc, 1 limit 20) t), '[]'::json),
    'sources', coalesce((select json_agg(t) from (
      select coalesce(v.kind, cs.kind) as kind, coalesce(v.source, cs.source) as source, coalesce(v.medium, cs.medium) as medium,
        coalesce(v.visits, 0) as visits, coalesce(cs.clicks, 0) as clicks
      from v full join cs on v.kind = cs.kind and v.source = cs.source and v.medium = cs.medium
      order by 5 desc, 4 desc limit 30) t), '[]'::json)
  );
$$;
revoke execute on function public.click_summary(int) from public, anon, authenticated;
grant execute on function public.click_summary(int) to service_role;
