import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ForkcastLogoMark } from '../ui/Logo';

/**
 * Glossy "cookies & cream" 3D objects for the landing and auth pages.
 *
 *  - fork:  the Forkcast mark in 3D. Pearly cream fork, coral "use first" tine.
 *  - stack: three stacked crates (deliveries stored as batches), coral tag on the oldest.
 *  - bars:  rising forecast bars on a chocolate base, the last one coral.
 *
 * Everything is built from code (no model files). The loop only runs while the
 * canvas is on screen and the tab is visible; prefers-reduced-motion renders one
 * still frame. If WebGL is unavailable the flat logo mark is shown instead.
 *
 * Performance: every instance on a page shares ONE WebGL renderer, environment
 * map and shader cache. Each instance renders into a corner of the shared canvas
 * and copies the result into its own 2D canvas. Before this, each instance built
 * its own renderer and compiled the same shaders again, freezing the page for
 * ~650ms on load.
 */
export type ForkcastObjectVariant = 'fork' | 'stack' | 'bars' | 'phone';

interface Forkcast3DProps {
  variant?: ForkcastObjectVariant;
  className?: string;
  /** Turn the object as the page scrolls past it (hero use). */
  scrollTurn?: boolean;
}

const MATERIALS = () => ({
  // Standard (not Physical) materials: cheaper to shade every frame than the
  // clearcoat/iridescence versions. Low roughness keeps them glossy.
  cream: new THREE.MeshStandardMaterial({ color: '#F6E9D6', roughness: 0.16, metalness: 0, envMapIntensity: 1.15 }),
  chocolate: new THREE.MeshStandardMaterial({ color: '#4A2C1A', roughness: 0.22, metalness: 0.05, envMapIntensity: 1.2 }),
  biscuit: new THREE.MeshStandardMaterial({ color: '#C9955F', roughness: 0.28, metalness: 0, envMapIntensity: 1.1 }),
  coral: new THREE.MeshStandardMaterial({ color: '#F16C4B', roughness: 0.18, metalness: 0, envMapIntensity: 1.1 }),
});
type Mats = ReturnType<typeof MATERIALS>;

/** Rounded rectangle with fully round ends, in the 64-unit logo space (y up). */
function capsule(x: number, y0: number, w: number, h: number): THREE.Shape {
  const r = w / 2;
  const s = new THREE.Shape();
  s.moveTo(x, y0 + r);
  s.lineTo(x, y0 + h - r);
  s.absarc(x + r, y0 + h - r, r, Math.PI, 0, true);
  s.lineTo(x + w, y0 + r);
  s.absarc(x + r, y0 + r, r, 0, -Math.PI, true);
  return s;
}

/**
 * The fork from the logo, re-proportioned for 3D: slimmer tines and a longer
 * handle so it reads as a fork rather than a hand. The four tines still step up
 * like forecast bars, and the tallest is coral. Coordinates are y-up.
 */
function forkHead(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(19.5, 33);
  s.lineTo(44.5, 33);
  s.lineTo(44.5, 30.5);
  s.absarc(36.5, 30.5, 8, 0, -Math.PI / 2, true);
  s.lineTo(34, 22.5);
  s.lineTo(34, -4);
  s.absarc(32, -4, 2, 0, -Math.PI, true);
  s.lineTo(30, 22.5);
  s.lineTo(27.5, 22.5);
  s.absarc(27.5, 30.5, 8, -Math.PI / 2, -Math.PI, true);
  s.lineTo(19.5, 33);
  return s;
}

const TINE_W = 3.4;
const TINES: [number, number][] = [
  [19.5, 15], // [left x, length above the head]
  [26.7, 18.5],
  [33.9, 22],
  [41.1, 25.5],
];

