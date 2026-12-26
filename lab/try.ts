// Try it with a real pencil, a real camera and a real speaker. Runs only on this computer, and only uses the shared Sarvam key when you talk.
// Run: npm run try        then open http://localhost:8790
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { stripTypeScriptTypes } from "node:module";
import { createHash } from "node:crypto";
import { BOOK } from "./book.ts";
import { sarvam } from "./voice/key.ts";
import { relay } from "./voice/relay.ts";
const PORT = Number(process.env.PORT ?? 8790), js = (f: string) => stripTypeScriptTypes(readFileSync(f, "utf8")).replace(/from "(\.\/[\w/-]+)\.ts"/g, 'from "$1.js"'); mkdirSync("lab/out/try/voice", { recursive: true });
/** Each prepared sentence is translated and voiced once, then kept in lab/out/try/voice. */
async function clip(text: string, lang: string) {
  const f = `lab/out/try/voice/${createHash("sha1").update(lang + text).digest("hex").slice(0, 16)}.json`; if (existsSync(f)) return readFileSync(f, "utf8");
  const said = lang === "en-IN" ? text : ((await (await sarvam("/translate", { input: text, source_language_code: "en-IN", target_language_code: lang, model: "sarvam-translate:v1" })).json()) as { translated_text: string }).translated_text;
  const r = (await (await sarvam("/text-to-speech", { text: said, language_code: lang, model: "bulbul:v3", speaker: "shubh", output_audio_codec: "wav" })).json()) as { audios: string[] }; const out = JSON.stringify({ said, audio: r.audios.join("") }); writeFileSync(f, out); return out;
}
const server = createServer(async (q, r) => {
  const u = new URL(q.url!, "http://x"), send = (type: string, body: string | Buffer, code = 200) => { r.writeHead(code, { "content-type": type, "cache-control": "no-store" }); r.end(body); };
  try {
    if (u.pathname === "/") return send("text/html; charset=utf-8", u.searchParams.has("pretend") ? readFileSync("lab/try/index.html", "utf8").replace("/try.js", "/pretend.js") : readFileSync("lab/try/index.html"));
    if (u.pathname === "/pretend.js") return send("text/javascript", js("lab/try/pretend.ts"));
    if (u.pathname === "/sim.js") return send("text/javascript", js("lab/sim.ts").replaceAll('"../src/live/page.ts"', '"./live/page.js"'));
    if (/^\/voice\/[\w-]+\.wav$/.test(u.pathname)) return send("audio/wav", readFileSync("lab/out" + u.pathname));
    if (/^\/live\/[\w-]+\.js$/.test(u.pathname)) return send("text/javascript", js("src" + u.pathname.replace(/js$/, "ts")));
    if (u.pathname === "/try.js") return send("text/javascript", js("lab/try/try.ts"));
    if (/^\/lessons\/[\w-]+\.webp$/.test(u.pathname)) return send("image/webp", readFileSync(u.pathname.replace("/lessons", "lab/book")));
    if (u.pathname === "/lines.json") return send("application/json", readFileSync("lab/out/lines.json"));
    if (u.pathname === "/book.json") return send("application/json", JSON.stringify(BOOK));
    if (u.pathname === "/clip" && q.method === "POST") { let b = ""; for await (const c of q) b += c; const { text, lang } = JSON.parse(b); if (typeof text !== "string" || text.length > 300 || !/^[a-z]{2}-IN$/.test(lang)) return send("text/plain", "no", 400); return send("application/json", await clip(text, lang)); }
    if (u.pathname === "/keep" && q.method === "POST") { let b = ""; for await (const c of q) { b += c; if (b.length > 5e6) return send("text/plain", "too big", 413); } const f = `lab/out/try/session-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.json`; writeFileSync(f, b); return send("text/plain", f); }
    send("text/plain", "nothing here", 404);
  } catch (e) { console.error((e as Error).message); send("text/plain", "trouble", 500); }
});
if (!existsSync("lab/out/lines.json")) { console.log("First run: node lab/trace.mjs"); process.exit(1); }
relay({ server }); server.listen(PORT, "127.0.0.1", () => console.log(`Open http://localhost:${PORT}`));
