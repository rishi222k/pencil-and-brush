import { expect, it } from "vitest";
import { isEcho } from "@/lib/voice";

it("the teacher does not answer itself", () => {
  const line = "दो लंबे घुमाव जो पूंछ के पास से गुजरते हैं। सामने का भाग खुला छोड़ दें।";
  expect(isEcho("दो लंबे घुमाव जो पूंछ के पास", line)).toBe(true);
  expect(isEcho("Two long curves near the tail", "Two long curves that cross near the tail.")).toBe(true);
});
it("a learner can use the teacher's words", () => {
  const line = "Two long curves that cross near the tail. Leave the front open.";
  expect(isEcho("Where should the tail go?", line)).toBe(false);
  expect(isEcho("the tail", line)).toBe(false);
});
