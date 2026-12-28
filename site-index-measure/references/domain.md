# 사이트 주소 · vercel.app과 내 도메인

## 한 줄로 말하면
**`이름.vercel.app`도 구글에 나올 수 있다. 다만 오래 쓸 사이트면 내 도메인으로 바꾸는 것을 추천한다.** 오늘은 vercel.app으로 등록해도 되고, 바꿀 거라면 등록하기 전이 가장 편하다.

## 등록 주소가 vercel.app이면 이렇게 말한다
등록을 시작하기 **전에** 한 번만 말하고 고르게 한다. 겁주지 않는다.

> 지금 주소가 `이름.vercel.app`이에요. 이 주소로도 구글에 등록할 수 있고, 검색과 AI에서 이 주소라서 빠진다는 공식 안내는 없어요. 다만 이런 점이 있어요.
> - **나중에 바꾸면 등록을 다시 해요.** 소유확인과 사이트맵을 새 주소로 한 번 더 해야 하고, 자리 잡는 데 몇 주 걸릴 수 있어요
> - **구글 「색인 생성 요청」이 처음부터 막히는 일이 있어요.** vercel.app 주소에서 첫 요청인데도 「할당량 초과」가 나온 사례가 있어요. 까닭은 구글이 밝히지 않았어요
> - **내 이름이 아니에요.** 손님이 기억하기 어렵고, 프로젝트 이름을 바꾸면 주소도 바뀌어요
> - **가게나 상품을 알리는 사이트면 Vercel 요금제도 봐야 해요.** 무료(Hobby)는 약관에 개인적이거나 비상업적인 용도라고 적혀 있어요
>
> 어떻게 할까요?
> 1. 오늘은 이 주소로 등록하고, 도메인은 나중에 (워크샵에서는 이걸 추천)
> 2. 내 도메인을 먼저 사서 연결하고 등록 (오래 쓸 사이트면 추천)
> 3. 이미 도메인이 있어요

1이면 `register.md`로 간다. 2와 3이면 아래로 간다. **도메인을 사면 순위가 오른다거나 할당량이 풀린다고 말하지 않는다.** 확인된 것이 아니다.

