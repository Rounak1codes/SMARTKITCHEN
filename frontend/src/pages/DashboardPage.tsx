import React, { useState, useEffect, useMemo } from 'react';
import { useOutletContext, Link } from 'react-router-dom';
import { ArrowDownRight, ArrowUpRight, Plus, RefreshCw } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCountUp } from '../hooks/useCountUp';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, SegmentedControl, StatusDot, IngredientIcon } from '../components/ui';
import { StoreTray, batchTone } from '../components/dashboard/StoreTray';

const formatINR = (val: number): string => {
  if (!val && val !== 0) return '₹0';
  if (val >= 100000) return `₹${(val / 100000).toFixed(2)}L`;
  return `₹${Math.round(val).toLocaleString('en-IN')}`;
};

// Entrance motion plays once per visit, not on every return to the dashboard.
let dashboardHasAnimated = false;

const Kpi: React.FC<{ label: string; value: string | number; hint: string; tone?: 'warning' | 'critical' | 'healthy'; to?: string }> = ({
  label,
  value,
  hint,
  tone,
  to,
}) => {
  const shown = useCountUp(value, 700);
  // A faint wash from the left in the row's status colour.
  const wash = tone === 'critical'
    ? 'bg-[linear-gradient(90deg,rgba(241,108,75,0.11),transparent_75%)]'
    : tone === 'warning'
      ? 'bg-[linear-gradient(90deg,rgba(225,161,41,0.14),transparent_75%)]'
      : '';
  const body = (
    <>
      <dt className="text-[13px] font-semibold text-cream-600 flex items-center gap-2">
        {tone && <StatusDot status={tone} />}
        {label}
      </dt>
      <dd className="mt-1.5 flex items-baseline justify-between gap-3">
        <span className="font-display text-[31px] leading-none font-bold tracking-[-0.04em] text-[#22160F] tabular-nums">{shown}</span>
        <span className="text-xs text-cream-600 text-right">{hint}</span>
      </dd>
    </>
  );
  return to ? (
    <Link to={to} className={`block px-5 py-4 transition-colors duration-micro hover:bg-cocoa-50/70 focus-visible:bg-cocoa-50/70 ${wash}`}>
      {body}
    </Link>
  ) : (
    <div className={`px-5 py-4 ${wash}`}>{body}</div>
  );
};

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { triggerQuickAction } = useOutletContext<{ triggerQuickAction: (action: string) => void }>();
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [consumptionRange, setConsumptionRange] = useState<'7d' | '14d' | '30d'>('14d');
  const [selectedExpiryDay, setSelectedExpiryDay] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string>('');
  const [animate] = useState(() => !dashboardHasAnimated);

  const prefersReducedMotion =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    document.title = 'Dashboard · Forkcast';
    return () => {
      dashboardHasAnimated = true;
    };
  }, []);

  const fetchOverview = async () => {
    setRefreshing(true);
    try {
      const res = await apiFetch<any>('/dashboard/overview');
      setData(res);
      setLoadError(false);
      setLastUpdated(new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }));
    } catch (e) {
      console.error(e);
      setLoadError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchOverview();
    const handleRefresh = () => fetchOverview();
    window.addEventListener('forkcast:refresh', handleRefresh);
    return () => window.removeEventListener('forkcast:refresh', handleRefresh);
  }, []);

  const categoryBreakdown = useMemo(() => {
    if (!data?.charts?.stock_by_category) return [];
    const items = [...data.charts.stock_by_category].sort((a: any, b: any) => b.value - a.value);
    const totalVal = items.reduce((acc: number, cur: any) => acc + (cur.value || 0), 0) || 1;
    const top = items.slice(0, items.length <= 6 ? 6 : 5).map((it: any) => ({
      name: it.category,
      value: it.value,
      percentage: Math.round((it.value / totalVal) * 100),
    }));
    if (items.length > 6) {
      const otherVal = items.slice(5).reduce((acc: number, cur: any) => acc + (cur.value || 0), 0);
      if (otherVal > 0) top.push({ name: 'Other', value: otherVal, percentage: Math.round((otherVal / totalVal) * 100) });
    }
    return top;
  }, [data]);

  const filteredConsumption = useMemo(() => {
    if (!data?.charts?.consumption_trend) return [];
    const trend = data.charts.consumption_trend;
    if (consumptionRange === '7d') return trend.slice(-7);
    if (consumptionRange === '14d') return trend.slice(-14);
    return trend;
  }, [data, consumptionRange]);

  const displayedFefoPicks = useMemo(() => {
    if (!data?.fefo_picks_preview) return [];
    if (!selectedExpiryDay) return data.fefo_picks_preview.slice(0, 6);
    return data.fefo_picks_preview.filter((p: any) => p.expiry_date === selectedExpiryDay);
  }, [data, selectedExpiryDay]);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    const base = hour < 5 ? 'Working late' : hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : hour < 22 ? 'Good evening' : 'Working late';
    const raw = (user?.name || '').trim();
    const lower = raw.toLowerCase();
    const isRoleName = /^(system )?admin|administrator|manager|operator|staff|user$/.test(lower);
    const first = raw && !isRoleName ? raw.split(/\s+/)[0] : '';
    return first ? `${base}, ${first}` : base;
  }, [user?.name]);

  if (loading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
        <div className="space-y-3">
          <div className="fc-skeleton h-9 w-72" />
          <div className="fc-skeleton h-4 w-[28rem] max-w-full" />
        </div>
        <div className="grid lg:grid-cols-[minmax(0,1fr)_300px] gap-6">
          <div className="fc-skeleton h-[340px] rounded-2xl" />
          <div className="fc-skeleton h-[340px] rounded-2xl" />
        </div>
        <div className="fc-skeleton h-44 rounded-2xl" />
      </div>
    );
  }

  if (loadError || !data) {
    return (
      <div className="glass-card p-10 text-center max-w-lg mx-auto mt-10">
        <p className="font-display text-xl font-semibold text-cream-900">The dashboard didn’t load</p>
        <p className="mt-2 text-sm text-cream-600">Check that the Forkcast server is running, then try again.</p>
        <button type="button" className="btn-primary mt-5" onClick={fetchOverview}>
          <RefreshCw className="w-4 h-4" aria-hidden="true" />
          Try again
        </button>
      </div>
    );
  }

  const { kpis, alerts_feed, charts, today_briefing, fefo_picks_preview } = data;
  const expiryTimeline: any[] = charts?.expiry_timeline || [];
  const maxRisk = Math.max(1, ...expiryTimeline.map((d) => d.risk_value || 0));
  const categoryColors = ['#5C3B26', '#7A5137', '#9C7051', '#BF9677', '#C98912', '#AD9A80'];
  const todayLabel = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div className="space-y-6">
      {/* Greeting and briefing */}
      <header className={`flex flex-col lg:flex-row lg:items-end justify-between gap-5 ${animate ? 'card-entrance' : ''}`}>
        <div className="min-w-0">
          <p className="text-sm font-medium text-cream-500">{todayLabel}</p>
          <h1 className="mt-1 font-display text-[32px] sm:text-[38px] leading-[1.05] font-bold tracking-[-0.035em] text-cream-900">
            {greeting}
          </h1>
          {today_briefing?.sentence && (
            <p className="mt-2.5 max-w-[68ch] text-[15px] leading-relaxed text-cream-600">{today_briefing.sentence}</p>
          )}
        </div>
        <div className="flex items-center gap-2.5 flex-shrink-0">
          <button type="button" className="btn-secondary" onClick={() => triggerQuickAction('fefo_issue')}>
            <ArrowDownRight className="w-4 h-4" aria-hidden="true" />
            Issue stock
          </button>
          <button type="button" className="btn-primary" onClick={() => triggerQuickAction('receive_stock')}>
            <Plus className="w-4 h-4" aria-hidden="true" />
            Receive stock
          </button>
        </div>
      </header>

      {/* Store-room tray + numbers */}
      <div className={`grid xl:grid-cols-[minmax(0,1fr)_300px] gap-6 ${animate ? 'fc-stagger' : ''}`}>
        <Card className="overflow-hidden">
          <CardHeader>
            <div>
              <CardTitle>Store room, next 14 days</CardTitle>
              <CardDescription className="mt-0.5">Every batch due to expire soon, in the order to use it.</CardDescription>
            </div>
            <span className="text-xs text-cream-500 tabular-nums whitespace-nowrap">
              {fefo_picks_preview?.length || 0} batch{fefo_picks_preview?.length === 1 ? '' : 'es'}
            </span>
          </CardHeader>
          <StoreTray batches={fefo_picks_preview || []} onIssue={() => triggerQuickAction('fefo_issue')} animate={animate && !prefersReducedMotion} />
        </Card>

        <Card className="overflow-hidden">
          <dl className="divide-y divide-cream-200">
            <Kpi label="Stock value" value={formatINR(kpis.stock_value_inr)} hint="usable batches" to="/app/inventory" />
            <Kpi
              label="Low stock"
              value={kpis.low_stock_items}
              hint="at or below reorder level"
              tone={kpis.low_stock_items > 0 ? 'warning' : 'healthy'}
              to="/app/reorders"
            />
            <Kpi
              label="Expiring in 7 days"
              value={kpis.expiring_in_7_days}
              hint="batches"
              tone={kpis.expiring_in_7_days > 0 ? 'critical' : 'healthy'}
              to="/app/expiry"
            />
            <Kpi label="Wastage, 30 days" value={formatINR(kpis.wastage_cost_month_inr)} hint="written off" to="/app/wastage" />
            <Kpi
              label="Items forecast"
              value={kpis.items_forecast ?? 0}
              hint={`of ${kpis.total_items} active items`}
              to="/app/forecasts"
            />
          </dl>
        </Card>
      </div>

      {/* Expiry timeline */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Value at risk by expiry day</CardTitle>
            <CardDescription className="mt-0.5">Pick a day to see its batches in the pick list below.</CardDescription>
          </div>
          {selectedExpiryDay && (
            <button type="button" className="btn-ghost h-8" onClick={() => setSelectedExpiryDay(null)}>
              Clear day
            </button>
          )}
        </CardHeader>
        <CardContent className="pt-4">
          <div className="grid grid-cols-7 sm:grid-cols-14 gap-1.5 sm:gap-2 items-end">
            {expiryTimeline.map((d: any, idx: number) => {
              const count = d.batches_count || 0;
              const h = count ? Math.max(14, Math.round((d.risk_value / maxRisk) * 100)) : 0;
              const t = batchTone(idx);
              const isSel = selectedExpiryDay === d.iso_date;
              return (
                <button
                  key={d.iso_date}
                  type="button"
                  onClick={() => setSelectedExpiryDay(isSel ? null : d.iso_date)}
                  disabled={count === 0}
                  aria-pressed={isSel}
                  aria-label={`${d.date}: ${count} batches, ${formatINR(d.risk_value || 0)} at risk`}
                  className={`group flex flex-col items-center gap-1.5 rounded-lg px-0.5 pt-1 pb-1.5 transition-colors duration-micro disabled:cursor-default ${
                    isSel ? 'bg-cocoa-50 ring-1 ring-cocoa-300' : 'enabled:hover:bg-cream-100'
                  }`}
                >
                  <span className="text-[11px] font-semibold tabular-nums text-cream-700 h-4">{count ? formatINR(d.risk_value) : ''}</span>
                  <span className="relative w-full max-w-[44px] h-[88px] rounded-md bg-cream-100 overflow-hidden">
                    {count > 0 && (
                      <span
                        className="absolute inset-x-0 bottom-0 rounded-md origin-bottom"
                        style={{
                          height: `${h}%`,
                          background: t.fill,
                          animation: animate && !prefersReducedMotion ? `fc-grow-y 640ms cubic-bezier(0.16,1,0.3,1) ${idx * 30}ms both` : undefined,
                        }}
                      />
                    )}
                  </span>
                  <span className="text-[11px] font-medium uppercase tracking-wide text-cream-500">{d.day_name}</span>
                  <span className="text-sm font-semibold tabular-nums text-cream-900 -mt-1">{d.day_number}</span>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Consumption + categories */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 flex flex-col">
          <CardHeader className="flex-wrap">
            <div>
              <CardTitle>Daily consumption</CardTitle>
              <CardDescription className="mt-0.5">Cost of stock issued to the kitchen each day</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <SegmentedControl
                size="sm"
                options={[
                  { value: '7d', label: '7D' },
                  { value: '14d', label: '14D' },
                  { value: '30d', label: '30D' },
                ]}
                value={consumptionRange}
                onChange={(v) => setConsumptionRange(v as '7d' | '14d' | '30d')}
              />
              <Link to="/app/consumption" className="btn-ghost h-8 px-2.5">
                Ledger
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          </CardHeader>
          <CardContent className="flex-1 pt-3">
            {filteredConsumption.length === 0 ? (
              <div className="h-[240px] grid place-items-center text-sm text-cream-500 text-center px-6">
                No stock has been issued yet. Issues from the pick list show up here.
              </div>
            ) : (
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height={260}>
                  <AreaChart data={filteredConsumption} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}>
                    <defs>
                      <linearGradient id="consumptionFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#7A5137" stopOpacity={0.22} />
                        <stop offset="100%" stopColor="#7A5137" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} stroke="#EADFCD" />
                    <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#74644F' }} axisLine={false} tickLine={false} minTickGap={16} />
                    <YAxis
                      tick={{ fontSize: 12, fill: '#74644F' }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(val) => (val >= 1000 ? `₹${Math.round(val / 1000)}k` : `₹${val}`)}
                    />
                    <Tooltip
                      cursor={{ stroke: '#BF9677', strokeWidth: 1 }}
                      contentStyle={{ background: '#FFFFFF', borderRadius: 10, border: '1px solid #EADFCD', color: '#221A13', fontSize: 12, padding: '8px 12px' }}
                      formatter={(val: any) => [`₹${Number(val).toLocaleString('en-IN')}`, 'Issued']}
                    />
                    <Area
                      isAnimationActive={!prefersReducedMotion}
                      animationDuration={700}
                      type="monotone"
                      dataKey="cost"
                      stroke="#5C3B26"
                      strokeWidth={2.25}
                      fill="url(#consumptionFill)"
                      activeDot={{ r: 5, fill: '#DF4F2E', stroke: '#fff', strokeWidth: 2 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="flex flex-col">
          <CardHeader>
            <div>
              <CardTitle>Stock by category</CardTitle>
              <CardDescription className="mt-0.5">Value of usable stock</CardDescription>
            </div>
            <Link to="/app/inventory" className="btn-ghost h-8 px-2.5">
              Inventory
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-3.5 pt-4">
            {categoryBreakdown.length === 0 && <p className="text-sm text-cream-500">No stock on hand yet.</p>}
            {categoryBreakdown.map((cat: any, idx: number) => (
              <div key={cat.name}>
                <div className="flex items-baseline justify-between text-[13px]">
                  <span className="capitalize font-medium text-cream-800">{cat.name}</span>
                  <span className="tabular-nums">
                    <span className="font-semibold text-cream-900">{formatINR(cat.value)}</span>
                    <span className="ml-2 text-cream-500 inline-block w-9 text-right">{cat.percentage}%</span>
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full bg-cream-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full origin-left"
                    style={{
                      width: `${Math.min(cat.percentage, 100)}%`,
                      backgroundColor: categoryColors[idx % categoryColors.length],
                      animation: animate && !prefersReducedMotion ? `fc-grow-x 700ms cubic-bezier(0.16,1,0.3,1) ${150 + idx * 60}ms both` : undefined,
                    }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Pick list + alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>{selectedExpiryDay ? `Batches expiring ${selectedExpiryDay}` : 'Pick list, oldest first'}</CardTitle>
              <CardDescription className="mt-0.5">
                {selectedExpiryDay
                  ? `${displayedFefoPicks.length} batch${displayedFefoPicks.length === 1 ? '' : 'es'} due that day`
                  : 'Issue these before newer stock of the same item'}
              </CardDescription>
            </div>
            <Link to="/app/fefo" className="btn-ghost h-8 px-2.5">
              FEFO issuing
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </CardHeader>
          {displayedFefoPicks.length === 0 ? (
            <div className="py-12 text-center text-sm text-cream-500">
              {selectedExpiryDay ? 'No batches expire on that day.' : 'Nothing is due to expire in the next 14 days.'}
            </div>
          ) : (
            <ul className="divide-y divide-cream-200">
              {displayedFefoPicks.map((pick: any) => {
                const t = batchTone(pick.days_left);
                return (
                  <li key={pick.id} className="px-5 py-3.5 flex items-center justify-between gap-4 transition-colors duration-micro hover:bg-cream-50">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <IngredientIcon name={pick.item_name} category={pick.category} size="md" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-cream-900 truncate">{pick.item_name}</p>
                        <p className="text-xs text-cream-500 truncate">
                          <span className="font-mono">#{pick.batch_number}</span>
                          {pick.location ? ` · ${pick.location}` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 flex-shrink-0">
                      <span className="text-sm font-semibold text-cream-900 tabular-nums">
                        {pick.quantity} {pick.unit}
                      </span>
                      <span className={`${t.badge} tabular-nums w-[72px] justify-center`}>{pick.days_left}d left</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Alerts</CardTitle>
              <CardDescription className="mt-0.5">Raised by the daily expiry and stock scan</CardDescription>
            </div>
            {lastUpdated && (
              <button
                type="button"
                className="btn-ghost h-8 px-2"
                onClick={fetchOverview}
                aria-label={`Refresh, last updated ${lastUpdated}`}
                title={`Last updated ${lastUpdated}`}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
              </button>
            )}
          </CardHeader>
          {!alerts_feed?.length ? (
            <p className="px-5 py-10 text-center text-sm text-cream-500">No alerts right now.</p>
          ) : (
            <ul className="divide-y divide-cream-200 max-h-[360px] overflow-y-auto">
              {alerts_feed.slice(0, 6).map((a: any) => (
                <li key={a.id} className="px-5 py-3.5">
                  <p className="text-[13px] font-semibold text-cream-900 flex items-center gap-2">
                    <StatusDot status={a.severity === 'critical' ? 'critical' : 'warning'} />
                    <span className="truncate">{a.title}</span>
                  </p>
                  <p className="mt-0.5 pl-4 text-[13px] leading-relaxed text-cream-600 line-clamp-2">{a.message}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
};
