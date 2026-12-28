/** Moves while the app speaks. */
export function Wave({ on }: { on: boolean }) {
  return <span className="flex h-5 shrink-0 items-center gap-0.5" aria-hidden>{[9, 14, 18, 11, 16].map((h, i) => <i key={i} className={`w-0.75 rounded-full bg-light transition-transform duration-200 ease-out ${on ? "animate-wave motion-reduce:animate-none" : "scale-y-50"}`} style={{ height: h, animationDelay: `${i * -170}ms` }} />)}</span>;
}
