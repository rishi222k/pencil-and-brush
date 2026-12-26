/** A light pencil mug that shows what to look at in each part. It is a hint, never something to copy. */
export function MugGuide({ step, className }: { step: number; className?: string }) {
  const on = (n: number) => (step === n ? "opacity-100" : step > n ? "opacity-45" : "opacity-0");
  const line = "transition-opacity duration-500 motion-reduce:transition-none";
  return (
    <svg viewBox="0 0 200 200" className={className} role="img" aria-label="A pencil sketch of a mug, showing the part you are on" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <rect x={12} y={12} width={176} height={176} rx={4} className="fill-paper" />
      <g className="stroke-paper-ink" strokeWidth={2.5}>
        <g className={`${line} ${on(0)}`}>
          {[[90, 46], [90, 160], [46, 104], [134, 104]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={3} className="fill-paper-ink" stroke="none" />)}
          <path d="M90 54V152M54 104H126" strokeWidth={1} strokeDasharray="3 5" />
        </g>
        <path className={`${line} ${on(1)}`} d="M46 58C47 92 50 122 55 149C62 163 118 163 125 149C130 122 133 92 134 58" />
        <path className={`${line} ${on(2)}`} d="M46 58C46 42 134 42 134 58C134 74 46 74 46 58Z" />
        <path className={`${line} ${on(3)}`} d="M133 78C168 70 170 128 128 131M132 89C154 84 155 117 130 120" />
        <path className={`${line} ${on(4)}`} strokeWidth={1.5} d="M104 78L98 157M110 77L104 156M116 76L110 155M122 74L116 154M128 72L121 152" />
      </g>
    </svg>
  );
}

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

/** Rings the spot being talked about. "slice" crops exactly like object-cover does on the video under it. */
export function Mark({ mark, flipped }: { mark: { x: number; y: number; w: number; h: number }; flipped: boolean }) {
  const r = Math.min(mark.w, mark.h) * 0.09;
  return (
    <svg viewBox={`0 0 ${mark.w} ${mark.h}`} preserveAspectRatio="xMidYMid slice" className={`pointer-events-none absolute inset-0 size-full ${flipped ? "-scale-x-100" : ""}`} aria-hidden data-mark>
      <circle key={`${mark.x},${mark.y}`} cx={mark.x * mark.w} cy={mark.y * mark.h} r={r} pathLength={1} strokeDasharray={1} strokeLinecap="round" className="fill-light/10 stroke-light animate-ring motion-reduce:animate-none" strokeWidth={r * 0.11} />
    </svg>
  );
}
