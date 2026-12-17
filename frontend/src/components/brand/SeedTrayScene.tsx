import React, { useEffect, useMemo, useRef, useState } from 'react';

/**
 * Forkcast's signature scene: a store-room seed tray.
 * Every cell is a batch. Batches age from fresh (sage) through ripe (forest)
 * to soon (turmeric); the oldest becomes "use first" (coral), the fork marker
 * moves onto it, it is issued, and a new delivery sprouts in its place.
 * A forecast line draws above the tray. Purely illustrative: aria-hidden.
 */

const INGREDIENTS = [
  'Rice', 'Atta', 'Dal', 'Milk', 'Paneer', 'Onion', 'Tomato',
  'Potato', 'Curd', 'Oil', 'Sugar', 'Besan', 'Rajma', 'Poha',
  'Bread', 'Eggs', 'Ginger', 'Garlic', 'Chana', 'Suji', 'Butter',
  'Peas', 'Carrot', 'Lemon', 'Salt', 'Tea', 'Jaggery', 'Coriander',
];

type Cell = { name: string; age: number; issued: boolean };

const COLS = 7;
const ROWS = 4;
const TICK_MS = 1600;

function seedCells(): Cell[] {
  return Array.from({ length: COLS * ROWS }, (_, i) => ({
    name: INGREDIENTS[i % INGREDIENTS.length],
    // Spread ages so the tray starts mixed, deterministic for a calm first frame
    age: ((i * 37) % 100) / 100,
    issued: false,
  }));
}

function stage(age: number): 'fresh' | 'ripe' | 'soon' {
  if (age < 0.4) return 'fresh';
  if (age < 0.86) return 'ripe';
  return 'soon';
}

const STAGE_FILL: Record<string, string> = {
  fresh: '#86B398',
  ripe: '#2F7352',
  soon: '#E1A129',
};

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setReduced(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduced;
}

interface SeedTraySceneProps {
  /** compact = one short strip for phones */
  compact?: boolean;
  /** pulse briefly when the sign-in form is interacted with */
  nudge?: number;
  className?: string;
}

