"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowDown } from "lucide-react";

/** The main buttons of a page that scrolls. They stay at the lower end of the screen, and the page fades out behind them. While there is more of it below, an arrow says so. It lies over the page, so nothing moves when it goes, and the page is hidden behind it, so it never lies over words. */
export function Bar({ children }: { children: React.ReactNode }) {
  const end = useRef<HTMLDivElement>(null), bar = useRef<HTMLDivElement>(null), [more, setMore] = useState(false);
  useEffect(() => {
    // What is behind the bar counts as not seen yet.
    const watch = new IntersectionObserver(([e]) => setMore(!e.isIntersecting && e.boundingClientRect.top > 0), { rootMargin: `0px 0px ${40 - (bar.current?.offsetHeight ?? 0)}px 0px` });
    watch.observe(end.current!); return () => watch.disconnect();
  }, []);
  const down = () => scrollBy({ top: innerHeight * 0.6, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  return (
    <>
      <div ref={end} aria-hidden />
      <div ref={bar} className="bar pointer-events-none sticky bottom-0 z-10 -mx-6 mt-auto bg-linear-to-t from-background from-[calc(100%-4rem)] to-transparent px-6 pt-16 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div aria-hidden className={`absolute inset-x-0 top-0 h-16 bg-background transition-opacity duration-200 before:absolute before:inset-x-0 before:bottom-full before:h-6 before:bg-linear-to-t before:from-background before:to-transparent motion-reduce:transition-none ${more ? "opacity-100" : "opacity-0"}`} />
        <button type="button" tabIndex={-1} aria-hidden onClick={down} className={`absolute top-1 left-1/2 flex size-11 -translate-x-1/2 items-center justify-center rounded-full bg-card shadow-md transition-opacity duration-200 motion-reduce:transition-none ${more ? "pointer-events-auto opacity-100" : "opacity-0"}`}><ArrowDown className="size-5" /></button>
        <div className="pointer-events-auto">{children}</div>
      </div>
    </>
  );
}
