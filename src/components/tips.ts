"use client";
import { useEffect, useState } from "react";
import type { Lang } from "@/lib/languages";
import type { Tips } from "@/lib/pencils";

const kept = new Map<Lang, Tips>();
/** Fetches one language's pencil tips. English and Hindi are already in the page, so they fetch nothing. */
export async function loadTips(lang: Lang) {
  if (lang === "en-IN" || lang === "hi-IN" || kept.has(lang)) return;
  try { kept.set(lang, ((await import(`@/lib/tips/${lang}.json`)) as { default: Tips }).default); } catch { /* offline: the tips stay in English */ }
}
/** The pencil tips in their language, once they are here. */
export function useTips(lang: Lang) {
  const [, arrived] = useState<Lang>();
  useEffect(() => { let here = true; if (!kept.has(lang)) void loadTips(lang).then(() => { if (here && kept.has(lang)) arrived(lang); }); return () => { here = false; }; }, [lang]);
  return kept.get(lang);
}
