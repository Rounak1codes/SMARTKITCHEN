import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownRight, MapPin, PackageOpen } from 'lucide-react';

export interface TrayBatch {
  id: number;
  item_name: string;
  category?: string;
  batch_number: string;
  quantity: number;
  unit: string;
  expiry_date: string;
  days_left: number;
  cost_loss_risk: number;
  location?: string | null;
}

const WINDOW_DAYS = 14;
const SLOTS = 28;

// `ink` is the text colour that passes WCAG AA on top of `fill`.
export function batchTone(daysLeft: number): { fill: string; ink: string; label: string; badge: string } {
  if (daysLeft <= 3) return { fill: '#C13D20', ink: '#FFFFFF', label: 'Use first', badge: 'badge-critical' };
  if (daysLeft <= 7) return { fill: '#E1A129', ink: '#221A13', label: 'Expiring soon', badge: 'badge-warning' };
  return { fill: '#D9BEA7', ink: '#221A13', label: 'In date', badge: 'badge-healthy' };
}

const inr = (v: number) => `₹${Math.round(v).toLocaleString('en-IN')}`;

interface StoreTrayProps {
  batches: TrayBatch[];
  onIssue: () => void;
  animate: boolean;
}

/**
 * The dashboard's store-room tray. Every cell is a real batch expiring in the
 * next 14 days, ordered first-expired-first-out. Fill height shows how close
 * the batch is to expiry; the first cell carries the fork marker.
 */
