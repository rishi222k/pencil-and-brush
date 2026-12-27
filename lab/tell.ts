// Remarks about a page that nobody wrote beforehand, passed on the way the app does it. Read each one: is it still the same remark?
// Asking 105B to "say it in Hindi" failed this on 27 December: 15 of 16 in Hindi and Tamil gained instructions nobody gave. Mayura kept 16 of 16.
// Run: node --env-file=.env.local --no-warnings --experimental-transform-types --import ./lab/resolve.mjs lab/tell.ts [hi-IN,ta-IN]
import { LANGUAGES, type Lang } from "../src/lib/languages.ts";
import { friendly, toTranslate } from "../src/server/lines.ts";
import { sarvam } from "./voice/key.ts";
const NOTES = ["The circles are very round.", "Your big circle is much rounder now.", "The top circle is floating. Move it down so it overlaps the big circle.", "Your ribs look straight. Bend the outer ones a little.", "You are pressing quite hard. Keep the lines light for now."];
const langs = (process.argv[2]?.split(",") ?? Object.keys(LANGUAGES).filter((l) => l !== "en-IN")) as Lang[];
for (const lang of langs) for (const note of NOTES) { const t = performance.now(), r = await (await sarvam("/translate", toTranslate(note, lang))).json() as { translated_text: string }; console.log(lang, `${Math.round(performance.now() - t)} ms`, note, "\n     ", friendly(r.translated_text, lang)); }
