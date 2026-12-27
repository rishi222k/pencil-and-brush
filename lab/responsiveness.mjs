// Offline only. Run from the repo root, optionally passing a languages.ts log.
// Clock zero is a tap on Check. The last event is the request to speak feedback.
import { readFileSync } from "node:fs";
import { begin, decide } from "../src/live/decide.ts";
import { LINES } from "../src/live/words.ts";

function clipDuration(lang) {
  const base = "public/voices/" + lang + "/";
  const index = JSON.parse(readFileSync(base + "index.json", "utf8"));
  const audio = readFileSync(base + index[LINES.looking].file);
  // The checked-in MPEG-2 Layer III clips use 128 kbps at 24 kHz, 576 samples per frame.
  for (let pos = 0; pos < audio.length; pos += 384) {
    if (audio.readUInt16BE(pos) !== 0xfff3 || audio[pos + 2] !== 0xc4 || pos + 384 > audio.length) {
      throw new Error("Clip encoding changed in " + lang + ". Recheck the frame duration.");
    }
  }
  return audio.length / 384 * 24;
}

function replay(clipMs, checkMs) {
  let [mind] = begin(5, 0, { sees: true });
  function send(fact, t) {
    const [next, actions] = decide(mind, fact, t);
    mind = next;
    return actions;
  }
  send({ t: "said", id: mind.saying.id }, 0);
  const actions = send({ t: "meant", wants: "check", words: "", tapped: true }, 0);
  const look = actions.find(a => a.do === "look");
  const clip = actions.find(a => a.do === "play" && a.clip === "looking");
  if (!look || !clip) throw new Error("Check flow changed. Update the replay.");
  // Reproduce the 50 ms interval in Beside. A queued clip ends before that tick's decision.
  for (let t = 0; t <= 6000; t += 50) {
    if (t === Math.ceil(clipMs / 50) * 50) send({ t: "said", id: clip.id }, t);
    if (t === checkMs) {
      const result = send({ t: "looked", id: look.id, view: "clear", there: true, done: 1,
        off: null, note: "Visible detail", technique: "working" }, t);
      if (result.some(a => a.do === "tell")) return t;
    }
    if (send({ t: "tick" }, t).some(a => a.do === "tell")) return t;
  }
  throw new Error("No feedback request in six seconds");
}

console.log("Simulated tap to request for spoken feedback, ms. No network, synthesis or speaker timing.");
console.table(["en-IN", "hi-IN", "ta-IN", "instant clip (simulation)"].flatMap(lang => {
  const clipMs = lang.endsWith("-IN") ? clipDuration(lang) : 0;
  return [400, 900, 2200].map(checkMs => {
    const tellMs = replay(clipMs, checkMs);
    return { lang, clipMs, checkMs, tellMs, waitingAfterResultMs: tellMs - checkMs };
  });
}));

function distribution(samples, attempts) {
  const x = [...samples].sort((a, b) => a - b), n = x.length;
  if (!n) return { attempts, measured: 0 };
  const p = rank => x[Math.ceil(n * rank) - 1];
  return { attempts, measured: n, median: (p(0.5) + x[Math.floor(n / 2)]) / 2,
    p90: p(0.9), p95: p(0.95), max: x.at(-1), over1s: x.filter(t => t > 1000).length };
}

if (process.argv[2]) {
  const lines = readFileSync(process.argv[2], "utf8").split(/\r?\n/);
  const rows = lines.filter(s => /^\s+(ok|MISS)\s+\w+\s+(question|interrupt)\s+heard\b/.test(s));
  if (!rows.length) throw new Error("Expected the text output of lab/voice/languages.ts");
  const questions = rows.filter(s => /\bquestion\s+heard\b/.test(s));
  const interruptions = rows.filter(s => /\binterrupt\s+heard\b/.test(s));
  function stats(group, hush = false) {
    const samples = group.flatMap(s => {
      const m = hush ? s.match(/quiet after (\d+) ms/) : s.split("quiet after")[0].match(/ (\d+) ms/);
      return m ? [Number(m[1])] : [];
    });
    return distribution(samples, group.length);
  }
  console.log("Historical log, ms. First binary audio received. Hush measures a local callback.");
  console.table({ questions: stats(questions), interruptions: stats(interruptions),
    combined: stats(rows), hush: stats(interruptions, true) });
}
