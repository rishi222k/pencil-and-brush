import { route, text } from "@/server/http";
import { answer } from "@/server/sarvam";

export const POST = route("ask", 20, async (b) => ({
  text: await answer({
    subject: text(b.subject, 40, "subject"), instruction: text(b.instruction, 300, "instruction"), question: text(b.question, 500, "question"),
    ...(b.lastNote ? { lastNote: text(b.lastNote, 300, "lastNote") } : {}),
  }),
}));
