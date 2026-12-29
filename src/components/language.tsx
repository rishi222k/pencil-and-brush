"use client";
import { Languages } from "lucide-react";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { use } from "react";
import { LANGUAGES, nameOf, type Lang } from "@/lib/languages";
import { cn } from "cn";
import { Frame } from "./turning";

/** Every language, by its name in English and in its own letters, because someone may read only one of them. */
export const Tongues = () => (Object.keys(LANGUAGES) as Lang[]).map((l) => <SelectItem key={l} value={l}>{nameOf(l)}{l !== "en-IN" && <span className="text-muted-foreground" lang={l}>{LANGUAGES[l]}</span>}</SelectItem>);

/**
 * Changes the language in two taps, wherever they are: on the first page and in the middle of a drawing. It is the same menu everywhere.
 * `small` is only the sign, for where there is no room for the name.
 */
export function LanguageMenu({ lang, own, small, label = "Talk to me in", disabled, onPick }: { lang: Lang; /** They read it in its own letters. */ own: boolean; small?: boolean; label?: string; disabled?: boolean; onPick: (l: Lang) => void }) {
  const name = own ? LANGUAGES[lang] : nameOf(lang);
  return (
    <Select value={lang} onValueChange={(l) => l && l !== lang && onPick(l as Lang)} disabled={disabled}>
      <SelectTrigger aria-label={`Language: ${nameOf(lang)}`} className={cn("shrink-0 rounded-full border-0 text-base font-medium transition-[background-color,scale] duration-150 active:scale-97 motion-reduce:transition-none",
        small ? "relative size-[40px]! justify-center bg-transparent p-0 after:absolute after:-inset-[4px] hover:bg-muted active:bg-muted data-popup-open:bg-muted [&_svg]:size-[20px]! [&>svg:last-child]:hidden" : "relative h-[40px]! after:absolute after:-inset-y-[4px] after:inset-x-0 gap-1.5 bg-transparent pr-1 pl-3 hover:bg-muted active:bg-muted data-popup-open:bg-muted [&>svg:first-child]:size-4.5 max-[23.9rem]:pr-3 max-[23.9rem]:pl-3 max-[23.9rem]:[&>svg:last-child]:hidden")}>
        <Languages aria-hidden />{!small && <SelectValue><span lang={own ? lang : undefined}>{name}</span></SelectValue>}
      </SelectTrigger>
      <SelectContent container={use(Frame) ?? undefined} align="end" sideOffset={8} alignItemWithTrigger={false} className="w-auto min-w-[min(15rem,var(--available-width))]">
        <SelectGroup><SelectLabel>{label}</SelectLabel><Tongues /></SelectGroup>
      </SelectContent>
    </Select>
  );
}
