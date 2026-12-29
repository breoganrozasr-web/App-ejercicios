import type { AnatRegion, AnatRole } from '../catalog/anatomy'
import { LEN, add, cross, dot, len, mid, skeletonAt, sub, unit, type Eq, type Motion, type Skeleton, type V3 } from './engine'

export interface Theme { body: string; edge: string; main: string; help: string; steel: string; pad: string; wood: string; shadow: string; ink: string; band: string }
export interface Cam { yaw: number; pitch: number }
export interface View { scale: number; ox: number; oy: number }

const D = Math.PI / 180
/** Punto del espacio → [x, y, profundidad]; más profundidad, más cerca de quien mira. */
export function project(p: V3, cam: Cam): V3 {
  const c = Math.cos(cam.yaw * D), s = Math.sin(cam.yaw * D), cp = Math.cos(cam.pitch * D), sp = Math.sin(cam.pitch * D)
  const x = p[0] * c + p[2] * s, d = -p[0] * s + p[2] * c
  return [x, p[1] * cp - d * sp, d * cp + p[1] * sp]
}

interface Prim { d: number; draw: (g: CanvasRenderingContext2D, s: number) => void }

const shade = (hex: string, k: number): string => {
  const n = parseInt(hex.slice(1), 16), f = (x: number) => Math.max(0, Math.min(255, Math.round(k < 0 ? x * (1 + k) : x + (255 - x) * k)))
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`
}
const mixHex = (a: string, b: string, k: number): string => {
  const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16), f = (sh: number) => Math.round(((x >> sh) & 255) * (1 - k) + ((y >> sh) & 255) * k)
  return `#${((1 << 24) | (f(16) << 16) | (f(8) << 8) | f(0)).toString(16).slice(1)}`
}

type P2 = [number, number]
const hullOf = (pts: P2[]): P2[] => {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const half = (l: P2[]) => { const h: P2[] = []; for (const q of l) { while (h.length > 1 && (h[h.length - 1][0] - h[h.length - 2][0]) * (q[1] - h[h.length - 2][1]) - (h[h.length - 1][1] - h[h.length - 2][1]) * (q[0] - h[h.length - 2][0]) <= 0) h.pop(); h.push(q) } h.pop(); return h }
  return [...half(p), ...half(p.slice().reverse())]
}

