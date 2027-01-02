import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { isLoggedIn, isPasswordReady, MIN_LENGTH } from "../../lib/inflow/auth";
import { KIND_LABEL, type Kind } from "../../lib/inflow/classify";
import { getSummary, type Summary } from "../../lib/inflow/db";
import { UTM } from "../../lib/inflow/utm";
import { logOutAction } from "./actions";
import { BLOCKS } from "./blocks";
import LinkMaker from "./LinkMaker";
import LoginForm from "./LoginForm";
import Table, { name, spot, time } from "./Table";
import s from "./admin.module.css";

export const metadata: Metadata = { title: "내 사이트 어드민", robots: { index: false, follow: false } };

const PERIODS = [["7", "7일"], ["30", "30일"], ["0", "전체"]] as const;
const KINDS: Kind[] = ["link", "ai", "search", "social", "referral", "direct"];
// 앞에서 한 일이 어느 숫자로 나타나는지
const ROADS: { kind: Kind; title: string; did: string }[] = [
  { kind: "search", title: "검색에서 찾아왔어요 (SEO)", did: "검색 제목과 설명을 정하고, 구글과 네이버에 색인 등록" },
  { kind: "ai", title: "AI가 알려 줘서 왔어요 (AEO · GEO)", did: "손님 질문을 글 제목으로, 바로 답하는 첫 문장, 직접 해 본 이야기" },
  { kind: "link", title: "내가 올린 링크로 왔어요 (UTM)", did: "알릴 곳마다 이름표가 다른 링크" },
];
const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

type Props = { searchParams: Promise<{ days?: string | string[] }> };

// 새 Next.js는 cacheComponents가 켜져 있어서, 열 때마다 새로 읽는 화면은 Suspense 안에 둔다. 꺼진 사이트에서도 똑같이 돈다
export default function AdminPage(props: Props) {
  return <Suspense fallback={<main className={s.page}><p>불러오는 중이에요…</p></main>}><Admin {...props} /></Suspense>;
}

async function Admin({ searchParams }: Props) {
  await connection(); // 미리 만들어 두지 않고 열 때마다 새로 읽는다
  if (!isPasswordReady()) {
    return (
      <main className={s.page}>
        <h1>내 사이트 어드민</h1>
        <p>환경변수 <code>ADMIN_PASSWORD</code>에 {MIN_LENGTH}자 이상 비밀번호를 넣고 다시 배포하면 열려요.</p>
      </main>
    );
  }
  if (!(await isLoggedIn())) return <main className={s.page}><h1>내 사이트 어드민</h1><LoginForm /></main>;

  const asked = (await searchParams).days;
  const days = PERIODS.some(([d]) => d === asked) ? String(asked) : "30";
  let data: Summary | null = null;
  if (UTM) {
    try { data = await getSummary(Number(days)); }
    catch (error) { console.error("[유입 어드민]", error instanceof Error ? error.message : error); }
  }

  return (
    <main className={s.page}>
      <header className={s.head}>
        <div><h1>내 사이트 어드민</h1><p>{UTM ? "손님이 어디서 왔는지 보고, 다음에 할 일을 정해요." : "내 사이트를 여기서 살펴봐요."}</p></div>
        <form action={logOutAction}><button>나가기</button></form>
      </header>

      <nav className={s.tabs} aria-label="기간">
        {PERIODS.map(([d, label]) => <Link key={d} href={`/admin?days=${d}`} aria-current={d === days ? "page" : undefined}>{label}</Link>)}
      </nav>
      {BLOCKS.length > 0 && (
        <nav className={s.jump} aria-label="바로 가기">
          {UTM && <a href="#inflow">유입 · UTM</a>}
          {BLOCKS.map((b) => <a key={b.id} href={`#${b.id}`}>{b.title}</a>)}
        </nav>
      )}

      {UTM && (!data ? (
        <p className={s.error} role="alert">기록을 불러오지 못했어요. Supabase 주소와 열쇠, SQL을 실행했는지 확인해 주세요.</p>
      ) : (
        <>
          <section id="inflow" className={s.cards} aria-label="한눈에 보기">
            <div className={s.total}><b>{data.total}</b><span>전체 방문</span></div>
            {KINDS.map((k) => (
              <div key={k} className={k === "ai" ? s.ai : undefined}>
                <b>{data.kinds.find((x) => x.kind === k)?.visits ?? 0}</b><span>{KIND_LABEL[k]}</span>
              </div>
            ))}
          </section>

          <section>
            <h2>앞에서 한 일이 숫자로 보여요</h2>
            <div className={s.roads}>
              {ROADS.map((r) => (
                <div key={r.kind}><b>{data.kinds.find((x) => x.kind === r.kind)?.visits ?? 0}</b><h3>{r.title}</h3><p>{r.did}</p></div>
              ))}
            </div>
            <p className={s.note}>검색과 AI는 0에서 시작하는 게 보통이에요. 색인되기까지 며칠에서 몇 주가 걸려요.</p>
          </section>

          <section>
            <h2>어디서 왔나요</h2>
            <Table empty="아직 방문이 없어요. 아래에서 링크를 만들어 휴대폰으로 눌러 보세요."
              head={["구분", "온 곳", "자리", "방문", "마지막"]}
              rows={data.sources.map((r) => [KIND_LABEL[r.kind], name(r.source), spot(r.source, r.medium), r.visits, time(r.last)])} />
          </section>

          <section>
            <h2>AI에서 왔나요</h2>
            <p className={s.note}>ChatGPT가 붙이는 이름표나 들어오기 전 사이트로 알아봐요. 구글 AI 개요와 네이버 AI 브리핑은 검색으로 세어지고, 흔적을 남기지 않은 방문은 「직접 · 알 수 없음」에 들어가요.</p>
            <Table empty="아직 AI에서 온 방문이 없어요." head={["AI", "처음 연 페이지", "방문"]}
              rows={data.ai_pages.map((r) => [name(r.source), r.path, r.visits])} />
          </section>

          <section>
            <h2>무슨 일로 알린 링크였나요</h2>
            <Table empty="캠페인 이름이 붙은 방문이 아직 없어요." head={["캠페인", "온 곳", "자리", "구분 이름", "방문"]}
              rows={data.campaigns.map((r) => [r.campaign, name(r.source), spot(r.source, r.medium), r.content || "–", r.visits])} />
          </section>
        </>
      ))}

      {UTM && (
        <section>
          <h2>UTM 링크 만들기</h2>
          <LinkMaker siteUrl={siteUrl} />
        </section>
      )}

      {BLOCKS.map(({ id, title, Panel }) => (
        <section key={id} id={id} className={s.block}><h2>{title}</h2><Panel days={Number(days)} /></section>
      ))}

      {data && (
        <section>
          <h2>최근 방문 20개</h2>
          <Table empty="아직 방문이 없어요." head={["언제", "구분", "온 곳", "처음 연 페이지", "캠페인"]}
            rows={data.recent.map((r) => [time(r.visited_at), KIND_LABEL[r.kind], name(r.source), r.path, r.campaign || "–"])} />
        </section>
      )}
    </main>
  );
}
