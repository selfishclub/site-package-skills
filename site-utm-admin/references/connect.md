# Supabase와 Vercel 연결하기

**왜 하는지(`database.md` 2번)를 보여 주고 「예」를 받은 다음에 시작한다.**

한 번에 한 단계만 안내하고, 사람이 「했어요」라고 하면 다음으로 간다. 화면 글자는 조금씩 바뀔 수 있으니 안 보이면 캡처를 받아서 같이 찾는다.

## 1. 저장할 표 만들기
1. supabase.com에서 내 프로젝트를 연다. 없으면 새로 만든다(지역은 Seoul 추천). 무료는 프로젝트가 두 개까지라, 「더 만들 수 없다」고 나오면 쓰던 프로젝트에 표를 더한다. 이때 `visits`, `clicks`, `leads`, `site_texts`라는 표가 이미 있는지 **Table Editor**에서 먼저 보고, 있으면 멈추고 묻는다.
2. 왼쪽 **SQL Editor** → 새 쿼리
3. 사이트 폴더의 `supabase/admin.sql`을 통째로 복사해 붙이고 **Run**
4. 오류 없이 끝나면 된다. **Table Editor**에 `visits`가 보인다(UTM을 안 골라도 표는 생기고 비어 있다). 고른 기능에 따라 `clicks`(버튼), `leads`(신청), `site_texts`(글)도 보인다.

나중에 칸을 더했을 때도 같은 파일을 한 번 더 실행한다. 쌓인 기록은 지워지지 않는다.

파일 내용을 클립보드로 옮겨 줄 수 있다: 맥 `pbcopy < supabase/admin.sql`, 윈도우 PowerShell `Get-Content supabase/admin.sql -Encoding utf8 | Set-Clipboard`

「RLS」라는 말이 나오면: 표를 잠그는 장치다. 이 SQL은 일부러 **아무에게도 열지 않는다.** 내 사이트 서버만 비밀 열쇠로 읽고 쓴다. 경고처럼 보여도 정책을 추가하지 않는다.

## 2. 열쇠 두 개 찾기
**Connect** 창이나 **Settings › API Keys**에서 찾는다.
| 넣을 곳 | 무엇 |
|---|---|
| `SUPABASE_URL` | `https://….supabase.co` 모양의 프로젝트 주소 |
| `SUPABASE_SECRET_KEY` | **Secret key**, `sb_secret_`으로 시작. 없으면 그 화면에서 만든다 |

`sb_publishable_`로 시작하는 공개 열쇠가 아니다. 예전 `service_role` 열쇠(`eyJ…`)도 아직은 되지만 없어질 예정이라 새 열쇠를 쓴다.

Secret key는 데이터베이스 전체를 여는 열쇠다. 채팅, 카톡, 깃허브에 붙이지 않는다. 올렸다면 Supabase에서 바로 새로 만들고 예전 것을 지운다.

## 3. 내 컴퓨터에 넣기
사이트 폴더의 `.env.local`을 편집기로 열어 `=` 뒤에 직접 붙이고 저장한다. 맥 파인더에서 안 보이면 `Command + Shift + .`을 누른다. `ADMIN_PASSWORD`는 12자 이상, 다른 곳에서 쓰지 않는 것으로 정한다.

## 4. Vercel에 넣기
**따로 말이 없으면 CLI로 넣는다.** 사이트 폴더에서 돌린다. `.env.local`에 넣은 세 값을 Production에 그대로 옮기고, 값은 화면에 보여 주지 않는다.
```bash
node "$SKILL/scripts/env-up.mjs" --check   # 세 값이 다 있는지만 보기
node "$SKILL/scripts/env-up.mjs"           # Vercel에 넣기
npx --yes vercel@latest deploy --prod --yes   # 다시 올려야 적용된다
```
연결이나 로그인이 안 됐다고 하면 `deploy.md`를 본다.

사용자가 화면으로 하겠다고 하면: 프로젝트 → **Settings › Environment Variables** → 같은 이름 세 개와 값을 넣고 Production을 켠다. 그다음 다시 배포한다. 저장만 하면 이미 떠 있는 사이트에는 적용되지 않는다.
