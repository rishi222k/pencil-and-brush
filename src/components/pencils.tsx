"use client";
import type { Tone } from "@/lib/lessons";
import { PENCIL, PENCILS, type Pencil } from "@/lib/pencils";

/** One square out of a row of them in a single picture. */
const cell = (file: string, i: number, n: number) => ({ backgroundImage: `url(${file})`, backgroundSize: `${n * 100}% 100%`, backgroundPosition: `${(i / (n - 1)) * 100}% 0` });

/** Which pencils they have, each beside the grey it makes. Nothing has to be ticked. */
export function Pencils({ have, onChange }: { have: Pencil[]; onChange: (have: Pencil[]) => void }) {
  return (
    <fieldset className="space-y-2">
      <legend className="font-medium">Which pencils do you have?</legend>
      <p className="text-muted-foreground">It&apos;s printed on the side. The tips will be for the ones you pick, and any one is enough to start.</p>
      <div className="grid grid-cols-2 gap-2 pt-1">
        {PENCILS.map((p, i) => { const on = have.includes(p); return (
          <button key={p} type="button" aria-pressed={on} onClick={() => onChange(on ? have.filter((x) => x !== p) : PENCILS.filter((x) => x === p || have.includes(x)))}
            className={`flex min-h-16 items-center gap-3 rounded-2xl bg-card p-2.5 text-left leading-tight outline-none transition-shadow duration-150 focus-visible:ring-3 focus-visible:ring-ring ${on ? "ring-2 ring-foreground" : "float"}`}>
            <span aria-hidden className="size-11 shrink-0 rounded-xl bg-paper ring-1 ring-foreground/10" style={cell("/pencils.webp", i, PENCILS.length)} />
            <span className="min-w-0"><span className="block font-medium">{PENCIL[p].name}</span><span className="block text-sm text-muted-foreground">{PENCIL[p].about}</span></span>
          </button>
        ); })}
      </div>
    </fieldset>
  );
}

/** Four greys, light to dark, with a line under the ones this step is about. */
export function HowDark({ tone, label }: { tone: Tone; label: string }) {
  return (
    <span role="img" aria-label={`${label}: ${tone[0] === tone[1] ? tone[0] : `${tone[0]} to ${tone[1]}`} out of 4`} className="flex shrink-0 items-center gap-1">
      <span aria-hidden className="mr-1.5 text-sm text-muted-foreground max-sm:in-[[lang$=-Latn-IN]]:hidden">{label}</span>
      {[1, 2, 3, 4].map((n) => { const on = n >= tone[0] && n <= tone[1]; return (
        <span key={n} className="space-y-0.5"><span className={`block size-5 rounded-md bg-paper ring-1 ring-foreground/10 ${on ? "" : "opacity-35"}`} style={cell("/tones.webp", n - 1, 4)} /><span className={`block h-0.5 rounded-full ${on ? "bg-light" : ""}`} /></span>
      ); })}
    </span>
  );
}
