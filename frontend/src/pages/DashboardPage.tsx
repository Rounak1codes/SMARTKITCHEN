import React, { useState, useEffect, useMemo } from 'react';
import { useOutletContext, Link } from 'react-router-dom';
import { 
  Package, AlertTriangle, Clock, Trash2, TrendingUp, 
  ArrowDownRight, Plus, ChevronRight, ShoppingCart, 
  ArrowUpRight, Sparkles, Filter, CalendarDays, CheckCircle2
} from 'lucide-react';
import { 
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, 
  CartesianGrid, Tooltip 
} from 'recharts';
import { apiFetch } from '../api/client';
import { 
  PageHeader, Card, CardHeader, CardTitle, CardDescription, 
  CardContent, StatCard, Badge, Button, SegmentedControl, 
  StatusDot, IngredientIcon 
} from '../components/ui';

// Utility for Indian currency formatting
const formatINR = (val: number): string => {
  if (!val && val !== 0) return '₹0';
  if (val >= 100000) {
    return `₹${(val / 100000).toFixed(2)}L`;
  }
  return `₹${Math.round(val).toLocaleString('en-IN')}`;
};

export const DashboardPage: React.FC = () => {
  const { triggerQuickAction } = useOutletContext<{ triggerQuickAction: (action: string) => void }>();
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [consumptionRange, setConsumptionRange] = useState<'7d' | '14d' | '30d'>('7d');
  const [selectedExpiryDay, setSelectedExpiryDay] = useState<string | null>(null);

  // Check prefers-reduced-motion
  const prefersReducedMotion = typeof window !== 'undefined' && 
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const fetchOverview = async () => {
    try {
      const res = await apiFetch<any>('/dashboard/overview');
      setData(res);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
    const handleRefresh = () => fetchOverview();
    window.addEventListener('kitcheniq-refresh', handleRefresh);
    return () => window.removeEventListener('kitcheniq-refresh', handleRefresh);
  }, []);

  // Process category data into top 4 + Other
  const categoryBreakdown = useMemo(() => {
    if (!data?.charts?.stock_by_category) return [];
    const items = [...data.charts.stock_by_category].sort((a: any, b: any) => b.value - a.value);
    const totalVal = items.reduce((acc: number, cur: any) => acc + (cur.value || 0), 0) || 1;

    if (items.length <= 5) {
      return items.map((it: any) => ({
        name: it.category,
        value: it.value,
        percentage: Math.round((it.value / totalVal) * 100),
      }));
    }

    const top4 = items.slice(0, 4);
    const otherVal = items.slice(4).reduce((acc: number, cur: any) => acc + (cur.value || 0), 0);

    const result = top4.map((it: any) => ({
      name: it.category,
      value: it.value,
      percentage: Math.round((it.value / totalVal) * 100),
    }));

    if (otherVal > 0) {
      result.push({
        name: 'Other Categories',
        value: otherVal,
        percentage: Math.round((otherVal / totalVal) * 100),
      });
    }

    return result;
  }, [data]);

  // Filter consumption trend based on period selector
  const filteredConsumption = useMemo(() => {
    if (!data?.charts?.consumption_trend) return [];
    const trend = data.charts.consumption_trend;
    if (consumptionRange === '7d') return trend.slice(-7);
    if (consumptionRange === '14d') return trend.slice(-14);
    return trend;
  }, [data, consumptionRange]);

  // Filter FEFO pick queue based on selected heatmap day
  const displayedFefoPicks = useMemo(() => {
    if (!data?.fefo_picks_preview) return [];
    if (!selectedExpiryDay) return data.fefo_picks_preview.slice(0, 6);
    return data.fefo_picks_preview.filter((p: any) => p.expiry_date === selectedExpiryDay);
  }, [data, selectedExpiryDay]);

  if (loading || !data) {
    return (
      <div className="space-y-7">
        <PageHeader 
          title="Dashboard" 
          description="Operational inventory telemetry, FEFO dispatch queue, and stock safety"
        />
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-28 rounded-xl bg-white border border-neutral-200/80 shadow-xs animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-80 rounded-xl bg-white border border-neutral-200/80 shadow-xs animate-pulse" />
          <div className="h-80 rounded-xl bg-white border border-neutral-200/80 shadow-xs animate-pulse" />
        </div>
      </div>
    );
  }

  const { kpis, alerts_feed, charts, today_briefing } = data;
  const expiryTimeline = charts?.expiry_timeline || [];

  return (
    <div className="space-y-7">
      {/* Compact B2B Page Header */}
      <PageHeader
        title="Dashboard"
        description="Central dining inventory, FEFO priority dispatch queue, and consumption metrics"
        badge={
          <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-neutral-100 text-neutral-700 border border-neutral-200/80">
            480 Diners
          </span>
        }
        primaryAction={
          <Button
            variant="primary"
            size="md"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => triggerQuickAction('receive_stock')}
          >
            Receive Stock
          </Button>
        }
        secondaryActions={
          <Button
            variant="secondary"
            size="md"
            icon={<ArrowDownRight className="w-4 h-4" />}
            onClick={() => triggerQuickAction('fefo_issue')}
          >
            Issue Stock
          </Button>
        }
      />

      {/* Today's Operational Briefing Card */}
      {today_briefing && (
        <div className="p-4 rounded-xl border border-neutral-200/90 bg-white shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-accent-50 text-accent-700 border border-accent-100 flex items-center justify-center flex-shrink-0 mt-0.5 sm:mt-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-neutral-900">Today's Operational Briefing</span>
                {today_briefing.critical_count > 0 && (
                  <Badge status="critical">{today_briefing.critical_count} batches critical</Badge>
                )}
              </div>
              <p className="text-xs text-neutral-600 leading-relaxed font-normal">
                {today_briefing.sentence}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0 self-end sm:self-auto">
            <Button
              variant="secondary"
              size="sm"
              icon={<ArrowDownRight className="w-3.5 h-3.5" />}
              onClick={() => triggerQuickAction('fefo_issue')}
            >
              Execute Issue
            </Button>
          </div>
        </div>
      )}

      {/* 6-Stat KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <StatCard
          label="Active Catalog"
          value={kpis.total_items}
          secondaryText="Tracked store items"
        />
        <StatCard
          label="Stock Valuation"
          value={formatINR(kpis.stock_value_inr)}
          secondaryText="Usable batch stock"
        />
        <StatCard
          label="Low Stock Items"
          value={kpis.low_stock_items}
          unit="items"
          statusDot={kpis.low_stock_items > 0 ? 'warning' : 'healthy'}
          secondaryText="Below safety buffer"
        />
        <StatCard
          label="Expiring in 7 Days"
          value={kpis.expiring_in_7_days}
          unit="batches"
          statusDot={kpis.expiring_in_7_days > 0 ? 'critical' : 'healthy'}
          secondaryText="FEFO priority queue"
        />
        <StatCard
          label="Monthly Wastage"
          value={formatINR(kpis.wastage_cost_month_inr)}
          delta={{ value: '12%', trend: 'down' }}
          secondaryText="Past 30d logged loss"
        />
        <StatCard
          label="Forecast Accuracy"
          value={`${kpis.forecast_accuracy_pct}%`}
          delta={{ value: 'WAPE', trend: 'neutral' }}
          secondaryText="Random Forest • 7D"
        />
      </div>

      {/* 14-Day Expiry Heatmap & Interactive Timeline */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-2.5">
              <CalendarDays className="w-4 h-4 text-neutral-500" />
              <div>
                <CardTitle>14-Day Batch Expiry Timeline</CardTitle>
                <CardDescription className="text-xs mt-0.5">
                  Projected batch expiration dates and loss values at risk. Click any day to filter the pick queue below.
                </CardDescription>
              </div>
            </div>
            {selectedExpiryDay && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedExpiryDay(null)}
                className="text-xs text-neutral-600 hover:text-neutral-900"
              >
                Clear Day Filter
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="pt-1">
          <div className="grid grid-cols-7 sm:grid-cols-14 gap-2">
            {expiryTimeline.map((item: any, idx: number) => {
              const count = item.batches_count || 0;
              const isSelected = selectedExpiryDay === item.iso_date;

              // Soft tint intensity based on batch count
              let tileBg = 'bg-neutral-50/70 text-neutral-500 border-neutral-200/70 hover:bg-neutral-100/70';
              if (count > 0 && count <= 2) {
                tileBg = 'bg-amber-50/80 text-amber-900 border-amber-200/80 hover:bg-amber-100/80';
              } else if (count > 2) {
                tileBg = 'bg-rose-50/80 text-rose-900 border-rose-200/90 hover:bg-rose-100/80';
              }

              return (
                <button
                  key={idx}
                  onClick={() => setSelectedExpiryDay(isSelected ? null : item.iso_date)}
                  className={`p-2 rounded-lg border text-center transition-all cursor-pointer flex flex-col justify-between items-center min-h-[72px] ${tileBg} ${
                    isSelected ? 'ring-2 ring-accent-600 border-accent-600 shadow-xs' : ''
                  }`}
                  title={`${item.date}: ${count} batches expiring, ₹${Math.round(item.risk_value || 0).toLocaleString('en-IN')} risk`}
                >
                  <span className="text-xs text-neutral-500 uppercase tracking-wider font-medium">
                    {item.day_name || item.date?.slice(0, 3)}
                  </span>
                  <span className="text-sm font-semibold tabular-nums text-neutral-900 my-0.5">
                    {item.day_number || item.date?.slice(-2)}
                  </span>
                  {count > 0 ? (
                    <span className="text-xs font-semibold px-1.5 py-0.2 rounded-full bg-white/80 border border-neutral-200/60 tabular-nums">
                      {count}b
                    </span>
                  ) : (
                    <span className="text-xs text-neutral-400">0</span>
                  )}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Row 2: Consumption Chart & Stock Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Daily Kitchen Consumption Trend */}
        <Card className="lg:col-span-2 flex flex-col justify-between">
          <CardHeader>
            <div>
              <CardTitle>Daily Consumption Trend</CardTitle>
              <CardDescription className="text-xs mt-0.5">Daily inventory cost (INR) consumed across dining sessions</CardDescription>
            </div>
            <div className="flex items-center gap-2.5">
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
              <Link to="/app/consumption">
                <Button variant="ghost" size="sm" icon={<ArrowUpRight className="w-3.5 h-3.5" />}>
                  Ledger
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col justify-end pt-2">
            <div className="h-[260px] min-h-[260px] w-full">
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={filteredConsumption} margin={{ top: 12, right: 12, left: -14, bottom: 0 }}>
                  <defs>
                    <linearGradient id="consumptionFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2F5BEA" stopOpacity={0.08} />
                      <stop offset="100%" stopColor="#2F5BEA" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F0F1F3" />
                  <XAxis 
                    dataKey="date" 
                    tick={{ fontSize: 11, fill: '#6B7280' }} 
                    axisLine={{ stroke: '#E5E7EB' }}
                    tickLine={false}
                  />
                  <YAxis 
                    tick={{ fontSize: 11, fill: '#6B7280' }} 
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(val) => `₹${Math.round(val / 1000)}k`}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#FFFFFF', 
                      borderRadius: '8px', 
                      border: '1px solid #E5E7EB', 
                      color: '#111827', 
                      fontSize: '12px',
                      padding: '8px 12px',
                      boxShadow: '0 4px 12px -2px rgba(16, 24, 40, 0.08)',
                    }}
                    formatter={(val: any) => [`₹${Number(val).toLocaleString('en-IN')}`, 'Consumption']}
                  />
                  <Area 
                    isAnimationActive={!prefersReducedMotion}
                    animationDuration={400}
                    type="monotone" 
                    dataKey="cost" 
                    stroke="#2F5BEA" 
                    strokeWidth={2} 
                    strokeLinecap="round"
                    fillOpacity={1} 
                    fill="url(#consumptionFill)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Stock Valuation by Category (Ranked Horizontal Bar List) */}
        <Card className="flex flex-col justify-between">
          <CardHeader>
            <div>
              <CardTitle>Stock by Category</CardTitle>
              <CardDescription className="text-xs mt-0.5">Valuation spread across storage categories</CardDescription>
            </div>
            <Link to="/app/inventory">
              <Button variant="ghost" size="sm" icon={<ArrowUpRight className="w-3.5 h-3.5" />}>
                Catalog
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-4 pt-2 flex-1 flex flex-col justify-around">
            {categoryBreakdown.map((cat: any) => (
              <div key={cat.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="capitalize font-medium text-neutral-800">
                    {cat.name}
                  </span>
                  <div className="flex items-center gap-2.5">
                    <span className="font-semibold text-neutral-900 tabular-nums">
                      {formatINR(cat.value)}
                    </span>
                    <span className="text-neutral-500 text-xs tabular-nums w-8 text-right">
                      {cat.percentage}%
                    </span>
                  </div>
                </div>
                {/* Clean proportion track with accent fill */}
                <div className="h-1.5 w-full bg-neutral-100 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-accent-500 rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(cat.percentage, 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Row 3: Priority FEFO Pick Queue & Operational Alerts Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* FEFO Pick Queue */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between w-full">
              <div>
                <CardTitle>
                  {selectedExpiryDay ? `FEFO Queue: Expiring ${selectedExpiryDay}` : "Today's FEFO Pick Queue"}
                </CardTitle>
                <CardDescription className="text-xs mt-0.5">
                  {selectedExpiryDay 
                    ? `Showing ${displayedFefoPicks.length} batch(es) due on selected calendar date`
                    : "First-Expired, First-Out sequence prioritized for dining preparation"
                  }
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                {selectedExpiryDay && (
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => setSelectedExpiryDay(null)}
                    className="text-xs"
                  >
                    Show All
                  </Button>
                )}
                <Link to="/app/fefo">
                  <Button variant="ghost" size="sm" icon={<ArrowUpRight className="w-3.5 h-3.5" />}>
                    Open Engine
                  </Button>
                </Link>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {displayedFefoPicks.length === 0 ? (
              <div className="py-12 text-center text-xs text-neutral-400 font-medium">
                No batches expiring on the selected day.
              </div>
            ) : (
              <div className="divide-y divide-neutral-100">
                {displayedFefoPicks.map((pick: any, idx: number) => {
                  const isUrgent = pick.days_left <= 3;
                  return (
                    <div key={idx} className="p-4 flex items-center justify-between hover:bg-neutral-50/80 transition-colors">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <IngredientIcon name={pick.item_name} category={pick.category} size="md" />
                        <div className="min-w-0 space-y-0.5">
                          <div className="text-xs font-semibold text-neutral-900 truncate">
                            {pick.item_name}
                          </div>
                          <div className="text-xs text-neutral-500 flex items-center gap-2">
                            <span className="font-mono px-1.5 py-0.2 rounded bg-neutral-100 text-neutral-600 border border-neutral-200/60">
                              #{pick.batch_number}
                            </span>
                            <span>•</span>
                            <span>{pick.location}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 text-right flex-shrink-0">
                        <div>
                          <div className="text-xs font-semibold text-neutral-900 tabular-nums">
                            {pick.quantity} {pick.unit}
                          </div>
                          <div className="text-xs text-neutral-500">
                            Available
                          </div>
                        </div>
                        <Badge status={isUrgent ? 'critical' : 'warning'}>
                          {pick.days_left}d left
                        </Badge>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Operational Alerts Feed */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle>System Alerts</CardTitle>
              <CardDescription className="text-xs mt-0.5">Active triggers and operational warnings</CardDescription>
            </div>
            <Link to="/app/settings">
              <Button variant="ghost" size="sm" icon={<ArrowUpRight className="w-3.5 h-3.5" />}>
                Configure
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-neutral-100 max-h-80 overflow-y-auto">
              {alerts_feed?.slice(0, 5).map((a: any) => (
                <div key={a.id} className="p-4 space-y-1 hover:bg-neutral-50/80 transition-colors">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-neutral-900 flex items-center gap-2 truncate">
                      <StatusDot status={a.severity === 'critical' ? 'critical' : 'warning'} />
                      <span className="truncate">{a.title}</span>
                    </span>
                    <span className="text-xs text-neutral-400 tabular-nums flex-shrink-0 ml-2">
                      {a.time_ago}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-600 leading-relaxed line-clamp-2 pl-4">
                    {a.message}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
