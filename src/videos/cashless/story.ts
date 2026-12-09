// Cashless Santri: shot list, cameras and the clock of the recordings (vo.ts). Three sets stand side by side in one scene:
// the pondok courtyard (x 0), the kantin (x 100) and Ibu's living room (x -100). A shot picks its set and a camera path.
import { LN, DUR, OP } from "./vo";
export { OP };
export const FPS = 30;
export const TOTAL = Math.ceil(DUR * FPS) + 1;
export const D0 = 0;
export type V3 = [number, number, number];
export type Light = "day" | "golden";
export type SetName = "court" | "kantin" | "home";
export const SETX: Record<SetName, number> = { court: 0, kantin: 100, home: -100 };

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;

// ---- the clock: words of the recordings (film time, seconds) ----
const L = (i: number) => LN[i - 1];
export const A = (i: number) => L(i).a;
export const B = (i: number) => L(i).b;
export const WT = (i: number, k: number) => L(i).w[k][1];
export const WE = (i: number, k: number) => L(i).w[k][2];
export const WF = (i: number, re: RegExp) => { const k = L(i).w.findIndex((w) => re.test(w[0])); return k < 0 ? A(i) : L(i).w[k][1]; };
const SPK: Record<string, string> = { F: "fahri", K: "karim", I: "ibu", A: "ustaz" };
/** is `who` (fahri | karim | ibu | ustaz) saying a word at t, and is the mouth open (a word's first 60 %, alternating) */
export const mouth = (who: string, t: number): 0 | 1 => {
  for (const l of LN) {
    if (SPK[l.spk] !== who || t < l.a - 0.05 || t > l.b + 0.1) continue;
    for (const w of l.w) if (t >= w[1] - 0.02 && t <= w[2] + 0.03) return Math.floor((t - w[1]) * 7) % 2 === 0 ? 1 : 0;
    return 0;
  }
  return 0;
};
export const speaks = (who: string, t: number) => LN.some((l) => SPK[l.spk] === who && t >= l.a - 0.05 && t <= l.b + 0.1);

// ---- shots ----
export type ShotDef = { id: number; a: number; b: number; set: SetName; light: Light; name: string; sunAz?: number; sunEl?: number };
const S = (id: number, t0: number, t1: number, set: SetName, light: Light, name: string, extra: Partial<ShotDef> = {}): ShotDef =>
  ({ id, a: Math.round(t0 * FPS), b: id === 15 ? TOTAL : Math.round(t1 * FPS), set, light, name, ...extra });
