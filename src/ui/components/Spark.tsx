/** Línea pequeña de una serie de valores. Decorativa: los números van siempre al lado. */
export function Spark({ values, w = 96, h = 30 }: { values: number[]; w?: number; h?: number }) {
  if (values.length < 2) return null
  const lo = Math.min(...values), hi = Math.max(...values), span = hi - lo || 1
  const x = (i: number) => 4 + (i / (values.length - 1)) * (w - 8), y = (v: number) => (hi === lo ? h / 2 : h - 5 - ((v - lo) / span) * (h - 10))
  const last = values.length - 1
  return (
    <svg className="spark" viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden>
      <path d={values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ')} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x(last)} cy={y(values[last])} r="3.4" fill="var(--accent)" />
    </svg>
  )
}
/** Anillo de un objetivo propio: del punto de partida a la meta. No es una nota. */
export function GoalRing({ ratio, label }: { ratio: number; label: string }) {
  const r = 17, c = 2 * Math.PI * r
  return (
    <svg className="goal-ring" viewBox="0 0 44 44" width={44} height={44} role="img" aria-label={label}>
      <circle cx="22" cy="22" r={r} fill="none" stroke="var(--surface-2)" strokeWidth="5" />
      {ratio > 0.01 && <circle cx="22" cy="22" r={r} fill="none" stroke="var(--accent)" strokeWidth="5" strokeLinecap="round" strokeDasharray={`${c * Math.min(1, ratio)} ${c}`} transform="rotate(-90 22 22)" />}
      {ratio >= 1 && <path d="M15 22.5l5 5 9.5-10.5" fill="none" stroke="var(--accent)" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  )
}
