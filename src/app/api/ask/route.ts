import { route, text } from "@/server/http";
import { answer } from "@/server/sarvam";

export const POST = route("ask", 20, async (b) => ({
  text: await answer({
    model: text(b.model, 40, "model"),
    instruction: text(b.instruction, 300, "instruction"),
    ...(b.problem ? { problem: text(b.problem, 300, "problem") } : { question: text(b.question, 500, "question") }),
  }),
}));
