import { expect, test } from "vitest";
import { howTo, lessonText } from "@/lib/lesson-text";
import { LANGUAGES, type Lang } from "@/lib/languages";
import { endsInOurs, ours } from "@/server/lines";
import { plain, sides } from "../lab/lines-rules";
import { DRAWINGS } from "@/lib/lessons";
import { LIVE } from "@/live/books";
import { FACTS_HINDI, HINDI, MORE, SAYS, says, subject } from "@/live/says";
import { answering, LANGUAGE, LINES } from "@/live/words";

// Wording is judged by ear. These only keep out the mistakes we have already heard.
const lines = Object.values(SAYS).flatMap((s) => s.flatMap((x) => [...x.good, ...x.parts.flatMap((p) => [p.add, p.more, p.fix])]));
test("every part of every step has its own words, in the same order as the parts the model looks for", () => {
  for (const [id, steps] of Object.entries(SAYS)) { expect(steps).toHaveLength(LIVE[id].parts.length); steps.forEach((s, i) => { expect(s.parts).toHaveLength(LIVE[id].parts[i].length); expect(s.good.length).toBeGreaterThan(0); }); }
});
test("the sentence always matches the decision", () => {
  expect(SAYS.shell[0].good).toContain(says("shell", 0, ["there", "there", "there"], true));
  expect(says("shell", 0, ["there", "not_there", "there"], false)).toBe(SAYS.shell[0].parts[1].add);
  expect(says("shell", 0, ["there", "not_there", "different"], false)).toBe(SAYS.shell[0].parts[2].fix); // the app decides on the part that is off, so the words are about that one
  expect(SAYS.shell[0].good).toContain(says("shell", 0, ["there", "different", "there"], true)); // good enough to go on, so nothing to fix
  expect(says("shell", 0, ["there", "started", "there"], false)).toBe(SAYS.shell[0].parts[1].more);
  expect(says("shell", 3, ["there", "there", "there"], false)).toBe(MORE); expect(says("nope", 0, ["there"], true)).toBeNull();
});
test("the part it talks about is the part it draws again on the screen", () => {
  expect(subject(["there", "not_there", "different"], false)).toEqual({ kind: "fix", part: 2 }); expect(subject(["not_there", "started", "there"], false)).toMatchObject({ part: expect.any(Number) });
  expect(subject(["there", "not_there"], false)).toEqual({ kind: "add", part: 1 }); expect(subject(["there", "started"], false)).toEqual({ kind: "more", part: 1 });
  expect(subject(["there", "there"], false)).toMatchObject({ kind: "all", part: null }); expect(subject(["there", "different"], true)).toMatchObject({ kind: "good", part: null });
});
test("everything the app says in every drawing is written in Hindi too, never translated", () => {
  for (const s of [...lines, MORE, ...Object.values(LINES)]) expect(HINDI[s], s).toBeTruthy();
  for (const d of DRAWINGS) {
    for (const s of [...d.stages.map((x) => x.say), d.done]) expect(HINDI[s], s).toBeTruthy();
    for (const x of d.stages) expect(HINDI[x.say].length, HINDI[x.say]).toBeLessThanOrEqual(130);
    expect(SAYS[d.id], d.id).toBeTruthy(); expect(FACTS_HINDI[d.id].where).toHaveLength(d.stages.length); expect(LIVE[d.id].where).toHaveLength(d.stages.length); expect(LIVE[d.id].know).toBeTruthy();
    d.stages.forEach((s, i) => expect(howTo(d, i, "hi-IN"), s.say).not.toBe(s.how));
  }
});
test("no drawing speaks about another one, in either language", () => {
  const name: Record<string, [string, RegExp]> = { pear: ["pear", /pear|नाशपाती/i], feather: ["feather", /feather|पंख/i], shell: ["shell", /shell|शंख/i], eye: ["eye", /आँख/] };
  for (const d of DRAWINGS) for (const [other, [english, hindi]] of Object.entries(name)) if (other !== d.id)
    for (const s of [...SAYS[d.id].flatMap((x) => [...x.good, ...x.parts.flatMap((p) => [p.add, p.more, p.fix])]), ...d.stages.map((x) => x.say), d.done]) { expect(s).not.toMatch(new RegExp(`\\b${english}\\b`, "i")); expect(HINDI[s], s).not.toMatch(hindi); }
});
test("Hindi is how friends talk today: tum, short, and never a service desk or a school book", () => {
  const formal = /(?<!ल|चाह)िए(?![\u0900-\u097F])|[ाे]इए(?![\u0900-\u097F])|(?<![\u0900-\u097F])आप/, bookish = /रेखा|चित्र|अंडाकार|आकृति|स्लेटी|छाया|चरण|परछाईं|गहरा|किनारा|गोलाई|नाशपाती|काग़ज़|दाईं|बाईं|क़रीब/;
  const how = DRAWINGS.flatMap((d) => d.stages.flatMap((_, i) => Object.values(howTo(d, i, "hi-IN")!))), screen = Object.values(lessonText("hi-IN"));
  for (const s of [...Object.values(HINDI), ...Object.values(FACTS_HINDI).flatMap((f) => [f.know, ...f.where]), ...how, ...screen]) { expect(s).not.toMatch(formal); expect(s).not.toMatch(bookish); }
  expect("शुरू कीजिए").toMatch(formal); expect("circle बनाइए").toMatch(formal); expect("body के लिए").not.toMatch(formal); expect(LANGUAGE["hi-IN"]).toContain("never आप");
});
test("every step is easy to follow the first time you hear it", () => {
  for (const s of DRAWINGS.flatMap((d) => d.stages.map((x) => x.say))) { expect(s, s).not.toMatch(/\bas \w+ as\b|half as|\bthe way\b|until|instead/i); for (const x of s.split(/[.?!]\s*/)) expect(x.split(" ").length, x).toBeLessThanOrEqual(15); }
});
test("every language has every line in its own words, with the same left and right as the English", () => {
  for (const lang of Object.keys(LANGUAGES) as Lang[]) if (lang !== "en-IN") for (const [english, hindi] of Object.entries(HINDI)) {
    const said = ours(english, lang); expect(said, `${lang}: ${english}`).toBeTruthy(); expect(said).not.toMatch(/["{}\n]/);
    expect([sides(plain(english)), sides(hindi)], `${lang}: ${english} → ${said}`).toContain(sides(said!));
  }
  expect(ours("Something new", "ta-IN")).toBeUndefined(); expect(ours("constructor", "ta-IN")).toBeUndefined(); expect(ours("Take your time.", "en-IN")).toBeUndefined();
});
test("feedback is a statement, with no marks, no gushing and no stiff words", () => {
  for (const s of [...lines, MORE]) { expect(s).not.toMatch(/\?|!|please|correct|wrong|missing|good job|well done|lovely|beautiful|perfect|provides?|aligns?|defined|solid form/i); expect(s.split(" ").length).toBeLessThanOrEqual(19); }
});
test("an answer is told what they are really asking, and an example from another drawing never answers for this one", () => {
  const p = answering({ subject: "a shell", step: "x", done: null, seen: "", language: LANGUAGE["en-IN"], lang: "en-IN", simply: "Start with the big oval." });
  expect(p).toContain('word for word: "Start with the big oval."'); expect(p).toContain("not place"); expect(p).not.toContain("What do you mean"); expect(p).not.toContain("top edge");
});

test("praise made up on the spot never takes our own line to the translator with it", () => {
  for (const lang of Object.keys(LANGUAGES).filter((l) => l !== "en-IN") as Lang[]) for (const line of lines) {
    const half = endsInOurs(`The line is nice and light. ${line}`, lang)!;
    expect(half, `${lang}: ${line}`).not.toBeNull(); expect(half.made).toBe("The line is nice and light."); expect(half.own).toBe(ours(line, lang));
  }
  expect(endsInOurs("Something new. And something newer.", "ta-IN")).toBeNull(); expect(endsInOurs(lines[0], "ta-IN")).toBeNull();
});
test("a part that is one closed shape says so, or the first lines of it are taken for the whole", () => {
  // Hand, step 3. Two open lines where the thumb begins were taken for "a thumb on the left side of the palm, starting low" on 5 of 8 photos, and the lesson moved on.
  // With both sides and the tip named, on none of 8, and the finished thumb still on 8 of 8.
  expect(LIVE.hand.parts[2]).toEqual(["the whole thumb on the left side of the palm, starting low: a closed shape with both of its sides and a rounded tip"]);
});
test("the shadow on the table is asked for as pencil on the paper, because the model is told to ignore the table and real shadows", () => {
  // Shell, step 4. In two real runs a page without it was called finished.
  const shadow = LIVE.shell.parts[3][2]; expect(shadow).toContain("drawn in pencil"); expect(shadow).toContain("outside the shell"); expect(shadow).toContain("bare"); expect(shadow).not.toContain("table");
});
