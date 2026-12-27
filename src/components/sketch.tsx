export function SetupPicture({ className, across }: { className?: string; across?: boolean }) {
  if (across) return (
    <svg viewBox="0 0 320 190" className={className} role="img" aria-label="A phone on a stand across the paper, with its front camera tilted down">
      <path d="M8 166H312" className="stroke-border" strokeWidth={2} strokeLinecap="round" />
      <path d="M213 95H256V161M232 162H280" fill="none" className="stroke-foreground" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M172 40L38 164H196L187 36Z" className="fill-light/15" />
      <path d="M46 163L65 153H177L192 163Z" className="fill-paper" />
      <path d="M95 160Q114 151 137 160M96 157Q117 166 137 157" className="stroke-paper-ink" fill="none" strokeWidth={1.5} />
      <g transform="rotate(-36 213 83)">
        <rect x={204} y={16} width={14} height={128} rx={6} className="fill-foreground" />
        <circle cx={205} cy={29} r={4} className="fill-light" />
      </g>
    </svg>
  );
  return (
    <svg viewBox="0 0 320 190" className={className} role="img" aria-label="A phone resting on a stack of books. Its camera end hangs over a sheet of paper, with a mug standing behind the paper">
      <path d="M158 57L84 162H232L182 57Z" className="fill-light/15" />
      <path d="M8 166H312" className="stroke-border" strokeWidth={2} strokeLinecap="round" />
      <path d="M90 163L112 154H222L230 163Z" className="fill-paper" />
      <path d="M140 160C142 154 166 154 168 160M168 157C176 155 176 161 168 161" className="stroke-paper-ink" strokeWidth={1.5} fill="none" strokeLinecap="round" />
      <path d="M36 116H68L65 164H39ZM36 125C18 122 20 151 38 150" className="stroke-foreground" strokeWidth={4} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      {[[232, 142, 74], [238, 119, 66], [230, 96, 72], [236, 73, 68]].map(([x, y, w], i) => (
        <rect key={y} x={x} y={y - 9} width={w} height={20} rx={3} className={i % 2 ? "fill-muted" : "fill-secondary"} stroke="var(--border)" />
      ))}
      <rect x={146} y={52} width={134} height={10} rx={5} className="fill-foreground" />
      <circle cx={170} cy={63} r={4} className="fill-light" />
    </svg>
  );
}

/** The same table with a laptop: its screen leans forward, so the camera at the top sees the page in front of it. */
export function LaptopPicture({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 190" className={className} role="img" aria-label="A laptop with its screen tilted down, so its camera sees the paper in front of it">
      <path d="M8 166H312" className="stroke-border" strokeWidth={2} strokeLinecap="round" />
      <path d="M214 42L34 163H190L222 50Z" className="fill-light/15" />
      <path d="M34 163L56 153H166L186 163Z" className="fill-paper" />
      <path d="M90 160C92 154 116 154 118 160M118 157C126 155 126 161 118 161" className="stroke-paper-ink" strokeWidth={1.5} fill="none" strokeLinecap="round" />
      <path d="M200 160H296" className="stroke-foreground" strokeWidth={9} strokeLinecap="round" />
      <path d="M293 156L222 40" className="stroke-foreground" strokeWidth={8} strokeLinecap="round" />
      <circle cx={220} cy={47} r={4} className="fill-light" />
    </svg>
  );
}
