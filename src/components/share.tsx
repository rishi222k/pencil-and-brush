"use client";
import { useEffect, useRef, useState } from "react";
import { Drawer } from "@base-ui/react/drawer";
import { Download, RotateCw, Share as ShareIcon, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { post } from "@/lib/api";
import { LONGEST } from "@/lib/caption";
import type { Lang } from "@/lib/languages";
import { BUTTONS } from "@/lib/lesson-text";
import type { Drawing } from "@/lib/lessons";
import { pageText } from "@/lib/page-text";
import { canShare, fileOf, lookOf, pageOf, paint, POSTER } from "@/lib/poster";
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
      <Drawer.Trigger render={<Button variant="outline" className="h-14 w-full border-transparent bg-card text-base" />}><ShareIcon />{BUTTONS.shareThis}</Drawer.Trigger>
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
  const t = pageText(lang), title = useRef<HTMLHeadingElement>(null), poster = useRef<HTMLCanvasElement>(null), field = useRef<HTMLTextAreaElement>(null);
  const [page, setPage] = useState<HTMLCanvasElement | null>(null), [says, setSays] = useState(""), [sharing] = useState(canShare);
  const small = `${drawing.title}, ${new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}`, name = `pencil-and-brush-${drawing.id}.jpg`;

  useEffect(() => { let gone = false; pageOf(shot, turns).then((c) => { if (!gone) setPage(c); }, () => { if (!gone) setSays(t.noPicture); }); return () => { gone = true; }; }, [shot, turns, t.noPicture]);
  /** The picture as a file, made a moment after each change. An iPhone only opens its share sheet straight from a tap, so it has to be ready before that. */
  const file = useRef<Promise<File> | null>(null);
  useEffect(() => {
    if (!page) return; let gone = false; const c = poster.current!;
    const painted = paint(c, page, caption, small, lookOf(title.current!), () => gone);
    const ready = file.current = painted.then(async (done) => { if (!done) throw new Error("Changed"); await new Promise((ok) => setTimeout(ok, 200)); if (gone) throw new Error("Changed"); return fileOf(c, name); });
    ready.catch(() => {}); return () => { gone = true; };
  }, [page, caption, small, name]);
  /** The newest one, also when they tap while it is still being made. */
  const newest = async () => { for (;;) { const f = file.current; if (!f) throw new Error("No picture"); try { return await f; } catch (e) { if (f === file.current) throw e; } } };

  const saying = useSaying({
    limits: LIMITS, before: () => { onQuiet(); setSays(""); },
    send: async (audio, signal) => { const r = await post<{ caption?: string }>("caption", { audio, lang, latin, lesson: drawing.id }, signal); if (signal.aborted) return; if (r.caption) { setCaption(r.caption); setSays(t.check); } else setSays(t.captionNotHeard); },
    miss: (why) => setSays(why === "mic" ? t.captionNoMic : why === "nothing" ? t.captionNotHeard : t.captionFailed),
  });
  const share = async () => {
    setSays(""); saying.cancel();
    try { await navigator.share({ files: [await newest()] }); } catch (e) { if (!(e instanceof DOMException && e.name === "AbortError")) setSays(t.noShare); } // closing the share sheet is no failure
  };
  const save = async () => {
    saying.cancel();
    try { const url = URL.createObjectURL(await newest()); Object.assign(document.createElement("a"), { href: url, download: name }).click(); setTimeout(() => URL.revokeObjectURL(url), 60_000); setSays(t.saved); } catch { setSays(t.noPicture); }
  };
  const usual = live ? t.stays : t.staysTyped, busy = saying.now === "hearing" ? t.sayNow : saying.now === "sent" ? t.writing : "";
  return (
    <Drawer.Popup initialFocus={title} className="max-h-[calc(100dvh-env(safe-area-inset-top)-0.75rem)] w-full touch-auto overflow-y-auto overscroll-contain rounded-t-[2rem] bg-background outline-none transition-[transform,opacity,scale] duration-400 ease-panel data-swiping:select-none data-swiping:duration-0 max-md:[transform:translateY(var(--drawer-swipe-movement-y))] max-md:data-ending-style:[transform:translateY(100%)] max-md:data-starting-style:[transform:translateY(100%)] md:w-[min(54rem,100vw-3rem)] md:rounded-[2rem] md:duration-300 md:data-ending-style:scale-97 md:data-ending-style:opacity-0 md:data-starting-style:scale-97 md:data-starting-style:opacity-0 motion-reduce:transition-none">
      <div aria-hidden className="flex h-5 items-center justify-center md:hidden"><span className="h-1.5 w-10 rounded-full bg-foreground/15" /></div>
      <Drawer.Content className="grid gap-4 px-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] md:grid-cols-2 md:grid-rows-[auto_auto_1fr] md:gap-x-10 md:p-8">
        <div className="flex items-center justify-between gap-3 md:col-start-2">
          <Drawer.Title ref={title} tabIndex={-1} className="font-heading text-2xl leading-tight font-medium tracking-tight outline-none md:text-4xl">{t.shareTitle}</Drawer.Title>
          <Drawer.Close render={<Button variant="secondary" size="icon" className="-mr-2 size-11" aria-label={BUTTONS.close} />}><X className="size-5" /></Drawer.Close>
        </div>
        <div className="relative mx-auto w-full max-w-[calc(46dvh*0.8)] md:col-start-1 md:row-span-3 md:row-start-1 md:max-w-[calc((100dvh-8rem)*0.8)]">
          <canvas ref={poster} width={POSTER.width} height={POSTER.height} role="img" aria-label={`${t.poster}: ${small}${caption ? `. ${caption}` : ""}`} className="aspect-4/5 w-full rounded-2xl bg-card shadow-sm" />
          <Button variant="secondary" size="icon" className="absolute top-2 right-2 size-11 bg-background/85" aria-label={BUTTONS.turn} onClick={() => setTurns((turns + 1) % 4)}><RotateCw className="size-5" /></Button>
        </div>
        <div className="space-y-2 md:col-start-2 md:self-start">
          <div className="flex items-end gap-1 rounded-3xl bg-card p-1.5 pl-4 has-[textarea:focus-visible]:ring-3 has-[textarea:focus-visible]:ring-ring">
            <textarea ref={field} rows={2} value={caption} maxLength={LONGEST} aria-label={t.captionLabel} placeholder={saying.now === "idle" ? (live ? t.caption : t.captionTyped) : busy || undefined} enterKeyHint="done"
              onChange={(e) => { saying.cancel(); setSays(""); setCaption(e.target.value.replace(/\n/g, " ")); }} onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); field.current?.blur(); } }}
              className="min-h-14 min-w-0 flex-1 resize-none bg-transparent py-1.5 text-lg leading-snug outline-none placeholder:text-muted-foreground" />
            {live && <MicButton saying={saying} label={BUTTONS.sayCaption} />}
          </div>
          <p role="status" className="min-h-[2lh] text-sm leading-snug text-muted-foreground text-pretty">{busy || says || usual}</p>
        </div>
        <div className="flex gap-2 md:col-start-2 md:self-end">
          <Button variant={sharing ? "secondary" : "default"} className="h-14 flex-1 text-base" disabled={!page} onClick={() => void save()}><Download />{BUTTONS.save}</Button>
          {sharing && <Button className="h-14 flex-1 text-base" disabled={!page} onClick={() => void share()}><ShareIcon />{BUTTONS.share}</Button>}
        </div>
      </Drawer.Content>
    </Drawer.Popup>
  );
}
