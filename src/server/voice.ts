import type { Lang } from "../lib/languages.ts";
/**
 * The app's voice in each language, from Sarvam's public list of Bulbul voices. Chosen to sound like a friend beside you, not an announcer.
 * English and Hindi are the same person, so changing language in the middle of a drawing does not change who is speaking.
 * To change one, edit it here and run `npm run voices`, which records the prepared sentences again.
 */
export const VOICE: Record<Lang, { model: "bulbul:v4-flash" | "bulbul:v3"; speaker: string }> = {
  "en-IN": { model: "bulbul:v4-flash", speaker: "sanchita_en_companion" }, "hi-IN": { model: "bulbul:v4-flash", speaker: "sanchita_enhi_companion" },
  "bn-IN": { model: "bulbul:v4-flash", speaker: "roopa_bn_conversational" }, "gu-IN": { model: "bulbul:v4-flash", speaker: "pooja_gu_conversational" },
  "kn-IN": { model: "bulbul:v4-flash", speaker: "chaitra_kn_conversation" }, "ml-IN": { model: "bulbul:v4-flash", speaker: "anagha_ml_companion" },
  "mr-IN": { model: "bulbul:v4-flash", speaker: "ishita_mr_conversational" }, "pa-IN": { model: "bulbul:v4-flash", speaker: "anand_pa_conversation" },
  "ta-IN": { model: "bulbul:v4-flash", speaker: "nila_ta_customer" }, "te-IN": { model: "bulbul:v4-flash", speaker: "sravani_te_companion" },
  "od-IN": { model: "bulbul:v3", speaker: "priya" }, // the newer voices do not speak Odia yet
};
