// 방문 하나가 어디서 왔는지 정한다.
// 순서: AI → 내가 만든 UTM 링크 → 검색 → SNS → 다른 사이트 → 직접

export type Kind = "link" | "ai" | "search" | "social" | "referral" | "direct";

export const KIND_LABEL: Record<Kind, string> = {
  link: "내 UTM 링크",
  ai: "AI",
  search: "검색",
  social: "SNS",
  referral: "다른 사이트",
  direct: "직접 · 알 수 없음",
};

type Rule = [source: string, hosts: string[]];

// 새 AI가 나오면 여기에 한 줄 더한다
const AI: Rule[] = [
  ["chatgpt", ["chatgpt.com", "chat.openai.com"]],
  ["gemini", ["gemini.google.com"]],
  ["perplexity", ["perplexity.ai"]],
  ["claude", ["claude.ai"]],
  ["copilot", ["copilot.microsoft.com"]],
  ["grok", ["grok.com"]],
];
const SEARCH: Rule[] = [
  ["naver", ["search.naver.com"]],
  ["daum", ["search.daum.net"]],
  ["bing", ["bing.com"]],
  ["duckduckgo", ["duckduckgo.com"]],
];
const SOCIAL: Rule[] = [
  ["instagram", ["instagram.com"]],
  ["threads", ["threads.com", "threads.net"]],
  ["facebook", ["facebook.com"]],
  ["youtube", ["youtube.com", "youtu.be"]],
  ["x", ["x.com", "t.co", "twitter.com"]],
  ["kakao", ["kakao.com"]],
  ["naver_blog", ["blog.naver.com"]],
  ["linkedin", ["linkedin.com", "lnkd.in"]],
];

export const SOURCE_LABEL: Record<string, string> = {
  chatgpt: "ChatGPT", gemini: "Gemini", perplexity: "Perplexity", claude: "Claude",
  copilot: "Copilot", grok: "Grok", google: "구글", naver: "네이버", daum: "다음",
  bing: "빙", instagram: "인스타그램", threads: "스레드", facebook: "페이스북",
  youtube: "유튜브", x: "X", kakao: "카카오톡", naver_blog: "네이버 블로그",
  linkedin: "링크드인", offline: "오프라인", newsletter: "뉴스레터",
  direct: "직접 · 알 수 없음",
};

const matches = (host: string, domain: string) => host === domain || host.endsWith(`.${domain}`);
const find = (rules: Rule[], host: string) =>
  rules.find(([, hosts]) => hosts.some((h) => matches(host, h)))?.[0];

// 이름표 값: 소문자로 맞추고, 글자 · 숫자 · . _ - 만 남긴다. 60자까지
export function cleanTag(value: unknown): string {
  return String(value ?? "")
    .normalize("NFC")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^\p{L}\p{N}._-]/gu, "")
    .slice(0, 60);
}

export function hostOf(url: unknown): string {
  try {
    return new URL(String(url ?? "")).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function classify(utmSource: string, refHost: string): { kind: Kind; source: string } {
  // ChatGPT는 주소에 utm_source=chatgpt.com을 스스로 붙인다.
  // 들어오기 전 사이트가 비어 있을 때가 많아서 이름표를 먼저 본다.
  const aiByTag = find(AI, utmSource) ?? AI.find(([name]) => name === utmSource)?.[0];
  if (aiByTag) return { kind: "ai", source: aiByTag };
  if (utmSource) return { kind: "link", source: utmSource };
  if (!refHost) return { kind: "direct", source: "direct" };

  const ai = find(AI, refHost);
  if (ai) return { kind: "ai", source: ai };
  const search = find(SEARCH, refHost) ?? (/^google\.[a-z.]+$/.test(refHost) ? "google" : undefined);
  if (search) return { kind: "search", source: search };
  const social = find(SOCIAL, refHost);
  if (social) return { kind: "social", source: social };
  return { kind: "referral", source: refHost.slice(0, 100) };
}
