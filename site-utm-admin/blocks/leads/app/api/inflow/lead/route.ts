import { addLead } from "../../../../lib/inflow/leads";
import { done, fromOf, readBody, text } from "../../../../lib/inflow/request";

export async function POST(req: Request) {
  const read = await readBody(req);
  if (read instanceof Response) return read;
  const { body, host } = read;
  if (text(body.website, 200)) return done(204); // 사람에게는 안 보이는 칸. 채웠으면 자동으로 뿌린 것이다
  const name = text(body.name, 40);
  const contact = text(body.contact, 100);
  if (!name || contact.length < 5 || body.agree !== true) return done(400);
  const { kind, source, medium, campaign } = fromOf(body, host);
  try {
    return done((await addLead({ name, contact, message: text(body.message, 1000), kind, source, medium, campaign })) ? 204 : 429);
  } catch (error) {
    // 이름과 연락처가 서버 기록에 남지 않게 오류 종류만 적는다
    console.error("[신청 저장 실패]", error instanceof Error ? error.message.slice(0, 13) : "알 수 없음");
    return done(500);
  }
}
