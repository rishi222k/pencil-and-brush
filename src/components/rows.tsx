import { Check } from "lucide-react";
import { cn } from "cn";

/**
 * The parts every screen is built from, so the same thing always looks the same.
 * One bar at the top: a round button on the left, the name in the middle, and at most one more round button on the right.
 * Choices are rows in one white card. A pill only says something, and can never be tapped.
 */
export function TopBar({ left, right, children, className }: { left?: React.ReactNode; right?: React.ReactNode; /** The name of the screen. */ children?: React.ReactNode; className?: string }) {
  return <div className={cn("grid min-h-12 grid-cols-[1fr_auto_1fr] items-center gap-3", className)}><div className="flex">{left}</div><div className="min-w-0 text-center">{children}</div><div className="flex justify-end">{right}</div></div>;
}

/** A round button on its own: on every screen the same size, with the same size of sign in it. In px, because it holds no text. */
export const ROUND = "relative size-[40px] rounded-full after:absolute after:-inset-[4px] active:scale-95 active:bg-muted [&_svg]:size-[20px]!";
/** Two round buttons that belong together, in one white island with a thin line between them. */
export const Island = ({ children }: { children: [React.ReactNode, React.ReactNode] }) => <div className="flex shrink-0 items-center rounded-full bg-card float">{children[0]}<span aria-hidden className="mx-[3.5px] h-[18px] w-px shrink-0 bg-foreground/12" />{children[1]}</div>;

/** Things that belong together, with a thin line between them. */
export function Rows({ label, about, children, className }: { label?: string; about?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className="space-y-2.5">
      {label && <div className="px-4"><h2 className="font-medium">{label}</h2>{about && <p className="leading-snug text-pretty text-muted-foreground">{about}</p>}</div>}
      <div className={cn("overflow-hidden rounded-[1.75rem] bg-card float [&>*+:is(button,label,div)]:border-t [&>*+:is(button,label,div)]:border-foreground/7", className)}>{children}</div>
    </section>
  );
}
/** One row, whether it is a button, a label or a list to choose from. What it is comes first, and how it is set is at the end. */
export const ROW = "flex min-h-15 w-full items-center gap-[min(0.75rem,3.35vw)] px-[min(1rem,4.45vw)] py-2 text-left text-base leading-snug outline-none transition-colors duration-150 focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset active:bg-foreground/4 disabled:opacity-50 [&>svg]:size-5 [&>svg]:shrink-0";
/** How a row is set, at its end. */
export const Set = ({ children }: { children: React.ReactNode }) => <span className="ml-auto shrink-0 pl-3 text-muted-foreground">{children}</span>;

/** A short fact, like how hard a drawing is. */
export const Pill = ({ children, className }: { children: React.ReactNode; className?: string }) => <span className={cn("inline-flex h-6.5 items-center rounded-full px-2 text-[0.8125rem] font-medium whitespace-nowrap", className)}>{children}</span>;

/** Whether a row is picked. */
export const Tick = ({ on }: { on: boolean }) => <span aria-hidden className={cn("grid size-6 shrink-0 place-items-center rounded-full transition-colors duration-150", on ? "bg-primary text-primary-foreground" : "ring-[1.5px] ring-foreground/20 ring-inset")}>{on && <Check className="size-3.5" strokeWidth={3} />}</span>;