/** Todo lo que hay que dibujar, ya proyectado y ordenado de lejos a cerca. */
export function scene(sk: Skeleton, eq: Eq[], cam: Cam, roles: Partial<Record<AnatRegion, AnatRole>>, th: Theme, phase = 0): Prim[] {
  const out: Prim[] = []
  const pr = (p: V3) => project(p, cam)
  const cap = (a: V3, b: V3, ra: number, rb: number, color: string, bias = 0, edge = true) => {
    const A = pr(a), B = pr(b)
    out.push({
      d: (A[2] + B[2]) / 2 + bias,
      draw: (g, s) => {
        const ax = A[0] * s, ay = -A[1] * s, bx = B[0] * s, by = -B[1] * s, r1 = ra * s, r2 = rb * s
        const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy)
        g.beginPath()
        if (l <= Math.abs(r1 - r2) + 0.01) g.arc(r1 > r2 ? ax : bx, r1 > r2 ? ay : by, Math.max(r1, r2), 0, 7)
        else {
          const base = Math.atan2(dy, dx), k = Math.acos((r1 - r2) / l)
          g.arc(ax, ay, r1, base + k, base - k + 2 * Math.PI)
          g.arc(bx, by, r2, base - k, base + k)
          g.closePath()
        }
        // Luz desde arriba a la izquierda: un degradado a lo ancho de la cápsula le da volumen.
        const r = Math.max(r1, r2), nx = l > 0.5 ? -dy / l : 0, ny = l > 0.5 ? dx / l : -1, up = ny > 0 || (ny === 0 && nx > 0) ? -1 : 1
        const mx = (ax + bx) / 2, my = (ay + by) / 2, q = g.createLinearGradient(mx + nx * r * up, my + ny * r * up, mx - nx * r * up, my - ny * r * up)
        q.addColorStop(0, shade(color, 0.22)); q.addColorStop(0.45, color.startsWith('#') ? shade(color, 0) : color); q.addColorStop(1, shade(color, -0.24))
        g.fillStyle = q
        g.fill()
        if (edge) { g.strokeStyle = th.edge; g.lineWidth = Math.max(0.6, s * 0.0045); g.stroke() }
      },
    })
  }
  const hull = (c: [V3, number][], color: string, bias = 0) => {
    const q = c.map(([p, r]) => [pr(p), r] as const)
    out.push({
      d: q.reduce((x, [p]) => x + p[2], 0) / q.length + bias,
      draw: (g, s) => {
        const pts: P2[] = []
        for (const [p, r] of q) for (let i = 0; i < 18; i++) pts.push([(p[0] + Math.cos(i * 0.349) * r) * s, (-p[1] + Math.sin(i * 0.349) * r) * s])
        const h = hullOf(pts)
        g.beginPath(); h.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath()
        let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9
        for (const p of h) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]) }
        const f = g.createLinearGradient(x0, y0, x1, y1)
        f.addColorStop(0, shade(color, 0.18)); f.addColorStop(0.5, shade(color, 0)); f.addColorStop(1, shade(color, -0.2))
        g.fillStyle = f; g.fill(); g.strokeStyle = th.edge; g.lineWidth = Math.max(0.6, s * 0.0045); g.stroke()
      },
    })
  }
  const line = (a: V3, b: V3, w: number, color: string, bias = 0, dash = false) => {
    const A = pr(a), B = pr(b)
    out.push({ d: (A[2] + B[2]) / 2 + bias, draw: (g, s) => { g.beginPath(); g.moveTo(A[0] * s, -A[1] * s); g.lineTo(B[0] * s, -B[1] * s); g.strokeStyle = color; g.lineWidth = Math.max(1, w * s); g.lineCap = 'round'; g.setLineDash(dash ? [0.045 * s, 0.03 * s] : []); g.stroke(); g.setLineDash([]) } })
  }
  /** Disco perpendicular a un eje, con grosor. */
  const disc = (c: V3, axis: V3, r: number, w: number, color: string, bias = 0, alpha = 1) => {
    const ax = unit(axis), u = unit(Math.abs(ax[1]) > 0.9 ? cross(ax, [1, 0, 0]) : cross(ax, [0, 1, 0])), v = cross(ax, u)
    const ring = (o: number) => Array.from({ length: 26 }, (_, i) => { const t = (i / 26) * 2 * Math.PI; return pr(add(add(add(c, ax, o), u, Math.cos(t) * r), v, Math.sin(t) * r)) })
    const A = ring(-w / 2), B = ring(w / 2)
    const near = A[0][2] + A[13][2] > B[0][2] + B[13][2] ? A : B
    out.push({
      d: pr(c)[2] + bias,
      draw: (g, s) => {
        const h = hullOf([...A, ...B].map((p) => [p[0] * s, -p[1] * s] as P2))
        g.globalAlpha = alpha
        g.beginPath(); h.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fillStyle = shade(color, -0.3); g.fill()
        g.beginPath(); near.forEach((p, i) => (i ? g.lineTo(p[0] * s, -p[1] * s) : g.moveTo(p[0] * s, -p[1] * s))); g.closePath(); g.fillStyle = shade(color, 0.06); g.fill()
        g.strokeStyle = th.edge; g.lineWidth = Math.max(0.6, s * 0.0045); g.stroke(); g.globalAlpha = 1
      },
    })
  }
  const box = (c: V3, s3: V3, deg: number, color: string, bias = -0.3) => {
    const co = Math.cos(deg * D), si = Math.sin(deg * D)
    const at = (x: number, y: number, z: number): V3 => { const X = x * s3[0] / 2, Y = y * s3[1] / 2; return [c[0] + X * co - Y * si, c[1] + X * si + Y * co, c[2] + z * s3[2] / 2] }
    const F: [number, V3[]][] = [
      [-0.1, [at(-1, -1, 1), at(1, -1, 1), at(1, 1, 1), at(-1, 1, 1)]], [-0.1, [at(-1, -1, -1), at(1, -1, -1), at(1, 1, -1), at(-1, 1, -1)]],
      [0.14, [at(-1, 1, -1), at(1, 1, -1), at(1, 1, 1), at(-1, 1, 1)]], [-0.3, [at(-1, -1, -1), at(1, -1, -1), at(1, -1, 1), at(-1, -1, 1)]],
      [-0.18, [at(1, -1, -1), at(1, 1, -1), at(1, 1, 1), at(1, -1, 1)]], [-0.04, [at(-1, -1, -1), at(-1, 1, -1), at(-1, 1, 1), at(-1, -1, 1)]],
    ]
    const f = F.map(([k, q]) => ({ k, q: q.map(pr) })).sort((a, b) => a.q.reduce((x, p) => x + p[2], 0) - b.q.reduce((x, p) => x + p[2], 0)).slice(3)
    out.push({ d: pr(c)[2] + bias, draw: (g, s) => { for (const { k, q } of f) { g.beginPath(); q.forEach((p, i) => (i ? g.lineTo(p[0] * s, -p[1] * s) : g.moveTo(p[0] * s, -p[1] * s))); g.closePath(); g.fillStyle = shade(color, k); g.fill(); g.strokeStyle = th.edge; g.lineWidth = Math.max(0.5, s * 0.004); g.stroke() } } })
  }

  const tone = (r: AnatRole | undefined, base = th.body) => (r === 'primary' ? th.main : r === 'secondary' ? mixHex(base, th.help, 0.62) : base)
  const best = (...l: AnatRegion[]): AnatRole | undefined => l.map((x) => roles[x]).sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b))[0]
  const ORDER: (AnatRole | undefined)[] = ['primary', 'secondary', 'stabilizer', undefined]
  /** Músculo: cápsula apartada del hueso. Solo se dibuja si trabaja. */
  const patch = (r: AnatRole | undefined, a: V3, b: V3, ra: number, rb: number, off: V3, k: number, lift = 0.012) => {
    if (r !== 'primary' && r !== 'secondary') return
    const o = add([0, 0, 0], off, k)
    cap(add(a, o), add(b, o), ra, rb, tone(r), dot(off, [-Math.sin(cam.yaw * D), 0, Math.cos(cam.yaw * D)]) * 0.03 + lift, false)
  }
  const bodyFar = th.body
  /** Hacia dónde mira la parte de delante de un hueso: se gira la del tronco igual que el hueso y manda el doblez. */
  const frontOf = (bone: V3, base: V3, down: V3, child: V3, sign: number): V3 => {
    const u = unit(bone), ax = cross(down, u), l = len(ax), ang = Math.atan2(l, dot(down, u))
    let f = base
    if (l > 1e-3) { const k = unit(ax), c = Math.cos(ang), s = Math.sin(ang), x = cross(k, base), e = dot(k, base) * (1 - c); f = [base[0] * c + x[0] * s + k[0] * e, base[1] * c + x[1] * s + k[1] * e, base[2] * c + x[2] * s + k[2] * e] }
    const w = unit(child), perp = add(w, u, -dot(w, u)), m = add([f[0] * 0.18, f[1] * 0.18, f[2] * 0.18], perp, sign)
    return unit(add(m, u, -dot(m, u)))
  }
  const hs = (k: number): V3 => [sk.hipSide[0] * k, sk.hipSide[1] * k, sk.hipSide[2] * k]
  const downT: V3 = [-sk.up[0], -sk.up[1], -sk.up[2]]
  for (const k of ['R', 'L'] as const) {
    const s = k === 'R' ? 1 : -1, A = sk.arms[k], G = sk.legs[k]
    const sideV: V3 = [sk.side[0] * s, sk.side[1] * s, sk.side[2] * s]
    // Brazo
    const uB = sub(A.elbow, A.shoulder), fB = sub(A.wrist, A.elbow), af = frontOf(uB, sk.front, downT, fB, 1)
    cap(A.shoulder, A.elbow, 0.05, 0.038, bodyFar)
    cap(A.elbow, A.wrist, 0.04, 0.026, roles.forearms === 'primary' || roles.forearms === 'secondary' ? tone(roles.forearms) : bodyFar, 0.004)
    cap(A.wrist, A.hand, 0.03, 0.028, bodyFar, 0.006)
    patch(roles.biceps, mid(A.shoulder, A.elbow, 0.3), mid(A.shoulder, A.elbow, 0.86), 0.033, 0.026, af, 0.018)
    patch(roles.triceps, mid(A.shoulder, A.elbow, 0.24), mid(A.shoulder, A.elbow, 0.84), 0.034, 0.025, af, -0.02)
    const delt = best('delt_front', 'delt_side', 'delt_rear')
    cap(add(A.shoulder, sideV, -0.012), mid(A.shoulder, A.elbow, 0.2), 0.062, 0.05, bodyFar, 0.005)
    if (delt === 'primary' || delt === 'secondary') {
      const ball = (r: AnatRole | undefined, d: V3) => patch(r, add(A.shoulder, [0, 0.008, 0]), mid(A.shoulder, A.elbow, 0.34), 0.042, 0.02, unit(d), 0.026)
      ball(roles.delt_rear, add(sideV, sk.front, -1.5)); ball(roles.delt_side, add(sideV, sk.up, 0.5)); ball(roles.delt_front, add(sideV, sk.front, 1.5))
    }
    // Pierna
    const uT = sub(G.knee, G.hip), fT = sub(G.ankle, G.knee), lf = frontOf(uT, sk.pelvisFront, unit(sub(sk.pelvis, sk.waist)), fT, -1)
    cap(G.hip, G.knee, 0.088, 0.056, bodyFar)
    cap(G.knee, G.ankle, 0.055, 0.035, bodyFar, 0.004)
    cap(G.heel, G.toe, 0.034, 0.026, shade2(th.body), 0.002)
    const ax = unit(fT), sf = unit(add(lf, ax, -dot(lf, ax)))
    patch(roles.quads, mid(G.hip, G.knee, 0.2), mid(G.hip, G.knee, 0.92), 0.06, 0.04, lf, 0.03)
    patch(roles.hamstrings, mid(G.hip, G.knee, 0.24), mid(G.hip, G.knee, 0.94), 0.052, 0.036, lf, -0.036)
    patch(roles.adductors, mid(G.hip, G.knee, 0.14), mid(G.hip, G.knee, 0.66), 0.045, 0.03, hs(-s), 0.036)
    patch(roles.abductors, mid(G.hip, sk.waist, 0.22), mid(G.hip, G.knee, 0.1), 0.045, 0.036, hs(s), 0.045)
    patch(roles.calves, mid(G.knee, G.ankle, 0.12), mid(G.knee, G.ankle, 0.62), 0.045, 0.026, sf, -0.022)
    patch(roles.glutes, add(sk.pelvis, [0, 0, 0], 0), add(G.hip, sk.pelvisFront, -0.012), 0.07, 0.078, add([-sk.pelvisFront[0], -sk.pelvisFront[1], -sk.pelvisFront[2]], hs(s), 0.35), 0.05)
  }
  // Tronco
  const sd = sk.side, off = (p: V3, z: number, f = 0): V3 => add(add(p, sd, z), sk.front, f)
  hull([[add(sk.pelvis, sk.hipSide, LEN.hip * 0.95), 0.088], [add(sk.pelvis, sk.hipSide, -LEN.hip * 0.95), 0.088], [off(sk.waist, 0.05), 0.088], [off(sk.waist, -0.05), 0.088]], th.body, -0.002)
  const rib = mid(sk.waist, sk.chest, 0.62)
  hull([[off(sk.waist, 0.05), 0.088], [off(sk.waist, -0.05), 0.088], [off(rib, 0.075), 0.105], [off(rib, -0.075), 0.105], [off(add(sk.chest, sk.up, -0.045), 0.13), 0.062], [off(add(sk.chest, sk.up, -0.045), -0.13), 0.062], [sk.neck, 0.045]], th.body)
  for (const s of [1, -1]) {
    const c = add(sk.chest, sk.up, -0.1)
    patch(roles.chest, off(c, s * 0.04), off(c, s * 0.115), 0.062, 0.05, sk.front, 0.068, 0.02)
    patch(roles.lats, off(rib, s * 0.115), off(sk.waist, s * 0.06), 0.06, 0.034, add([-sk.front[0], -sk.front[1], -sk.front[2]], sd, s * 0.55), 0.05)
    patch(roles.upper_back, off(add(sk.chest, sk.up, -0.02), s * 0.09), off(rib, s * 0.035), 0.036, 0.03, sk.front, -0.083, 0.016)
    patch(roles.obliques, off(rib, s * 0.115), off(mid(sk.pelvis, sk.waist, 0.6), s * 0.095), 0.03, 0.036, add(sk.front, sd, s * 0.8), 0.035)
    patch(roles.lower_back, off(mid(sk.waist, sk.chest, 0.25), s * 0.03), off(mid(sk.pelvis, sk.waist, 0.5), s * 0.03), 0.028, 0.03, sk.front, -0.075, 0.016)
    patch(roles.abs, off(rib, s * 0.026, 0), off(mid(sk.pelvis, sk.waist, 0.35), s * 0.022), 0.034, 0.03, sk.front, 0.074, 0.02)
  }
  cap(add(sk.chest, sk.up, -0.01), mid(sk.neck, sk.head, 0.4), 0.05, 0.045, th.body, -0.004)
  cap(add(sk.head, sk.up, -0.012), add(sk.head, unit(sub(sk.head, sk.neck)), 0.03), 0.078, 0.088, th.body, 0.006)
  // Material
  const hands = mid(sk.arms.R.hand, sk.arms.L.hand)
  for (const e of eq) {
    if (e.k === 'bar') {
      const c = e.at === 'back' ? add(add(sk.chest, sk.front, -0.105), sk.up, -0.01) : e.at === 'front' ? add(add(sk.chest, sk.front, 0.13), sk.up, -0.03) : e.at === 'hips' ? add(add(sk.pelvis, sk.pelvisFront, 0.13), sk.up, 0.02) : hands
      const w = e.w ?? 0.62
      cap(add(c, [0, 0, w]), add(c, [0, 0, 0]), 0.013, 0.013, th.steel, 0.03, false); cap(add(c, [0, 0, 0]), add(c, [0, 0, -w]), 0.013, 0.013, th.steel, 0.0, false)
      const r = e.r ?? 0.2
      // El disco de este lado se transparenta: si no, taparía el cuerpo.
      if (r) for (const s of [1, -1]) disc(add(c, [0, 0, s * (w - 0.08)]), [0, 0, 1], r, 0.07, th.pad, 0, s > 0 && Math.abs(cam.yaw) < 60 ? 0.5 : 1)
    } else if (e.k === 'db') {
      const one = (h: V3, fore: V3) => {
        if (e.ball) return cap(h, add(h, [0, 0.001, 0]), 0.09, 0.09, th.pad, 0.04)
        const d: V3 = e.d === 'fore' ? unit(fore) : e.d === 'x' ? [1, 0, 0] : e.d === 'y' ? [0, 1, 0] : [0, 0, 1]
        line(add(h, d, -0.08), add(h, d, 0.08), 0.026, th.steel, 0.012)
        disc(add(h, d, 0.095), d, 0.055, 0.07, th.pad, 0.014); disc(add(h, d, -0.095), d, 0.055, 0.07, th.pad, 0.014)
      }
      if (e.one) one(hands, [0, 1, 0])
      else { if (e.side !== -1) one(sk.arms.R.hand, sub(sk.arms.R.wrist, sk.arms.R.elbow)); if (e.side !== 1) one(sk.arms.L.hand, sub(sk.arms.L.wrist, sk.arms.L.elbow)) }
    } else if (e.k === 'cable') {
      const ends: [V3, V3][] = e.to === 'ankle' ? [[e.at, (e.side === -1 ? sk.legs.L : sk.legs.R).ankle]] : e.to === 'hip' ? [[e.at, sk.pelvis]] : e.side ? [[e.at, (e.side === -1 ? sk.arms.L : sk.arms.R).hand]] : e.mirror ? [[e.at, sk.arms.R.hand], [[e.at[0], e.at[1], -e.at[2]], sk.arms.L.hand]] : [[e.at, hands]]
      for (const [a, b] of ends) {
        line(a, b, e.band ? 0.02 : 0.009, e.band ? th.band : th.ink, 0.01)
        if (e.tower !== false && !e.band) { box([a[0] + (a[2] ? 0 : Math.sign(a[0] || 1) * 0.07), Math.max(1.05, a[1] / 2 + 0.1), a[2] ? a[2] + Math.sign(a[2]) * 0.07 : 0], [0.07, Math.max(2.1, a[1] + 0.2), 0.07], 0, th.steel, -0.5); disc(a, a[2] ? [1, 0, 0] : [0, 0, 1], 0.045, 0.03, th.pad, 0.005) }
      }
      if (!e.side && !e.mirror && (e.to ?? 'hands') === 'hands' && !e.band) line(sk.arms.R.hand, sk.arms.L.hand, 0.024, th.steel, 0.014)
    } else if (e.k === 'box') box(e.c, e.s, e.r ?? 0, e.tone === 'wood' ? th.wood : e.tone === 'frame' ? th.steel : th.pad)
    else if (e.k === 'rod') cap(e.a, e.b, (e.w ?? 0.03) / 2, (e.w ?? 0.03) / 2, th.steel, -0.02, false)
    else if (e.k === 'lever') {
      for (const [k, s] of [['R', 1], ['L', -1]] as const) {
        const A = sk.arms[k], G = sk.legs[k], b = e.to === 'hands' ? A.hand : e.to === 'elbow' ? A.elbow : e.to === 'ankle' ? G.ankle : e.to === 'knee' ? G.knee : e.to === 'shoulder' ? A.shoulder : G.toe
        const from: V3 = [e.at[0], e.at[1], e.at[2] * s]
        line(from, [b[0], b[1], e.mirror ? b[2] : e.at[2] * s || b[2]], 0.035, th.steel, -0.04)
        if (e.to === 'hands') cap(add(b, [0, 0, -0.05]), add(b, [0, 0, 0.05]), 0.018, 0.018, th.pad, 0.008, false)
        if (e.pad) cap(add(b, [0, 0, -0.08]), add(b, [0, 0, 0.08]), 0.048, 0.048, th.pad, 0.012)
      }
    } else if (e.k === 'plate') {
      const R = sk.legs.R, L = sk.legs.L, a = e.abs ?? Math.atan2(R.toe[1] - R.heel[1], R.toe[0] - R.heel[0]) / D + (e.r ?? 0)
      const c = e.to === 'toes' ? add(mid(mid(R.heel, R.toe, 0.8), mid(L.heel, L.toe, 0.8)), [Math.cos(a * D), Math.sin(a * D), 0], -0.17) : add(mid(R.heel, R.toe), [0, 0, -R.toe[2]])
      box(add(c, [Math.sin(a * D) * 0.065, -Math.cos(a * D) * 0.065, 0]), e.s, a, th.steel, -0.2)
    }
    else if (e.k === 'wheel') { disc(hands, [0, 0, 1], 0.09, 0.05, th.pad, 0.02); line(sk.arms.R.hand, sk.arms.L.hand, 0.022, th.steel, 0.01) }
    else if (e.k === 'rope') {
      // La cuerda pasa bajo los pies cuando el cuerpo está arriba (mitad del ciclo).
      const q = phase * 2 * Math.PI, A = sk.arms.R.hand, B = sk.arms.L.hand
      const pts = Array.from({ length: 17 }, (_, i) => { const k = i / 16, r = Math.sin(k * Math.PI) * 0.98; return add(add(mid(A, B, k), [Math.sin(q) * r * 0.7, Math.cos(q) * r, 0]), [0, 0, (0.5 - k) * Math.sin(k * Math.PI) * 0.5]) })
      for (let i = 0; i < 16; i++) line(pts[i], pts[i + 1], 0.012, th.band)
    }
    else if (e.k === 'tbar') { const d = unit(sub(hands, e.at)); cap(e.at, add(hands, d, 0.3), 0.016, 0.016, th.steel, 0.01, false); disc(add(hands, d, 0.2), d, 0.17, 0.07, th.pad, 0.01); line(sk.arms.R.hand, sk.arms.L.hand, 0.022, th.steel, 0.012) }
    else if (e.k === 'tyre') { const c = pr(e.at), q = Array.from({ length: 40 }, (_, i) => pr([e.at[0] + Math.cos(i * 0.157) * e.r, e.at[1] + Math.sin(i * 0.157) * e.r, e.at[2]])); out.push({ d: c[2] - 0.25, draw: (g, s) => { g.beginPath(); q.forEach((p, i) => (i ? g.lineTo(p[0] * s, -p[1] * s) : g.moveTo(p[0] * s, -p[1] * s))); g.closePath(); g.strokeStyle = th.pad; g.lineWidth = 0.035 * s; g.stroke() } }) }
    else if (e.k === 'ball') cap(hands, add(hands, [0, 0.001, 0]), e.r, e.r, th.pad, 0.03)
  }
  return out.sort((a, b) => a.d - b.d)
}
const shade2 = (hex: string): string => mixHex(hex, '#3a3835', 0.55)

