/** Two voices: two drops of paint that are also two speech bubbles. The person drawing and the app, over one page. */
export const VOICES = ["M0 18A18 18 0 1 1 18 36H2.8A2.8 2.8 0 0 1 0 33.2Z", "M64 46A18 18 0 1 1 46 28H61.2A2.8 2.8 0 0 1 64 30.8Z"];
export function Logo({ className }: { className?: string }) {
  return <svg aria-hidden viewBox="0 0 64 64" fill="currentColor" className={className}>{VOICES.map((d) => <path key={d} d={d} />)}</svg>;
}
