import type { Lang } from "../lib/languages.ts";
import type { Tips } from "../lib/pencils.ts";
import bn from "../lib/tips/bn-IN.json" with { type: "json" };
import gu from "../lib/tips/gu-IN.json" with { type: "json" };
import kn from "../lib/tips/kn-IN.json" with { type: "json" };
import ml from "../lib/tips/ml-IN.json" with { type: "json" };
import mr from "../lib/tips/mr-IN.json" with { type: "json" };
import od from "../lib/tips/od-IN.json" with { type: "json" };
import pa from "../lib/tips/pa-IN.json" with { type: "json" };
import ta from "../lib/tips/ta-IN.json" with { type: "json" };
import te from "../lib/tips/te-IN.json" with { type: "json" };
/** The pencil tips for an answer. The screen loads only the file for its own language, in src/components/tips.ts. */
export const TIPS_IN: Partial<Record<Lang, Tips>> = { "bn-IN": bn, "gu-IN": gu, "kn-IN": kn, "ml-IN": ml, "mr-IN": mr, "od-IN": od, "pa-IN": pa, "ta-IN": ta, "te-IN": te };