function buildFork(m: Mats): THREE.Group {
  const head = { depth: 3.2, bevelEnabled: true, bevelThickness: 1.1, bevelSize: 0.8, bevelSegments: 6, curveSegments: 28 };
  // Tines are a touch thinner so their roots sit inside the head instead of
  // sharing its front face (which would z-fight and speckle).
  const tine = { ...head, depth: 2.8, bevelThickness: 1.0, bevelSize: 0.7 };
  const g = new THREE.Group();
  const headMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(forkHead(), head), m.cream);
  const cream = TINES.slice(0, 3).map(([x, h]) => capsule(x, 31, TINE_W, h));
  const tinesMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(cream, tine), m.cream);
  const [cx, ch] = TINES[3];
  const coralMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(capsule(cx, 31, TINE_W, ch), tine), m.coral);
  tinesMesh.geometry.translate(0, 0, 0.2);
  coralMesh.geometry.translate(0, 0, 0.2);
  g.add(headMesh, tinesMesh, coralMesh);
  // Centre the fork and scale the 64-unit space down to ~3.4 units tall.
  g.children.forEach((c) => (c as THREE.Mesh).geometry.translate(-32, -27, -1.6));
  g.scale.setScalar(0.054);
  return g;
}

function buildStack(m: Mats): THREE.Group {
  const g = new THREE.Group();
  const crate = new RoundedBoxGeometry(2.6, 0.62, 1.8, 6, 0.2);
  const layers: [THREE.Material, number, number][] = [
    [m.chocolate, -0.74, -0.08], // oldest delivery at the bottom
    [m.cream, 0, 0.06],
    [m.biscuit, 0.74, -0.04],
  ];
  layers.forEach(([mat, y, rot]) => {
    const mesh = new THREE.Mesh(crate, mat);
    mesh.position.y = y;
    mesh.rotation.y = rot;
    g.add(mesh);
  });
  // "Use first" tag on the oldest crate.
  const tag = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.3, 0.1, 4, 0.05), m.coral);
  tag.position.set(0.55, -0.74, 0.93);
  tag.rotation.y = -0.08;
  g.add(tag);
  return g;
}

function buildBars(m: Mats): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new RoundedBoxGeometry(4.1, 0.2, 1.25, 4, 0.08), m.chocolate);
  base.position.y = -1.25;
  g.add(base);
  const heights = [0.8, 1.15, 1.5, 1.95, 2.5];
  heights.forEach((h, i) => {
    const last = i === heights.length - 1;
    const bar = new THREE.Mesh(new RoundedBoxGeometry(0.52, h, 0.52, 5, 0.14), last ? m.coral : i % 2 ? m.biscuit : m.cream);
    bar.position.set(-1.5 + i * 0.75, -1.15 + h / 2, 0);
    g.add(bar);
  });
  return g;
}

/* ---------- Phone: the Forkcast app on a handset (auth stage) ---------- */

