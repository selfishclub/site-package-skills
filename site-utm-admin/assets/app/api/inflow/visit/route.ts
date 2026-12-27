import { saveVisit } from "../../../../lib/inflow/db";
import { done, fromOf, isBot, pathOf, readBody } from "../../../../lib/inflow/request";

export async function POST(req: Request) {
  const read = await readBody(req);
  if (read instanceof Response) return read;
  if (isBot(req)) return done(204);
  const path = pathOf(read.body);
  if (!path) return done(400);
  const { inside, ...from } = fromOf(read.body, read.host);
  if (inside) return done(204);
  try {
    await saveVisit({ path, ...from });
    return done(204);
  } catch (error) {
    console.error("[유입 기록 실패]", error instanceof Error ? error.message : error);
    return done(500);
  }
}
