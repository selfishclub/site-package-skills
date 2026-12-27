// UTM 링크를 올릴 곳. prd.md의 「알릴 곳」에 맞춰 더하거나 뺀다.
// source와 medium은 한 번 정하면 바꾸지 않는다. 바꾸면 같은 채널이 둘로 나뉘어 세어진다.
export type Channel = { label: string; source: string; medium: string };

// 어드민을 열었을 때 미리 골라 둘 것: 맨 위 몇 개를, 무슨 일로, 어느 페이지로. links.mjs가 고친다.
export const PLAN = { path: "/", campaign: "open", picked: 1 };

export const CHANNELS: Channel[] = [
  { label: "인스타 프로필", source: "instagram", medium: "profile" },
  { label: "인스타 릴스", source: "instagram", medium: "reel" },
  { label: "인스타 스토리", source: "instagram", medium: "story" },
  { label: "인스타 DM", source: "instagram", medium: "dm" },
  { label: "스레드", source: "threads", medium: "post" },
  { label: "카톡방", source: "kakao", medium: "openchat" },
  { label: "카카오 채널", source: "kakao", medium: "channel" },
  { label: "네이버 블로그", source: "naver_blog", medium: "post" },
  { label: "유튜브 설명란", source: "youtube", medium: "description" },
  { label: "명함 QR", source: "offline", medium: "qr" },
  { label: "뉴스레터", source: "newsletter", medium: "email" },
];
