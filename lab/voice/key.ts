import { readFileSync } from "node:fs";
/** Reads the key without ever printing it. */
export const key = process.env.SARVAM_API_KEY || (() => { for (const f of [".env.local", "../plainsight/.env.local"]) try { const m = readFileSync(f, "utf8").match(/^SARVAM_API_KEY="?([^"\n]+)"?/m); if (m) return m[1]; } catch { /* try the next place */ } throw new Error("No SARVAM_API_KEY"); })();
export const sarvam = async (path: string, body: object) => {
  const r = await fetch("https://api.sarvam.ai" + path, { method: "POST", headers: { "api-subscription-key": key, "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`${path} ${r.status} ${(await r.text()).slice(0, 300)}`); return r;
};
export const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