export const StoreTray: React.FC<StoreTrayProps> = ({ batches, onIssue, animate }) => {
  const shown = batches.slice(0, SLOTS);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const selected = shown.find((b) => b.id === selectedId) ?? shown[0];
  const empty = Math.max(0, (shown.length <= 14 ? 14 : SLOTS) - shown.length);

  if (shown.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center text-center py-14 px-6">
        <div className="fc-loader mb-4" aria-hidden="true" style={{ height: 28 }}>
          <span style={{ height: '40%', animation: 'none' }} />
          <span style={{ height: '70%', animation: 'none' }} />
          <span style={{ height: '100%', animation: 'none' }} />
        </div>
        <p className="font-display text-lg font-semibold text-cream-900">Nothing expires in the next two weeks</p>
        <p className="mt-1 text-sm text-cream-600 max-w-sm">
          Batches appear here as they come within 14 days of expiry, oldest first.
        </p>
      </div>
    );
  }

  const tone = batchTone(selected.days_left);

  return (
    <div className="grid lg:grid-cols-[minmax(0,1fr)_260px] gap-5 lg:gap-6 p-5">
      <div>
        <div
          className="grid grid-cols-7 gap-1.5 sm:gap-2 p-2 sm:p-2.5 rounded-[14px] bg-[#EFE5D6]"
          style={{ boxShadow: 'inset 0 2px 4px rgba(38,24,16,0.10), inset 0 -1px 0 rgba(255,255,255,0.6)' }}
          role="list"
          aria-label="Batches expiring in the next 14 days, first to use first"
        >
          {shown.map((b, i) => {
            const t = batchTone(b.days_left);
            // 0.36 to 0.72 of the cell: the name label always sits on the fill,
            // and the days-left label always sits on the pale strip above it.
            const fill = 0.36 + 0.36 * Math.max(0, Math.min(1, 1 - b.days_left / WINDOW_DAYS));
            const isFirst = i === 0;
            const isSel = selected.id === b.id;
            return (
              <button
                key={b.id}
                type="button"
                role="listitem"
                onClick={() => setSelectedId(b.id)}
                aria-pressed={isSel}
                aria-label={`${b.item_name}, batch ${b.batch_number}, ${b.quantity} ${b.unit}, ${b.days_left} days left`}
                title={`${b.item_name} · ${b.days_left}d left`}
                className={`group relative aspect-[1/0.92] rounded-lg overflow-hidden bg-[#FCF8F1] text-left transition-[transform,box-shadow] duration-micro ease-out hover:-translate-y-0.5 focus-visible:outline-none ${
                  isSel ? 'ring-2 ring-cocoa-800 ring-offset-2 ring-offset-[#EFE5D6]' : 'hover:shadow-elevated'
                }`}
                style={{
                  boxShadow: isFirst && !isSel ? '0 0 0 2px #C13D20' : undefined,
                  animation: animate ? `fc-rise 520ms cubic-bezier(0.16,1,0.3,1) ${Math.min(i, 20) * 22}ms both` : undefined,
                }}
              >
                <span
                  className="absolute inset-x-0 bottom-0 origin-bottom"
                  style={{
                    height: `${fill * 100}%`,
                    background: t.fill,
                    animation: animate ? `fc-grow-y 700ms cubic-bezier(0.16,1,0.3,1) ${200 + Math.min(i, 20) * 22}ms both` : undefined,
                  }}
                />
                <span className="absolute left-1.5 right-1 bottom-1 text-[10px] sm:text-[11px] font-semibold leading-tight truncate hidden sm:block" style={{ color: t.ink }}>
                  {b.item_name}
                </span>
                <span className="absolute top-1 right-1.5 text-[10px] font-bold tabular-nums text-cream-700">
                  {b.days_left}d
                </span>
                {isFirst && (
                  <span
                    className="absolute top-1 left-1 grid place-items-center w-4 h-4 rounded-full bg-coral-500"
                    style={{ animation: 'fc-use-first 1.8s cubic-bezier(0.16,1,0.3,1) 1s infinite' }}
                    aria-hidden="true"
                  >
                    <svg viewBox="0 0 24 24" width="10" height="10">
                      <path d="M7 3v6a3 3 0 0 0 3 3v9M10 3v6M13 3v6a3 3 0 0 1-3 3" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
                    </svg>
                  </span>
                )}
              </button>
            );
          })}
          {Array.from({ length: empty }).map((_, i) => (
            <span
              key={`empty-${i}`}
              aria-hidden="true"
              className="aspect-[1/0.92] rounded-lg border border-dashed border-cream-300/80"
            />
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs font-medium text-cream-600" aria-hidden="true">
          <span className="inline-flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-sm bg-coral-600" />3 days or less</span>
          <span className="inline-flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-sm bg-turmeric-400" />4 to 7 days</span>
          <span className="inline-flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-sm bg-cocoa-200 ring-1 ring-inset ring-cocoa-300" />8 to 14 days</span>
          <span className="inline-flex items-center gap-1.5">Taller fill = closer to expiry</span>
        </div>
      </div>

      {/* Selected batch: defaults to the one to use first */}
      <div className="rounded-xl border border-cream-200 bg-white p-4 flex flex-col" aria-live="polite">
        <div className="flex items-center justify-between gap-2">
          <span className={tone.badge}>{selected.id === shown[0].id ? 'Use first' : tone.label}</span>
          <span className="text-xs text-cream-500 tabular-nums">
            {selected.days_left === 0 ? 'Expires today' : `${selected.days_left} day${selected.days_left === 1 ? '' : 's'} left`}
          </span>
        </div>
        <p className="mt-3 font-display text-xl font-semibold leading-tight tracking-[-0.02em] text-cream-900">
          {selected.item_name}
        </p>
        <dl className="mt-3 space-y-2 text-[13px]">
          <div className="flex justify-between gap-3">
            <dt className="text-cream-500">Batch</dt>
            <dd className="font-mono text-cream-800 truncate">#{selected.batch_number}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-cream-500">On hand</dt>
            <dd className="font-semibold text-cream-900 tabular-nums">
              {selected.quantity} {selected.unit}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-cream-500">Value at risk</dt>
            <dd className="font-semibold text-cream-900 tabular-nums">{inr(selected.cost_loss_risk)}</dd>
          </div>
          {selected.location && (
            <div className="flex justify-between gap-3">
              <dt className="text-cream-500">Bay</dt>
              <dd className="text-cream-800 inline-flex items-center gap-1 truncate">
                <MapPin className="w-3.5 h-3.5 text-cream-500" aria-hidden="true" />
                {selected.location}
              </dd>
            </div>
          )}
        </dl>
        <div className="mt-auto pt-4 grid gap-2">
          <button type="button" onClick={onIssue} className="btn-primary w-full">
            <ArrowDownRight className="w-4 h-4" aria-hidden="true" />
            Issue stock
          </button>
          <Link to="/app/fefo" className="btn-ghost w-full">
            <PackageOpen className="w-4 h-4" aria-hidden="true" />
            Open full pick list
          </Link>
        </div>
      </div>
    </div>
  );
};
