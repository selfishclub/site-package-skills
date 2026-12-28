# 만들 때 지킬 것

## 적힌 그대로 넣을 것
`prd.md`의 검색 제목, 검색 설명, 첫 화면 큰 제목, 글 제목(H2), 제목 아래 첫 문장은 **한 글자도 바꾸지 않는다.** 하나하나 이유가 있어서 정한 문구다. 화면에 비해 길면 글자 크기와 줄바꿈으로 푼다. 다르게 쓰고 싶으면 `prd.md`를 먼저 고치고 이유도 같이 고친다. 비교표와 「어디서 왔나」, 출처 번호(S1)는 설명이니 화면에 넣지 않는다. 「실제로 있나」가 준비 중이면 가격과 날짜 옆에 「예정」을 붙이고, 살 수 있는 것처럼 보이는 버튼을 만들지 않는다.

## 넣지 않을 것
장바구니, 결제, 주문 관리, 회원 가입은 만들지 않는다. `prd.md`나 재료에 가격표와 상품 목록이 있어도 **소개 페이지**로 만든다. 사는 버튼은 「할 일 하나」에 적힌 바깥 주소로 보낸다. 결제는 site-payment 스킬의 일이다.

## 기본 선택
- **Next.js(App Router, TypeScript) + Vercel.** 처음 받은 HTML에 글자가 들어 있고, 나중에 어드민을 같은 사이트에 붙일 수 있다.
- **`package.json`이 없으면 `scripts/start-site.mjs`로 이 폴더에 바로 만든다.** `sources.md`와 `prd.md`가 있는 폴더에서는 `create-next-app`이 「파일이 겹친다」며 멈춘다. 재료를 옮기거나 지우지 않는다. 폴더 이름이 한글이어도 된다. 이미 코드가 있으면 그 방식을 읽고 이어서 만든다.
- `start-site.mjs`가 `AGENTS.md`에 「이 사이트에서 쓰는 스킬」을 적어 둔다. 지우지 않는다. 새 채팅에서도 어드민과 색인 등록을 맞는 스킬로 잇게 해 준다. 사이트 코드가 이미 있던 폴더라 이 스크립트를 안 돌렸으면 같은 내용을 `AGENTS.md`에 더한다.
- 뼈대에 들어 있는 `AGENTS.md`가 `node_modules/next/dist/docs/`를 보라고 하면 쓰려는 기능의 문서만 짧게 본다. 없으면 그냥 만들고 빌드로 확인한다.
- 꾸미는 도구는 이미 쓰는 것을 따르고, 없으면 일반 CSS나 Tailwind 중 하나만 쓴다.
- 본문은 서버에서 그린다. `"use client"`는 누르면 움직이는 작은 조각에만 쓴다.
- 자주 바뀌는 글(가격, 시간, 소개, FAQ)은 `content/site.ts` 한곳에 모은다. 화면, 검색 설정, 구조화 데이터가 모두 여기서 가져가면 서로 다른 말을 하지 않는다.

## 주소
주소를 코드에 박지 않는다. 배포 전에는 주소를 모르기 때문이다.
```ts
export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");
```
`VERCEL_PROJECT_PRODUCTION_URL`은 Vercel이 자동으로 넣는 진짜 주소다. 서버에서만 읽는다. 내 컴퓨터에서는 sitemap과 대표 주소가 localhost로 나오는 것이 정상이다. **배포한 뒤** 공개 주소로 바뀌었는지 본다.

## 검색 설정
| 파일 | 넣을 것 |
|---|---|
| `app/layout.tsx` | `<html lang="ko">`, `metadataBase`, title, description, openGraph |
| 페이지마다 | `alternates.canonical`, 페이지가 둘 이상이면 제목과 설명도 따로 |
| `app/robots.ts` | 전체 허용, sitemap 주소. `/admin`과 `/api`만 막기 |
| `app/sitemap.ts` | 실제로 있는 공개 페이지만 |
| `app/not-found.tsx` | 홈으로 가는 링크 |
| `app/opengraph-image.tsx` | 1200×630. 따로 글꼴을 넣지 않으면 한글이 기본 고딕으로, 굵기 없이 나온다. 그대로 두고 크기와 색으로 강조하거나, 사이트 글꼴 파일을 `fonts`에 넣는다. 그림을 직접 본다 |
| `app/icon.svg` | 브라우저 탭 그림 |
| 홈 | 구조화 데이터. `JSON.stringify(data).replace(/</g, "\\u003c")`로 넣기 |

