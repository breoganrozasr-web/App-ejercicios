/**
 * Muñeco articulado de Forja (1.18): un esqueleto en tres dimensiones con longitudes fijas, dibujado con cápsulas. Las
 * posturas las escribe Forja ejercicio a ejercicio (poses.ts); aquí solo está la geometría. No hay imágenes ni vídeos de
 * terceros ni IA: es un dibujo original que se calcula en el móvil, pesa unos kilobytes y funciona sin conexión.
 *
 * Ejes: x hacia delante (a la derecha de la pantalla), y hacia arriba, z hacia quien mira (lado derecho del cuerpo).
 */
export type V3 = [number, number, number]

/** Longitudes en metros, para una persona de 1,75 m. */
export const LEN = { spineLow: 0.2, spineHigh: 0.3, neck: 0.08, head: 0.1, shoulder: 0.185, hip: 0.095, upperArm: 0.29, forearm: 0.25, hand: 0.09, thigh: 0.43, shank: 0.42, foot: 0.2, ankle: 0.07 } as const

/**
 * Un brazo o una pierna. O por ángulos en grados: [muslo o brazo, apertura, tibia o antebrazo, apertura], donde 0 es
 * colgando, 90 hacia delante y 180 hacia arriba; o por el punto al que llega (mano o tobillo) y hacia dónde apunta la
 * rodilla o el codo.
 */
export type Limb = [number, number, number, number] | { to: V3; po: V3 }

export interface Pose {
  /** Inclinación del tronco: 0 de pie, 90 boca abajo, −90 boca arriba. */
  t?: number
  /** Curva de la espalda de la pelvis al pecho (positivo, se encorva hacia delante). */
  b?: number
  /** Inclinación hacia un lado y giro del tronco. */
  roll?: number
  tw?: number
  /** Giro de la pelvis respecto al tronco (la de abajo). */
  hd?: number
  /** Pelvis: [x, y]. Si hay `fix`, se recoloca para que ese punto no se mueva. */
  p?: [number, number, number?]
  /** Brazos y piernas: derecha (cerca de quien mira) e izquierda. Sin `a2` o `l2`, el otro lado es igual. */
  a?: Limb
  a2?: Limb
  l?: Limb
  l2?: Limb
  /** Pies: 0 plano, negativo punta abajo. */
  f?: number
  f2?: number
  /** Doblez de la muñeca (positivo, hacia la palma) y del cuerpo entero de las manos. */
  w?: number
  /** Hombros hacia delante y hacia arriba. */
  s?: [number, number]
}

export type Eq =
  | { k: 'bar'; r?: number; w?: number; at?: 'hands' | 'back' | 'front' | 'hips' }
  | { k: 'db'; d?: 'x' | 'y' | 'z' | 'fore'; one?: boolean; side?: 1 | -1; ball?: boolean }
  | { k: 'cable'; at: V3; to?: 'hands' | 'ankle' | 'hip'; side?: 1 | -1; band?: boolean; tower?: boolean; mirror?: boolean }
  | { k: 'box'; c: V3; s: V3; r?: number; tone?: 'pad' | 'frame' | 'wood' }
  | { k: 'rod'; a: V3; b: V3; w?: number; tone?: 'frame' | 'steel' }
  | { k: 'lever'; at: V3; to: 'hands' | 'ankle' | 'elbow' | 'knee' | 'shoulder' | 'foot'; mirror?: boolean; pad?: boolean }
  | { k: 'plate'; s: V3; to: 'footR' | 'toes'; r?: number; abs?: number }
  | { k: 'wheel' }
  | { k: 'rope' }
  | { k: 'tbar'; at: V3 }
  | { k: 'tyre'; at: V3; r: number }
  | { k: 'ball'; r: number }

