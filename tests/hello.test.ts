import { existsSync, readFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { expect, it } from "vitest";
import { HELLO } from "../src/lib/hello";
import { LANGUAGES, type Lang } from "../src/lib/languages";
import { inEnglish } from "../src/lib/letters";
import { fresh, read } from "../src/lib/progress";
import { voiceMark } from "../src/server/voice";

const kept = JSON.parse(readFileSync("public/voices/hello/index.json", "utf8")) as Record<Lang, string>;
it.each(Object.keys(LANGUAGES) as Lang[])("%s says hello, and the recording matches the words on screen", (lang) => {
  expect(HELLO[lang]).toBeTruthy();
  expect(kept[lang]).toBe(createHash("sha1").update(voiceMark(lang) + HELLO[lang]).digest("hex").slice(0, 12));
  expect(existsSync(`public/voices/hello/${lang}.mp3`) && statSync(`public/voices/hello/${lang}.mp3`).size).toBeGreaterThan(5000);
  expect(inEnglish(HELLO[lang], lang)).toMatch(/^[\x20-\x7e]+$/); // anyone can read it
});

it("remembers the language they picked, and ignores one it does not know", () => {
  expect(read(JSON.stringify({ ...fresh(), lang: "ta-IN" }))?.lang).toBe("ta-IN");
  expect(read(JSON.stringify({ ...fresh(), lang: "xx" }))).toEqual(fresh());
});
