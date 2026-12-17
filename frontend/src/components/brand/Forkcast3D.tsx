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
 */
export type ForkcastObjectVariant = 'fork' | 'stack' | 'bars';

interface Forkcast3DProps {
  variant?: ForkcastObjectVariant;
  className?: string;
  /** Turn the object as the page scrolls past it (hero use). */
  scrollTurn?: boolean;
}

const MATERIALS = () => ({
  cream: new THREE.MeshPhysicalMaterial({
    color: '#F6E9D6', roughness: 0.2, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06,
    iridescence: 0.45, iridescenceIOR: 1.3, iridescenceThicknessRange: [180, 420],
  }),
  chocolate: new THREE.MeshPhysicalMaterial({
    color: '#4A2C1A', roughness: 0.28, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.1,
  }),
  biscuit: new THREE.MeshPhysicalMaterial({
    color: '#C9955F', roughness: 0.34, metalness: 0, clearcoat: 0.8, clearcoatRoughness: 0.18,
  }),
  coral: new THREE.MeshPhysicalMaterial({
    color: '#F16C4B', roughness: 0.22, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05,
  }),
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

function webglAvailable(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

export default function Forkcast3D({ variant = 'fork', className = '', scrollTurn = false }: Forkcast3DProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    if (!webglAvailable()) {
      setFailed(true);
      return;
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    // Neutral tone mapping keeps the coral and cocoa true instead of washing them out.
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 0.95;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.setAttribute('aria-hidden', 'true');
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const envMap = pmrem.fromScene(room, 0.04).texture;
    room.dispose();
    scene.environment = envMap;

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

    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    camera.position.set(0, 0, variant === 'fork' ? 8.2 : 9);

    const resize = () => {
      const w = host.clientWidth || 1;
      const h = host.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // Keep the whole object in frame on tall, narrow containers.
      camera.position.z = (variant === 'fork' ? 8.2 : 9) * Math.max(1, 0.9 / camera.aspect);
      camera.updateProjectionMatrix();
    };

    // Pointer parallax (fine pointers only) and scroll turn.
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const fine = window.matchMedia('(pointer: fine)').matches;
    const onPointer = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      pointer.tx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 2 + 200)));
      pointer.ty = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height / 2 + 200)));
    };
    if (fine && !reduced) window.addEventListener('pointermove', onPointer, { passive: true });

    const scrollProgress = () => {
      if (!scrollTurn) return 0;
      const r = host.getBoundingClientRect();
      return Math.max(0, Math.min(1, -r.top / Math.max(1, r.height)));
    };

    const start = performance.now();
    const render = (now: number) => {
      const t = (now - start) / 1000;
      const enter = reduced ? 1 : 1 - Math.pow(1 - Math.min(1, t / 1.1), 3); // ease-out entrance
      pointer.x += (pointer.tx - pointer.x) * 0.06;
      pointer.y += (pointer.ty - pointer.y) * 0.06;
      const sway = reduced ? 0 : Math.sin(t * 0.55) * 0.42;
      pivot.rotation.y = -0.35 + sway + pointer.x * 0.35 + scrollProgress() * Math.PI * 0.9 - (1 - enter) * 0.9;
      pivot.rotation.x = -0.1 + pointer.y * 0.18;
      pivot.position.y = reduced ? 0 : Math.sin(t * 0.9) * 0.07;
      pivot.scale.setScalar(0.82 + 0.18 * enter);
      renderer.render(scene, camera);
    };

    let running = false;
    let onScreen = false;
    const sync = () => {
      const should = onScreen && !document.hidden && !reduced;
      if (should && !running) renderer.setAnimationLoop(render);
      if (!should && running) renderer.setAnimationLoop(null);
      running = should;
    };
    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      sync();
    }, { rootMargin: '80px' });
    io.observe(host);
    const ro = new ResizeObserver(() => {
      resize();
      if (!running) render(performance.now());
    });
    ro.observe(host);
    document.addEventListener('visibilitychange', sync);

    resize();
    render(performance.now() + 2000); // first frame at rest pose

    return () => {
      renderer.setAnimationLoop(null);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('pointermove', onPointer);
      object.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh) mesh.geometry.dispose();
      });
      Object.values(mats).forEach((mat) => mat.dispose());
      envMap.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [variant, scrollTurn]);

  if (failed) {
    return (
      <div className={`grid place-items-center ${className}`} aria-hidden="true">
        <ForkcastLogoMark size={120} />
      </div>
    );
  }
  return <div ref={hostRef} className={className} aria-hidden="true" />;
}