### 자주 묻는 것
| 물음 | 답 |
|---|---|
| vercel.app이면 SEO가 안 되나요? | 된다. Vercel은 짧은 진짜 주소에 검색 금지 표시를 붙이지 않는다. 구글이 이 주소에 불이익을 준다는 공식 문구도 찾지 못했다 |
| GEO는요? | AI가 찾아 읽을 수 있으면 된다. 구글의 AI 답변은 구글에 색인된 페이지에서 고르고, ChatGPT와 Perplexity는 자기 로봇이 읽을 수 있어야 한다. vercel.app을 뺀다는 안내는 찾지 못했다 |
| 네이버는요? | vercel.app으로 등록한 [사례](https://chogyejin-io.vercel.app/blog/site-appearance)는 있지만 네이버의 공식 안내는 찾지 못했다. 「꼭 된다」고 말하지 않는다 |
| 무료 주소라 손해 보는 건 없나요? | 구글 직원이 무료 하위 주소에는 스팸이 많이 섞여 있어 불리할 수 있다고 말한 적은 있다. vercel.app을 짚은 말은 아니다 |

### vercel.app으로 할 때 지킬 것
- **진짜 주소**를 쓴다. Vercel 프로젝트의 **Settings › Domains**에 보이는 `이름.vercel.app`이다. 배포할 때 같이 생기는 `이름-팀이름.vercel.app`이나 `이름-abc123-….vercel.app`에는 검색 금지 표시(`noindex`)가 붙어 등록해도 색인되지 않는다.
  ```bash
  curl -sI https://내주소 | grep -i x-robots-tag     # 아무것도 안 나와야 한다
  ```
- 구글은 **URL 접두어** + HTML 태그로 한다. 옆의 「도메인」은 DNS를 바꿔야 해서 이 주소로는 할 수 없다.
- 네이버가 이 주소를 받지 않으면 나온 문구를 적고(`progress.mjs naver-add fail "문구"`) 구글을 먼저 끝낸다.
- 등록한 뒤에는 **프로젝트를 지우거나 이름을 바꾸지 않는다.**

---

## 내 도메인 사기 (네임칩 Namecheap)
**계정 만들기, 결제, 개인정보 입력은 사람이 직접 한다.** 화면을 보며 한 번에 한 단계만 안내한다.

먼저 이름을 같이 정한다: 짧게, 소리 내어 읽을 수 있게, 숫자와 `-`는 되도록 빼고. 후보를 세 개 준다.

| 순서 | 할 일 | 조심할 것 |
|---|---|---|
| 1 | https://www.namecheap.com 검색창에 원하는 이름을 넣기 | `.com`부터 본다. 「Premium」이 붙은 이름은 값이 아주 비싸다 |
| 2 | **Add to Cart** → 장바구니 | 호스팅, SSL, 이메일, VPN은 더하지 않는다. Vercel이 SSL을 무료로 해 준다 |
| 3 | 기간 1년, **Domain Privacy**가 켜져 있는지, **Auto-Renew**(자동 연장)를 켤지 보기 | Privacy는 내 이름과 연락처가 공개되지 않게 가려 준다. 첫해 값과 **다음 해 값이 다르다.** 갱신 값(Renewal)을 꼭 본다 |
| 4 | 가입하고 결제하기 | 사람이 직접. 확인 메일이 오면 링크를 누른다. 안 누르면 도메인이 멈출 수 있다 |

- 다른 곳에서 사도 된다. **Vercel에서 바로 사면** 연결이 저절로 되어 가장 간단하다. `.kr`이나 `.co.kr`은 가비아, 후이즈 같은 국내 업체에서 산다.
- 값은 자주 바뀐다. 외운 숫자를 말하지 말고 사는 화면의 첫해 값과 갱신 값을 같이 읽어 준다.

## Vercel에 연결하기
| 순서 | 어디서 | 할 일 |
|---|---|---|
| 1 | 사이트 폴더에서 CLI (AI가 한다) | `npx --yes vercel@latest domains add 산도메인 프로젝트이름`. `www.산도메인`도 같은 방법으로 넣는다 |
| 2 | CLI (AI가 한다) | `npx --yes vercel@latest domains verify 산도메인`을 돌리면 도메인 산 곳에 넣을 **값**이 나온다. 표로 옮겨 보여 준다 |
| 3 | Namecheap › **Domain List › Manage › Advanced DNS** | **처음부터 들어 있던 두 줄을 지운다**: `@`의 URL Redirect, `www`의 `parkingpage.namecheap.com`. 남겨 두면 서로 부딪힌다 |
| 4 | 같은 화면 › **Add New Record** | `A Record` · Host `@` · Value는 2번에서 나온 숫자 / `CNAME Record` · Host `www` · Value는 2번에서 나온 글자 |
| 5 | CLI (AI가 한다) | 2번 명령을 다시 돌려 문제가 없다고 나오는지 본다. 보통 30분 안쪽, 길면 하루 |

- 사용자가 화면으로 하겠다고 하거나 CLI에서 값이 안 나오면 Vercel 프로젝트의 **Settings › Domains › Add**에서 같은 일을 한다. 값도 그 화면에 나온다.
- **값은 꼭 지금 나온 것을 넣는다.** 블로그에 적힌 숫자는 예전 것일 수 있다. CNAME은 프로젝트마다 다르다.
- 이미 그 도메인으로 메일을 쓰고 있으면 `MX`와 `TXT` 줄은 건드리지 않는다. 네임서버(Nameservers)를 통째로 바꾸지 않는다. 메일이 끊길 수 있다.
- `www`가 있는 주소와 없는 주소 가운데 **하나를 대표로** 정하고 나머지는 그쪽으로 넘긴다. Vercel은 `www`를 대표로 권한다. 등록, 사이트맵, 명함에 모두 대표 주소를 쓴다.
- 자물쇠(https)는 연결되면 Vercel이 저절로 붙인다.

## 이미 vercel.app으로 등록했는데 도메인을 붙였을 때
| 순서 | 할 일 | 누가 | 끝난 표시 |
|---|---|---|---|
| 1 | 위 「Vercel에 연결하기」 | 나 | 새 주소로 사이트가 열린다 |
| 2 | `NEXT_PUBLIC_SITE_URL`을 쓰고 있으면 새 주소로 바꾸고 다시 배포(`deploy.md`) | 묻고 AI | 새 주소의 `/sitemap.xml`과 대표 주소가 새 도메인이다 |
| 3 | 옛 주소로 오면 새 주소의 같은 페이지로 넘기기(아래) | AI + 나 | 옛 주소를 열면 새 주소로 간다 |
| 4 | 구글과 네이버에 **새 주소를 새로 등록** | `register.md` 2~7 | 새 주소로 소유확인, 사이트맵 제출 |
| 5 | 서치콘솔 옛 속성 › 설정 › **주소 변경**이 보이면 새 주소로 알리기 | 나 | 접수됐다고 나온다. 안 보이면 넘어간다 |
| 6 | 로그인이나 결제 서비스에 옛 주소를 적어 둔 곳이 있으면 새 주소를 더하기 | 나 | 새 주소에서 로그인과 결제가 된다 |
| 7 | 인스타 프로필 등 올려 둔 링크를 새 UTM 링크로 바꾸기 | 나 | 어드민에 새 링크로 온 방문이 남는다 |

3번은 `vercel.json`에 넣는다. 이미 있으면 `redirects`만 더한다.
```json
{
  "redirects": [
    {
      "source": "/:path*",
      "has": [{ "type": "host", "value": "이름\\.vercel\\.app" }],
      "destination": "https://새도메인/:path*",
      "permanent": true
    }
  ]
}
```
배포한 뒤 확인한다. `308`과 새 주소가 나오고 이름표가 남아 있어야 한다.
```bash
curl -sI "https://이름.vercel.app/?utm_source=test" | grep -iE "^HTTP|^location"
```

- 새 확인 태그가 나오면 **옛 태그를 지우지 말고 옆에 더한다.** 서치콘솔의 옛 속성도 지우지 않는다. 주소 변경은 같은 구글 계정이 두 속성을 다 갖고 있어야 된다.
- 넘기기는 적어도 1년 둔다. 새 주소가 자리 잡기까지 몇 주 걸리고, 그동안 색인된 수가 줄 수 있다고 미리 말한다.
- 측정 질문은 바꾸지 않는다. 메모에 주소를 바꾼 날을 적는다. 유입 기록은 같은 Supabase에 이어서 쌓인다.

근거(2026-12-28 확인): Vercel [검색 금지 표시](https://vercel.com/docs/headers/response-headers) · [배포 주소](https://vercel.com/docs/deployments/generated-urls) · [도메인 넣기](https://vercel.com/docs/domains/working-with-domains/add-a-domain) · [약관](https://vercel.com/legal/terms) · [넘기기](https://vercel.com/docs/routing/redirects) / 구글 [AI 기능](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) · [주소 이전](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes) · [주소 변경 도구](https://support.google.com/webmasters/answer/9370220) / Namecheap [구매](https://www.namecheap.com/support/knowledgebase/article.aspx/10072/35/how-to-register-a-domain-name/) · [연결](https://www.namecheap.com/support/knowledgebase/article.aspx/9837/46/how-to-connect-a-domain-to-a-server-or-hosting/) / 할당량 [사례](https://community.vercel.com/t/why-vercel-app-projects-get-immediate-quota-exceeded-error-in-google-search-console/35891)
