import { HttpError } from "./http";
import { drawing } from "@/lib/lessons";

/** The browser names a lesson and a step. The words come from our own list, so nobody can send the models a different job. */
export function stepOf(b: Record<string, unknown>) {
  const d = drawing(b.lesson), stage = d?.stages[Number(b.step)];
  if (!d || !stage) throw new HttpError(400, 'Check "lesson"');
  return { drawing: d, stage };
}