const FONT_D = "'Bricolage Grotesque Variable', 'Hanken Grotesk Variable', system-ui, sans-serif";
const FONT_S = "'Hanken Grotesk Variable', system-ui, sans-serif";

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** Draws the app screen: this week's issues as bars, then the "use first" list. */
function paintScreen(ctx: CanvasRenderingContext2D, W: number, H: number) {
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  roundRect(ctx, 0, 0, W, H, 62);
  ctx.clip();
  ctx.fillStyle = '#15100C';
  ctx.fillRect(0, 0, W, H);

  // Top card (cream, like a receipt)
  const cg = ctx.createLinearGradient(0, 0, 0, 470);
  cg.addColorStop(0, '#FFFFFF');
  cg.addColorStop(1, '#EFE4D4');
  ctx.fillStyle = cg;
  roundRect(ctx, 0, 0, W, 470, 46);
  ctx.fill();

  ctx.fillStyle = '#7A6A58';
  ctx.font = `500 19px ${FONT_S}`;
  ctx.fillText('Week 12–18 Dec', 36, 118);
  ctx.fillStyle = '#22160F';
  ctx.font = `italic 300 64px ${FONT_D}`;
  ctx.fillText('1,284', 32, 186);
  ctx.font = `500 20px ${FONT_S}`;
  ctx.fillStyle = '#7A6A58';
  ctx.fillText('kg issued', 210, 186);

  const fills = [0.42, 0.55, 0.38, 0.7, 0.5, 0.82, 0.34];
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const bw = 40;
  const gap = (W - 72 - bw * 7) / 6;
  fills.forEach((f, i) => {
    const x = 36 + i * (bw + gap);
    const top = 220;
    const h = 190;
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, x, top, bw, h, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(34,22,15,0.08)';
    ctx.lineWidth = 2;
    ctx.stroke();
    const fh = h * f;
    const fg = ctx.createLinearGradient(0, top + h - fh, 0, top + h);
    fg.addColorStop(0, i === 5 ? '#FF6A3D' : '#F0563A');
    fg.addColorStop(1, '#D93A2B');
    ctx.fillStyle = fg;
    roundRect(ctx, x + 4, top + h - fh, bw - 8, fh - 4, 9);
    ctx.fill();
    ctx.fillStyle = '#7A6A58';
    ctx.font = `500 14px ${FONT_S}`;
    ctx.fillText(days[i], x + 6, top + h + 26);
  });
  // forecast dashed line
  ctx.setLineDash([6, 6]);
  ctx.strokeStyle = 'rgba(34,22,15,0.35)';
  ctx.beginPath();
  ctx.moveTo(30, 300);
  ctx.lineTo(W - 30, 300);
  ctx.stroke();
  ctx.setLineDash([]);

  // Use-first list
  ctx.fillStyle = '#F4ECDF';
  ctx.font = `600 24px ${FONT_D}`;
  ctx.fillText('Use first', 36, 532);
  ctx.fillStyle = 'rgba(244,236,223,0.5)';
  ctx.font = `500 16px ${FONT_S}`;
  ctx.fillText('oldest batch on top', 36, 558);

  const rows: [string, string, string, string][] = [
    ['Whole milk', 'Batch 0412 · walk-in', '1 day', '#F0563A'],
    ['Basmati rice', 'Batch 0388 · dry store', '6 days', '#C9955F'],
    ['Chicken thighs', 'Batch 0415 · freezer', '9 days', '#C9955F'],
  ];
  rows.forEach(([name, meta, left, tone], i) => {
    const y = 586 + i * 104;
    ctx.fillStyle = i === 0 ? '#2C211A' : '#1F1813';
    roundRect(ctx, 24, y, W - 48, 88, 22);
    ctx.fill();
    ctx.fillStyle = '#F4ECDF';
    ctx.font = `600 21px ${FONT_S}`;
    ctx.fillText(name, 48, y + 38);
    ctx.fillStyle = 'rgba(244,236,223,0.5)';
    ctx.font = `500 15px ${FONT_S}`;
    ctx.fillText(meta, 48, y + 64);
    ctx.font = `600 16px ${FONT_S}`;
    const tw = ctx.measureText(left).width + 28;
    ctx.fillStyle = tone;
    roundRect(ctx, W - 48 - tw, y + 28, tw, 32, 16);
    ctx.fill();
    ctx.fillStyle = i === 0 ? '#FFFFFF' : '#22160F';
    ctx.fillText(left, W - 48 - tw + 14, y + 50);
  });

  // Bottom nav with the coral "issue" button
  ctx.fillStyle = 'rgba(244,236,223,0.28)';
  [72, 150, W - 150, W - 72].forEach((x) => {
    roundRect(ctx, x - 13, H - 92, 26, 26, 7);
    ctx.fill();
  });
  ctx.lineWidth = 7;
  const ring = ctx.createConicGradient(0, W / 2, H - 79);
  ring.addColorStop(0, '#FF6A3D');
  ring.addColorStop(0.5, '#F7B48F');
  ring.addColorStop(1, '#FF6A3D');
  ctx.strokeStyle = ring;
  ctx.beginPath();
  ctx.arc(W / 2, H - 79, 24, 0, Math.PI * 2);
  ctx.stroke();
  // home bar
  ctx.fillStyle = 'rgba(244,236,223,0.6)';
  roundRect(ctx, W / 2 - 70, H - 22, 140, 7, 4);
  ctx.fill();
  ctx.restore();

  // Dynamic island
  ctx.fillStyle = '#000000';
  roundRect(ctx, W / 2 - 62, 24, 124, 36, 18);
  ctx.fill();
}

