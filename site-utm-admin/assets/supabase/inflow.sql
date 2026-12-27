-- 내 사이트 어드민. 먼저 메인인 유입: 방문 기록 표 하나와 합계를 내는 함수 하나
-- Supabase > SQL Editor에 통째로 붙여 넣고 Run. 여러 번 돌려도 기록은 지워지지 않아요.

create table if not exists public.visits (
  id bigint generated always as identity primary key,
  visited_at timestamptz not null default now(),
  path text not null,              -- 처음 연 페이지
  kind text not null,              -- link / ai / search / social / referral / direct
  source text not null,            -- instagram, chatgpt, google ...
  medium text not null default '',
  campaign text not null default '',
  content text not null default '',
  ref_host text not null default '' -- 들어오기 전 사이트 이름(주소 전체는 저장하지 않음)
);
create index if not exists visits_visited_at_idx on public.visits (visited_at desc);

-- 브라우저에서는 읽지도 쓰지도 못하게 잠그고, 내 사이트 서버만 쓰게 해요
alter table public.visits enable row level security;
revoke all on public.visits from anon, authenticated;
grant select, insert on public.visits to service_role;

create or replace function public.visit_summary(p_days int default 30)
returns json language sql stable security invoker set search_path = '' as $$
  with v as (
    select * from public.visits
    where p_days <= 0 or visited_at > now() - make_interval(days => p_days)
  )
  select json_build_object(
    'total', (select count(*) from v),
    'kinds', coalesce((select json_agg(t) from (
      select kind, count(*)::int as visits from v group by kind order by 2 desc, 1) t), '[]'::json),
    'sources', coalesce((select json_agg(t) from (
      select kind, source, medium, count(*)::int as visits, max(visited_at) as last
      from v group by kind, source, medium order by 4 desc, 2, 3 limit 50) t), '[]'::json),
    'campaigns', coalesce((select json_agg(t) from (
      select campaign, source, medium, content, count(*)::int as visits
      from v where campaign <> '' group by 1, 2, 3, 4 order by 5 desc, 1 limit 50) t), '[]'::json),
    'ai_pages', coalesce((select json_agg(t) from (
      select path, source, count(*)::int as visits
      from v where kind = 'ai' group by 1, 2 order by 3 desc, 1 limit 20) t), '[]'::json),
    'recent', coalesce((select json_agg(t) from (
      select visited_at, path, kind, source, medium, campaign
      from v order by visited_at desc, id desc limit 20) t), '[]'::json)
  );
$$;
revoke execute on function public.visit_summary(int) from public, anon, authenticated;
grant execute on function public.visit_summary(int) to service_role;

notify pgrst, 'reload schema';
