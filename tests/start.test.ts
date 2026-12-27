import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

// `npm run live` runs the talk service in plain Node, without the bundler. One import it can't follow stops the whole app from starting.
it("the talk service loads the way `npm run live` starts it", () => {
  const flags = JSON.parse(readFileSync("package.json", "utf8")).scripts.live.replace(/^node /, "").replace(/ lab\/live\.ts$/, "").split(" ");
  expect(execFileSync(process.execPath, [...flags, "--input-type=module", "-e", 'const { talk } = await import("./src/server/talk.ts"); console.log(typeof talk)'], { encoding: "utf8" }).trim()).toBe("function");
});
