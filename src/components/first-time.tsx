"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Drawer } from "@base-ui/react/drawer";
import { ArrowLeft, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HELLO } from "@/lib/hello";
import { LANGUAGES, nameOf, type Lang } from "@/lib/languages";
import { drawing } from "@/lib/lessons";
import { inEnglish } from "@/lib/letters";
import { Wave } from "./wave";
import { Tilting } from "./sketch";
import { Glow } from "./glow";
import { Growing } from "./step";
import { ROUND } from "./rows";

const SHELL = drawing("shell")!;
/** What the voice would say while the shell is drawn, one for each step. */
const ALONG = ["Start with a few light shapes.", "Now the real outline.", "Bend the ribs around it.", "Time to shade.", "Soft layers, so it looks round.", "And that's your shell."];
/** The hello is a short file. The light moves with it at the pace of speech. */
const SPEECH = () => { const t = performance.now() / 1000; return { you: 0, app: 0.05 + 0.05 * Math.max(0, Math.sin(t * 8.1) * 0.6 + Math.sin(t * 13.7 + 1) * 0.4) * (0.6 + 0.4 * Math.sin(t * 2.3)) }; };

/** The hello plays from a small file, so it needs no key and no wait. */
function useHello() {
  const audio = useRef<HTMLAudioElement | null>(null), [on, setOn] = useState(false);
  const hush = () => { audio.current?.pause(); audio.current = null; setOn(false); };
  const say = (lang: Lang) => {
    hush(); const a = audio.current = new Audio(`/voices/hello/${lang}.mp3`), over = () => { if (audio.current === a) setOn(false); };
    a.onended = a.onerror = over; setOn(true); a.play().catch(over);
  };
  useEffect(() => () => { audio.current?.pause(); }, []);
  return { on, say, hush };
}

/** The shell draws itself on a sheet of paper, and the voice's words go along with it. */
function Drawn() {
  const [at, setAt] = useState(0);
  return (
    <div className="relative flex w-full max-w-104 flex-col items-center px-1 short:max-w-56 md:max-w-[min(28rem,100dvh-9.5rem)] low:max-w-60">
      <Growing drawing={SHELL} pace={1900} onStep={setAt} className="w-full bg-transparent! mix-blend-multiply" />
      <p className="relative -mt-6 flex min-h-13 max-w-full items-center short:w-max short:max-w-[calc(100vw-4rem)] gap-3 rounded-full bg-card px-5 float" aria-hidden><Wave on /><span key={at} className="animate-in font-medium duration-300 fade-in motion-reduce:animate-none">{ALONG[at]}</span></p>
    </div>
  );
}

/** The idea itself: the screen leans over, the page comes into view, and it says so. */
function Spot() {
  const says = "relative mt-4 flex min-h-13 max-w-full animate-in items-center gap-3 rounded-full bg-card px-5 font-medium float delay-1700 duration-500 fill-mode-both fade-in slide-in-from-bottom-2 motion-reduce:animate-none md:mt-6 short:mt-1 low:mt-1";
  return (
    <div className="flex w-full flex-col items-center px-4">
      <Tilting place="phone" className="w-full max-w-72 pointer-fine:hidden max-[23.4rem]:max-w-60 short:max-w-40 low:max-w-48" /><Tilting place="laptop" className="hidden w-full max-w-xl pointer-fine:block" />
      <p className={says} aria-hidden><Wave on />I can see your page.</p>
    </div>
  );
}

/** Which of the three moments this is. */
const Where = ({ at, className = "" }: { at: number; className?: string }) => <div className={`flex gap-1.5 ${className}`} role="img" aria-label={`${at + 1} of 3`}>{[0, 1, 2].map((i) => <span key={i} className={`h-1.5 rounded-full transition-[width,background-color] duration-300 ease-panel motion-reduce:transition-none ${i === at ? "w-6 bg-foreground" : "w-1.5 bg-foreground/20"}`} />)}</div>;

