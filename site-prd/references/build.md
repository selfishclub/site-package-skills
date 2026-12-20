# 만들 때 지킬 것

## 기본 선택
- **Next.js(App Router, TypeScript) + Vercel.** 처음 받은 HTML에 글자가 들어 있고, 나중에 유입 어드민을 같은 사이트에 붙일 수 있다.
- 빈 폴더면 이 폴더에 바로 만든다. 폴더 이름이 한글이면 패키지 이름만 영어로 정한다. 이미 코드가 있으면 그 방식을 읽고 이어서 만든다.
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
- 사진이 없으면 색과 글자로 만든다. 남의 사진이나 로고를 가져오지 않는다.

## 보여 주기 전 확인
1. `npm run build`가 끝까지 된다.
2. 실행한 주소를 `curl`로 받아 HTML에 H1과 손님 질문 3개의 답이 있는지 본다.
3. `/robots.txt`, `/sitemap.xml`, 없는 주소(404)를 연다.
4. PRD에 없는 숫자, 후기, 이력이 화면에 없는지 본다.
5. ✎가 화면에 그대로 나오지 않는지 본다. 모르는 칸은 화면에서 빼고 사용자에게 알린다.

배포와 깃허브에 올리는 일은 사용자가 말하면 돕는다. `.env` 파일은 올리지 않는다.
