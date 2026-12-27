import type { Lang } from "../lib/languages.ts";
import { HINDI } from "../live/says.ts";
import bn from "./lines/bn-IN.json" with { type: "json" };
import gu from "./lines/gu-IN.json" with { type: "json" };
import kn from "./lines/kn-IN.json" with { type: "json" };
import ml from "./lines/ml-IN.json" with { type: "json" };
import mr from "./lines/mr-IN.json" with { type: "json" };
import od from "./lines/od-IN.json" with { type: "json" };
import pa from "./lines/pa-IN.json" with { type: "json" };
import ta from "./lines/ta-IN.json" with { type: "json" };
import te from "./lines/te-IN.json" with { type: "json" };
/** Everything the app says, already in their language, the way people talk. Hindi is written by hand, the rest by `lab/lines.ts` in the same tone. A translator that works live only knows how to be formal. */
export const LINES_IN: Partial<Record<Lang, Record<string, string>>> = { "hi-IN": HINDI, "bn-IN": bn, "gu-IN": gu, "kn-IN": kn, "ml-IN": ml, "mr-IN": mr, "od-IN": od, "pa-IN": pa, "ta-IN": ta, "te-IN": te };
export const ours = (text: string, lang: Lang): string | undefined => { const l = LINES_IN[lang]; return l && Object.hasOwn(l, text) ? l[text] : undefined; };
