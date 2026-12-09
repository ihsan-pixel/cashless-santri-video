// The whole pondok as one three.js scene: three sets side by side (courtyard x 0, kantin x 100, Ibu's living room x -100),
// sky, hills, trees, mosque, dormitory, gate with the pondok logo. update(id, f, camera) poses everything for shot `id`
// at frame f (pure function of id + f).
import * as THREE from "three";
import { staticFile } from "remotion";
import { Batch, boxGeo, quad, tri, V, lam } from "./build";
import { ctex, planksHD, grassHD, cloudHD, beam } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { FPS, SHOTS, SETX, camAt, ShotDef } from "./story";
import type { Kit } from "./build";

// ---------------- assets: the pondok logo (loaded once, drawn into the gate sign) ----------------
let LOGO: HTMLImageElement | null = null;
let kitP: Promise<Kit> | null = null;
export const loadKit = (): Promise<Kit> => {
  if (!kitP) kitP = new Promise<Kit>((res) => {
    const im = new Image();
    im.onload = () => { LOGO = im; res({}); };
    im.onerror = () => res({});
    im.src = staticFile("cashless/shots/logo.png");
  });
  return kitP;
};

const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});

// ---------------- painted textures ----------------
const rr = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string, stroke?: string, lw = 4) => {
  g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill();
  if (stroke) { g.lineWidth = lw; g.strokeStyle = stroke; g.stroke(); }
};
const INK = "#2a2030";
const paveTex = () => ctex("pave", 512, 512, (g, r) => {
  g.fillStyle = "#cdbf9c"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = `hsl(${36 + r() * 6},${26 + r() * 10}%,${66 + r() * 6}%)`; g.fillRect(i * 128 + 3, j * 128 + 3, 122, 122); }
});
const tileTex = () => ctex("ktile", 512, 512, (g, r) => {
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? "#f2e7d0" : "#e0cfae"; g.fillRect(i * 128, j * 128, 128, 128); g.fillStyle = `rgba(120,90,60,${r() * 0.06})`; g.fillRect(i * 128, j * 128, 128, 128); }
});
const dormTex = () => ctex("dormFacade", 1536, 640, (g) => {
  g.fillStyle = "#f5ecd6"; g.fillRect(0, 0, 1536, 640);
  g.fillStyle = "#2f9e6b"; g.fillRect(0, 560, 1536, 80); g.fillRect(0, 300, 1536, 14);
  for (let row = 0; row < 2; row++) for (let k = 0; k < 8; k++) {
    const x = 60 + k * 182, y = 60 + row * 280;
    if (row === 0 && k === 3) { rr(g, x - 6, y + 40, 130, 240, 10, "#8a5a3a", INK, 5); g.fillStyle = "#d7b35a"; g.beginPath(); g.arc(x + 100, y + 170, 7, 0, 7); g.fill(); continue; }
    rr(g, x - 14, y - 6, 28, 190, 4, "#2f9e6b", INK, 4); rr(g, x + 102, y - 6, 28, 190, 4, "#2f9e6b", INK, 4);
    rr(g, x + 16, y, 84, 180, 6, "#8fc7e6", INK, 5);
    g.strokeStyle = "#ffffff"; g.lineWidth = 5; g.beginPath(); g.moveTo(x + 58, y); g.lineTo(x + 58, y + 180); g.moveTo(x + 16, y + 90); g.lineTo(x + 100, y + 90); g.stroke();
    g.fillStyle = "rgba(255,255,255,.35)"; g.beginPath(); g.moveTo(x + 24, y + 8); g.lineTo(x + 54, y + 8); g.lineTo(x + 24, y + 70); g.fill();
  }
  g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 318); g.lineTo(1536, 318); g.stroke();
  for (let x = 0; x < 1536; x += 28) { g.beginPath(); g.moveTo(x, 322); g.lineTo(x, 372); g.stroke(); }
});
const mosqueTex = () => ctex("mosqueFacade", 1536, 640, (g) => {
  g.fillStyle = "#f7f0dc"; g.fillRect(0, 0, 1536, 640);
  g.fillStyle = "#2f9e6b"; g.fillRect(0, 0, 1536, 60); g.fillRect(0, 580, 1536, 60);
  for (let k = 0; k < 5; k++) {
    const x = 100 + k * 290, mid = k === 2;
    g.beginPath(); g.moveTo(x, 560); g.lineTo(x, mid ? 200 : 260); g.arc(x + (mid ? 130 : 80), mid ? 200 : 260, mid ? 130 : 80, Math.PI, 0); g.lineTo(x + (mid ? 260 : 160), 560); g.closePath();
    g.fillStyle = mid ? "#8a5a3a" : "#8fc7e6"; g.fill(); g.lineWidth = 8; g.strokeStyle = "#2f9e6b"; g.stroke(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    if (!mid) { g.strokeStyle = "#ffffff"; g.lineWidth = 5; g.beginPath(); g.moveTo(x + 80, 180); g.lineTo(x + 80, 560); g.stroke(); }
  }
});
const gateTex = () => ctex("gateSign", 1400, 520, (g) => {
  rr(g, 8, 8, 1384, 504, 36, "#1f7a54", "#e0b84a", 12); rr(g, 30, 30, 1340, 460, 26, "#2a9467");
  if (LOGO) { g.save(); g.beginPath(); g.arc(250, 260, 190, 0, 7); g.clip(); g.fillStyle = "#fff"; g.fillRect(60, 70, 380, 380); g.drawImage(LOGO, 60, 70, 380, 380); g.restore(); g.lineWidth = 10; g.strokeStyle = "#e0b84a"; g.beginPath(); g.arc(250, 260, 192, 0, 7); g.stroke(); }
  g.fillStyle = "#ffffff"; g.textAlign = "left"; g.textBaseline = "middle";
  g.font = "bold 64px sans-serif"; g.fillText("PONDOK PESANTREN", 480, 150);
  g.font = "bold 112px sans-serif"; g.fillStyle = "#ffe08a"; g.fillText("NURUL HUDA", 478, 275);
  g.font = "bold 58px sans-serif"; g.fillStyle = "#ffffff"; g.fillText("SENTONO KEMBAR", 480, 385);
});
const kantinSignTex = () => ctex("kantinSign", 1200, 260, (g) => {
  rr(g, 6, 6, 1188, 248, 30, "#c0392b", "#fff3d6", 10);
  g.fillStyle = "#fff3d6"; g.font = "bold 150px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("KANTIN SANTRI", 600, 140);
});
const shelfTex = () => ctex("kantinShelf", 1400, 700, (g, r) => {
  g.fillStyle = "#f4d58b"; g.fillRect(0, 0, 1400, 700);
  g.fillStyle = "#e9bf6a"; for (let x = 0; x < 1400; x += 100) g.fillRect(x, 0, 6, 700);
  for (let s = 0; s < 3; s++) {
    const y = 70 + s * 215;
    g.fillStyle = "#8a5a3a"; g.fillRect(40, y + 120, 1320, 22); g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(40, y + 120, 1320, 22);
    for (let k = 0; k < 15; k++) {
      const x = 70 + k * 87, t = (k + s) % 4;
      if (t === 0) { g.fillStyle = "#c98a4b"; g.beginPath(); g.ellipse(x + 30, y + 95, 36, 24, 0, 0, 7); g.fill(); g.stroke(); }
      else if (t === 1) { rr(g, x, y + 40, 56, 80, 6, "#ffffff", INK, 4); g.fillStyle = "#3f8fd6"; g.fillRect(x + 4, y + 66, 48, 26); }
      else if (t === 2) { rr(g, x, y + 55, 62, 65, 6, ["#e5543c", "#f2c230", "#3fa66b"][(k + s) % 3], INK, 4); }
      else { rr(g, x + 10, y + 28, 34, 92, 12, ["#f39c3c", "#6ac46a", "#e86a92"][(k + s) % 3], INK, 4); g.fillStyle = INK; g.fillRect(x + 18, y + 14, 18, 16); }
    }
  }
});
const counterTex = () => ctex("kCounter", 1400, 140, (g) => {
  g.fillStyle = "#c0392b"; g.fillRect(0, 0, 1400, 140); g.fillStyle = "#fff3d6"; g.font = "bold 100px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("KANTIN SANTRI", 700, 74);
});
const awningTex = () => ctex("awning", 512, 128, (g) => {
  for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? "#fff3d6" : "#d8493a"; g.fillRect(k * 64, 0, 64, 128); }
});
const stripeTex = (a: string, b: string, key: string) => ctex(key, 256, 256, (g, r) => {
  g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = b;
  for (let y = 20; y < 256; y += 64) { g.fillRect(0, y, 256, 18); }
  for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(r() * 256, r() * 256, 6, 0, 7); g.fill(); }
});
const windowTex = () => ctex("homeWindow", 640, 800, (g) => {
  g.fillStyle = "#cfe8ff"; g.fillRect(0, 0, 640, 800);
  const gr = g.createLinearGradient(0, 0, 0, 800); gr.addColorStop(0, "#9fd0ff"); gr.addColorStop(0.7, "#e6f4ff"); gr.addColorStop(1, "#7fc27a"); g.fillStyle = gr; g.fillRect(30, 30, 580, 740);
  g.fillStyle = "#4f9a56"; for (const [x, y, r] of [[120, 640, 120], [300, 690, 150], [500, 650, 130]] as const) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  g.fillStyle = "#fff"; g.beginPath(); g.ellipse(200, 190, 80, 30, 0, 0, 7); g.ellipse(470, 280, 70, 26, 0, 0, 7); g.fill();
  g.strokeStyle = "#8a5a3a"; g.lineWidth = 26; g.strokeRect(14, 14, 612, 772); g.lineWidth = 14; g.beginPath(); g.moveTo(320, 30); g.lineTo(320, 770); g.moveTo(30, 400); g.lineTo(610, 400); g.stroke();
});
const clockTex = () => ctex("clock", 256, 256, (g) => {
  g.fillStyle = "#8a5a3a"; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill(); g.fillStyle = "#fffaf0"; g.beginPath(); g.arc(128, 128, 100, 0, 7); g.fill();
  g.strokeStyle = INK; g.lineWidth = 8; g.lineCap = "round"; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 62); g.moveTo(128, 128); g.lineTo(178, 150); g.stroke();
  for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6; g.lineWidth = 6; g.beginPath(); g.moveTo(128 + 84 * Math.sin(a), 128 - 84 * Math.cos(a)); g.lineTo(128 + 94 * Math.sin(a), 128 - 94 * Math.cos(a)); g.stroke(); }
});
const frameTex = () => ctex("pic", 320, 240, (g) => {
  g.fillStyle = "#8a5a3a"; g.fillRect(0, 0, 320, 240); g.fillStyle = "#bfe3ff"; g.fillRect(16, 16, 288, 208);
  g.fillStyle = "#59a85a"; g.beginPath(); g.moveTo(16, 224); g.lineTo(120, 110); g.lineTo(210, 190); g.lineTo(250, 140); g.lineTo(304, 224); g.fill();
  g.fillStyle = "#ffe08a"; g.beginPath(); g.arc(250, 62, 26, 0, 7); g.fill();
});
const flagTexRW = () => ctex("flagRW", 256, 160, (g) => { g.fillStyle = "#d8362f"; g.fillRect(0, 0, 256, 80); g.fillStyle = "#ffffff"; g.fillRect(0, 80, 256, 80); });