function buildPhone(m: Mats): THREE.Group {
  const g = new THREE.Group();
  const W = 2.3;
  const H = 4.7;
  const D = 0.26;
  const shell = new THREE.MeshStandardMaterial({ color: '#B8B2AA', roughness: 0.22, metalness: 0.85, envMapIntensity: 1.3 });
  const glassBlack = new THREE.MeshStandardMaterial({ color: '#050404', roughness: 0.08, metalness: 0.2 });

  const body = new THREE.Mesh(new RoundedBoxGeometry(W, H, D, 6, 0.3), shell);
  g.add(body);
  const front = new THREE.Mesh(new RoundedBoxGeometry(W - 0.06, H - 0.06, 0.04, 4, 0.27), glassBlack);
  front.position.z = D / 2 - 0.005;
  g.add(front);

  // Side buttons
  [[-1, 1.1, 0.42], [-1, 0.5, 0.42], [1, 0.8, 0.7]].forEach(([side, y, len]) => {
    const b = new THREE.Mesh(new RoundedBoxGeometry(0.06, len, 0.1, 2, 0.025), shell);
    b.position.set(side * (W / 2 + 0.01), y, 0);
    g.add(b);
  });

  // Screen: canvas texture used as emissive, so it reads clearly but still catches reflections.
  const cvs = document.createElement('canvas');
  cvs.width = 480;
  cvs.height = 1004;
  const ctx = cvs.getContext('2d')!;
  paintScreen(ctx, cvs.width, cvs.height);
  const tex = new THREE.CanvasTexture(cvs);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  // Unlit: a lit, glossy screen caught the key light and room reflections at the
  // end of each sway and turned white. The canvas alpha trims the rounded corners.
  const screenMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.2, (W - 0.2) * (1004 / 480)), screenMat);
  screen.position.z = D / 2 + 0.02;
  g.add(screen);
  // Repaint once the brand fonts have loaded.
  document.fonts?.ready.then(() => {
    paintScreen(ctx, cvs.width, cvs.height);
    tex.needsUpdate = true;
  });

  // A floating "use first" tag in front of the phone, the brand's coral accent.
  const tag = new THREE.Group();
  const tagBody = new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.62, 0.14, 4, 0.07), m.cream);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), m.coral);
  dot.position.set(-0.48, 0, 0.08);
  const line1 = new THREE.Mesh(new RoundedBoxGeometry(0.72, 0.09, 0.03, 2, 0.04), m.chocolate);
  line1.position.set(0.18, 0.1, 0.08);
  const line2 = new THREE.Mesh(new RoundedBoxGeometry(0.48, 0.09, 0.03, 2, 0.04), m.biscuit);
  line2.position.set(0.06, -0.1, 0.08);
  tag.add(tagBody, dot, line1, line2);
  tag.position.set(1.3, -0.85, 0.8);
  tag.rotation.set(0.08, -0.32, -0.1);
  g.add(tag);

  g.rotation.set(-0.06, 0.14, -0.26);
  g.userData.dispose = () => {
    shell.dispose();
    glassBlack.dispose();
    screenMat.dispose();
    tex.dispose();
  };
  return g;
}

const BUILDERS: Record<ForkcastObjectVariant, (m: Mats) => THREE.Group> = {
  fork: buildFork,
  stack: buildStack,
  bars: buildBars,
  phone: buildPhone,
};

/* ---------- One renderer for every instance on the page ---------- */