export const SHOTS: ShotDef[] = [
  S(1, 0, 7.0, "court", "golden", "opening: dawn at the pondok, Fahri walks in"),
  S(2, 7.0, 17.05, "court", "day", "L1 pocket money gone", { sunAz: 70 }),
  S(3, 17.05, 25.1, "court", "day", "L2 Fahri complains, tummy concert", { sunAz: 60 }),
  S(4, 25.1, 30.9, "kantin", "day", "L3 no change at the kantin, queue grows", { sunAz: 28 }),
  S(5, 30.9, 38.9, "home", "day", "L4 Ibu worries at home", { sunAz: 28 }),
  S(6, 38.9, 48.55, "kantin", "day", "L5 Ustaz Hasan announces cashless santri", { sunAz: 28 }),
  S(7, 48.55, 60.5, "kantin", "day", "L6-7 'do I need a phone?' - no, the kartu santri", { sunAz: 28 }),
  S(8, 60.5, 72.3, "kantin", "day", "L8-9 pay by scanning the card", { sunAz: 28 }),
  S(9, 72.3, 79.8, "kantin", "day", "L10 no cash, no PIN, no change", { sunAz: 28 }),
  S(10, 79.8, 83.6, "kantin", "day", "L11 ten more breads", { sunAz: 28 }),
  S(11, 83.6, 87.1, "kantin", "day", "L12 daily limit reached", { sunAz: 28 }),
  S(12, 87.1, 92.5, "kantin", "day", "L13 Ibu controls it from home", { sunAz: 28 }),
  S(13, 92.5, 109.0, "home", "day", "L14 phone tour", { sunAz: 28 }),
  S(14, 109.0, 118.3, "court", "day", "L15 Ustaz: thrift, discipline, responsibility", { sunAz: 80 }),
  S(15, 118.3, DUR, "court", "golden", "L16 the whole pondok, golden hour, end card", { sunAz: 20, sunEl: 12 }),
];
/** crossfades (frames) when a shot starts */
export const XFADE: Record<number, number> = { 2: 14, 4: 8, 5: 8, 6: 8, 12: 8, 13: 8, 14: 8, 15: 16 };
export const FLASH_AT = -100;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---- cameras: waypoints around a target (az 0 = camera on +z looking at -z), glide-eased across the shot ----
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type WP = { x: number; y: number; z: number; d: number; az: number; el: number; fov?: number; roll?: number };
const wp = (x: number, y: number, z: number, d: number, az: number, el: number, fov = 34, roll = 0): WP => ({ x, y, z, d, az, el, fov, roll });
const toCam = (w: WP, ox: number): Cam => {
  const az = (w.az * Math.PI) / 180, el = (w.el * Math.PI) / 180;
  return { pos: [ox + w.x + w.d * Math.sin(az) * Math.cos(el), w.y + w.d * Math.sin(el), w.z + w.d * Math.cos(az) * Math.cos(el)], look: [ox + w.x, w.y, w.z], fov: w.fov ?? 34, roll: w.roll ?? 0 };
};
const mixC = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
/** key: [seconds from shot start, waypoint]; glides between neighbours */
type Path = [number, WP][];
const sec = (t: number) => t;
const PATHS: Record<number, Path> = {
  // opening: low and close behind Fahri's path, then up and back to show the pondok in the dawn light
  1: [[0, wp(0, 0.7, -13, 4.2, 4, 3, 36)], [7.0, wp(0, 0.75, -3.6, 4.9, 6, 8, 36)]],
  2: [[0, wp(0, 0.62, -3.6, 5.8, 12, 5, 34)], [5, wp(0, 0.62, -3.6, 5.0, 6, 4, 34)], [10, wp(0, 0.62, -3.6, 4.5, 2, 3, 34)]],
  3: [[0, wp(0, 0.62, -3.6, 4.6, -8, 4, 34)], [8, wp(0, 0.62, -3.6, 4.0, -4, 3, 34)]],
  4: [[0, wp(0.9, 0.62, -1.4, 6.6, 8, 5, 34)], [5.8, wp(1.1, 0.62, -1.5, 5.6, 4, 4, 34)]],
  5: [[0, wp(0.5, 0.7, -1.6, 5.2, -14, 6, 34)], [8, wp(0.5, 0.7, -1.6, 4.4, -10, 5, 34)]],
  6: [[0, wp(0.2, 0.7, 0.3, 6.0, 10, 5, 34)], [9.6, wp(0.2, 0.7, 0.3, 5.0, 6, 4, 34)]],
  7: [[0, wp(0.5, 0.7, 0.3, 6.2, 6, 5, 34)], [5.5, wp(0.5, 0.7, 0.3, 5.4, 2, 4, 34)], [11.9, wp(0.5, 0.7, 0.3, 5.8, -4, 5, 34)]],
  8: [[0, wp(1.3, 0.62, -0.8, 5.6, 10, 5, 34)], [4.5, wp(1.3, 0.62, -0.8, 5.0, 4, 4, 34)], [11.8, wp(1.2, 0.62, -0.8, 4.6, -4, 4, 34)]],
  9: [[0, wp(0.8, 0.62, -0.5, 5.2, -8, 4, 34)], [7.5, wp(0.8, 0.62, -0.5, 4.6, -4, 3, 34)]],
  10: [[0, wp(0.8, 0.62, -0.5, 5.6, 8, 5, 34)], [3.8, wp(0.8, 0.62, -0.5, 4.8, 4, 4, 34)]],
  11: [[0, wp(0.8, 0.62, -0.8, 5.0, -6, 3, 34)], [3.5, wp(0.8, 0.62, -0.8, 4.4, -2, 2, 34)]],
  12: [[0, wp(0.8, 0.62, -0.5, 5.0, 10, 3, 34)], [5.4, wp(0.8, 0.62, -0.5, 4.4, 4, 3, 34)]],
  13: [[0, wp(-0.4, 0.7, -1.6, 5.2, 14, 5, 34)], [16.5, wp(-0.4, 0.7, -1.6, 4.6, 10, 4, 34)]],
  14: [[0, wp(0.2, 0.7, -3.6, 7.4, 8, 4, 34)], [9.3, wp(0.2, 0.7, -3.6, 6.4, 2, 4, 34)]],
  15: [[0, wp(0, 0.75, -3.6, 7.4, 0, 5, 36)], [23.2, wp(0, 0.95, -3.6, 9.0, 0, 7, 38)]],
};
export const camAt = (id: number, f: number): Cam => {
  const s = SHOTS[id - 1], path = PATHS[id], t = (f - s.a) / FPS, ox = SETX[s.set];
  if (t <= path[0][0]) return toCam(path[0][1], ox);
  for (let i = 1; i < path.length; i++) if (t <= path[i][0]) {
    const [t0, a] = path[i - 1], [t1, b] = path[i];
    return mixC(toCam(a, ox), toCam(b, ox), glide((t - t0) / (t1 - t0)));
  }
  return toCam(path[path.length - 1][1], ox);
};
void sec;
// ---- lens: mild depth of field, subject sharp (focus = camera look point) ----
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  const id = shotAt(f).id;
  return { cInf: id === 1 ? 6 : id === 15 ? 0 : 7 };
};
export const FOREGROUND: never[] = [];