## 보기
- 휴대폰 폭(375px)에서 먼저 본다. 글자가 잘리거나 옆으로 밀리지 않아야 한다.
- PRD 8번의 색과 분위기를 따른다. 보라색 그라데이션, 뜻 없는 이모지 카드 세 개처럼 흔한 AI 모양을 피한다.
- 글과 배경의 대비를 충분히 두고, 버튼은 손가락으로 누르기 쉽게 한다.
- 그림은 `design.md` 3번대로 넣는다. 내 사진이 먼저이고, 모자란 자리는 생성형 AI 이미지 모델로 만든다(코덱스는 직접, 클로드 코드는 SVG). 남의 사진이나 로고를 가져오지 않는다.
- 참고 사이트를 받았으면 `design.md` 1번에서 적은 여섯 가지를 따른다.

## 보여 주기 전 확인
1. `npm run build`가 끝까지 된다.
2. 실행한 주소를 `curl`로 받아 HTML의 title, description, H1, H2, 손님 질문 3개의 답이 `prd.md`와 같은지 본다.
3. `/robots.txt`, `/sitemap.xml`, 없는 주소(404)를 연다.
4. PRD에 없는 숫자, 후기, 이력이 화면에 없는지 본다(마지막으로 고친 날짜는 괜찮다). `소스/`, `sources.md`, `info-map.html`이 `public/`이나 깃허브에 들어가지 않는지도 본다(`git status`).
5. ✎가 화면에 그대로 나오지 않는지 본다. 모르는 칸은 화면에서 빼고 사용자에게 알린다.
6. 보여 줄 때 화면만 자랑하지 말고 **PRD에서 달라진 것 세 가지가 어디에 들어갔는지** 짚어 준다: 브라우저 탭의 검색 제목, 질문으로 된 글 제목, 바로 답하는 첫 문장. `reflect.md`의 「모아서 보여 주기」 표를 SEO와 GEO 둘 다 채워서 보여 준다.

## 코덱스에서 막힐 때
설치나 서버 띄우기가 `EPERM`, `ENOTFOUND`로 멈추면 코덱스가 인터넷과 로컬 연결을 막아 둔 것이다. 코드 오류가 아니다. 같은 명령을 **승인을 받아 다시** 실행한다. 승인 창이 뜨지 않으면 입력창 아래 권한에서 바꿔 달라고 사용자에게 부탁한다.

## 공개하기
사이트를 보여 준 뒤 **공개해도 된다는 말을 받았을 때만** 한다. 그 뒤로는 로그인만 사람에게 부탁하고 이어서 한다.
1. `git status`로 `소스/`, `sources.md`, `.env`가 목록에 없는지 본다. 있으면 `.gitignore`부터 고친다.
2. 커밋하고(저장소가 아니면 `git init`부터) 깃허브 **비공개** 저장소에 올린다. `gh auth status`가 되면 `gh repo create 이름 --private --source . --push`, 안 되면 로그인을 부탁한다.
3. Vercel에 연결한다. 둘 중 되는 쪽으로 한다.
   - `npx vercel whoami`가 되면 `npx vercel --prod`. 안 되면 `npx vercel login`을 띄우고 사람이 브라우저에서 로그인한다.
   - 화면으로 하겠다고 하면 vercel.com의 Add New › Project에서 방금 만든 저장소를 고르고 Deploy를 누르게 안내한다.
4. 받은 주소가 미리보기 주소가 아니라 `이름.vercel.app`인지 본다. `curl`로 열어 검색 제목과 첫 문장, `/sitemap.xml`의 주소가 공개 주소로 나오는지 확인한다. 로그인 화면이 나오면 Vercel의 Deployment Protection을 사람이 확인한다.
5. 휴대폰에서 열어 달라고 하고, `prd.md`의 주소를 고치고 `- 공개 확인: https://…`를 적는다. SKILL.md 6단계로 이어 간다.
