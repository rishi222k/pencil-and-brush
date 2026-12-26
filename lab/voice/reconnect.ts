// How long are we deaf after the connection drops? Kills the connection ten times and times how long until it can hear and speak again.
// On a laptop, straight to Sarvam. A phone changing networks adds its own time.
import { WebSocket } from "ws";
import { wait } from "./key.ts";
import { relay } from "./relay.ts";
const server = relay(8793), took: number[] = []; const open = () => new Promise<WebSocket>((ok) => { const w = new WebSocket("ws://127.0.0.1:8793/?lang=hi-IN&turns=manual"); w.on("message", (d, bin) => { if (!bin && JSON.parse(String(d)).t === "ready") ok(w); }); });
let w = await open(); for (let i = 0; i < 10; i++) { const t = performance.now(), again = new Promise<void>((ok) => w.on("close", async () => { w = await open(); ok(); })); for (const c of server.clients) c.terminate(); await again; took.push(Math.round(performance.now() - t)); await wait(1500); }
took.sort((a, b) => a - b); console.log("back in: middle", took[5], "ms, slowest", took[9], "ms", took.join(" ")); w.close(); server.close(); process.exit(0);