interface SharedGL {
  renderer: THREE.WebGLRenderer;
  /** Resolves once the environment map is built (its shaders compile off the main thread). */
  env: Promise<THREE.Texture>;
  users: number;
  w: number;
  h: number;
  disposeTimer?: number;
}
let shared: SharedGL | null = null;

/**
 * Builds the same RoomEnvironment reflection map as before, without the ~300ms
 * main-thread freeze. PMREMGenerator compiles its shaders synchronously on first
 * use; here they are compiled with compileAsync first (parallel, non-blocking
 * where the browser supports it), so the real fromScene call only draws.
 */
async function buildEnvironment(renderer: THREE.WebGLRenderer): Promise<THREE.Texture> {
  const room = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  try {
    // Dry run with drawing switched off: PMREM creates its internal filter
    // materials and render targets, but nothing is compiled or drawn.
    const render = renderer.render;
    renderer.render = () => {};
    try {
      pmrem.fromScene(room, 0.04).dispose();
    } finally {
      renderer.render = render;
    }
    // Private PMREM fields (three r187). If a future version renames them, this
    // step is skipped and fromScene below simply compiles synchronously as before.
    const p = pmrem as unknown as Record<string, unknown>;
    const box = p._boxMesh as THREE.Mesh | undefined;
    const cam = (p._cubeCamera as THREE.Object3D | undefined)?.children[0] as THREE.Camera | undefined;
    // Programs are keyed on the render target state (no tone mapping, linear
    // output), so compile while a half-float target is bound, as PMREM does.
    const probe = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
    renderer.setRenderTarget(probe);
    const jobs = [renderer.compileAsync(room, new THREE.PerspectiveCamera(90, 1, 0.1, 100))];
    if (box && cam) {
      for (const key of ['_ggxMaterial', '_integrationMaterial', '_blurMaterial']) {
        const mat = p[key] as THREE.Material | null | undefined;
        if (!mat) continue;
        box.material = mat;
        jobs.push(renderer.compileAsync(box, cam)); // compile() runs synchronously here; only linking is awaited
      }
    }
    renderer.setRenderTarget(null);
    await Promise.all(jobs);
    probe.dispose();
  } catch {
    // Fall through: fromScene compiles whatever is missing itself.
  }
  const env = pmrem.fromScene(room, 0.04).texture;
  room.dispose();
  pmrem.dispose();
  return env;
}

function acquireGL(): SharedGL {
  if (shared) {
    shared.users += 1;
    window.clearTimeout(shared.disposeTimer);
    return shared;
  }
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); // callers pass device pixels themselves
  // The shaders are fixed, so skip the error check: it makes every compile block the main thread.
  renderer.debug.checkShaderErrors = false;
  // Neutral tone mapping keeps the coral and cocoa true instead of washing them out.
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  renderer.setScissorTest(true);
  shared = { renderer, env: buildEnvironment(renderer), users: 1, w: 0, h: 0 };
  return shared;
}

function releaseGL() {
  const s = shared;
  if (!s) return;
  s.users -= 1;
  if (s.users > 0) return;
  // Keep it briefly so landing -> login doesn't rebuild and recompile everything.
  s.disposeTimer = window.setTimeout(() => {
    if (shared !== s || s.users > 0) return;
    s.env.then((t) => t.dispose());
    s.renderer.dispose();
    shared = null;
  }, 15000);
}

/** Render a scene into the shared canvas, then copy it into the instance's own 2D canvas. */
function drawInto(s: SharedGL, scene: THREE.Scene, camera: THREE.Camera, ctx: CanvasRenderingContext2D, w: number, h: number) {
  if (w > s.w || h > s.h) {
    s.w = Math.max(s.w, w);
    s.h = Math.max(s.h, h);
    s.renderer.setSize(s.w, s.h, false);
  }
  s.renderer.setViewport(0, 0, w, h);
  s.renderer.setScissor(0, 0, w, h);
  s.renderer.render(scene, camera);
  ctx.clearRect(0, 0, w, h);
  // WebGL's origin is bottom-left, so the rendered region is the bottom of the shared canvas.
  ctx.drawImage(s.renderer.domElement, 0, s.h - h, w, h, 0, 0, w, h);
}

