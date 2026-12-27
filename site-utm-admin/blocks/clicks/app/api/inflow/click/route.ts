import { saveClick } from "../../../../lib/inflow/clicks";
import { done, fromOf, isBot, pathOf, readBody, text } from "../../../../lib/inflow/request";

export async function POST(req: Request) {
  const read = await readBody(req);
  if (read instanceof Response) return read;
  if (isBot(req)) return done(204);
  const path = pathOf(read.body);
  const label = text(read.body.label, 60);
  if (!path || !label) return done(400);
  const { kind, source, medium, campaign } = fromOf(read.body, read.host);
  try {
    await saveClick({ label, path, kind, source, medium, campaign });
    return done(204);
  } catch (error) {
    console.error("[버튼 기록 실패]", error instanceof Error ? error.message : error);
    return done(500);
  }
}