export interface Motion {
  /** Posturas clave en orden. Con dos, va y vuelve; con `loop`, es un ciclo. */
  k: Pose[]
  loop?: boolean
  /** Punto que no se mueve y dónde está. */
  fix?: { part: 'feet' | 'footR' | 'footL' | 'hands' | 'toes' | 'knees'; at: readonly [number, number] }
  eq?: Eq[]
  /** Tumbado de lado: la postura se escribe de pie y se acuesta a esta altura sobre el lado izquierdo. */
  lay?: [height: number, tilt: number]
  /** Al llegar al final vuelve a empezar de golpe (un salto no se hace hacia atrás). */
  cut?: boolean
  /** Vista con la que se abre: giro de la cámara en grados. 0 de lado, −90 de frente, 90 por detrás. */
  view?: number
  /** Segundos de una repetición entera. */
  sec?: number
  /** Qué parte del recorrido es la primera mitad (bajar o subir) en texto, para quien no ve el dibujo. */
  say?: string
}

export type Side = 1 | -1
export interface Skeleton {
  pelvis: V3
  waist: V3
  chest: V3
  neck: V3
  head: V3
  up: V3
  front: V3
  pelvisFront: V3
  side: V3
  /** Hacia la derecha, en la cadera. */
  hipSide: V3
  arms: Record<'R' | 'L', { shoulder: V3; elbow: V3; wrist: V3; hand: V3 }>
  legs: Record<'R' | 'L', { hip: V3; knee: V3; ankle: V3; heel: V3; toe: V3 }>
  /** Cuánto le ha faltado a una mano o a un pie para llegar a su sitio (0 = llega). Lo vigilan las pruebas. */
  miss: number
}

const D = Math.PI / 180
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const len = (a: V3): number => Math.hypot(a[0], a[1], a[2])
export const unit = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }
export const mid = (a: V3, b: V3, k = 0.5): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]

/** Giro de un vector alrededor de un eje unitario. */
function rot(v: V3, axis: V3, deg: number): V3 {
  if (!deg) return v
  const c = Math.cos(deg * D), s = Math.sin(deg * D), x = cross(axis, v), k = dot(axis, v) * (1 - c)
  return [v[0] * c + x[0] * s + axis[0] * k, v[1] * c + x[1] * s + axis[1] * k, v[2] * c + x[2] * s + axis[2] * k]
}

/** Dirección de un hueso: 0 cuelga, 90 hacia delante, 180 arriba; `ab` lo abre hacia su lado. */
const dir = (th: number, ab: number, s: Side): V3 => [Math.sin(th * D) * Math.cos(ab * D), -Math.cos(th * D) * Math.cos(ab * D), s * Math.sin(ab * D)]

/** Dos huesos que van de `from` a `to`, con la articulación del medio apuntando hacia `pole`. */
function reach(from: V3, to: V3, a: number, b: number, pole: V3): { mid: V3; end: V3; miss: number } {
  const v = sub(to, from), d = len(v), max = (a + b) * 0.9995, min = Math.abs(a - b) * 1.02
  const r = Math.min(max, Math.max(min, d)), u = unit(v)
  const x = (r * r + a * a - b * b) / (2 * r), h = Math.sqrt(Math.max(0, a * a - x * x))
  const pp = add(pole, u, -dot(pole, u)), n = unit(len(pp) < 1e-4 ? [u[1], -u[0], 0] : pp)
  return { mid: add(add(from, u, x), n, h), end: add(from, u, r), miss: Math.abs(d - r) }
}

const lerp = (a: number, b: number, k: number) => a + (b - a) * k
const lerpV = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]
const mixLimb = (a: Limb | undefined, b: Limb | undefined, k: number): Limb | undefined => {
  if (!a || !b) return a ?? b
  if (Array.isArray(a) && Array.isArray(b)) return a.map((x, i) => lerp(x, b[i], k)) as Limb
  if (!Array.isArray(a) && !Array.isArray(b)) return { to: lerpV(a.to, b.to, k), po: lerpV(a.po, b.po, k) }
  return k < 0.5 ? a : b
}
export function mixPose(a: Pose, b: Pose, k: number): Pose {
  const n = (x: number | undefined, y: number | undefined) => lerp(x ?? 0, y ?? 0, k)
  return {
    t: n(a.t, b.t), b: n(a.b, b.b), roll: n(a.roll, b.roll), tw: n(a.tw, b.tw), hd: n(a.hd, b.hd), f: n(a.f, b.f), w: n(a.w, b.w), f2: n(a.f2 ?? a.f, b.f2 ?? b.f),
    p: [n(a.p?.[0], b.p?.[0]), n(a.p?.[1], b.p?.[1]), n(a.p?.[2], b.p?.[2])], s: [n(a.s?.[0], b.s?.[0]), n(a.s?.[1], b.s?.[1])],
    a: mixLimb(a.a, b.a, k), a2: mixLimb(a.a2 ?? a.a, b.a2 ?? b.a, k), l: mixLimb(a.l, b.l, k), l2: mixLimb(a.l2 ?? a.l, b.l2 ?? b.l, k),
  }
}