// ---------------- helpers ----------------
const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), eu = new THREE.Euler(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
const place = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  m4.clone().compose(ps.set(x, y, z), qq.setFromEuler(eu.set(rx, ry, rz)), sc.set(sx, sy, sz));
const hsh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
function quadUp(x0: number, x1: number, z0: number, z1: number, u: number, v: number, y = 0) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  return g;
}
/** wall-mounted painted panel facing +z */
const panelZ = (x0: number, x1: number, y0: number, y1: number, z: number) => quad(V(x0, y0, z), V(x1, y0, z), V(x1, y1, z), V(x0, y1, z));
/** triangular prism roof (ridge along x) */
function roofPrism(x0: number, x1: number, z0: number, z1: number, y0: number, h: number) {
  const zm = (z0 + z1) / 2, parts = [
    quad(V(x0, y0, z1), V(x1, y0, z1), V(x1, y0 + h, zm), V(x0, y0 + h, zm), (x1 - x0) / 3, 2),
    quad(V(x1, y0, z0), V(x0, y0, z0), V(x0, y0 + h, zm), V(x1, y0 + h, zm), (x1 - x0) / 3, 2),
    tri(V(x0, y0, z0), V(x0, y0, z1), V(x0, y0 + h, zm)), tri(V(x1, y0, z1), V(x1, y0, z0), V(x1, y0 + h, zm)),
  ];
  return parts;
}

