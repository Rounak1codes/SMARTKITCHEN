import React, { useState, useEffect, useMemo } from 'react';
import { useOutletContext, Link } from 'react-router-dom';
import { 
  ArrowDownRight, Plus, ArrowUpRight, Sunrise, Sun, Sunset, Moon, CalendarDays,
  Package, IndianRupee, AlertTriangle, Clock, Trash2, TrendingUp
} from 'lucide-react';
import { 
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, 
  CartesianGrid, Tooltip 
} from 'recharts';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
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
  const { user } = useAuth();
  const { triggerQuickAction } = useOutletContext<{ triggerQuickAction: (action: string) => void }>();
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [consumptionRange, setConsumptionRange] = useState<'7d' | '14d' | '30d'>('7d');
  const [selectedExpiryDay, setSelectedExpiryDay] = useState<string | null>(null);
  const [lastUpdatedTime, setLastUpdatedTime] = useState<string>('just now');
  const [currentDate, setCurrentDate] = useState(() => new Date());

  // Dynamically update time every 10 seconds so the greeting and icon stay current
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentDate(new Date());
    }, 10000);
    return () => clearInterval(timer);
  }, []);

  // Check prefers-reduced-motion
  const prefersReducedMotion = typeof window !== 'undefined' && 
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const fetchOverview = async () => {
    try {
      const res = await apiFetch<any>('/dashboard/overview');
      setData(res);
      const now = new Date();
      const timeFormatted = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).toLowerCase();
      setLastUpdatedTime(`today at ${timeFormatted}`);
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

  // User first-name greeting extraction
  const userFirstName = useMemo(() => {
    if (!user?.name) return '';
    const trimmed = user.name.trim();
    const lower = trimmed.toLowerCase();
    const roleIdentifiers = ['system administrator', 'administrator', 'admin', 'kitchen manager', 'manager', 'store operator', 'operator', 'staff', 'user', 'chef'];
    if (roleIdentifiers.some(r => lower === r || lower.startsWith('admin') || lower.startsWith('staff'))) {
      return '';
    }
    return trimmed.split(/\s+/)[0];
  }, [user?.name]);

  // Compute time icon and briefing state tile styling dynamically according to current time
  const briefingStatus = useMemo(() => {
    const hour = currentDate.getHours();
    
    let timeGreeting = 'Good morning';
    let TimeIcon = Sunrise;
    let timeLabel = 'Morning shift (05:00 - 11:59)';

    if (hour >= 5 && hour < 12) {
      TimeIcon = Sunrise;
      timeLabel = 'Morning shift (05:00 - 11:59)';
      timeGreeting = userFirstName ? `Good morning, ${userFirstName}` : 'Good morning';
    } else if (hour >= 12 && hour < 17) {
      TimeIcon = Sun;
      timeLabel = 'Afternoon shift (12:00 - 16:59)';
      timeGreeting = userFirstName ? `Good afternoon, ${userFirstName}` : 'Good afternoon';
    } else if (hour >= 17 && hour < 22) {
      TimeIcon = Sunset;
      timeLabel = 'Evening shift (17:00 - 21:59)';
      timeGreeting = userFirstName ? `Good evening, ${userFirstName}` : 'Good evening';
    } else {
      TimeIcon = Moon;
      timeLabel = 'Late night shift (22:00 - 04:59)';
      timeGreeting = userFirstName ? `Working late, ${userFirstName}?` : 'Working late?';
    }

    const tb = data?.today_briefing;

    if (!tb) {
      return {
        TimeIcon,
        timeGreeting,
        timeLabel,
        tileClass: 'bg-emerald-500/10 border-emerald-500/25 shadow-[0_2px_8px_rgba(16,185,129,0.15)] text-[#15803D]',
        ariaLabel: `All clear (${timeLabel})`,
      };
    }

    const isExpired = tb.has_expired || (tb.expired_count && tb.expired_count > 0);
    const isWarning = tb.critical_count > 0 || tb.severity === 'warning' || tb.severity === 'critical';

    if (isExpired) {
      return {
        TimeIcon,
        timeGreeting,
        timeLabel,
        tileClass: 'bg-rose-500/12 border-rose-500/30 shadow-[0_2px_10px_rgba(239,68,68,0.2)] text-[#B91C1C]',
        ariaLabel: `Critical - expired batches detected (${timeLabel})`,
      };
    }

    if (isWarning) {
      return {
        TimeIcon,
        timeGreeting,
        timeLabel,
        tileClass: 'bg-amber-500/12 border-amber-500/30 shadow-[0_2px_10px_rgba(245,158,11,0.2)] text-[#B45309]',
        ariaLabel: `Action needed - batches expiring within warning window (${timeLabel})`,
      };
    }

    return {
      TimeIcon,
      timeGreeting,
      timeLabel,
      tileClass: 'bg-emerald-500/10 border-emerald-500/25 shadow-[0_2px_8px_rgba(16,185,129,0.15)] text-[#15803D]',
      ariaLabel: `All clear (${timeLabel})`,
    };
  }, [data?.today_briefing, currentDate]);

  if (loading || !data) {
    return (
      <div className="space-y-7">
        <PageHeader 
          title="Dashboard" 
          description="Operational inventory telemetry, FEFO dispatch queue, and stock safety"
        />
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-28 rounded-xl bg-white/60 border border-neutral-200/80 shadow-xs animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-80 rounded-xl bg-white/60 border border-neutral-200/80 shadow-xs animate-pulse" />
          <div className="h-80 rounded-xl bg-white/60 border border-neutral-200/80 shadow-xs animate-pulse" />
        </div>
      </div>
    );
  }

  const { kpis, alerts_feed, charts, today_briefing } = data;
  const expiryTimeline = charts?.expiry_timeline || [];
  const categoryColors = ['#0D9488', '#2563EB', '#D97706', '#E11D48', '#7C3AED', '#64748B'];

  return (
    <div className="space-y-7">
      {/* Compact B2B Page Header with Live Status Line */}
      <PageHeader
        title="Dashboard"
        description={`Main kitchen & central store • Last updated ${lastUpdatedTime}`}
        badge={
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-white/75 text-[#5F544D] border border-[#5F544D]/30 shadow-xs tabular-nums">
            480 diners
          </span>
        }
        primaryAction={
          <Button
            variant="primary"
            size="md"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => triggerQuickAction('receive_stock')}
          >
            Receive stock
          </Button>
        }
        secondaryActions={
          <Button
            variant="secondary"
            size="md"
            icon={<ArrowDownRight className="w-4 h-4" />}
            onClick={() => triggerQuickAction('fefo_issue')}
          >
            Issue stock
          </Button>
        }
      />

      {/* Today's Operational Briefing Card (Warm Tinted Glass) */}
      {today_briefing && (
        <div className="relative overflow-hidden p-5 rounded-2xl border border-[#C26432]/25 bg-[rgba(255,190,150,0.14)] backdrop-blur-[18px] saturate-[140%] shadow-[0_8px_24px_rgba(194,100,50,0.08)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* Fine line grid in right corner fading left */}
          <div 
            className="absolute right-0 top-0 bottom-0 w-80 pointer-events-none opacity-25 bg-[linear-gradient(to_right,rgba(194,100,50,0.2)_1px,transparent_1px),linear-gradient(to_bottom,rgba(194,100,50,0.2)_1px,transparent_1px)] [background-size:16px_16px] [mask-image:linear-gradient(to_left,black_20%,transparent_90%)]" 
          />
          {/* Subtle pot & steam watermark from master logo at 5% opacity partly cropped */}
          <svg
            aria-hidden="true"
            className="absolute -right-6 -bottom-10 w-44 h-44 pointer-events-none opacity-[0.05] text-[#7c4d2e]"
            viewBox="0 0 110 110"
            fill="currentColor"
          >
            <path d="M30 60H80V72Q80 84 68 84H42Q30 84 30 72Z" />
            <rect x="27" y="54" width="56" height="8" rx="4" />
            <rect x="19" y="62" width="9" height="5" rx="2.5" />
            <rect x="82" y="62" width="9" height="5" rx="2.5" />
            <path d="M43 46Q39 40 43 34Q47 28 43 22M55 46Q51 40 55 34Q59 28 55 22M67 46Q63 40 67 34Q71 28 67 22"
              fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
          </svg>

          <div className="flex items-start sm:items-center gap-3.5 min-w-0 relative z-10">
            {/* 40px frosted tile with 12px radius, tinted by state with Lucide time icon (20px, stroke width 1.75) */}
            <div 
              className={`w-10 h-10 rounded-xl ${briefingStatus.tileClass} flex items-center justify-center flex-shrink-0 mt-0.5 sm:mt-0 backdrop-blur-[8px] border transition-all duration-300`}
              role="img"
              aria-label={briefingStatus.ariaLabel}
              title={briefingStatus.timeLabel}
            >
              <briefingStatus.TimeIcon className="w-5 h-5 stroke-[1.75] transition-transform duration-300" />
            </div>
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-display text-[15px] font-semibold text-[#1F1A17] tracking-tight">
                  {briefingStatus.timeGreeting}
                </span>
                {today_briefing.critical_count > 0 && (
                  <Badge status="critical">
                    <span className="tabular-nums">{today_briefing.critical_count}</span> batches critical
                  </Badge>
                )}
              </div>
              <p className="text-xs text-[#5F544D] leading-relaxed font-normal">
                {today_briefing.sentence}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0 self-end sm:self-auto relative z-10">
            <Button
              variant="secondary"
              size="sm"
              icon={<ArrowDownRight className="w-3.5 h-3.5" />}
              onClick={() => triggerQuickAction('fefo_issue')}
            >
              {today_briefing.action_label || 'Issue 54 kg Paneer'}
            </Button>
          </div>
        </div>
      )}

      {/* 6-Stat KPI Strip (Frosted Glass with corner glows and sparklines) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <StatCard
          label="Active catalog"
          value={kpis.total_items}
          secondaryText="Tracked store items"
          ghostIcon={<Package className="w-14 h-14" strokeWidth={1.5} />}
        />
        <StatCard
          label="Stock valuation"
          value={formatINR(kpis.stock_value_inr)}
          secondaryText="Usable batch stock"
          ghostIcon={<IndianRupee className="w-14 h-14" strokeWidth={1.5} />}
        />
        <StatCard
          label="Low stock items"
          value={kpis.low_stock_items}
          unit="items"
          statusDot={kpis.low_stock_items > 0 ? 'warning' : 'healthy'}
          secondaryText="Below safety buffer"
          ghostIcon={<AlertTriangle className="w-14 h-14" strokeWidth={1.5} />}
        />
        <StatCard
          label="Expiring in 7 days"
          value={kpis.expiring_in_7_days}
          unit="batches"
          statusDot={kpis.expiring_in_7_days > 0 ? 'critical' : 'healthy'}
          secondaryText="FEFO priority queue"
          ghostIcon={<Clock className="w-14 h-14" strokeWidth={1.5} />}
        />
        <StatCard
          label="Monthly wastage"
          value={formatINR(kpis.wastage_cost_month_inr)}
          delta={{ value: '12%', trend: 'down', invertColor: true }}
          secondaryText="30-day logged wastage"
          ghostIcon={<Trash2 className="w-14 h-14" strokeWidth={1.5} />}
        />
        <StatCard
          label="Forecast accuracy"
          value={`${kpis.forecast_accuracy_pct}%`}
          delta={{ value: kpis.forecast_delta_pct || '+1.8%', trend: 'up' }}
          secondaryText="7-day forecast vs actual"
          ghostIcon={<TrendingUp className="w-14 h-14" strokeWidth={1.5} />}
        />
      </div>

      {/* 14-Day Expiry Heatmap & Interactive Timeline */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-2.5">
              <CalendarDays className="w-4 h-4 text-[#6E625A]" />
              <div>
                <CardTitle>14-day batch expiry timeline</CardTitle>
                <CardDescription className="text-xs mt-0.5 text-[#6E625A]">
                  Projected batch expiry dates and values at risk. Click any day to filter the pick queue below.
                </CardDescription>
              </div>
            </div>
            {selectedExpiryDay && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedExpiryDay(null)}
                className="text-xs text-[#5F544D] hover:text-[#1F1A17]"
              >
                Clear filter
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="pt-1">
          <div className="grid grid-cols-7 sm:grid-cols-14 gap-2">
            {expiryTimeline.map((item: any, idx: number) => {
              const count = item.batches_count || 0;
              const isSelected = selectedExpiryDay === item.iso_date;

              let tileClass = 'bg-white/10 text-[#6E625A] border border-[rgba(194,100,50,0.14)] hover:bg-white/30 backdrop-blur-[6px]';
              if (count > 0 && count <= 2) {
                tileClass = 'bg-white/70 text-[#1F1A17] border border-amber-400/40 shadow-[0_2px_10px_rgba(180,83,9,0.12)] hover:bg-white/85 backdrop-blur-[14px]';
              } else if (count > 2 && count <= 5) {
                tileClass = 'bg-white/75 text-[#1F1A17] border border-amber-500/50 shadow-[0_4px_14px_rgba(180,83,9,0.18)] hover:bg-white/90 backdrop-blur-[14px]';
              } else if (count > 5) {
                tileClass = 'bg-white/80 text-[#1F1A17] border border-rose-500/50 shadow-[0_6px_18px_rgba(185,28,28,0.20)] hover:bg-white/95 backdrop-blur-[14px]';
              }

              return (
                <button
                  key={idx}
                  onClick={() => setSelectedExpiryDay(isSelected ? null : item.iso_date)}
                  className={`p-2 rounded-xl border text-center transition-all cursor-pointer flex flex-col justify-between items-center min-h-[72px] ${tileClass} ${
                    isSelected ? 'ring-2 ring-[#5C3A28] border-[#5C3A28] shadow-[0_0_14px_rgba(92,58,40,0.28)]' : ''
                  }`}
                  title={`${item.date}: ${count} batches expiring, ₹${Math.round(item.risk_value || 0).toLocaleString('en-IN')} risk`}
                >
                  <span className="text-[11px] text-[#6E625A] uppercase tracking-wider font-medium">
                    {item.day_name || item.date?.slice(0, 3)}
                  </span>
                  <span className="text-sm font-semibold tabular-nums text-[#1F1A17] my-0.5">
                    {item.day_number || item.date?.slice(-2)}
                  </span>
                  {count > 0 ? (
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-white/90 border border-[rgba(194,100,50,0.20)] tabular-nums shadow-xs text-[#1F1A17] whitespace-nowrap">
                      {count} {count === 1 ? 'batch' : 'batches'}
                    </span>
                  ) : (
                    <span className="text-xs text-[#6E625A] font-normal select-none">–</span>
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
              <CardTitle>Daily consumption trend</CardTitle>
              <CardDescription className="text-xs mt-0.5 text-[#6E625A]">Daily inventory cost (INR) consumed across dining sessions</CardDescription>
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
                  View ledger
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
                      <stop offset="0%" stopColor="rgba(168,122,94,0.22)" />
                      <stop offset="100%" stopColor="rgba(168,122,94,0.0)" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(194,100,50,0.15)" strokeOpacity={0.06} />
                  <XAxis 
                    dataKey="date" 
                    tick={{ fontSize: 11, fill: '#5F544D' }} 
                    axisLine={{ stroke: 'rgba(194,100,50,0.25)' }}
                    tickLine={false}
                  />
                  <YAxis 
                    tick={{ fontSize: 11, fill: '#5F544D' }} 
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(val) => `₹${Math.round(val / 1000)}k`}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'rgba(255, 255, 255, 0.85)', 
                      backdropFilter: 'blur(16px)',
                      WebkitBackdropFilter: 'blur(16px)',
                      borderRadius: '12px', 
                      border: '1px solid #85553C', 
                      color: '#1F1A17', 
                      fontSize: '12px',
                      padding: '8px 12px',
                      boxShadow: '0 8px 24px rgba(92, 58, 40, 0.12), 0 1px 2px rgba(59, 34, 22, 0.05)',
                    }}
                    formatter={(val: any) => [`₹${Number(val).toLocaleString('en-IN')}`, 'Consumption']}
                  />
                  <Area 
                    isAnimationActive={!prefersReducedMotion}
                    animationDuration={400}
                    type="monotone" 
                    dataKey="cost" 
                    stroke="#5C3A28" 
                    strokeWidth={2} 
                    strokeLinecap="round"
                    fillOpacity={1} 
                    fill="url(#consumptionFill)"
                    dot={(props: any) =>
                      props.index === filteredConsumption.length - 1 ? (
                        <g key="caramel-dot">
                          <circle cx={props.cx} cy={props.cy} r={7} fill="rgba(201,163,140,0.40)" />
                          <circle cx={props.cx} cy={props.cy} r={3.5} fill="#5C3A28" stroke="#FFFFFF" strokeWidth={1.5} />
                        </g>
                      ) : <g key={`dot-${props.index}`} />
                    }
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
              <CardTitle>Stock by category</CardTitle>
              <CardDescription className="text-xs mt-0.5 text-[#6E625A]">Valuation spread across storage categories</CardDescription>
            </div>
            <Link to="/app/inventory">
              <Button variant="ghost" size="sm" icon={<ArrowUpRight className="w-3.5 h-3.5" />}>
                View catalog
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-4 pt-2 flex-1 flex flex-col justify-around">
            {categoryBreakdown.map((cat: any, idx: number) => (
              <div key={cat.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="capitalize font-medium text-[#1F1A17]">
                    {cat.name}
                  </span>
                  <div className="flex items-center gap-2.5">
                    <span className="font-semibold text-[#1F1A17] tabular-nums">
                      {formatINR(cat.value)}
                    </span>
                    <span className="text-[#6E625A] text-xs tabular-nums w-8 text-right font-normal">
                      {cat.percentage}%
                    </span>
                  </div>
                </div>
                {/* Clean proportion track with balanced category color */}
                <div className="h-1.5 w-full bg-[rgba(194,100,50,0.12)] rounded-full overflow-hidden">
                  <div 
                    className="h-full rounded-full transition-all duration-300"
                    style={{ 
                      width: `${Math.min(cat.percentage, 100)}%`,
                      backgroundColor: categoryColors[idx % categoryColors.length]
                    }}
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
                  {selectedExpiryDay ? `FEFO queue: expiring ${selectedExpiryDay}` : "Today's FEFO pick queue"}
                </CardTitle>
                <CardDescription className="text-xs mt-0.5 text-[#6E625A]">
                  {selectedExpiryDay 
                    ? `Showing ${displayedFefoPicks.length} batch(es) due on selected calendar date`
                    : "First-expired, first-out sequence prioritized for dining preparation"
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
                    Show all
                  </Button>
                )}
                <Link to="/app/fefo">
                  <Button variant="ghost" size="sm" icon={<ArrowUpRight className="w-3.5 h-3.5" />}>
                    Open engine
                  </Button>
                </Link>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {displayedFefoPicks.length === 0 ? (
              <div className="py-12 text-center text-xs text-[#6E625A] font-medium">
                No batches expiring on the selected day.
              </div>
            ) : (
              <div className="divide-y divide-[rgba(194,100,50,0.10)]">
                {displayedFefoPicks.map((pick: any, idx: number) => {
                  const isUrgent = pick.days_left <= 3;
                  return (
                    <div key={idx} className="p-4 flex items-center justify-between hover:bg-white/50 transition-colors">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <IngredientIcon name={pick.item_name} category={pick.category} size="md" />
                        <div className="min-w-0 space-y-0.5">
                          <div className="text-xs font-semibold text-[#1F1A17] truncate">
                            {pick.item_name}
                          </div>
                          <div className="text-xs text-[#5F544D] flex items-center gap-2">
                            <span className="font-mono px-1.5 py-0.2 rounded bg-white/75 text-[#5F544D] border border-[rgba(194,100,50,0.15)] tabular-nums">
                              #{pick.batch_number}
                            </span>
                            <span>•</span>
                            <span>{pick.location}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 text-right flex-shrink-0">
                        <div>
                          <div className="text-xs font-semibold text-[#1F1A17] tabular-nums">
                            {pick.quantity} {pick.unit}
                          </div>
                          <div className="text-xs text-[#6E625A] font-normal">
                            Available
                          </div>
                        </div>
                        <Badge status={isUrgent ? 'critical' : 'warning'}>
                          <span className="tabular-nums">{pick.days_left}d</span> left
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
              <CardTitle>System alerts</CardTitle>
              <CardDescription className="text-xs mt-0.5 text-[#6E625A]">Active triggers and operational warnings</CardDescription>
            </div>
            <Link to="/app/settings">
              <Button variant="ghost" size="sm" icon={<ArrowUpRight className="w-3.5 h-3.5" />}>
                Configure
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-[rgba(194,100,50,0.10)] max-h-80 overflow-y-auto">
              {alerts_feed?.slice(0, 5).map((a: any) => (
                <div key={a.id} className="p-4 space-y-1 hover:bg-white/50 transition-colors">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#1F1A17] flex items-center gap-2 truncate">
                      <StatusDot status={a.severity === 'critical' ? 'critical' : 'warning'} />
                      <span className="truncate">{a.title}</span>
                    </span>
                    <span className="text-xs text-[#6E625A] tabular-nums flex-shrink-0 ml-2">
                      {a.time_ago}
                    </span>
                  </div>
                  <p className="text-xs text-[#5F544D] leading-relaxed line-clamp-2 pl-4">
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