/** Punto del ciclo (0 a 1) → postura. Va y vuelve con arranque y frenada suaves, y se para un instante en cada extremo. */
export function poseAt(m: Motion, phase: number): Pose {
  const t = ((phase % 1) + 1) % 1, n = m.k.length
  if (n === 1) return m.k[0]
  if (m.cut) {
    const x = Math.min(n - 1.0001, t * (n - 1) * 1.18), i = Math.floor(x)
    return mixPose(m.k[i], m.k[i + 1], x - i)
  }
  if (m.loop) {
    const x = t * n, i = Math.floor(x) % n
    return mixPose(m.k[i], m.k[(i + 1) % n], x - Math.floor(x))
  }
  const HOLD = 0.06
  const half = t < 0.5 ? t * 2 : 2 - t * 2
  const e = Math.min(1, Math.max(0, (half - HOLD) / (1 - 2 * HOLD)))
  const x = (0.5 - Math.cos(e * Math.PI) / 2) * (n - 1), i = Math.min(n - 2, Math.floor(x))
  return mixPose(m.k[i], m.k[i + 1], x - i)
}

const sagittal = (deg: number): V3 => [Math.sin(deg * D), Math.cos(deg * D), 0]

export function solve(pose: Pose, fix?: Motion['fix']): Skeleton {
  const build = (P: V3): Skeleton => {
    const t = pose.t ?? 0, b = pose.b ?? 0, z: V3 = [0, 0, 1]
    const roll = pose.roll ?? 0
    const bend = (v: V3, tilt: number): V3 => rot(v, unit([Math.cos(tilt * D), -Math.sin(tilt * D), 0]), roll)
    const low = sagittal(t + b * 0.25), up = bend(sagittal(t + b), t + b)
    const front0 = bend([Math.cos((t + b) * D), -Math.sin((t + b) * D), 0], t + b)
    const waist = add(P, low, LEN.spineLow), chest = add(waist, bend(sagittal(t + b * 0.75), t + b), LEN.spineHigh)
    const side0 = roll ? unit(cross(front0, up)) : z
    const front = rot(front0, up, pose.tw ?? 0), side = rot(side0, up, pose.tw ?? 0)
    const headUp = rot(up, unit(cross(up, front)), pose.hd ?? 0)
    const neck = add(chest, up, LEN.neck * 0.55), head = add(neck, headUp, LEN.head + 0.045)
    const pelvisFront: V3 = [Math.cos(t * D), -Math.sin(t * D), 0]
    let miss = 0
    const arm = (l: Limb | undefined, s: Side) => {
      const shoulder = add(add(add(add(chest, side, s * LEN.shoulder), up, -0.045), front, pose.s?.[0] ?? 0), up, pose.s?.[1] ?? 0)
      if (l && !Array.isArray(l)) {
        const r = reach(shoulder, [l.to[0], l.to[1], l.to[2] * s], LEN.upperArm, LEN.forearm, [l.po[0], l.po[1], l.po[2] * s])
        miss = Math.max(miss, r.miss)
        return { shoulder, elbow: r.mid, wrist: r.end, hand: add(r.end, rot(unit(sub(r.end, r.mid)), [0, 0, 1], pose.w ?? 0), LEN.hand * 0.55) }
      }
      const [u, ua, f, fa] = l ?? [0, 6, 8, 4]
      const elbow = add(shoulder, dir(u, ua, s), LEN.upperArm), d = dir(f, fa, s), wrist = add(elbow, d, LEN.forearm)
      return { shoulder, elbow, wrist, hand: add(wrist, rot(d, [0, 0, 1], pose.w ?? 0), LEN.hand * 0.55) }
    }
    const leg = (l: Limb | undefined, foot: number, s: Side) => {
      const hip = add(P, z, s * LEN.hip)
      let knee: V3, ankle: V3
      if (l && !Array.isArray(l)) {
        const r = reach(hip, [l.to[0], l.to[1], l.to[2] * s], LEN.thigh, LEN.shank, [l.po[0], l.po[1], l.po[2] * s])
        miss = Math.max(miss, r.miss); knee = r.mid; ankle = r.end
      } else {
        const [u, ua, f, fa] = l ?? [0, 3, 0, 1]
        knee = add(hip, dir(u, ua, s), LEN.thigh); ankle = add(knee, dir(f, fa, s), LEN.shank)
      }
      const fd: V3 = [Math.cos(foot * D), Math.sin(foot * D), s * 0.12], fu: V3 = [-Math.sin(foot * D), Math.cos(foot * D), 0]
      const sole = add(ankle, fu, -LEN.ankle + 0.025)
      return { hip, knee, ankle, heel: add(sole, fd, -0.05), toe: add(sole, fd, LEN.foot - 0.05) }
    }
    return {
      pelvis: P, waist, chest, neck, head, up, front, pelvisFront, side, hipSide: z,
      arms: { R: arm(pose.a, 1), L: arm(pose.a2 ?? pose.a, -1) },
      legs: { R: leg(pose.l, pose.f ?? 0, 1), L: leg(pose.l2 ?? pose.l, pose.f2 ?? pose.f ?? 0, -1) },
      miss,
    }
  }
  const P: V3 = [pose.p?.[0] ?? 0, pose.p?.[1] ?? 0.92, pose.p?.[2] ?? 0]
  if (!fix) return build(P)
  // Las cadenas por ángulos se calculan con la pelvis en cualquier sitio y luego se mueve todo para que el apoyo quede en el suyo.
  const at = (s: Skeleton): V3 => fix.part === 'feet' ? mid(s.legs.R.ankle, s.legs.L.ankle) : fix.part === 'footR' ? s.legs.R.ankle : fix.part === 'footL' ? s.legs.L.ankle : fix.part === 'hands' ? mid(s.arms.R.wrist, s.arms.L.wrist) : fix.part === 'toes' ? mid(s.legs.R.toe, s.legs.L.toe) : mid(s.legs.R.knee, s.legs.L.knee)
  let q = P
  // Dos pasadas bastan: si algún miembro va a un punto fijo, el segundo cálculo ya parte de la pelvis buena.
  for (let i = 0; i < 2; i++) { const a = at(build(q)); q = [q[0] + fix.at[0] - a[0], q[1] + fix.at[1] - a[1], q[2]] }
  return build(q)
}

