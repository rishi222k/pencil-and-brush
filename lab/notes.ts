// What went wrong for people on the live site: gets the notes from Vercel's log, keeps them in lab/out/notes.jsonl, which is not in Git, and sums them up.
// Vercel only keeps this log for about an hour, so run it soon after someone has tried the app. Running it again adds what is new.
// Run: npm run notes [-- 30]     minutes to go back, 60 if left out. Needs the Vercel command line, signed in to the team.
import { execFile } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { promisify } from "node:util";
import type { Note } from "../src/lib/notes.ts";
type Row = { when: string } & ({ note: Note } | { error: string; path: string });
type Line = { id: string; timestamp: number; message?: string; level?: string; requestPath?: string; logs?: { message?: string; level?: string }[] };
const FILE = "lab/out/notes.jsonl", back = Number(process.argv[2] ?? 60), run = promisify(execFile), now = Date.now(), PART = 5; mkdirSync("lab/out", { recursive: true });
// A query returns 50 lines at most, so it asks for a few minutes at a time.
const ask = async (query: string[], from: number) => { const { stdout } = await run("vercel", ["logs", "--project", "pencil-and-brush", "--scope", "rishi-raghus-projects", "--environment", "production", "--no-branch", "--json", "--limit", "50", "--since", new Date(from).toISOString(), "--until", new Date(from + PART * 60_000).toISOString(), ...query], { maxBuffer: 1e8, timeout: 30_000 }).catch((e: Error & { stdout?: string; stderr?: string }) => { console.error((e.stderr || e.message).split("\n").slice(-3).join(" ")); return { stdout: e.stdout ?? "" }; }); return stdout.split("\n").filter((l) => l.startsWith("{")).map((l) => JSON.parse(l) as Line); };
const parts = Array.from({ length: Math.ceil(back / PART) }, (_, i) => now - (i + 1) * PART * 60_000), found: Line[] = [];
await Promise.all([0, 1, 2, 3].map(async () => { for (let p; (p = parts.shift()); ) found.push(...await ask(["--query", "/api/note"], p), ...await ask(["--level", "error"], p)); }));
const rows = new Map<string, Row>(existsSync(FILE) ? readFileSync(FILE, "utf8").split("\n").filter(Boolean).map((l) => { const r = JSON.parse(l) as Row & { key: string }; return [r.key, r]; }) : []), had = rows.size;
for (const l of found) for (const { message = "", level = l.level } of [l, ...(l.logs ?? [])]) {
  const when = new Date(l.timestamp).toISOString();
  if (message.includes("lesson-note {")) try { const note = JSON.parse(message.slice(message.indexOf("{"), message.lastIndexOf("}") + 1)) as Note, old = rows.get(note.id); if (!old || !("note" in old) || old.note.seconds <= note.seconds) rows.set(note.id, { when, note }); } catch { /* a line cut short */ }
  else if (message && (level === "error" || level === "fatal")) rows.set(l.id, { when, error: message.split("\n")[0].slice(0, 200), path: l.requestPath ?? "" });
}
writeFileSync(FILE, [...rows].map(([key, r]) => JSON.stringify({ key, ...r })).join("\n") + "\n");
const all = [...rows.values()], notes = all.flatMap((r) => "note" in r ? [{ ...r.note, when: r.when }] : []), at = (w: string) => new Date(w).toLocaleString("en-GB", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
console.log(`${rows.size - had} new, ${notes.length} lessons and ${all.length - notes.length} server errors in ${FILE}\n`);
for (const n of notes.sort((a, b) => a.when.localeCompare(b.when))) {
  console.log(`${at(n.when)}  ${n.lesson}, ${n.lang}, ${n.phone} ${n.browser}: ${n.end === "finished" ? "finished" : `${n.end === "left" ? "left" : "last seen"} at step ${n.step + 1}`} after ${Math.round(n.seconds / 6) / 10} min. ${n.answered} of ${n.asked} questions answered. ${n.looks} looks, usually ${n.middle} ms, slowest ${n.slowest} ms`);
  for (const w of n.went) console.log(`     step ${w.step + 1}, ${w.at} s in: ${w.what}${w.n > 1 ? ` × ${w.n}` : ""}${w.ms ? `, up to ${w.ms} ms` : ""}${w.code ? `, code ${w.code}` : ""}`);
}
const sum: Record<string, number> = {}; for (const n of notes) for (const w of n.went) sum[w.what] = (sum[w.what] ?? 0) + w.n; for (const [k, v] of Object.entries(sum).sort((a, b) => b[1] - a[1])) console.log(`${String(v).padStart(5)}  ${k}`);
for (const r of all) if ("error" in r) console.log(`${at(r.when)}  server error on ${r.path}: ${r.error}`);
