"use client";
import { useEffect, useRef, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { ArrowLeft, Check, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HELLO } from "@/lib/hello";
import { LANGUAGES, nameOf, type Lang } from "@/lib/languages";
import { drawing } from "@/lib/lessons";
import { inEnglish } from "@/lib/letters";
import { Wave } from "./notch";
import { LaptopPicture, SetupPicture } from "./sketch";
import { Growing, Step } from "./step";

const SHELL = drawing("shell")!;
/** What the voice would say while the shell is drawn, one for each step. */
const ALONG = ["Start with a few light shapes.", "Now the real outline.", "Bend the ribs around it.", "Time to shade.", "Soft layers, so it looks round.", "And that's your shell."];
const TINTS = ["bg-peach", "bg-sky", "bg-forest/15"];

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
    <div className="relative flex w-full max-w-88 flex-col items-center px-6 short:max-w-56 md:max-w-md">
      <Growing drawing={SHELL} pace={1900} onStep={setAt} className="w-full -rotate-2 rounded-2xl shadow-lg" />
      <p className="relative -mt-7 flex min-h-13 items-center gap-3 rounded-full whitespace-nowrap bg-island px-5 text-island-foreground" aria-hidden><Wave on /><span key={at} className="animate-in font-medium duration-300 fade-in motion-reduce:animate-none">{ALONG[at]}</span></p>
    </div>
  );
}

/** How to set it up. A wide screen has room to show what the camera sees too: the whole page, with its four corners. */
function Spot() {
  return (
    <div className="flex w-full flex-col items-center gap-8 px-6">
      <div className="hidden flex-col items-center md:flex">
        <div className="relative aspect-4/3 w-68 rounded-3xl bg-island" aria-hidden>
          <div className="absolute inset-6 flex justify-center"><Step drawing={SHELL} step={2} label="" className="h-full rotate-3 rounded-sm" /></div>
          {["top-3 left-3 rounded-tl-xl border-t-3 border-l-3", "top-3 right-3 rounded-tr-xl border-t-3 border-r-3", "bottom-3 left-3 rounded-bl-xl border-b-3 border-l-3", "right-3 bottom-3 rounded-br-xl border-r-3 border-b-3"].map((c) => <i key={c} className={`absolute size-6 animate-pulse border-light motion-reduce:animate-none ${c}`} />)}
        </div>
        <p className="mt-2 font-medium">I can see your page</p>
      </div>
      <SetupPicture className="w-full max-w-88 pointer-fine:hidden" /><LaptopPicture className="hidden w-full max-w-80 pointer-fine:block" />
    </div>
  );
}

/** What the voice just said, large, in letters anyone can read and in its own. */
function Said({ lang, on, again }: { lang: Lang; on: boolean; again: () => void }) {
  return (
    <div className="flex w-full flex-col items-center gap-5 px-6 text-center text-sky-foreground short:gap-3">
      <button type="button" onClick={again} aria-label="Hear it again" className="grid size-16 place-items-center rounded-full bg-island text-island-foreground transition-transform duration-150 ease-out outline-none focus-visible:ring-3 focus-visible:ring-ring active:scale-96 motion-reduce:transition-none short:size-12">{on ? <Wave on /> : <Volume2 className="size-6" />}</button>
      <div key={lang} className="min-h-28 max-w-80 animate-in space-y-2 duration-300 fade-in motion-reduce:animate-none short:min-h-20" aria-live="polite">
        <p className="font-heading text-3xl leading-tight font-medium tracking-tight text-balance short:text-2xl" lang={lang === "en-IN" ? lang : `${lang.slice(0, 2)}-Latn-IN`}>{lang === "en-IN" ? HELLO[lang] : inEnglish(HELLO[lang], lang)}</p>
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
        <label key={l} className="relative flex h-11 cursor-pointer items-center gap-1.5 rounded-full bg-card px-4 font-medium transition-colors duration-150 has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring md:bg-background">
          <input type="radio" name="hello" value={l} checked={l === lang} onChange={() => {}} onClick={() => onPick(l)} className="absolute inset-0 cursor-pointer appearance-none rounded-full outline-none" />
          {nameOf(l)}{l !== "en-IN" && <span className="font-normal opacity-65 short:hidden" lang={l}>{LANGUAGES[l]}</span>}
        </label>
      ))}
    </fieldset>
  );
}

const Need = ({ children }: { children: React.ReactNode }) => <li className="flex gap-3 text-lg leading-snug text-pretty"><span aria-hidden className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-forest text-forest-foreground"><Check className="size-3.5" strokeWidth={3} /></span><span>{children}</span></li>;

