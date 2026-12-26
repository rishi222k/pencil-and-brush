/**
 * The one open connection, in miniature: the browser sends microphone sound and gets sound back. The key stays here.
 * It keeps no lesson state, so it can vanish and come back without losing anything.
 * Up:   binary = 16 kHz mono sound | {t:"think", id, system, user} | {t:"judge", id, state, questions} | {t:"hush"} | {t:"start"} | {t:"pause"}
 * Down: binary = 24 kHz sound to play | {t:"ears"...} | {t:"judged", id, answers} | {t:"words", id, text} | {t:"spoken", id}
 */
import { WebSocket, WebSocketServer } from "ws";
import { key } from "./key.ts";
const API = "wss://api.sarvam.ai", head = { headers: { "Api-Subscription-Key": key } };

export function relay(where: number | { server: import("node:http").Server }) {
  const server = new WebSocketServer(typeof where === "number" ? { port: where, host: "127.0.0.1" } : where);
  server.on("connection", (me, req) => {
    const q = new URL(req.url!, "http://x").searchParams, lang = q.get("lang") ?? "en-IN", turns = q.get("turns") ?? "vad", voice = q.get("voice") ?? "bulbul:v3", speaker = q.get("speaker") ?? "shubh", say = (m: object) => { if (me.readyState === 1) me.send(JSON.stringify(m)); };
    const ears = new WebSocket(`${API}/speech-to-text-realtime/ws?` + new URLSearchParams({ language_code: lang === "od-IN" ? "or-IN" : lang, model: "saaras:v4", stream_type: "fast", endpointing: turns, ...(turns === "vad" && { silence_duration_ms: q.get("silence") ?? "300", min_speech_duration_ms: "120" }), sample_rate: "16000" }), head);
    let mouth: WebSocket, warm: Promise<void>, speaking: string | null = null, turn = 0;
    /** A fresh voice connection is opened early, so there is never a handshake between a thought and its sound. */
    const open = () => { const m = new WebSocket(`${API}/text-to-speech/ws?model=${voice}&send_completion_event=true`, head); mouth = m; warm = new Promise((ok, no) => { m.on("open", () => { m.send(JSON.stringify({ type: "config", data: { language_code: lang, speaker, output_audio_codec: "linear16", speech_sample_rate: 24000, min_buffer_size: 30, max_chunk_length: 100 } })); ok(); }); m.on("error", no); }); warm.catch(() => {});
      m.on("message", (d) => { if (m !== mouth) return; const e = JSON.parse(String(d)); if (e.type === "audio") me.send(Buffer.from(e.data.audio, "base64")); else if (e.type === "event") say({ t: "spoken", id: speaking }); else if (e.type === "error") say({ t: "trouble", at: "mouth", why: e.data.message }); }); };
    open(); const alive = setInterval(() => { if (mouth.readyState === 1) mouth.send(JSON.stringify({ type: "ping" })); if (ears.readyState === 1) ears.send(JSON.stringify({ event: "ping" })); }, 20000);
    ears.on("message", (d) => { const e = JSON.parse(String(d)); if (e.event === "session.begin") void warm.then(() => say({ t: "ready" })); else if (e.event !== "pong") say({ t: "ears", ...e }); }); ears.on("error", (e) => say({ t: "trouble", at: "ears", why: e.message }));
    const post = async (path: string, body: object) => { const r = await fetch("https://api.sarvam.ai" + path, { method: "POST", headers: { "api-subscription-key": key, "content-type": "application/json" }, body: JSON.stringify(body) }); if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 200)}`); return r; };
    const think = async (m: { id: string; system: string; user: string }) => {
      const mine = ++turn; speaking = m.id; await warm; const r = await post("/v2/chat/completions", { model: "sarvam-105b-conversations", temperature: 0.3, max_tokens: 90, stream: true, messages: [{ role: "system", content: m.system }, { role: "user", content: m.user }] });
      let buf = "", held = "", all = ""; const dec = new TextDecoder(), send = (text: string) => { if (text.trim()) mouth.send(JSON.stringify({ type: "text", data: { text } })); };
      for await (const chunk of r.body!) { if (mine !== turn) return; buf += dec.decode(chunk as Uint8Array, { stream: true }); let i; while ((i = buf.indexOf("\n")) >= 0) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (!l.startsWith("data:") || l.endsWith("[DONE]")) continue; const w = JSON.parse(l.slice(5)).choices?.[0]?.delta?.content ?? ""; if (!w) continue; if (!all) say({ t: "first-word", id: m.id }); all += w; held += w;
        // The first phrase goes to the voice at once. Waiting for the whole sentence would add about half a second.
        const cutAt = held.search(/[,.!?।]\s|[,.!?।]$/); if (cutAt >= 0 && held.length > 12) { send(held.slice(0, cutAt + 1) + " "); mouth.send(JSON.stringify({ type: "flush" })); held = held.slice(cutAt + 1); } } }
      if (mine !== turn) return; send(held); mouth.send(JSON.stringify({ type: "flush" })); say({ t: "words", id: m.id, text: all.trim() });
    };
    me.on("message", (d, bin) => {
      if (bin) { if (ears.readyState === 1) ears.send(d as Buffer); return; } const m = JSON.parse(String(d));
      if (m.t === "think") void think(m).catch((e) => say({ t: "trouble", at: "think", why: e.message }));
      if (m.t === "judge") void post("/v2/systemone", { model: "sarvam-prism", state: m.state, questions: m.questions }).then((r) => r.json()).then((j) => say({ t: "judged", id: m.id, answers: (j as { answers: object }).answers })).catch((e) => say({ t: "trouble", at: "judge", why: e.message }));
      if (m.t === "start" || m.t === "pause") ears.send(JSON.stringify({ event: m.t === "start" ? "speech_start" : "speech_end" }));
      if (m.t === "hush") { turn++; mouth.close(); open(); }
    });
    me.on("close", () => { turn++; clearInterval(alive); ears.close(); mouth.close(); });
  });
  return server;
}
if (import.meta.main) { relay(8790); console.log("relay on 8790"); }