/** What the voice just said, large, in letters anyone can read and in its own. */
function Said({ lang, on, again }: { lang: Lang; on: boolean; again: () => void }) {
  return (
    <div className="flex w-full flex-col items-center gap-4 px-2 text-center short:gap-3">
      <button type="button" onClick={again} aria-label="Hear it again" className="grid size-14 place-items-center rounded-full bg-card float transition-transform duration-150 ease-out outline-none focus-visible:ring-3 focus-visible:ring-ring active:scale-96 motion-reduce:transition-none short:size-12">{on ? <Wave on /> : <Volume2 className="size-6" />}</button>
      <div key={lang} className="min-h-22 max-w-92 animate-in space-y-2 duration-300 fade-in motion-reduce:animate-none short:min-h-16" aria-live="polite">
        <p className="title-3 text-balance short:text-2xl low:text-2xl" lang={lang === "en-IN" ? lang : `${lang.slice(0, 2)}-Latn-IN`}>{lang === "en-IN" ? HELLO[lang] : inEnglish(HELLO[lang], lang)}</p>
        {lang !== "en-IN" && <p className="text-balance" lang={lang}>{HELLO[lang]}</p>}
      </div>
    </div>
  );
}

function Languages({ lang, onPick }: { lang: Lang; onPick: (l: Lang) => void }) {
  return (
    <fieldset className="flex flex-wrap gap-2">
      <legend className="sr-only">Language</legend>
      {(Object.keys(LANGUAGES) as Lang[]).map((l) => (
        <label key={l} className="relative flex h-11 cursor-pointer items-center gap-1.5 rounded-full bg-card px-4 font-medium float transition-colors duration-150 has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring md:bg-background">
          <input type="radio" name="hello" value={l} checked={l === lang} onChange={() => {}} onClick={() => onPick(l)} className="absolute inset-0 cursor-pointer appearance-none rounded-full outline-none" />
          {nameOf(l)}{l !== "en-IN" && <span className="font-normal opacity-65 max-[23.4rem]:hidden short:hidden low:hidden" lang={l}>{LANGUAGES[l]}</span>}
        </label>
      ))}
    </fieldset>
  );
}

/** Whether some of it is still below, so its lower edge fades out only then. */
function useMore() {
  const [more, setMore] = useState(false);
  const end = useCallback((e: HTMLElement | null) => { if (!e) return; const watch = new IntersectionObserver((all) => setMore(!all.at(-1)!.isIntersecting)); watch.observe(e); return () => watch.disconnect(); }, []);
  return { more, end };
}

/**
 * The first visit, in three short moments: what this is, hear it talk, and let it see the page. Then the catalog, where they choose what to draw.
 * On a phone it is a sheet that comes up from below and can be swiped away. On a wide screen it sits in the middle of the catalog. It can be skipped at any point and opened again from there.
 * Only the middle of it scrolls, when there is too little room. The light and the main button always stay where they are.
 */