/** Encuadre que sirve para todo el recorrido: así el dibujo no salta. */
export function fitView(m: Motion, cam: Cam, w: number, h: number): View {
  let x0 = 1e9, x1 = -1e9, y0 = 0, y1 = -1e9
  const see = (p: V3, r = 0.1) => { const q = project(p, cam); x0 = Math.min(x0, q[0] - r); x1 = Math.max(x1, q[0] + r); y0 = Math.min(y0, q[1] - r); y1 = Math.max(y1, q[1] + r) }
  y0 = 1e9
  for (let i = 0; i <= 8; i++) {
    const s = skeletonAt(m, m.loop ? i / 8 : i / 16)
    see(s.head, 0.11); see(s.pelvis); see(s.chest, 0.14)
    for (const k of ['R', 'L'] as const) { see(s.arms[k].hand, 0.05); see(s.arms[k].elbow, 0.05); see(s.legs[k].knee, 0.06); see(s.legs[k].toe, 0.03); see(s.legs[k].heel, 0.03) }
  }
  for (const e of m.eq ?? []) {
    if (e.k === 'box') for (const a of [-1, 1]) for (const b of [-1, 1]) see([e.c[0] + (a * e.s[0]) / 2, e.c[1] + (b * e.s[1]) / 2, e.c[2]], 0.01)
    if (e.k === 'rod') { see(e.a, 0.01); see(e.b, 0.01) }
    if (e.k === 'cable') see(e.at, 0.05)
    if (e.k === 'tyre') see(e.at, e.r)
    if (e.k === 'rope') { see([0, 2.05, 0], 0.02); see([0, 0.02, 0], 0.02) }
  }
  const pad = 0.05, W = x1 - x0 + pad * 2, H = y1 - y0 + pad * 2, scale = Math.min(w / W, h / H)
  return { scale, ox: w / 2 - ((x0 + x1) / 2) * scale, oy: h / 2 + ((y0 + y1) / 2) * scale }
}

export function paint(g: CanvasRenderingContext2D, m: Motion, phase: number, cam: Cam, v: View, roles: Partial<Record<AnatRegion, AnatRole>>, th: Theme): Skeleton {
  const sk = skeletonAt(m, phase)
  g.save()
  g.translate(v.ox, v.oy)
  g.lineJoin = 'round'
  // Sombra en el suelo, bajo el cuerpo.
  const pts = [sk.pelvis, sk.legs.R.toe, sk.legs.L.toe, sk.legs.R.heel, sk.legs.L.heel, sk.head].map((p) => project([p[0], 0, p[2]], cam))
  const x0 = Math.min(...pts.map((p) => p[0])) - 0.12, x1 = Math.max(...pts.map((p) => p[0])) + 0.12, y = pts.reduce((a, p) => a + p[1], 0) / pts.length
  g.beginPath(); g.ellipse(((x0 + x1) / 2) * v.scale, -y * v.scale + 0.01 * v.scale, ((x1 - x0) / 2) * v.scale, 0.075 * v.scale, 0, 0, 7); g.fillStyle = th.shadow; g.fill()
  for (const p of scene(sk, m.eq ?? [], cam, roles, th, phase)) p.draw(g, v.scale)
  g.restore()
  return sk
}
