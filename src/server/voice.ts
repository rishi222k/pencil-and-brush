import type { Lang } from "../lib/languages.ts";
/**
 * The app's voice in each language, from Sarvam's public list of Bulbul voices. Chosen to sound like a friend beside you, not an announcer.
 * English and Hindi are the same person, so changing language in the middle of a drawing does not change who is speaking.
 * A tester found that person too excited for quiet work, so they speak steadier (`temperature`, 0.6 unless set) and a little slower (`pace`, 1 unless set).
 * To change one, edit it here and run `npm run voices`, which records the prepared sentences again.
 */
const CALM = { temperature: 0.2, pace: 0.92 };
export type Voice = { model: "bulbul:v4-flash"; speaker: string; temperature?: number; pace?: number };
export const VOICE: Record<Lang, Voice> = {
  "en-IN": { model: "bulbul:v4-flash", speaker: "sanchita_en_companion", ...CALM }, "hi-IN": { model: "bulbul:v4-flash", speaker: "sanchita_enhi_companion", ...CALM },
  "bn-IN": { model: "bulbul:v4-flash", speaker: "roopa_bn_conversational" }, "gu-IN": { model: "bulbul:v4-flash", speaker: "pooja_gu_conversational" },
  "kn-IN": { model: "bulbul:v4-flash", speaker: "chaitra_kn_conversation" }, "ml-IN": { model: "bulbul:v4-flash", speaker: "anagha_ml_companion" },
  "mr-IN": { model: "bulbul:v4-flash", speaker: "ishita_mr_conversational" }, "pa-IN": { model: "bulbul:v4-flash", speaker: "anand_pa_conversation" },
  "ta-IN": { model: "bulbul:v4-flash", speaker: "nila_ta_customer" }, "te-IN": { model: "bulbul:v4-flash", speaker: "sravani_te_companion" },
  "od-IN": { model: "bulbul:v4-flash", speaker: "rashmita_or_companion" }, // new on 23 December. Before that it was priya on v3, which was slower and was understood a little less well
};
/** What a recording was made with. When the person or the way they speak changes, so does this, and the sentence is recorded again. */
export const voiceMark = (lang: Lang) => { const { speaker, temperature, pace } = VOICE[lang]; return [speaker, temperature, pace].filter((x) => x !== undefined).join(" "); };