export function FirstTime({ open, lang, live, onLang, onClose }: { open: boolean; lang: Lang; live: boolean; onLang: (l: Lang) => void; onClose: () => void }) {
  const [at, setAt] = useState(0), hello = useHello(), title = useRef<HTMLHeadingElement>(null), page = useRef<HTMLDivElement>(null), words = useRef<HTMLDivElement>(null), { more, end } = useMore();
  const go = (n: number) => { setAt(n); if (n === 1) hello.say(lang); else hello.hush(); };
  useEffect(() => { title.current?.focus({ preventScroll: true }); for (const e of [page.current, words.current]) e?.scrollTo(0, 0); }, [at]); // each moment is read out from its heading
  const leave = (then: () => void) => { hello.hush(); then(); };
  const heading = "title-2 text-balance outline-none short:text-3xl md:text-5xl lg:text-6xl low:text-3xl", about = "text-lg leading-snug text-muted-foreground text-pretty";
  return (
    <Drawer.Root open={open} disablePointerDismissal onOpenChange={(o) => { if (!o) leave(onClose); }} onOpenChangeComplete={(o) => { if (!o) setAt(0); }}>
      <Drawer.Portal>
        <Drawer.Backdrop className="fixed inset-0 z-40 bg-foreground/45 opacity-[calc(1-var(--drawer-swipe-progress))] transition-opacity duration-300 data-swiping:duration-0 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Drawer.Viewport className="fixed inset-0 z-50 flex items-end justify-center md:items-center">
        <Drawer.Popup initialFocus={() => { title.current?.focus({ preventScroll: true }); return false; }} className="relative isolate flex h-[min(48rem,100dvh-env(safe-area-inset-top)-1.75rem)] w-full touch-auto flex-col overflow-hidden rounded-t-[2.25rem] bg-[var(--sheet)] outline-none transition-[transform,opacity,scale] duration-400 ease-panel data-swiping:select-none data-swiping:duration-0 max-md:[transform:translateY(var(--drawer-swipe-movement-y))] max-md:data-ending-style:[transform:translateY(100%)] max-md:data-starting-style:[transform:translateY(100%)] md:h-[min(47rem,100dvh-3rem)] lg:h-[min(40rem,100dvh-3rem)] md:w-[min(62rem,100vw-3rem)] md:rounded-[2rem] md:duration-300 low:h-[calc(100dvh-1.5rem)] md:data-ending-style:scale-97 md:data-ending-style:opacity-0 md:data-starting-style:scale-97 md:data-starting-style:opacity-0 motion-reduce:transition-none">
          <div aria-hidden className="flex h-6 shrink-0 items-center justify-center md:hidden"><span className="h-1.5 w-10 rounded-full bg-foreground/15" /></div>
          <Glow turn={hello.on ? "app" : "either"} loud={SPEECH} />
          <Drawer.Content className="flex min-h-0 flex-1 flex-col md:grid md:grid-cols-2 md:grid-rows-[auto_minmax(0,1fr)_auto] md:p-3 low:grid-cols-[2fr_3fr]">
          <div className="hidden items-center justify-end md:col-start-2 md:row-start-1 md:flex md:pt-4 md:pr-5 md:pl-10 low:justify-between low:pt-0"><span className="hidden low:block"><Where at={at} /></span><Drawer.Close render={<Button variant="ghost" className="-mr-1 h-11 px-4 text-base text-muted-foreground" />}>Skip</Drawer.Close></div>

          {/* On a phone the picture and the words scroll together. On a wide screen only the words do, beside the picture. */}
          <div ref={page} className={`-mb-2 min-h-0 flex-1 scroll-pb-12 overflow-x-hidden overflow-y-auto overscroll-contain md:contents ${more ? "max-md:[mask-image:linear-gradient(to_top,transparent_0.5rem,#000_3rem)]" : ""}`}>
          <div className="flex min-h-full flex-col gap-5 px-3 pb-8 md:contents short:gap-3 short:pb-6">
          <div className="relative flex min-h-56 flex-1 items-center justify-center pt-10 pb-4 short:min-h-40 short:pt-9 short:pb-1 slim:min-h-12 slim:flex-none md:col-start-1 md:row-span-3 md:row-start-1 md:min-h-0 md:py-6 low:py-0">
            {/* Up here on a phone, where nothing ever scrolls over them. */}
            <Where at={at} className="absolute top-5 left-1/2 -translate-x-1/2 md:hidden" />
            {at > 0 && <Button variant="secondary" size="icon" className={`${ROUND} absolute! top-2 left-3`} onClick={() => go(at - 1)} aria-label="Back"><ArrowLeft /></Button>}
            <Drawer.Close render={<Button variant="ghost" className="absolute top-1 right-1 h-11 px-4 text-base text-muted-foreground md:hidden" />}>Skip</Drawer.Close>
            <div className="contents slim:hidden">{at === 0 ? <Drawn /> : at === 1 ? <Said lang={lang} on={hello.on} again={() => hello.say(lang)} /> : <Spot />}</div>
          </div>

          <div ref={words} className={`px-3 md:col-start-2 md:row-start-2 md:-mb-2 md:max-h-[calc(100%+0.5rem)] md:scroll-pb-12 md:self-center md:overflow-x-hidden md:overflow-y-auto md:overscroll-contain md:pt-6 md:pr-5 md:pb-8 md:pl-10 low:pt-1 ${more ? "md:[mask-image:linear-gradient(to_top,transparent_0.5rem,#000_3rem)]" : ""}`}>
            <div key={at} className="animate-in space-y-4 duration-300 fade-in slide-in-from-right-3 motion-reduce:animate-none short:space-y-3 low:space-y-2.5">
              {at === 0 && <>
                <Drawer.Title ref={title} tabIndex={-1} className={heading}>Learn to sketch, live</Drawer.Title>
                <Drawer.Description className={about}>Pick up a pencil and draw on real paper. It watches your page, listens and talks, all while you draw.</Drawer.Description>
              </>}
              {at === 1 && <>
                <Drawer.Title ref={title} tabIndex={-1} className={heading}>It speaks your language</Drawer.Title>
                <Drawer.Description className={about}>Eleven of them, out loud. Tap one to hear it.</Drawer.Description>
                <Languages lang={lang} onPick={(l) => { onLang(l); hello.say(l); }} />
              </>}
              {at === 2 && <>
                <Drawer.Title ref={title} tabIndex={-1} className={heading}>It sees what you draw</Drawer.Title>
                <Drawer.Description className={about}><span className="pointer-fine:hidden">Put your phone on a stand above your paper, or on a few books. Then just draw.</span><span className="hidden pointer-fine:inline">Tilt your screen down until it can see your whole page. Then just draw, and it helps you as you go.</span> {live ? "Your camera and voice go to Sarvam so it can help. This app does not save them." : "Live help is not connected yet. You can still follow every step on screen."}</Drawer.Description>
                <div className="hidden items-center gap-4 rounded-2xl bg-background p-3 pointer-fine:flex"><Code className="size-22 shrink-0 rounded-lg bg-paper p-1" /><p className="leading-snug text-pretty"><span className="font-medium">Even better on your phone.</span> <span className="text-muted-foreground">Scan to carry on there.</span></p></div>
              </>}
            </div>
            <div ref={end} aria-hidden />
          </div>
          </div>
          </div>

          <div className="relative space-y-4 px-6 pt-2 pb-[calc(1.25rem+env(safe-area-inset-bottom))] md:col-start-2 md:row-start-3 md:pt-0 md:pr-5 md:pb-4 md:pl-10 low:pb-1">
              <Where at={at} className="max-md:hidden low:hidden" />
              {at < 2 ? <Button className="h-14 w-full text-lg" onClick={() => go(at + 1)}>{at === 0 ? "Get started" : "Sounds good"}</Button> : <Button className="h-14 w-full text-lg" onClick={() => leave(onClose)}>Choose what to draw</Button>}
          </div>
          </Drawer.Content>
        </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

/** Opens the live site on a phone. The squares are the address https://pencil-and-brush.vercel.app, and nothing else. */
const Code = ({ className }: { className: string }) => <svg viewBox="0 0 31 31" className={className} role="img" aria-label="A code to scan that opens pencil-and-brush.vercel.app" shapeRendering="crispEdges"><path className="fill-island" d="M1 1h7v1h-7zM10 1h1v1h-1zM13 1h1v1h-1zM15 1h1v1h-1zM20 1h1v1h-1zM23 1h7v1h-7zM1 2h1v1h-1zM7 2h1v1h-1zM9 2h1v1h-1zM11 2h1v1h-1zM13 2h2v1h-2zM20 2h2v1h-2zM23 2h1v1h-1zM29 2h1v1h-1zM1 3h1v1h-1zM3 3h3v1h-3zM7 3h1v1h-1zM10 3h2v1h-2zM16 3h1v1h-1zM23 3h1v1h-1zM25 3h3v1h-3zM29 3h1v1h-1zM1 4h1v1h-1zM3 4h3v1h-3zM7 4h1v1h-1zM11 4h2v1h-2zM14 4h1v1h-1zM19 4h3v1h-3zM23 4h1v1h-1zM25 4h3v1h-3zM29 4h1v1h-1zM1 5h1v1h-1zM3 5h3v1h-3zM7 5h1v1h-1zM9 5h4v1h-4zM14 5h1v1h-1zM17 5h4v1h-4zM23 5h1v1h-1zM25 5h3v1h-3zM29 5h1v1h-1zM1 6h1v1h-1zM7 6h1v1h-1zM10 6h4v1h-4zM15 6h2v1h-2zM18 6h1v1h-1zM20 6h1v1h-1zM23 6h1v1h-1zM29 6h1v1h-1zM1 7h7v1h-7zM9 7h1v1h-1zM11 7h1v1h-1zM13 7h1v1h-1zM15 7h1v1h-1zM17 7h1v1h-1zM19 7h1v1h-1zM21 7h1v1h-1zM23 7h7v1h-7zM10 8h1v1h-1zM13 8h1v1h-1zM16 8h1v1h-1zM18 8h1v1h-1zM1 9h1v1h-1zM3 9h1v1h-1zM5 9h1v1h-1zM7 9h1v1h-1zM11 9h3v1h-3zM18 9h2v1h-2zM25 9h1v1h-1zM28 9h1v1h-1zM1 10h1v1h-1zM5 10h2v1h-2zM9 10h1v1h-1zM13 10h2v1h-2zM17 10h1v1h-1zM21 10h3v1h-3zM26 10h1v1h-1zM29 10h1v1h-1zM1 11h2v1h-2zM5 11h1v1h-1zM7 11h4v1h-4zM13 11h1v1h-1zM15 11h1v1h-1zM17 11h2v1h-2zM21 11h1v1h-1zM24 11h1v1h-1zM27 11h3v1h-3zM1 12h1v1h-1zM3 12h3v1h-3zM8 12h1v1h-1zM11 12h1v1h-1zM13 12h4v1h-4zM18 12h1v1h-1zM24 12h1v1h-1zM28 12h1v1h-1zM1 13h1v1h-1zM7 13h3v1h-3zM11 13h1v1h-1zM13 13h1v1h-1zM15 13h1v1h-1zM18 13h1v1h-1zM21 13h3v1h-3zM26 13h1v1h-1zM28 13h2v1h-2zM4 14h2v1h-2zM11 14h1v1h-1zM15 14h1v1h-1zM17 14h3v1h-3zM21 14h3v1h-3zM26 14h1v1h-1zM29 14h1v1h-1zM2 15h6v1h-6zM9 15h1v1h-1zM11 15h4v1h-4zM18 15h1v1h-1zM22 15h1v1h-1zM26 15h1v1h-1zM28 15h2v1h-2zM9 16h1v1h-1zM16 16h1v1h-1zM18 16h1v1h-1zM20 16h3v1h-3zM25 16h2v1h-2zM28 16h1v1h-1zM1 17h2v1h-2zM4 17h2v1h-2zM7 17h2v1h-2zM11 17h1v1h-1zM17 17h2v1h-2zM20 17h2v1h-2zM23 17h1v1h-1zM26 17h1v1h-1zM28 17h2v1h-2zM3 18h1v1h-1zM11 18h1v1h-1zM14 18h1v1h-1zM17 18h2v1h-2zM22 18h2v1h-2zM26 18h2v1h-2zM29 18h1v1h-1zM1 19h1v1h-1zM3 19h1v1h-1zM5 19h3v1h-3zM9 19h1v1h-1zM12 19h2v1h-2zM15 19h1v1h-1zM17 19h1v1h-1zM21 19h2v1h-2zM24 19h2v1h-2zM28 19h2v1h-2zM2 20h1v1h-1zM4 20h1v1h-1zM6 20h1v1h-1zM8 20h1v1h-1zM11 20h2v1h-2zM14 20h2v1h-2zM17 20h5v1h-5zM26 20h1v1h-1zM28 20h1v1h-1zM1 21h1v1h-1zM3 21h1v1h-1zM5 21h9v1h-9zM15 21h4v1h-4zM21 21h5v1h-5zM9 22h2v1h-2zM13 22h1v1h-1zM15 22h1v1h-1zM18 22h4v1h-4zM25 22h1v1h-1zM27 22h3v1h-3zM1 23h7v1h-7zM10 23h3v1h-3zM14 23h1v1h-1zM17 23h5v1h-5zM23 23h1v1h-1zM25 23h2v1h-2zM28 23h2v1h-2zM1 24h1v1h-1zM7 24h1v1h-1zM10 24h1v1h-1zM12 24h1v1h-1zM16 24h3v1h-3zM21 24h1v1h-1zM25 24h2v1h-2zM29 24h1v1h-1zM1 25h1v1h-1zM3 25h3v1h-3zM7 25h1v1h-1zM9 25h3v1h-3zM13 25h1v1h-1zM16 25h3v1h-3zM21 25h5v1h-5zM29 25h1v1h-1zM1 26h1v1h-1zM3 26h3v1h-3zM7 26h1v1h-1zM10 26h1v1h-1zM17 26h2v1h-2zM20 26h2v1h-2zM24 26h2v1h-2zM27 26h3v1h-3zM1 27h1v1h-1zM3 27h3v1h-3zM7 27h1v1h-1zM9 27h1v1h-1zM11 27h1v1h-1zM15 27h1v1h-1zM18 27h3v1h-3zM24 27h3v1h-3zM29 27h1v1h-1zM1 28h1v1h-1zM7 28h1v1h-1zM10 28h2v1h-2zM14 28h9v1h-9zM24 28h1v1h-1zM28 28h1v1h-1zM1 29h7v1h-7zM9 29h1v1h-1zM11 29h1v1h-1zM17 29h2v1h-2zM20 29h4v1h-4zM25 29h2v1h-2zM28 29h2v1h-2z" /></svg>;
