export const MODES = {
  pair: { name: "GPT-Live watches, Sarvam speaks", needs: ["openai", "sarvam"] },
  sarvam: { name: "Sarvam only", needs: ["sarvam"] },
  live: { name: "GPT-Live speaks, Sarvam checks", needs: ["openai", "sarvam"] },
} as const;
export type Mode = keyof typeof MODES;
export const isMode = (v: unknown): v is Mode => typeof v === "string" && v in MODES;
/** `talk` is where the open connection for live talking is, when there is one. */
export type Services = { sarvam: boolean; openai: boolean; talk?: string };
export const canRun = (m: Mode, s: Services) => MODES[m].needs.every((n) => s[n]);
