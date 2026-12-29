"use client";
import type { Tone } from "@/lib/lessons";
import { PENCIL, PENCILS, type Pencil } from "@/lib/pencils";
import { ROW, Rows, Tick } from "./rows";

/** One square out of a row of them in a single picture. */
const cell = (file: string, i: number, n: number) => ({ backgroundImage: `url(${file})`, backgroundSize: `${n * 100}% 100%`, backgroundPosition: `${(i / (n - 1)) * 100}% 0` });

/** Which pencils they have, each beside the grey it makes. Nothing has to be ticked. */
export function Pencils({ have, onChange }: { have: Pencil[]; onChange: (have: Pencil[]) => void }) {
  return (
    <Rows label="Which pencils do you have?" about="It's printed on the side. The tips will be for the ones you pick, and any one is enough to start.">
        {PENCILS.map((p, i) => { const on = have.includes(p); return (
          <button key={p} type="button" aria-pressed={on} onClick={() => onChange(on ? have.filter((x) => x !== p) : PENCILS.filter((x) => x === p || have.includes(x)))}
            className={ROW}>
            <span aria-hidden className="size-11 shrink-0 rounded-xl bg-paper ring-1 ring-foreground/10" style={cell("/pencils.webp", i, PENCILS.length)} />
            <span className="min-w-0 flex-1"><span className="block">{PENCIL[p].name}</span><span className="block text-sm text-muted-foreground">{PENCIL[p].about}</span></span>
            <Tick on={on} />
          </button>
        ); })}
    </Rows>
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
