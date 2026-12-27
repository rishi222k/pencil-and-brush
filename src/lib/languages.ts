export const LANGUAGES = {
  "en-IN": "English", "hi-IN": "हिन्दी", "bn-IN": "বাংলা", "gu-IN": "ગુજરાતી", "kn-IN": "ಕನ್ನಡ", "ml-IN": "മലയാളം",
  "mr-IN": "मराठी", "od-IN": "ଓଡ଼ିଆ", "pa-IN": "ਪੰਜਾਬੀ", "ta-IN": "தமிழ்", "te-IN": "తెలుగు",
} as const;
export type Lang = keyof typeof LANGUAGES;
export const isLang = (v: unknown): v is Lang => typeof v === "string" && Object.hasOwn(LANGUAGES, v);
/** For telling a model which language to speak. */
export const ENGLISH_NAME: Record<Lang, string> = {
  "en-IN": "Indian English", "hi-IN": "Hindi", "bn-IN": "Bengali", "gu-IN": "Gujarati", "kn-IN": "Kannada", "ml-IN": "Malayalam",
  "mr-IN": "Marathi", "od-IN": "Odia", "pa-IN": "Punjabi", "ta-IN": "Tamil", "te-IN": "Telugu",
};
export const nameOf = (lang: Lang) => (lang === "en-IN" ? "English" : ENGLISH_NAME[lang]);
/** For choosing a language: both ways of writing it, because someone may read only one of them. */
export const BOTH_NAMES = Object.fromEntries(Object.entries(LANGUAGES).map(([l, own]) => [l, l === "en-IN" ? own : `${ENGLISH_NAME[l as Lang]} · ${own}`])) as Record<Lang, string>;