export const SeedTrayScene: React.FC<SeedTraySceneProps> = ({ compact = false, nudge = 0, className = '' }) => {
  const reduced = usePrefersReducedMotion();
  const [cells, setCells] = useState<Cell[]>(seedCells);
  const [paused, setPaused] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const visible = compact ? cells.slice(0, COLS) : cells;

  // Oldest batch still on the shelf = use first
  const useFirst = useMemo(() => {
    let idx = -1;
    let max = -1;
    visible.forEach((c, i) => {
      if (!c.issued && c.age > max) {
        max = c.age;
        idx = i;
      }
    });
    return idx;
  }, [visible]);

  // Age the tray. Pauses when the tab is hidden, when the user pauses, or under reduced motion.
  useEffect(() => {
    if (reduced || paused) return;
    let timer: number | undefined;
    const tick = () => {
      setCells((prev) => {
        const pool = compact ? prev.slice(0, COLS) : prev;
        let oldest = -1;
        let max = -1;
        pool.forEach((c, i) => {
          if (!c.issued && c.age > max) {
            max = c.age;
            oldest = i;
          }
        });
        return prev.map((c, i) => {
          if (c.issued) return { ...c, issued: false, age: 0, name: INGREDIENTS[(i * 5 + Math.round(Date.now() / 1000)) % INGREDIENTS.length] };
          if (i === oldest && c.age >= 0.98) return { ...c, issued: true };
          return { ...c, age: Math.min(0.99, c.age + 0.035 + ((i * 7) % 5) * 0.004) };
        });
      });
    };
    const start = () => {
      if (!timer) timer = window.setInterval(tick, TICK_MS);
    };
    const stop = () => {
      if (timer) window.clearInterval(timer);
      timer = undefined;
    };
    const onVis = () => (document.hidden ? stop() : start());
    start();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [reduced, paused, compact]);

  // Gentle pointer tilt on fine pointers only
  useEffect(() => {
    if (reduced || compact) return;
    const el = wrapRef.current;
    if (!el || !window.matchMedia('(pointer: fine)').matches) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setTilt({ x: Math.max(-0.5, Math.min(0.5, x)), y: Math.max(-0.5, Math.min(0.5, y)) }));
    };
    const onLeave = () => setTilt({ x: 0, y: 0 });
    window.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
    };
  }, [reduced, compact]);

  return (
    <div ref={wrapRef} className={`fc-scene relative select-none ${className}`}>
      <style>{SCENE_CSS}</style>

      {!compact && (
        <svg className="fc-scene-forecast" viewBox="0 0 560 120" aria-hidden="true" preserveAspectRatio="none">
          <defs>
            <linearGradient id="fcArea" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#86B398" stopOpacity="0.32" />
              <stop offset="1" stopColor="#86B398" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[30, 60, 90].map((y) => (
            <line key={y} x1="0" x2="560" y1={y} y2={y} stroke="#F4F6EF" strokeOpacity="0.07" />
          ))}
          <path className="fc-scene-area" d="M0 92 C60 88 90 70 140 74 S230 52 280 58 S350 36 392 40 L392 120 L0 120 Z" fill="url(#fcArea)" />
          <path className="fc-scene-line" d="M0 92 C60 88 90 70 140 74 S230 52 280 58 S350 36 392 40" fill="none" stroke="#B4D1BE" strokeWidth="2.5" strokeLinecap="round" />
          <path className="fc-scene-proj" d="M392 40 C430 34 470 30 520 20" fill="none" stroke="#F16C4B" strokeWidth="2.5" strokeDasharray="2 7" strokeLinecap="round" />
          <circle className="fc-scene-today" cx="392" cy="40" r="5" fill="#0F2A1F" stroke="#F4F6EF" strokeWidth="2" />
          <circle className="fc-scene-peak" cx="520" cy="20" r="4.5" fill="#F16C4B" />
        </svg>
      )}

      <div
        className={`fc-scene-tray ${compact ? 'is-compact' : ''} ${nudge ? 'is-nudged' : ''}`}
        key={nudge}
        aria-hidden="true"
        style={
          compact
            ? undefined
            : { transform: `perspective(1100px) rotateX(${8 - tilt.y * 6}deg) rotateY(${tilt.x * 7}deg)` }
        }
      >
        {visible.map((c, i) => {
          const s = stage(c.age);
          const isFirst = i === useFirst && !c.issued;
          return (
            <div
              key={i}
              className={`fc-scene-cell ${c.issued ? 'is-issued' : ''} ${isFirst ? 'is-first' : ''}`}
              style={{ ['--fill' as string]: isFirst ? '#C13D20' : STAGE_FILL[s], ['--ink' as string]: isFirst || s === 'ripe' ? '#F4F6EF' : '#0F2A1F', ['--h' as string]: `${36 + c.age * 64}%`, animationDelay: `${(i % COLS) * 40 + Math.floor(i / COLS) * 60}ms` }}
            >
              <span className="fc-scene-fill" />
              <span className="fc-scene-name">{c.name}</span>
              {isFirst && (
                <svg className="fc-scene-fork" viewBox="0 0 24 24" width="16" height="16">
                  <path d="M7 3v6a3 3 0 0 0 3 3h0v9M10 3v6M13 3v6a3 3 0 0 1-3 3" fill="none" stroke="#F4F6EF" strokeWidth="2" strokeLinecap="round" />
                </svg>
              )}
            </div>
          );
        })}
      </div>

      {!compact && (
        <div className="fc-scene-legend" aria-hidden="true">
          <span><i style={{ background: '#86B398' }} />Fresh delivery</span>
          <span><i style={{ background: '#2F7352' }} />In date</span>
          <span><i style={{ background: '#E1A129' }} />Expiring soon</span>
          <span><i style={{ background: '#C13D20' }} />Use first</span>
        </div>
      )}

      {!reduced && !compact && (
        <button
          type="button"
          className="fc-scene-pause"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? 'Play background animation' : 'Pause background animation'}
        >
          {paused ? (
            <svg viewBox="0 0 24 24" width="14" height="14"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
          ) : (
            <svg viewBox="0 0 24 24" width="14" height="14"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" /></svg>
          )}
        </button>
      )}
    </div>
  );
};