/** Ángulo de una articulación en grados: 180 estirada. */
export function jointAngle(a: V3, j: V3, b: V3): number {
  return Math.acos(Math.max(-1, Math.min(1, dot(unit(sub(a, j)), unit(sub(b, j)))))) / D
}

/** Postura del ejercicio en un punto del ciclo, ya colocada en el espacio. */
export function skeletonAt(m: Motion, phase: number): Skeleton {
  const s = solve(poseAt(m, phase), m.fix)
  if (m.lay === undefined) return s
  const [h, tilt] = m.lay, c = Math.cos(tilt * D), n = Math.sin(tilt * D)
  const dirn = (p: V3): V3 => [p[0], p[2] * c + p[1] * n, p[2] * n - p[1] * c], turn = (p: V3): V3 => add(dirn(p), [0, h, 0])
  const all = <T extends Record<string, V3>>(o: T): T => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, turn(v)])) as T
  return { ...s, pelvis: turn(s.pelvis), waist: turn(s.waist), chest: turn(s.chest), neck: turn(s.neck), head: turn(s.head), up: dirn(s.up), front: dirn(s.front), pelvisFront: dirn(s.pelvisFront), side: dirn(s.side), hipSide: dirn(s.hipSide), arms: { R: all(s.arms.R), L: all(s.arms.L) }, legs: { R: all(s.legs.R), L: all(s.legs.L) } }
}
