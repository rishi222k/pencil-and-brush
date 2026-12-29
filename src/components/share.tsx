"use client";
import { useEffect, useRef, useState } from "react";
import { Drawer } from "@base-ui/react/drawer";
import { Check, Download, RotateCw, Share as ShareIcon, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { post } from "@/lib/api";
import { LONGEST } from "@/lib/caption";
import type { Lang } from "@/lib/languages";
import { BUTTONS } from "@/lib/lesson-text";
import type { Drawing } from "@/lib/lessons";
import { pageText } from "@/lib/page-text";
import { addressOf, canShare, fileOf, isApple, lookOf, pageOf, paint, POSTER } from "@/lib/poster";
import { TopBar } from "./rows";
import { MicButton, useSaying } from "./saying";

type Props = { drawing: Drawing; /** The photo of their page, as the camera took it. */ shot: string; /** Quarter turns until it is the right way up. */ turned: number; lang: Lang; /** They read this language in English letters. */ latin: boolean; live: boolean; onQuiet: () => void };
const LIMITS = { most: 15_000, pause: 1800, patience: 7000 };

/** Marks what is behind a step back as still away from the first page. */
export const AWAY = { away: true };
/** Going back on the phone closes the sheet, and not the page behind it with their drawing. */
function useBack(open: boolean, close: () => void) {
  const shut = useRef(close); useEffect(() => { shut.current = close; });
  useEffect(() => {
    if (!open) return; let here = true; history.pushState(AWAY, "");
    const back = () => { here = false; shut.current(); }; addEventListener("popstate", back);
    return () => { removeEventListener("popstate", back); if (here) history.back(); };
  }, [open]);
}

/** Their page as a poster, with a caption if they like. All of it is made on the device. */
export function Share(p: Props) {
  const [open, setOpen] = useState(false), [caption, setCaption] = useState(""), [turns, setTurns] = useState(p.turned);
  useBack(open, () => setOpen(false));
  return (
    <Drawer.Root open={open} onOpenChange={setOpen}>
      <Drawer.Trigger render={<Button variant="secondary" className="h-14 flex-1 px-4 text-base" aria-label={BUTTONS.shareThis} />}><ShareIcon />{BUTTONS.share}</Drawer.Trigger>
      <Drawer.Portal>
        <Drawer.Backdrop className="fixed inset-0 z-40 bg-foreground/45 opacity-[calc(1-var(--drawer-swipe-progress))] transition-opacity duration-300 data-swiping:duration-0 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Drawer.Viewport className="fixed inset-0 z-50 flex items-end justify-center md:items-center">
          <Sheet {...p} caption={caption} setCaption={setCaption} turns={turns} setTurns={setTurns} />
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

function Sheet({ drawing, shot, lang, latin, live, onQuiet, caption, setCaption, turns, setTurns }: Props & { caption: string; setCaption: (c: string) => void; turns: number; setTurns: (n: number) => void }) {
  const t = pageText(lang), title = useRef<HTMLHeadingElement>(null), poster = useRef<HTMLCanvasElement>(null), field = useRef<HTMLTextAreaElement>(null), status = useRef<HTMLParagraphElement>(null);
  const [page, setPage] = useState<HTMLCanvasElement | null>(null), [wrong, setWrong] = useState(""), [saved, setSaved] = useState(false), [sharing] = useState(canShare), [apple] = useState(() => isApple()), [picture, setPicture] = useState("");
  const small = `${drawing.title}, ${new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}`, name = `pencil-and-brush-${drawing.id}.jpg`;

  useEffect(() => { let gone = false; pageOf(shot, turns).then((c) => { if (!gone) setPage(c); }, () => { if (!gone) setWrong(t.noPicture); }); return () => { gone = true; }; }, [shot, turns, t.noPicture]);
  /** The picture as a file, made a moment after each change. An iPhone only opens its share sheet straight from a tap, so it has to be ready before that. */
  const file = useRef<Promise<File> | null>(null);
  useEffect(() => {
    if (!page) return; let gone = false; const c = poster.current!;
    const painted = paint(c, page, caption, small, lookOf(title.current!), () => gone);
    const ready = file.current = painted.then(async (done) => { if (!done) throw new Error("Changed"); await new Promise((ok) => setTimeout(ok, 200)); if (gone) throw new Error("Changed"); return fileOf(c, name); });
    ready.catch(() => {}); if (apple) ready.then(addressOf).then((a) => { if (!gone) setPicture(a); }).catch(() => {});
    return () => { gone = true; setPicture(""); };
  }, [page, caption, small, name, apple]);
  /** The newest one, also when they tap while it is still being made. */
  const newest = async () => { for (;;) { const f = file.current; if (!f) throw new Error("No picture"); try { return await f; } catch (e) { if (f === file.current) throw e; } } };

  const saying = useSaying({
    limits: LIMITS, before: () => { onQuiet(); setWrong(""); },
    send: async (audio, signal) => { const r = await post<{ caption?: string }>("caption", { audio, lang, latin, lesson: drawing.id }, signal); if (signal.aborted) return; if (r.caption) setCaption(r.caption); else setWrong(t.notHeard); },
    miss: (why) => setWrong(why === "mic" ? t.noMic : why === "nothing" ? t.notHeard : t.failed),
  });
  const share = async () => {
    setWrong(""); saying.cancel();
    try { await navigator.share({ files: [await newest()] }); } catch (e) { if (!(e instanceof DOMException && e.name === "AbortError")) setWrong(t.noShare); } // closing the share sheet is no failure
  };
  const save = async () => {
    saying.cancel();
    try { const url = URL.createObjectURL(await newest()); Object.assign(document.createElement("a"), { href: url, download: name }).click(); setTimeout(() => URL.revokeObjectURL(url), 60_000); setWrong(""); setSaved(true); } catch { setWrong(t.noPicture); }
  };
  useEffect(() => { if (!saved) return; const later = setTimeout(() => setSaved(false), 2500); return () => clearTimeout(later); }, [saved]);
  useEffect(() => { if (wrong) status.current?.scrollIntoView({ block: "nearest" }); }, [wrong]); // on a small phone the buttons would cover it
  const busy = saying.now === "hearing" ? t.hearing : saying.now === "sent" ? t.finding : "";
  return (
    <Drawer.Popup initialFocus={title} className="max-h-[calc(100dvh-env(safe-area-inset-top)-0.75rem)] w-full touch-auto overflow-y-auto overscroll-contain rounded-t-[2.25rem] bg-background outline-none transition-[transform,opacity,scale] duration-400 ease-panel data-swiping:select-none data-swiping:duration-0 max-md:[transform:translateY(var(--drawer-swipe-movement-y))] max-md:data-ending-style:[transform:translateY(100%)] max-md:data-starting-style:[transform:translateY(100%)] md:w-[min(54rem,100vw-3rem)] md:rounded-[2rem] md:duration-300 md:data-ending-style:scale-97 md:data-ending-style:opacity-0 md:data-starting-style:scale-97 md:data-starting-style:opacity-0 motion-reduce:transition-none">
      <div aria-hidden className="flex h-5 items-center justify-center md:hidden"><span className="h-1.5 w-10 rounded-full bg-foreground/15" /></div>
      <Drawer.Content className="grid grid-cols-[minmax(0,1fr)] gap-3 px-6 md:grid-cols-2 md:grid-rows-[auto_auto_1fr] md:gap-x-10 md:p-8 slim:grid-cols-[auto_minmax(0,1fr)] slim:grid-rows-[auto_auto_1fr] slim:gap-x-6 slim:pb-5">
        <TopBar className="md:col-start-2 slim:col-start-2"
          left={<Drawer.Close render={<Button variant="secondary" size="icon" className="size-11" aria-label={BUTTONS.close} />}><X className="size-5" /></Drawer.Close>}
          right={<Button variant="secondary" size="icon" className="size-11" aria-label={BUTTONS.turn} onClick={() => setTurns((turns + 1) % 4)}><RotateCw className="size-5" /></Button>}
        ><Drawer.Title ref={title} tabIndex={-1} className="title-4 outline-none">{t.shareTitle}</Drawer.Title></TopBar>
        {/* As wide as everything below it on a phone. */}
        <div className="relative mx-auto w-full md:col-start-1 md:row-span-3 md:row-start-1 md:max-w-[calc((100dvh-8rem)*0.8)] slim:col-start-1 slim:row-span-3 slim:row-start-1 slim:w-[calc((100dvh-4rem)*0.8)]">
          <canvas ref={poster} width={POSTER.width} height={POSTER.height} role="img" aria-label={`${t.poster}: ${small}${caption ? `. ${caption}` : ""}`} className="aspect-4/5 w-full rounded-2xl bg-card float" />
          {/* The same picture again, as a real one, so holding a finger on it offers to save it. */}
          {/* eslint-disable-next-line @next/next/no-img-element -- made on the device a moment ago */}
          {picture && <img src={picture} alt="" data-base-ui-swipe-ignore className="absolute inset-0 size-full rounded-2xl select-auto [-webkit-touch-callout:default]" />}
        </div>
        <div className="space-y-2 md:col-start-2 md:self-start slim:col-start-2 slim:self-start">
          <div className="flex items-end gap-1 rounded-2xl bg-card p-1.5 pl-4 float has-[textarea:focus-visible]:ring-3 has-[textarea:focus-visible]:ring-ring">
            <textarea ref={field} rows={2} value={caption} maxLength={LONGEST} aria-label={t.captionLabel} placeholder={busy || t.caption} enterKeyHint="done"
              onChange={(e) => { saying.cancel(); setWrong(""); setCaption(e.target.value.replace(/\n/g, " ")); }} onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); field.current?.blur(); } }}
              className="field-sizing-content max-h-28 min-h-11 min-w-0 flex-1 resize-none bg-transparent py-2.5 text-base leading-snug outline-none placeholder:text-muted-foreground" />
            {live && <MicButton saying={saying} label={BUTTONS.sayCaption} />}
          </div>
          {/* Only when something went wrong. The box itself says the rest. */}
          <p ref={status} role="status" className={wrong ? "scroll-mb-28 px-4 text-sm leading-snug text-muted-foreground" : "sr-only"}>{busy || wrong || (saved ? BUTTONS.saved : "")}</p>
        </div>
        <div className="sticky bottom-0 -mx-6 flex flex-wrap gap-2 bg-background px-6 pt-1 pb-[calc(1.25rem+env(safe-area-inset-bottom))] md:static md:col-start-2 md:mx-0 md:self-end md:p-0 slim:static slim:col-start-2 slim:mx-0 slim:self-end slim:p-0">
          {/* On an iPhone both are the same sheet, with "Save Image" in it. */}
          {!(apple && sharing) && <Button variant={sharing ? "secondary" : "default"} className="h-14 flex-1 text-base" disabled={!page} onClick={() => void save()}>{saved ? <Check /> : <Download />}{saved ? BUTTONS.saved : BUTTONS.save}</Button>}
          {sharing && <Button className="h-14 flex-1 text-base" disabled={!page} onClick={() => void share()}><ShareIcon />{apple ? BUTTONS.saveOrShare : BUTTONS.share}</Button>}
        </div>
      </Drawer.Content>
    </Drawer.Popup>
  );
}