const SCENE_CSS = `
.fc-scene { --cell-gap: 7px; max-width: 600px; }
.fc-scene-forecast { display:block; width:100%; height:96px; overflow:visible; margin-bottom: 10px; }
.fc-scene-line { stroke-dasharray: 600; stroke-dashoffset: 600; animation: fc-draw 1600ms var(--ease-out) 300ms forwards; }
.fc-scene-area { opacity:0; animation: fc-fade 900ms var(--ease-out) 900ms forwards; }
.fc-scene-proj, .fc-scene-peak { opacity:0; animation: fc-fade 700ms var(--ease-out) 1700ms forwards; }
.fc-scene-today { opacity:0; animation: fc-fade 400ms var(--ease-out) 1500ms forwards; }
.fc-scene-tray {
  display:grid; grid-template-columns: repeat(${COLS}, minmax(0,1fr)); gap: var(--cell-gap);
  padding: 12px; border-radius: 18px;
  background: #0B2218;
  box-shadow: inset 0 2px 0 rgba(255,255,255,0.04), inset 0 -2px 0 rgba(0,0,0,0.35), 0 30px 60px -30px rgba(0,0,0,0.6);
  transform-origin: 50% 60%;
  transition: transform 600ms var(--ease-out);
  will-change: transform;
}
.fc-scene-tray.is-compact { grid-template-columns: repeat(${COLS}, minmax(0,1fr)); padding: 8px; gap: 6px; border-radius: 14px; }
.fc-scene-cell {
  position:relative; aspect-ratio: 1 / 0.8; border-radius: 9px; overflow:hidden;
  background: #123A2A;
  box-shadow: inset 0 2px 4px rgba(0,0,0,0.35);
  animation: fc-rise 700ms var(--ease-out) both;
}
.fc-scene-tray.is-compact .fc-scene-cell { aspect-ratio: 1 / 1; border-radius: 7px; }
.fc-scene-fill {
  position:absolute; left:0; right:0; bottom:0; height: var(--h);
  background: var(--fill);
  border-radius: 6px 6px 0 0;
  transition: height ${TICK_MS}ms linear, background-color 500ms var(--ease-out), transform 420ms var(--ease-out), opacity 420ms var(--ease-out);
}
.fc-scene-cell.is-issued .fc-scene-fill { transform: translateY(105%); opacity: 0; }
.fc-scene-cell.is-issued .fc-scene-name { opacity: 0; }
.fc-scene-cell.is-first { box-shadow: inset 0 2px 4px rgba(0,0,0,0.35), 0 0 0 2px #F16C4B; animation: fc-rise 700ms var(--ease-out) both, fc-use-first 1.8s var(--ease-out) 800ms infinite; }
.fc-scene-name {
  position:absolute; left:7px; bottom:6px; right:4px;
  font: 600 11px/1.1 var(--font-sans); color: var(--ink, #F4F6EF); letter-spacing: 0.01em;
  transition: color 500ms var(--ease-out), opacity 300ms var(--ease-out);
  white-space:nowrap; overflow:hidden; text-overflow:ellipsis;
}
.fc-scene-tray.is-compact .fc-scene-name { display:none; }
.fc-scene-fork { position:absolute; top:6px; right:6px; animation: fc-rise 400ms var(--ease-out) both; }
.fc-scene-tray.is-nudged .fc-scene-cell.is-first { animation: fc-use-first 900ms var(--ease-out) 2; }
.fc-scene-legend { display:flex; flex-wrap:wrap; gap: 6px 18px; margin-top: 16px; font: 500 12px/1 var(--font-sans); color: #B4D1BE; }
.fc-scene-legend i { display:inline-block; width:10px; height:10px; border-radius:3px; margin-right:7px; vertical-align:-1px; }
.fc-scene-pause {
  position:absolute; right: 0; bottom: -2px; width: 32px; height: 32px; border-radius: 8px;
  display:grid; place-items:center; color:#B4D1BE; background: rgba(244,246,239,0.06);
  border: 1px solid rgba(244,246,239,0.12); transition: background-color 140ms var(--ease-out), color 140ms var(--ease-out);
}
.fc-scene-pause:hover { background: rgba(244,246,239,0.14); color:#F4F6EF; }
@media (max-width: 1100px) { .fc-scene-name { font-size: 10px; left: 5px; } }
`;