/**
 * The first visit, in three short moments: what this is, hear it talk, set your spot. Then straight into the first drawing.
 * It fills a phone, and sits in the middle of the catalog on a wide screen. It can be skipped at any point and opened again from the catalog.
 */
export function FirstTime({ open, lang, live, onLang, onClose, onStart }: { open: boolean; lang: Lang; live: boolean; onLang: (l: Lang) => void; onClose: () => void; onStart: () => void }) {
  const [at, setAt] = useState(0), hello = useHello(), title = useRef<HTMLHeadingElement>(null);
  const go = (n: number) => { setAt(n); if (n === 1) hello.say(lang); else hello.hush(); };
  useEffect(() => { title.current?.focus({ preventScroll: true }); }, [at]); // each moment is read out from its heading
  const leave = (then: () => void) => { hello.hush(); then(); };
  const heading = "font-heading text-4xl leading-none font-medium tracking-tight text-balance outline-none short:text-3xl md:text-5xl", words = "text-lg leading-snug text-muted-foreground text-pretty";
  return (
    <Dialog.Root open={open} disablePointerDismissal onOpenChange={(o) => { if (!o) leave(onClose); }} onOpenChangeComplete={(o) => { if (!o) setAt(0); }}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-foreground/45 transition-opacity duration-300 data-ending-style:opacity-0 data-starting-style:opacity-0 max-md:hidden" />
        <Dialog.Popup initialFocus={title} className="fixed inset-0 z-50 flex flex-col gap-5 overflow-y-auto bg-background p-3 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-0 md:pb-3 outline-none md:inset-auto md:top-1/2 md:left-1/2 md:grid md:h-[min(40rem,100dvh-3rem)] md:w-[min(62rem,100vw-3rem)] md:-translate-x-1/2 md:-translate-y-1/2 md:grid-cols-2 md:gap-0 md:rounded-[2rem] md:bg-card md:p-3 md:transition-[opacity,scale] md:duration-300 md:ease-panel md:data-ending-style:scale-97 md:data-ending-style:opacity-0 md:data-starting-style:scale-97 md:data-starting-style:opacity-0 motion-reduce:transition-none">
          <div className={`relative flex min-h-64 flex-1 items-center justify-center overflow-hidden rounded-3xl py-14 transition-colors duration-500 short:min-h-44 short:py-3 md:min-h-0 md:py-6 ${TINTS[at]}`}>
            {at > 0 && <Button variant="secondary" size="icon" className="absolute top-3 left-3 size-11 bg-card" onClick={() => go(at - 1)} aria-label="Back"><ArrowLeft /></Button>}
            <Dialog.Close render={<Button variant="ghost" className="absolute top-3 right-3 h-11 px-4 text-base md:hidden" />}>Skip</Dialog.Close>
            {at === 0 ? <Drawn /> : at === 1 ? <Said lang={lang} on={hello.on} again={() => hello.say(lang)} /> : <Spot />}
          </div>

          <div className="flex flex-col justify-between gap-6 px-3 md:min-h-0 md:py-4 md:pr-5 md:pl-10">
            <div className="hidden justify-end md:flex"><Dialog.Close render={<Button variant="ghost" className="-mr-1 h-11 px-4 text-base text-muted-foreground" />}>Skip</Dialog.Close></div>
            <div key={at} className="animate-in space-y-4 duration-300 fade-in slide-in-from-right-3 motion-reduce:animate-none">
              {at === 0 && <>
                <Dialog.Title ref={title} tabIndex={-1} className={heading}>Anyone can begin</Dialog.Title>
                <Dialog.Description className={words}>You draw on real paper. Pencil and Brush looks at your page and talks you through it, one small step at a time.</Dialog.Description>
              </>}
              {at === 1 && <>
                <Dialog.Title ref={title} tabIndex={-1} className={heading}>Hear it say hello</Dialog.Title>
                <Dialog.Description className={words}>Pick the language you want to draw in. You can switch any time, just ask.</Dialog.Description>
                <Languages lang={lang} onPick={(l) => { onLang(l); hello.say(l); }} />
              </>}
              {at === 2 && <>
                <Dialog.Title ref={title} tabIndex={-1} className={heading}><span className="pointer-fine:hidden">Phone above, hands free</span><span className="hidden pointer-fine:inline">Tilt your screen down</span></Dialog.Title>
                <Dialog.Description className="sr-only">What you need before you start</Dialog.Description>
                <ul className="space-y-3">
                  <Need>Any paper and any pencil.</Need>
                  <Need><span className="pointer-fine:hidden">Rest your phone above the page, on some books or a stand, with the back camera looking down.</span><span className="hidden pointer-fine:inline">Tilt your screen until the camera sees the whole page.</span></Need>
                  <Need>Keep all four corners in view.</Need>
                </ul>
                <div className="hidden items-center gap-4 rounded-2xl bg-background p-3 pointer-fine:flex"><Code className="size-22 shrink-0 rounded-lg bg-paper p-1" /><p className="leading-snug text-pretty"><span className="font-medium">It&apos;s best on a phone.</span> <span className="text-muted-foreground">Scan this to open it on yours.</span></p></div>
              </>}
            </div>
            <div className="sticky bottom-0 -mx-3 space-y-4 bg-background px-3 pt-2 pb-[calc(1.25rem+env(safe-area-inset-bottom))] md:static md:mx-0 md:bg-transparent md:p-0">
              <div className="flex justify-center gap-1.5 md:justify-start" role="img" aria-label={`${at + 1} of 3`}>{TINTS.map((t, i) => <span key={t} className={`h-1.5 rounded-full transition-[width,background-color] duration-300 ease-panel motion-reduce:transition-none ${i === at ? "w-6 bg-foreground" : "w-1.5 bg-foreground/20"}`} />)}</div>
              {at < 2 ? <Button className="h-14 w-full text-lg" onClick={() => go(at + 1)}>{at === 0 ? "Get started" : "Sounds good"}</Button> : <>
                <div className="flex gap-2 max-md:flex-col"><Button className="h-14 flex-1 text-lg max-md:flex-none" onClick={() => leave(onStart)}>Start drawing</Button><Button variant="secondary" className="h-14 flex-1 text-lg max-md:flex-none" onClick={() => leave(onClose)}>Look around first</Button></div>
                <p className="text-sm text-muted-foreground">{live ? "While you draw, your camera and voice go to Sarvam so it can see and hear you. This app does not save them." : "Live help is not connected yet. You can still follow every step on screen."}</p>
              </>}
            </div>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Opens the live site on a phone. The squares are the address https://pencil-and-brush.vercel.app, and nothing else. */
const Code = ({ className }: { className: string }) => <svg viewBox="0 0 31 31" className={className} role="img" aria-label="A code to scan that opens pencil-and-brush.vercel.app" shapeRendering="crispEdges"><path className="fill-island" d="M1 1h7v1h-7zM10 1h1v1h-1zM13 1h1v1h-1zM15 1h1v1h-1zM20 1h1v1h-1zM23 1h7v1h-7zM1 2h1v1h-1zM7 2h1v1h-1zM9 2h1v1h-1zM11 2h1v1h-1zM13 2h2v1h-2zM20 2h2v1h-2zM23 2h1v1h-1zM29 2h1v1h-1zM1 3h1v1h-1zM3 3h3v1h-3zM7 3h1v1h-1zM10 3h2v1h-2zM16 3h1v1h-1zM23 3h1v1h-1zM25 3h3v1h-3zM29 3h1v1h-1zM1 4h1v1h-1zM3 4h3v1h-3zM7 4h1v1h-1zM11 4h2v1h-2zM14 4h1v1h-1zM19 4h3v1h-3zM23 4h1v1h-1zM25 4h3v1h-3zM29 4h1v1h-1zM1 5h1v1h-1zM3 5h3v1h-3zM7 5h1v1h-1zM9 5h4v1h-4zM14 5h1v1h-1zM17 5h4v1h-4zM23 5h1v1h-1zM25 5h3v1h-3zM29 5h1v1h-1zM1 6h1v1h-1zM7 6h1v1h-1zM10 6h4v1h-4zM15 6h2v1h-2zM18 6h1v1h-1zM20 6h1v1h-1zM23 6h1v1h-1zM29 6h1v1h-1zM1 7h7v1h-7zM9 7h1v1h-1zM11 7h1v1h-1zM13 7h1v1h-1zM15 7h1v1h-1zM17 7h1v1h-1zM19 7h1v1h-1zM21 7h1v1h-1zM23 7h7v1h-7zM10 8h1v1h-1zM13 8h1v1h-1zM16 8h1v1h-1zM18 8h1v1h-1zM1 9h1v1h-1zM3 9h1v1h-1zM5 9h1v1h-1zM7 9h1v1h-1zM11 9h3v1h-3zM18 9h2v1h-2zM25 9h1v1h-1zM28 9h1v1h-1zM1 10h1v1h-1zM5 10h2v1h-2zM9 10h1v1h-1zM13 10h2v1h-2zM17 10h1v1h-1zM21 10h3v1h-3zM26 10h1v1h-1zM29 10h1v1h-1zM1 11h2v1h-2zM5 11h1v1h-1zM7 11h4v1h-4zM13 11h1v1h-1zM15 11h1v1h-1zM17 11h2v1h-2zM21 11h1v1h-1zM24 11h1v1h-1zM27 11h3v1h-3zM1 12h1v1h-1zM3 12h3v1h-3zM8 12h1v1h-1zM11 12h1v1h-1zM13 12h4v1h-4zM18 12h1v1h-1zM24 12h1v1h-1zM28 12h1v1h-1zM1 13h1v1h-1zM7 13h3v1h-3zM11 13h1v1h-1zM13 13h1v1h-1zM15 13h1v1h-1zM18 13h1v1h-1zM21 13h3v1h-3zM26 13h1v1h-1zM28 13h2v1h-2zM4 14h2v1h-2zM11 14h1v1h-1zM15 14h1v1h-1zM17 14h3v1h-3zM21 14h3v1h-3zM26 14h1v1h-1zM29 14h1v1h-1zM2 15h6v1h-6zM9 15h1v1h-1zM11 15h4v1h-4zM18 15h1v1h-1zM22 15h1v1h-1zM26 15h1v1h-1zM28 15h2v1h-2zM9 16h1v1h-1zM16 16h1v1h-1zM18 16h1v1h-1zM20 16h3v1h-3zM25 16h2v1h-2zM28 16h1v1h-1zM1 17h2v1h-2zM4 17h2v1h-2zM7 17h2v1h-2zM11 17h1v1h-1zM17 17h2v1h-2zM20 17h2v1h-2zM23 17h1v1h-1zM26 17h1v1h-1zM28 17h2v1h-2zM3 18h1v1h-1zM11 18h1v1h-1zM14 18h1v1h-1zM17 18h2v1h-2zM22 18h2v1h-2zM26 18h2v1h-2zM29 18h1v1h-1zM1 19h1v1h-1zM3 19h1v1h-1zM5 19h3v1h-3zM9 19h1v1h-1zM12 19h2v1h-2zM15 19h1v1h-1zM17 19h1v1h-1zM21 19h2v1h-2zM24 19h2v1h-2zM28 19h2v1h-2zM2 20h1v1h-1zM4 20h1v1h-1zM6 20h1v1h-1zM8 20h1v1h-1zM11 20h2v1h-2zM14 20h2v1h-2zM17 20h5v1h-5zM26 20h1v1h-1zM28 20h1v1h-1zM1 21h1v1h-1zM3 21h1v1h-1zM5 21h9v1h-9zM15 21h4v1h-4zM21 21h5v1h-5zM9 22h2v1h-2zM13 22h1v1h-1zM15 22h1v1h-1zM18 22h4v1h-4zM25 22h1v1h-1zM27 22h3v1h-3zM1 23h7v1h-7zM10 23h3v1h-3zM14 23h1v1h-1zM17 23h5v1h-5zM23 23h1v1h-1zM25 23h2v1h-2zM28 23h2v1h-2zM1 24h1v1h-1zM7 24h1v1h-1zM10 24h1v1h-1zM12 24h1v1h-1zM16 24h3v1h-3zM21 24h1v1h-1zM25 24h2v1h-2zM29 24h1v1h-1zM1 25h1v1h-1zM3 25h3v1h-3zM7 25h1v1h-1zM9 25h3v1h-3zM13 25h1v1h-1zM16 25h3v1h-3zM21 25h5v1h-5zM29 25h1v1h-1zM1 26h1v1h-1zM3 26h3v1h-3zM7 26h1v1h-1zM10 26h1v1h-1zM17 26h2v1h-2zM20 26h2v1h-2zM24 26h2v1h-2zM27 26h3v1h-3zM1 27h1v1h-1zM3 27h3v1h-3zM7 27h1v1h-1zM9 27h1v1h-1zM11 27h1v1h-1zM15 27h1v1h-1zM18 27h3v1h-3zM24 27h3v1h-3zM29 27h1v1h-1zM1 28h1v1h-1zM7 28h1v1h-1zM10 28h2v1h-2zM14 28h9v1h-9zM24 28h1v1h-1zM28 28h1v1h-1zM1 29h7v1h-7zM9 29h1v1h-1zM11 29h1v1h-1zM17 29h2v1h-2zM20 29h4v1h-4zM25 29h2v1h-2zM28 29h2v1h-2z" /></svg>;
