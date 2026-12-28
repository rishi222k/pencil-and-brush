/** The main buttons of a page that scrolls. They stay at the lower end of the screen, and the page fades out behind them, so it is plain that there is more of it. */
export const Bar = ({ children }: { children: React.ReactNode }) => (
  <div className="pointer-events-none sticky bottom-0 z-10 -mx-6 bg-linear-to-t from-background from-[calc(100%-2.5rem)] to-transparent px-6 pt-10 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
    <div className="pointer-events-auto space-y-3">{children}</div>
  </div>
);
