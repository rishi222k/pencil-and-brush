import { route, text } from "@/server/http";
import { stepOf } from "@/server/lesson";
import { answer } from "@/server/sarvam";

export const POST = route("ask", 20, async (b) => ({
  text: await answer({ ...stepOf(b), question: text(b.question, 500, "question"), ...(b.lastNote ? { lastNote: text(b.lastNote, 300, "lastNote") } : {}) }),
}));