/* ---------- One animation loop for every instance, capped at 60fps ---------- */

// The objects only sway slowly, so 60fps looks identical to 120-165fps while a
// high-refresh screen would otherwise redraw every object 2-3x as often.
const FRAME_MS = 1000 / 60;
const ticks = new Set<(now: number) => void>();
let tickRaf = 0;
let nextAt = 0;

/**
 * Adaptive resolution. Starts at 1.5x device pixels (1.25x on hints of a low-end
 * device), steps down while frames run long and back up once they recover, so
 * slow laptops and phones keep moving smoothly instead of dropping frames.
 */
const DPR_STEPS = [1.5, 1.25, 1, 0.85];
const lowEnd =
  typeof navigator !== 'undefined' &&
  ((navigator.hardwareConcurrency || 8) <= 4 || ((navigator as Navigator & { deviceMemory?: number }).deviceMemory || 8) <= 4);
const quality = { step: lowEnd ? 1 : 0, minStep: lowEnd ? 1 : 0, ema: FRAME_MS, slowFor: 0, fastFor: 0, lastDraw: 0, warm: 0 };
const qualityListeners = new Set<() => void>();
const renderScale = () => DPR_STEPS[quality.step];

function sampleQuality(now: number) {
  const dt = quality.lastDraw ? now - quality.lastDraw : FRAME_MS;
  quality.lastDraw = now;
  // Ignore gaps from tab switches or pauses, and the first second while shaders settle.
  if (dt > 250) return;
  quality.warm += dt;
  if (quality.warm < 1000) return;
  quality.ema += (dt - quality.ema) * 0.1;
  quality.slowFor = quality.ema > 24 ? quality.slowFor + dt : 0; // below ~42fps
  quality.fastFor = quality.ema < 18 ? quality.fastFor + dt : 0; // holding ~55fps+
  let changed = false;
  if (quality.slowFor > 1500 && quality.step < DPR_STEPS.length - 1) {
    quality.step += 1;
    changed = true;
  } else if (quality.fastFor > 6000 && quality.step > quality.minStep) {
    quality.step -= 1;
    changed = true;
  }
  if (changed) {
    quality.slowFor = 0;
    quality.fastFor = 0;
    quality.ema = FRAME_MS;
    qualityListeners.forEach((fn) => fn());
  }
}

function loop(now: number) {
  tickRaf = requestAnimationFrame(loop);
  if (now < nextAt - 1) return;
  // Next slot is a fixed step ahead, so the average stays at 60fps on 120/144/165Hz screens.
  nextAt = Math.max(nextAt + FRAME_MS, now - FRAME_MS);
  sampleQuality(now);
  ticks.forEach((t) => t(now));
}

function startTick(fn: (now: number) => void) {
  ticks.add(fn);
  if (!tickRaf) {
    nextAt = 0;
    quality.lastDraw = 0;
    tickRaf = requestAnimationFrame(loop);
  }
}

function stopTick(fn: (now: number) => void) {
  ticks.delete(fn);
  if (!ticks.size && tickRaf) {
    cancelAnimationFrame(tickRaf);
    tickRaf = 0;
  }
}

/* ---------- Setup queue: one object per idle slot ---------- */

const setupQueue: Array<() => void> = [];
let setupPending = false;

function whenIdle(fn: () => void) {
  // The timeout keeps the objects from waiting forever on a page that is never idle.
  if ('requestIdleCallback' in window) window.requestIdleCallback(fn, { timeout: 700 });
  else window.setTimeout(fn, 60);
}

function runNextSetup() {
  setupPending = false;
  setupQueue.shift()?.();
  if (setupQueue.length) {
    setupPending = true;
    whenIdle(runNextSetup);
  }
}

