import { expect, it } from "vitest";
import { isRight } from "@/lib/live";

it("only GPT-Live's own words for a finished step count as right", () => {
  expect(isRight("That's it, those two curves cross right at the tail.")).toBe(true);
  expect(isRight("That’s it.")).toBe(true);
  expect(isRight("Look at the tail again. Is that it?")).toBe(false);
  expect(isRight("That's its tail, look how it curves.")).toBe(false);
});
