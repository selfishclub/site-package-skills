#!/usr/bin/env node
// 알림: 달력에 넣는 파일(.ics)을 만든다. 저절로 요청하거나 측정하지 않는다. 그날 알려 주기만 한다.
// 사용: node remind.mjs request [https://내주소]      내일 같은 시간, 구글 색인 요청 다시 하기
//       node remind.mjs measure                        매일 14번, 「오늘 측정해 줘」
import fs from "node:fs";
import path from "node:path";

const [kind, site = ""] = process.argv.slice(2);
const KINDS = {
  request: { file: "내일-색인요청", days: 1, title: "구글 색인 생성 요청 다시 하기", text: `서치콘솔 맨 위 URL 검사에 ${site || "내 주소"}를 넣고 「색인 생성 요청」을 한 번만 누르기. 또 한도가 나오면 사이트맵만 두고 기다리기.` },
  measure: { file: "매일-측정", days: 1, title: "내 사이트 측정하기 (1분)", text: "사이트 폴더를 열고 「site-index-measure 스킬로 오늘 측정해 줘」라고 말하기. 하루 빠져도 괜찮아요.", rule: "RRULE:FREQ=DAILY;COUNT=14" },
};
const k = KINDS[kind];
if (!k) { console.error("사용: node remind.mjs request [주소]  또는  node remind.mjs measure"); process.exit(1); }

const utc = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
// 한도는 하루 단위라 꼭 하루보다 한 시간 뒤로 잡는다
const start = new Date(Date.now() + k.days * 864e5 + (kind === "request" ? 36e5 : 0));
start.setSeconds(0, 0);
const end = new Date(start.getTime() + 10 * 6e4);
const esc = (s) => s.replace(/([\\,;])/g, "\\$1");
// 달력 규격은 한 줄이 75바이트까지다. 글자 중간에서 자르지 않고 접는다
const fold = (l) => { const out = []; let cur = ""; for (const c of l) { if (Buffer.byteLength(cur + c) > 73) { out.push(cur); cur = " "; } cur += c; } return [...out, cur].join("\r\n"); };
const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//site-index-measure//KO", "BEGIN:VEVENT", `UID:${kind}-${start.getTime()}@site-index-measure`, `DTSTAMP:${utc(new Date())}`, `DTSTART:${utc(start)}`, `DTEND:${utc(end)}`, ...(k.rule ? [k.rule] : []), `SUMMARY:${esc(k.title)}`, `DESCRIPTION:${esc(k.text)}`, "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(k.title)}`, "TRIGGER:PT0S", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].map(fold).join("\r\n") + "\r\n";
fs.mkdirSync("seo-check", { recursive: true });
const out = path.join("seo-check", `${k.file}.ics`);
fs.writeFileSync(out, ics);
console.log(`${out}를 만들었어요. 열면 달력에 「${k.title}」 일정이 들어가요.`);
console.log(`알림 시간: ${start.toLocaleString("ko-KR", { month: "long", day: "numeric", weekday: "short", hour: "2-digit", minute: "2-digit" })}${k.rule ? "부터 매일, 14번" : ""}`);
