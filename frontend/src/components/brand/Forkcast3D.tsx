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
export type ForkcastObjectVariant = 'fork' | 'stack' | 'bars';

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

const BUILDERS: Record<ForkcastObjectVariant, (m: Mats) => THREE.Group> = {
  fork: buildFork,
  stack: buildStack,
  bars: buildBars,
};

/* ---------- One renderer for every instance on the page ---------- */

interface SharedGL {
  renderer: THREE.WebGLRenderer;
  env: THREE.Texture;
  users: number;
  w: number;
  h: number;
  disposeTimer?: number;
}
let shared: SharedGL | null = null;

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
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.04).texture;
  room.dispose();
  pmrem.dispose();
  shared = { renderer, env, users: 1, w: 0, h: 0 };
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
    s.env.dispose();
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

export default function Forkcast3D({ variant = 'fork', className = '', scrollTurn = false }: Forkcast3DProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // No WebGL: the renderer constructor throws and the flat logo is shown instead.
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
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
    scene.environment = gl.env;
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

    const baseZ = variant === 'fork' ? 8.2 : 9;
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    camera.position.set(0, 0, baseZ);

    let wPx = 1;
    let hPx = 1;
    let rect = canvas.getBoundingClientRect();
    const resize = () => {
      rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      wPx = Math.max(1, Math.round(rect.width * dpr));
      hPx = Math.max(1, Math.round(rect.height * dpr));
      canvas.width = wPx;
      canvas.height = hPx;
      camera.aspect = wPx / hPx;
      // Keep the whole object in frame on tall, narrow containers.
      camera.position.z = baseZ * Math.max(1, 0.9 / camera.aspect);
      camera.updateProjectionMatrix();
    };

    // Pointer parallax (fine pointers only). Uses the rect cached each frame,
    // so moving the mouse never forces a layout.
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const fine = window.matchMedia('(pointer: fine)').matches;
    const onPointer = (e: PointerEvent) => {
      pointer.tx = Math.max(-1, Math.min(1, (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2 + 200)));
      pointer.ty = Math.max(-1, Math.min(1, (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2 + 200)));
    };
    if (fine && !reduced) window.addEventListener('pointermove', onPointer, { passive: true });

    let start = performance.now();
    const pose = (now: number) => {
      const t = (now - start) / 1000;
      const enter = reduced ? 1 : 1 - Math.pow(1 - Math.min(1, t / 1.1), 3); // ease-out entrance
      pointer.x += (pointer.tx - pointer.x) * 0.06;
      pointer.y += (pointer.ty - pointer.y) * 0.06;
      const sway = reduced ? 0 : Math.sin(t * 0.55) * 0.42;
      const scroll = scrollTurn ? Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height))) : 0;
      pivot.rotation.y = -0.35 + sway + pointer.x * 0.35 + scroll * Math.PI * 0.9 - (1 - enter) * 0.9;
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
    let raf = 0;
    let onScreen = false;
    // Read layout only when it can change (scroll / resize), never per frame.
    const onScroll = () => {
      rect = canvas.getBoundingClientRect();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    const frame = (now: number) => {
      draw(now);
      raf = requestAnimationFrame(frame);
    };
    const sync = () => {
      const should = compiled && onScreen && !document.hidden && !reduced;
      if (should && !raf) raf = requestAnimationFrame(frame);
      if (!should && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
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
    const ro = new ResizeObserver(() => {
      resize();
      if (compiled && !raf) draw(performance.now());
    });
    document.addEventListener('visibilitychange', sync);

    resize();
    // Compile shaders without blocking the main thread (where the browser allows),
    // then fade the object in and start its entrance.
    gl.renderer
      .compileAsync(scene, camera)
      .catch(() => undefined)
      .then(() => {
        if (disposed) return;
        compiled = true;
        start = performance.now();
        draw(start);
        setReady(true);
        io.observe(canvas);
        ro.observe(boxRef.current ?? canvas);
        sync();
      });

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('scroll', onScroll);
      object.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh) mesh.geometry.dispose();
      });
      Object.values(mats).forEach((mat) => mat.dispose());
      releaseGL();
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
