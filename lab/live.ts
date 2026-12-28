// The whole app on this computer, with the live conversation. `next dev` cannot hold an open connection, so this keeps one beside it.
// Run: npm run live        then open http://localhost:3000        (add PORT=3100 to use another port)
import { spawn } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { stripTypeScriptTypes } from "node:module";
import { WebSocketServer } from "ws";
import { isLang } from "../src/lib/languages.ts";
import { TALK_PAYLOAD, talk } from "../src/server/talk.ts";
import "./resolve.mjs";
for (const f of [".env.local", "../plainsight/.env.local"]) if (existsSync(f)) process.loadEnvFile(f); // names already set stay as they are
const PORT = Number(process.env.PORT ?? 3000), TALK = PORT + 1, key = process.env.SARVAM_API_KEY; if (!key) throw new Error("SARVAM_API_KEY is missing from .env.local");
const home = (o?: string) => !!o && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(o), js = (f: string) => stripTypeScriptTypes(readFileSync(f, "utf8"), { mode: "transform" }).replace(/from "[./\w-]*\/([\w-]+?)(\.ts)?"/g, 'from "./$1.js"');
/** For checking the app without a pencil: a pretend camera and microphone that a page can load. */
const server = createServer(async (q, r) => {
  r.setHeader("access-control-allow-origin", home(q.headers.origin) ? q.headers.origin! : "null");
  // A real drawing session, kept piece by piece when the page is opened with ?record. It never leaves this computer.
  const film = q.url!.match(/^\/trial\/([\d-]+)\.(film|sound|voice|screen|notes)$/); if (film && q.method === "POST" && home(q.headers.origin)) { const parts: Buffer[] = []; let n = 0; for await (const c of q) { n += c.length; if (n > 3e7) return r.writeHead(413).end(); parts.push(c); } mkdirSync("lab/out/trial", { recursive: true }); appendFileSync(`lab/out/trial/${film[1]}-${film[2]}.${film[2] === "notes" ? "jsonl" : "webm"}`, Buffer.concat(parts)); return r.end("kept"); }
  const f = { "/sim.js": "lab/sim.ts", "/page.js": "src/live/page.ts", "/look.js": "src/live/look.ts", "/eyes.js": "src/live/eyes.ts", "/follow.js": "src/live/follow.ts", "/words.js": "src/live/words.ts", "/api.js": "src/lib/api.ts", "/picture.js": "src/lib/picture.ts", "/camera.js": "src/lib/camera.ts", "/speed.js": "src/lib/speed.ts", "/lessons.js": "src/lib/lessons.ts", "/person.js": "lab/person.ts", "/pretend-app.js": "lab/pretend-app.ts" }[q.url!.split("?")[0]], wav = q.url!.match(/^\/voice\/([\w-]+\.wav)$/); if (f) { r.setHeader("content-type", "text/javascript"); return r.end(js(f)); } if (wav && existsSync(`lab/out/voice/${wav[1]}`)) return r.end(readFileSync(`lab/out/voice/${wav[1]}`)); r.writeHead(404).end(); });
new WebSocketServer({ server, maxPayload: TALK_PAYLOAD, verifyClient: ({ origin }: { origin: string }) => home(origin) }).on("connection", (ws, q) => { const ask = new URL(q.url!, "http://x").searchParams, lang = ask.get("lang"); talk(ws, isLang(lang) ? lang : "en-IN", key, undefined, ask.get("lesson") ?? ""); });
server.listen(TALK, "127.0.0.1", () => console.log(`Live talking on ${TALK}`));
// Start the installed CLI with Node. Windows can't spawn the npx command shim directly.
const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "-p", String(PORT), "-H", "127.0.0.1"], { stdio: "inherit", env: { ...process.env, TALK_URL: `ws://127.0.0.1:${TALK}` } });
next.on("exit", (c) => process.exit(c ?? 0));
for (const s of ["SIGINT", "SIGTERM"] as const) process.on(s, () => next.kill(s));
