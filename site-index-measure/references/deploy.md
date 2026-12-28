# 인터넷에 올리기 (Vercel CLI)

**따로 말이 없으면 늘 이 방법으로 올린다.** 어떤 방법으로 할지 묻지 않는다. 사용자가 「깃허브랑 연동해 줘」 「Vercel 화면에서 할래」처럼 직접 고를 때만 맨 아래 「다른 방법」을 쓴다.

CLI는 글자로 시키는 도구다. 사용자에게는 이렇게 말한다: 「제가 명령으로 바로 올릴게요. 처음 한 번만 브라우저에서 Vercel 로그인을 해 주세요.」

| 누가 | 하는 일 |
|---|---|
| AI | 숨길 파일 정하기, 올리기, 주소 확인하기 |
| 사람 | 처음 한 번 로그인, 「올려도 돼요」라고 답하기 |

**올리기 직전에 한 번 묻는다**: 무엇이 바뀌는지 한 줄로 말하고 「올릴까요?」. 같은 답에서 이미 「올려 줘」 「공개해 줘」를 받았으면 다시 묻지 않는다.

## 1. 숨길 파일 정하기
**CLI는 `.gitignore`를 보지 않는다.** `.vercelignore`가 없으면 모아 둔 자료와 `.env`까지 Vercel로 올라간다. 사이트 폴더에 `.vercelignore`가 있는지 보고, 없으면 만들고 있으면 빠진 줄만 더한다.
```
소스
sources.md
prd.md
info-map.html
prd-compare.html
seo-check
admin-plan.md
utm-links.md
.env*
```
사이트 코드가 이 가운데 하나를 읽고 있으면 그 줄은 뺀다. 그 밖에 나만 보는 파일이 있으면 더한다.

## 2. 로그인 확인
```bash
npx --yes vercel@latest whoami
```
이름이 나오면 3으로 간다. 안 나오면 `npx --yes vercel@latest login`을 띄우고, 나온 주소를 사용자가 브라우저에서 열어 직접 로그인한다. 비밀번호나 확인 번호를 채팅으로 받지 않는다.

## 3. 올리기
먼저 `npm run build`가 끝까지 되는지 본다.

**이미 연결된 폴더** (`.vercel/project.json`이 있다)
```bash
npx --yes vercel@latest deploy --prod --yes
```

**전에 올린 적이 있는데 `.vercel`이 없다**: 새로 만들지 말고 그 프로젝트에 연결한 뒤 위 명령을 쓴다.
```bash
npx --yes vercel@latest link --yes --project 원래이름
```

**처음 올린다**: 이름은 `prd.md`의 사이트 주소에서 `.vercel.app` 앞부분이다. 영어 소문자, 숫자, `-`만 쓴다.
```bash
npx --yes vercel@latest project ls                       # 같은 이름이 이미 있으면 다른 이름으로
npx --yes vercel@latest deploy --prod --yes --project 이름 --create-if-missing
npx --yes vercel@latest link --yes --project 이름          # 다음부터 이 폴더를 기억하게
```
같은 이름이 목록에 있는데 그대로 올리면 **다른 사이트를 덮어쓴다.** 꼭 먼저 본다.

## 4. 진짜 주소 확인
명령이 끝나면 나오는 주소는 대개 `이름-abc123-….vercel.app`이다. 이번에 올린 것만 가리키는 주소라 구글에 등록하거나 남에게 주지 않는다.
```bash
npx --yes vercel@latest inspect 방금나온주소
```
Aliases에 보이는 짧은 주소(`이름.vercel.app`이나 내 도메인)가 진짜 주소다. 그 주소를 `curl`로 열어 바뀐 것이 보이는지 확인한 뒤에만 「올라갔어요」라고 말한다.

## 5. 다시 올리기
고친 뒤에는 3의 첫 명령 한 줄이면 된다. Vercel에 값(환경 변수)을 넣거나 바꿨을 때도 **다시 올려야** 적용된다. 깃허브에 저장하는 것(push)과 인터넷에 올리는 것은 다른 일이다. 이 방법에서는 push만 해서는 사이트가 바뀌지 않는다.

## 막혔을 때
| 보이는 것 | 할 일 |
|---|---|
| `EPERM` · `ENOTFOUND` | 코덱스의 연결 막힘. 승인을 받아 같은 명령을 다시 실행한다 |
| `create-if-missing`을 모른다고 함 | 옛 CLI다. `vercel@latest`로 불렀는지 본다 |
| 주소를 열면 Vercel 로그인 화면 | 짧은 진짜 주소가 맞는지 먼저 본다. 맞는데도 그러면 프로젝트 Settings › Deployment Protection을 사람이 확인한다 |
| `Git author … must have access` | 커밋에 적힌 이메일이 Vercel 계정과 다르다. 이 폴더의 `git config user.email`을 Vercel에 가입한 이메일로 맞추고 새로 커밋한 뒤 올린다 |
| 빌드 오류 | `npx --yes vercel@latest inspect 방금나온주소 --logs`로 까닭을 읽고 고친다 |

## 다른 방법 (사용자가 골랐을 때만)
- **깃허브 연동**: vercel.com의 Add New › Project에서 저장소를 고르고 Deploy. 그 뒤로는 push하면 저절로 올라간다. 이미 이렇게 연결된 사이트면 CLI로 또 올리지 않는다. 두 번 올라간다.
- **Vercel 화면**: Deployments에서 맨 위 배포의 `⋯` › Redeploy. 값만 바꿨을 때 쓴다.