function queueSetup(job: () => void) {
  setupQueue.push(job);
  if (!setupPending) {
    setupPending = true;
    whenIdle(runNextSetup);
  }
}

function cancelSetup(job: () => void) {
  const i = setupQueue.indexOf(job);
  if (i >= 0) setupQueue.splice(i, 1);
}

export default function Forkcast3D({ variant = 'fork', className = '', scrollTurn = false }: Forkcast3DProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // No WebGL: the renderer constructor throws and the flat logo is shown instead.
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // The heavy part (WebGL renderer, geometry, materials) waits for an idle slot
    // after the page has painted, one object per slot. Mounting all four landing
    // objects in one React commit made a ~400ms task (at 4x CPU slowdown) right
    // when the headline was trying to paint.
    const setup = (): (() => void) | undefined => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (!canvas || !ctx) return;

      let gl: SharedGL;
      try {
        gl = acquireGL();
      } catch {
        setFailed(true);
        return;
      }

      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const scene = new THREE.Scene();
      const key = new THREE.DirectionalLight('#FFF1DE', 1.6);
      key.position.set(3, 5, 6);
      const rim = new THREE.DirectionalLight('#F7B48F', 1.1);
      rim.position.set(-5, 2, -3);
      scene.add(key, rim);

      const mats = MATERIALS();
      const object = BUILDERS[variant](mats);
      const pivot = new THREE.Group();
      pivot.add(object);
      scene.add(pivot);

      const isPhone = variant === 'phone';
      const baseZ = variant === 'fork' ? 8.2 : isPhone ? 10.4 : 9;
      const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
      camera.position.set(0, 0, baseZ);

      let wPx = 1;
      let hPx = 1;
      // CSS size comes from ResizeObserver entries, which arrive after the browser's
      // own layout. Calling getBoundingClientRect on mount forced a full-page layout
      // per instance (~100ms across the landing page's four objects).
      let cssW = 0;
      let cssH = 0;
      // Screen position is only needed for parallax and the scroll turn. Scrolling
      // marks it stale; it is re-read once, in the next drawn frame, and only by
      // instances that are on screen.
      let rect = { left: 0, top: 0, width: 1, height: 1 };
      let rectStale = true;
      const readRect = () => {
        rect = canvas.getBoundingClientRect();
        rectStale = false;
      };
      const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, renderScale());
        wPx = Math.max(1, Math.round(cssW * dpr));
        hPx = Math.max(1, Math.round(cssH * dpr));
        canvas.width = wPx;
        canvas.height = hPx;
        camera.aspect = wPx / hPx;
        // Keep the whole object in frame on tall, narrow containers.
        camera.position.z = baseZ * Math.max(1, 0.9 / camera.aspect);
        camera.updateProjectionMatrix();
      };

      // Pointer parallax (fine pointers only). Uses the cached rect, so moving the
      // mouse never forces a layout.
      const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
      const fine = window.matchMedia('(pointer: fine)').matches;
      const onPointer = (e: PointerEvent) => {
        pointer.tx = Math.max(-1, Math.min(1, (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2 + 200)));
        pointer.ty = Math.max(-1, Math.min(1, (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2 + 200)));
      };
      if (fine && !reduced) window.addEventListener('pointermove', onPointer, { passive: true });

      let start = performance.now();
      let lastPose = start;
      const pose = (now: number) => {
        if (rectStale) readRect();
        const t = (now - start) / 1000;
        const enter = reduced ? 1 : 1 - Math.pow(1 - Math.min(1, t / 1.1), 3); // ease-out entrance
        // Frame-rate independent easing (same feel as 0.06 per frame at 60fps).
        const k = 1 - Math.pow(1 - 0.06, Math.min(100, now - lastPose) / FRAME_MS);
        lastPose = now;
        pointer.x += (pointer.tx - pointer.x) * k;
        pointer.y += (pointer.ty - pointer.y) * k;
        // The phone sways less so its screen never turns away from the viewer.
        const sway = reduced ? 0 : Math.sin(t * 0.55) * (isPhone ? 0.14 : 0.42);
        const scroll = scrollTurn ? Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height))) : 0;
        pivot.rotation.y = (isPhone ? 0 : -0.35) + sway + pointer.x * 0.35 + scroll * Math.PI * 0.9 - (1 - enter) * 0.9;
        pivot.rotation.x = -0.1 + pointer.y * 0.18;
        pivot.position.y = reduced ? 0 : Math.sin(t * 0.9) * 0.07;
        pivot.scale.setScalar(0.82 + 0.18 * enter);
      };
      const draw = (now: number) => {
        pose(now);
        drawInto(gl, scene, camera, ctx, wPx, hPx);
      };

      let compiled = false;
      let disposed = false;
      let running = false;
      let onScreen = false;
      const onScroll = () => {
        rectStale = true;
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      const sync = () => {
        const should = compiled && onScreen && !document.hidden && !reduced;
        if (should && !running) {
          lastPose = performance.now();
          startTick(draw);
        }
        if (!should && running) stopTick(draw);
        running = should;
      };
      let seen = false;
      const io = new IntersectionObserver(([entry]) => {
        onScreen = entry.isIntersecting;
        // Play the entrance when the object first scrolls into view, not while it's off screen.
        if (onScreen && !seen) {
          seen = true;
          start = performance.now();
        }
        sync();
      }, { rootMargin: '80px' });
      const ro = new ResizeObserver(([entry]) => {
        cssW = entry.contentRect.width;
        cssH = entry.contentRect.height;
        rectStale = true;
        resize();
        if (compiled && !running) draw(performance.now());
      });
      ro.observe(boxRef.current ?? canvas);
      const onQuality = () => {
        resize();
        if (compiled && !running) draw(performance.now());
      };
      qualityListeners.add(onQuality);
      document.addEventListener('visibilitychange', sync);

      // Wait for the reflection map (materials compile differently with one), then
      // compile this scene's shaders without blocking, fade in and start the entrance.
      gl.env
        .then((env) => {
          if (disposed) return;
          scene.environment = env;
          return gl.renderer.compileAsync(scene, camera).catch(() => undefined);
        })
        .then(() => {
          if (disposed) return;
          compiled = true;
          start = performance.now();
          draw(start);
          setReady(true);
          io.observe(canvas);
          sync();
        });

      return () => {
        disposed = true;
        stopTick(draw);
        io.disconnect();
        ro.disconnect();
        qualityListeners.delete(onQuality);
        document.removeEventListener('visibilitychange', sync);
        window.removeEventListener('pointermove', onPointer);
        window.removeEventListener('scroll', onScroll);
        object.traverse((o) => {
          const mesh = o as THREE.Mesh;
          if (mesh.isMesh) mesh.geometry.dispose();
        });
        Object.values(mats).forEach((mat) => mat.dispose());
        object.userData.dispose?.();
        releaseGL();
      };
    };
    let teardown: (() => void) | undefined;
    const job = () => {
      teardown = setup();
    };
    queueSetup(job);
    return () => {
      cancelSetup(job);
      teardown?.();
    };
  }, [variant, scrollTurn]);

  if (failed) {
    return (
      <div className={`grid place-items-center ${className}`} aria-hidden="true">
        <ForkcastLogoMark size={120} />
      </div>
    );
  }
  return (
    // The canvas is absolutely positioned so its pixel size can never change the
    // layout (otherwise resize -> taller canvas -> resize again, without end).
    <div ref={boxRef} className={className} style={{ position: 'relative' }} aria-hidden="true">
      <canvas
        ref={canvasRef}
        style={{ position: 'absolute', inset: 0, display: 'block', width: '100%', height: '100%', opacity: ready ? 1 : 0, transition: 'opacity 400ms cubic-bezier(0.16, 1, 0.3, 1)' }}
      />
    </div>
  );
}