type Mats = Record<string, THREE.Material>;
export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private fill: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private flag: THREE.Mesh;
  private frustum = new THREE.Frustum();
  private pm = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(_kit: Kit) {
    const R = this.root, M: Mats = {};
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, depthTest: true,
      transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0.35);
    R.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 130 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 120 + (i % 4) * 38, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }

    // ---- materials ----
    const C = (key: string, col: string) => lam(key, () => ({ color: col }));
    M.grass = lam("grassHD", () => ({ map: grassHD() }));
    M.pave = lam("pave", () => ({ map: paveTex() }));
    M.tile = lam("ktile", () => ({ map: tileTex() }));
    M.floor = lam("planksHD", () => ({ map: planksHD() }));
    M.cream = C("cream", "#f4ebd5"); M.green = C("green", "#2f9e6b"); M.dome = C("dome", "#2fae78"); M.gold = C("gold", "#e3b94a");
    M.terra = C("terra", "#c8683f"); M.wood = lam("wood", () => ({ map: beam() })); M.dark = C("dark", "#3b3f52"); M.white = C("white", "#fbf8ef");
    M.trunk = C("trunk", "#8a6a4a"); M.leafA = C("leafA", "#3f9a4a"); M.leafB = C("leafB", "#5bb353"); M.leafC = C("leafC", "#2f8a4a");
    M.hill = C("hill", "#5d9e5a"); M.hillB = C("hillB", "#4c8f55"); M.hillC = C("hillC", "#6aa85f");
    M.wallHome = C("wallHome", "#f2dcbf"); M.wains = C("wains", "#c99d70"); M.sofa = C("sofa", "#3f8f8c"); M.sofaD = C("sofaD", "#2d6f6c");
    M.rug = lam("rugTex", () => ({ map: stripeTex("#c9553c", "#f3d38a", "rugTex") }));
    M.counter = C("counter", "#c98a55"); M.counterTop = C("counterTop", "#e6c48f"); M.panel = C("panel", "#3fb27f");
    M.pot = C("pot", "#b5653f"); M.iron = twoTone(new THREE.MeshPhongMaterial({ color: "#3d414c", specular: "#8a8a8a", shininess: 60 }), 0.15);
    M.bread = C("bread", "#d9a35a"); M.screen = C("screen", "#7ef0b0");
    const tex = (key: string, t: () => THREE.Texture, ds = false) => lam(key, () => ({ map: t(), ...(ds ? { side: THREE.DoubleSide } : {}) }));
    M.dormF = tex("dormF", dormTex); M.mosqueF = tex("mosqueF", mosqueTex); M.gateS = tex("gateS", gateTex);
    M.kSign = tex("kSign", kantinSignTex); M.kShelf = tex("kShelf", shelfTex); M.kCounter = tex("kCounter", counterTex); M.awn = tex("awn", awningTex, true);
    M.win = tex("win", windowTex); M.clock = tex("clockM", clockTex); M.pic = tex("picM", frameTex);
    const sar = ["#d65a5a", "#3f8fd6", "#e8b53a", "#6aa857"];
    sar.forEach((c, i) => { M["sar" + i] = lam("sar" + i, () => ({ map: stripeTex(c, "#ffffff", "sarT" + i), side: THREE.DoubleSide })); });

    const b = new Batch();
    const add = (g: THREE.BufferGeometry | THREE.BufferGeometry[], m: THREE.Material, mx?: THREE.Matrix4) => (Array.isArray(g) ? g : [g]).forEach((x) => b.add(x, m, mx));
    const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, m: THREE.Material, tile = 0) => b.add(boxGeo(V(x0, y0, z0), V(x1, y1, z1), tile), m);
    const cyl = (x: number, y: number, z: number, r0: number, r1: number, h: number, m: THREE.Material, seg = 12) => b.add(new THREE.CylinderGeometry(r1, r0, h, seg), m, place(x, y + h / 2, z));
    const ball = (x: number, y: number, z: number, rx: number, ry: number, rz: number, m: THREE.Material, rot = 0) => b.add(new THREE.SphereGeometry(1, 14, 10), m, place(x, y, z, 0, rot, 0, rx, ry, rz));

    // ---- global ground and hills ----
    add(quadUp(-900, 900, -900, 900, 450, 450, -0.02), M.grass);
    const HILLS: [number, number, number, number, number, string][] = [];
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2 + 0.2, d = 330 + 60 * hsh(k), s = 70 + 60 * hsh(k, 2); HILLS.push([Math.cos(a) * d, Math.sin(a) * d, s, 18 + 22 * hsh(k, 3), s * 0.8, ["hill", "hillB", "hillC"][k % 3]]); }
    for (const [x, z, rx, ry, rz, mk] of HILLS) ball(x, -3, z, rx, ry, rz, M[mk]);

    const palm = (x: number, z: number, h: number, lean = 0.12) => {
      b.add(new THREE.CylinderGeometry(0.15, 0.24, h, 8), M.trunk, place(x + Math.sin(lean) * h * 0.5, h / 2, z, 0, 0, -lean));
      const tx = x + Math.sin(lean) * h, ty = h;
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * Math.PI * 2 + hsh(k) * 0.4, dx = Math.cos(a), dz = Math.sin(a), len = 1.9 + 0.3 * hsh(k, 1);
        b.add(new THREE.SphereGeometry(1, 8, 5), k % 2 ? M.leafA : M.leafB, place(tx + dx * len * 0.55, ty - 0.1 - 0.25 * Math.hypot(dx, dz), z + dz * len * 0.55, 0, -a, -0.3, len, 0.07, 0.34));
      }
      ball(tx, ty - 0.12, z, 0.26, 0.2, 0.26, M.trunk);
    };
    const tree = (x: number, z: number, h: number, w: number) => {
      cyl(x, 0, z, 0.3 * w, 0.2 * w, h * 0.55, M.trunk, 8);
      ball(x, h * 0.78, z, w, h * 0.32, w, M.leafC); ball(x - w * 0.6, h * 0.66, z + w * 0.2, w * 0.7, h * 0.24, w * 0.7, M.leafA); ball(x + w * 0.6, h * 0.68, z - w * 0.2, w * 0.75, h * 0.26, w * 0.75, M.leafB);
    };
    const bench = (x: number, z: number, ry = 0) => {
      const g = [boxGeo(V(-0.9, 0.42, -0.22), V(0.9, 0.5, 0.22)), boxGeo(V(-0.9, 0.72, 0.2), V(0.9, 0.8, 0.26)), boxGeo(V(-0.8, 0, -0.18), V(-0.7, 0.42, 0.18)), boxGeo(V(0.7, 0, -0.18), V(0.8, 0.42, 0.18))];
      g.forEach((x2) => b.add(x2, M.wood, place(x, 0, z, 0, ry, 0)));
    };
    const lamp = (x: number, z: number) => { cyl(x, 0, z, 0.09, 0.07, 3.2, M.iron, 8); ball(x, 3.35, z, 0.26, 0.3, 0.26, M.white); };

    // ================= COURTYARD (set x = 0) =================
    add(quadUp(-16, 16, -27, 5, 8, 8, 0.01), M.pave);
    add(quadUp(-2.2, 2.2, -45, -27, 1.5, 8, 0.012), M.pave); // path out through the gate
    for (const s of [-1, 1]) add(quadUp(s * 16, s * 16 + s * 0.5, -27, 5, 1, 8, 0.02), M.green);
    // mosque (left, back)
    box(-14, 0, -27, -4, 4.4, -19, M.cream);
    box(-14.3, 4.4, -27.3, -3.7, 4.75, -18.7, M.green);
    add(panelZ(-14, -4, 0.05, 4.4, -18.97), M.mosqueF);
    box(-11, 4.75, -25, -7, 5.4, -21, M.cream);
    b.add(new THREE.SphereGeometry(2.6, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), M.dome, place(-9, 5.4, -23));
    cyl(-9, 8.0, -23, 0.12, 0.05, 1.3, M.gold, 8); ball(-9, 8.1, -23, 0.2, 0.2, 0.2, M.gold);
    cyl(-15.4, 0, -20.5, 0.62, 0.52, 9.2, M.cream, 14);
    for (const y of [3, 6.2]) cyl(-15.4, y, -20.5, 0.66, 0.66, 0.22, M.green, 14);
    cyl(-15.4, 9.2, -20.5, 0.9, 0.9, 0.25, M.green, 14);
    b.add(new THREE.SphereGeometry(0.62, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.dome, place(-15.4, 9.45, -20.5));
    cyl(-15.4, 10.0, -20.5, 0.07, 0.03, 0.9, M.gold, 8);
    // dormitory (right, back)
    box(4.5, 0, -26.5, 17.5, 6.4, -19.8, M.cream);
    add(panelZ(4.5, 17.5, 0.05, 6.4, -19.77), M.dormF);
    box(4.2, 6.4, -26.8, 17.8, 6.6, -19.2, M.terra);
    add(roofPrism(4.2, 17.8, -26.8, -19.2, 6.6, 1.6), M.terra);
    box(8.5, 7.5, -23.3, 9.3, 9.0, -22.7, M.cream);
    // gate
    for (const s of [-1, 1]) { box(s * 3.9 - 0.5, 0, -27.6, s * 3.9 + 0.5, 3.4, -26.6, M.cream); box(s * 3.9 - 0.62, 3.4, -27.75, s * 3.9 + 0.62, 3.65, -26.45, M.green); ball(s * 3.9, 3.85, -27.1, 0.28, 0.28, 0.28, M.gold); }
    box(-3.9, 3.0, -27.5, 3.9, 3.45, -26.7, M.cream);
    add(panelZ(-2.9, 2.9, 3.5, 5.6, -26.68), M.gateS);
    box(-3.0, 3.45, -27.2, 3.0, 5.65, -26.9, M.green);
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) box(s * (3.3 - k * 0.0) - 0.04 + s * 0.0, 0, -26.6 - 0.0, s * 3.3 + 0.04, 0, -26.6, M.iron);
    // perimeter wall
    for (const s of [-1, 1]) { box(Math.min(s * 4.4, s * 60), 0, -27.8, Math.max(s * 4.4, s * 60), 2.2, -27.0, M.cream); box(Math.min(s * 4.4, s * 60) - 0.1, 2.2, -28.0, Math.max(s * 4.4, s * 60) + 0.1, 2.45, -26.8, M.green); }
    // trees, palms, benches, lamps
    for (const [x, z, h] of [[-9.5, -11, 6.4], [10.2, -12, 7.2], [-12.5, -16, 6.8], [13, -15, 6.2], [-8, -24, 7.4], [8.5, -24, 6.6], [-18, -8, 7]] as const) palm(x, z, h, 0.04 + 0.03 * hsh(x));
    for (const [x, z, h, w] of [[-14, -6, 5.6, 2.4], [15, -5, 5.2, 2.2], [-22, -22, 6, 2.6], [23, -20, 6.4, 2.8], [-30, -12, 5.6, 2.4], [31, -9, 6, 2.6]] as const) tree(x, z, h, w);
    bench(-6.5, -7, 0.1); bench(7.5, -6.5, -0.12); bench(-11, -2.5, 0.2);
    for (const [x, z] of [[-3.3, -2], [3.6, -2], [-3.6, -14.5], [3.6, -15.5]] as const) lamp(x, z);
    // flag pole
    cyl(11, 0, -9.5, 0.1, 0.07, 6.6, M.iron, 8); ball(11, 6.7, -9.5, 0.14, 0.14, 0.14, M.gold);
    this.flag = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.1, 10, 1), tex("flagRW", flagTexRW, true));
    this.flag.position.set(11.95, 5.9, -9.5); this.flag.castShadow = true; this.flag.frustumCulled = false; R.add(this.flag);
    // laundry line: sarongs
    for (const s of [0, 1]) cyl(-13.4 + s * 5.4, 0, -4.4, 0.06, 0.06, 2.4, M.wood, 6);
    box(-13.4, 2.25, -4.43, -8.0, 2.29, -4.37, M.iron);
    for (let k = 0; k < 4; k++) b.add(new THREE.PlaneGeometry(1.05, 1.55), M["sar" + k], place(-12.8 + k * 1.3, 1.45, -4.38));
    // ================= KANTIN (set x = 100) =================
    {
      const X = 100;
      add(quadUp(X - 9, X + 9, -4.2, 14, 7, 7, 0.01), M.tile);
      box(X - 9, 0, -4.7, X + 9, 4.4, -4.2, M.cream);
      add(panelZ(X - 3.4, X + 3.4, 0.9, 3.2, -4.17), M.kShelf);
      add(panelZ(X - 2.6, X + 2.6, 3.4, 4.2, -4.16), M.kSign);
      box(X - 9.2, 4.4, -4.9, X + 9.2, 4.65, -4.0, M.green);
      
      // counter
      box(X - 1.9, 0, -2.5, X + 3.4, 1.0, -1.85, M.counter);
      box(X - 2.0, 1.0, -2.6, X + 3.5, 1.08, -1.75, M.counterTop);
      box(X - 1.9, 0.12, -1.88, X + 3.4, 0.9, -1.85, M.panel);
      add(panelZ(X - 1.8, X + 3.3, 0.2, 0.85, -1.84), M.kCounter);
      // things on the counter: bread basket, milk crate, scanner stand
      box(X + 1.6, 1.08, -2.3, X + 2.2, 1.3, -2.0, M.wood);
      for (let k = 0; k < 4; k++) ball(X + 1.7 + k * 0.14, 1.36, -2.15, 0.09, 0.06, 0.09, M.bread);
      box(X - 1.2, 1.08, -2.3, X - 0.9, 1.34, -2.1, M.white);
      box(X + 2.7, 1.08, -2.35, X + 2.9, 1.22, -2.15, M.dark); box(X + 2.7, 1.22, -2.35, X + 2.9, 1.48, -2.3, M.screen);
      // side wall + bench + bamboo pillars of the kantin
      box(X - 9, 0, -4.2, X - 8.7, 4.4, 5, M.cream); box(X + 8.7, 0, -4.2, X + 9, 4.4, 5, M.cream);
      for (const x of [-4.6, 4.6]) cyl(X + x, 0, -1.7, 0.12, 0.12, 3.1, M.wood, 8);
      bench(X - 5.2, -3.4, 0); bench(X + 5.8, 1.5, 0.5);
      for (const [x, z] of [[-12, 6], [13, 7], [-16, -2], [17, -4]] as const) palm(X + x, z, 6 + hsh(x), 0.1);
      for (const [x, z, h, w] of [[-14, 12, 5.4, 2.4], [15, 12, 5.8, 2.6], [-24, 2, 6, 2.6], [25, 0, 6, 2.6]] as const) tree(X + x, z, h, w);
    }
    // ================= HOME (set x = -100) =================
    {
      const X = -100;
      add(quadUp(X - 5.2, X + 5.2, -4.3, 8, 3.5, 4, 0.012), M.floor);
      box(X - 5.4, 0, -4.7, X + 5.4, 4.6, -4.3, M.wallHome); box(X - 5.4, 0, -4.3, X + 5.4, 1.0, -4.27, M.wains);
      box(X - 5.7, 0, -4.7, X - 5.3, 4.6, 8, M.wallHome); box(X + 5.3, 0, -4.7, X + 5.7, 4.6, 8, M.wallHome);
      box(X - 5.3, 0, -4.3, X - 5.27, 1.0, 8, M.wains); box(X + 5.27, 0, -4.3, X + 5.3, 1.0, 8, M.wains);
      add(panelZ(X + 1.0, X + 3.4, 1.2, 3.9, -4.26), M.win);
      add(panelZ(X - 0.9, X - 0.15, 2.9, 3.65, -4.26), M.clock);
      add(panelZ(X - 3.9, X - 2.5, 2.4, 3.4, -4.26), M.pic);
      // curtains
      box(X + 0.75, 1.0, -4.25, X + 1.1, 4.05, -4.05, M.sofaD); box(X + 3.3, 1.0, -4.25, X + 3.65, 4.05, -4.05, M.sofaD);
      // sofa (left) and rug
      add(quadUp(X - 2.8, X + 3.2, -3.0, 1.2, 3, 2, 0.02), M.rug);
      box(X - 4.9, 0.0, -3.6, X - 2.9, 0.55, -1.1, M.sofa); box(X - 5.0, 0.55, -3.7, X - 4.5, 1.35, -1.0, M.sofa); box(X - 4.9, 0.55, -3.6, X - 2.9, 0.95, -3.1, M.sofaD);
      box(X - 2.5, 0, -2.2, X - 1.9, 0.55, -1.6, M.wood); box(X - 2.45, 0.55, -2.15, X - 1.95, 0.62, -1.65, M.white);
      // plant
      cyl(X + 4.3, 0, -3.5, 0.34, 0.26, 0.5, M.pot, 10); ball(X + 4.3, 1.1, -3.5, 0.6, 0.62, 0.6, M.leafC); ball(X + 4.1, 1.55, -3.4, 0.38, 0.4, 0.38, M.leafB);
      box(X + 3.6, 0, -4.2, X + 5.2, 0.9, -3.6, M.wood);
    }
    b.build(R);
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(s.sunAz ?? L.az), el = THREE.MathUtils.degToRad(s.sunEl ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 95);
    if (s.light === "golden") Rr = Math.max(Rr, 30);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc2 = this.sun.shadow.camera;
    sc2.left = -Rr; sc2.right = Rr; sc2.top = Rr; sc2.bottom = -Rr; sc2.near = 20; sc2.far = 480; sc2.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    this.fill.intensity = 0;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[s.light][i % 4];
    }
    // flag waving
    const p = this.flag.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const u = (i % 11) / 10, y = i < 11 ? 0.55 : -0.55;
      p.setXYZ(i, u * 1.8 - 0.9, y, 0.18 * u * Math.sin(t * 4 - u * 4));
    }
    p.needsUpdate = true; this.flag.geometry.computeVertexNormals();

    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right });
    this.frustum.setFromProjectionMatrix(this.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const tint = s.light === "golden" ? "#ffcf9e" : "#ffffff";
    let ai = 0;
    const used: Actor[] = [];
    for (const pl of st.places) {
      const sc3 = pl.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(pl.x, pl.y + 1.1 * sc3, pl.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = pl.size ?? [300, 500, 0.5];
      a.r = this.pool.req(pl.key, w, h, k, pl.draw);
      a.mesh.visible = true; a.mesh.userData.prop = !!pl.prop;
      a.mesh.position.set(pl.x, pl.y, pl.z);
      a.mesh.rotation.set(0, pl.yaw ?? Math.atan2(cam.position.x - pl.x, cam.position.z - pl.z), pl.roll ?? 0);
      a.mesh.scale.set(pl.mirror ? -sc3 : sc3, sc3, sc3);
      if (a.mat.emissiveMap) a.mat.emissive.set(tint);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const pl of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(pl.x, pl.y, pl.z), Math.max(pl.w, pl.h)))) continue;
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(pl.key, pl.cw, pl.ch, 1, pl.draw);
      e2.use(!!pl.soft);
      e2.mesh.visible = true;
      e2.mesh.position.set(pl.x, pl.y, pl.z);
      if (pl.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, pl.rot ?? 0);
      else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(pl.rot ?? 0); }
      e2.mesh.scale.set(pl.w, pl.h, 1);
      fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e2 of fused) e2.bind();
    return focus;
  }
}
void SETX;
