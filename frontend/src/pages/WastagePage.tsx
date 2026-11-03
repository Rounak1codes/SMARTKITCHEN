import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { 
  Trash2, Download, AlertTriangle 
} from 'lucide-react';
import { 
  ResponsiveContainer, BarChart, Bar, 
  Tooltip, XAxis, YAxis, CartesianGrid 
} from 'recharts';
import { apiFetch } from '../api/client';
import { 
  PageHeader, Card, CardHeader, CardTitle, CardDescription, 
  CardContent, StatCard, Button, Select, Table, TableHeader, 
  TableBody, TableRow, TableHead, TableCell, EmptyState, TableSkeleton, IngredientIcon 
} from '../components/ui';

const formatReadableDate = (dateStr: string): string => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};

export const WastagePage: React.FC = () => {
  const { triggerQuickAction } = useOutletContext<{ triggerQuickAction: (action: string) => void }>();
  const [logs, setLogs] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [reasonFilter, setReasonFilter] = useState('all');

  const fetchWastage = async () => {
    try {
      let url = '/wastage?days=90';
      if (reasonFilter !== 'all') url += `&reason=${reasonFilter}`;
      const logRes = await apiFetch<any[]>(url);
      setLogs(logRes);

      const analRes = await apiFetch<any>('/wastage/analytics?days=90');
      setAnalytics(analRes);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWastage();
    const handleRefresh = () => fetchWastage();
    window.addEventListener('kitcheniq-refresh', handleRefresh);
    return () => window.removeEventListener('kitcheniq-refresh', handleRefresh);
  }, [reasonFilter]);

  const handleExportCsv = () => {
    window.open('http://127.0.0.1:8000/api/v1/reports/wastage/csv?days=90', '_blank');
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Wastage & Food Loss Analytics"
        description="Root cause breakdown, spoilage reduction metrics, and food waste audit tracking"
        primaryAction={
          <Button
            variant="destructive"
            size="md"
            icon={<Trash2 className="w-4 h-4" />}
            onClick={() => triggerQuickAction('log_wastage')}
          >
            Record Waste
          </Button>
        }
        secondaryActions={
          <Button
            variant="secondary"
            size="md"
            icon={<Download className="w-3.5 h-3.5" />}
            onClick={handleExportCsv}
          >
            Export Audit CSV
          </Button>
        }
      />

      {/* 3 Clean Summary Stats */}
      {analytics && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            label="Total Wasted Weight (90D)"
            value={`${analytics.total_wastage_quantity_kg}`}
            unit="kg"
            secondaryText="Prep trimmings, spoilage, floor losses"
          />
          <StatCard
            label="Procurement Loss (90D)"
            value={`₹${Math.round(analytics.total_cost_lost_inr || 0).toLocaleString('en-IN')}`}
            statusDot={analytics.total_cost_lost_inr > 0 ? 'critical' : 'healthy'}
            secondaryText="Direct purchase value written off"
          />
          <StatCard
            label="Primary Loss Driver"
            value={analytics.by_reason?.[0]?.reason || 'Spoilage'}
            delta={{
              value: `${analytics.by_reason?.[0]?.percentage || 0}%`,
              trend: 'neutral',
            }}
            secondaryText="Top categorized root cause"
          />
        </div>
      )}

      {/* Analytics Charts: Root Causes (Horizontal Bars) & Weekly Trend */}
      {analytics && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Root Causes (Ranked Horizontal Bar List) */}
          <Card className="flex flex-col justify-between">
            <CardHeader>
              <div>
                <CardTitle>Wastage Cost by Root Cause</CardTitle>
                <CardDescription>Ranked distribution of financial loss across waste categories</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 pt-2 flex-1 flex flex-col justify-around">
              {analytics.by_reason?.map((r: any) => (
                <div key={r.reason} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="capitalize font-medium text-[#374151]">
                      {r.reason}
                    </span>
                    <div className="flex items-center gap-2.5">
                      <span className="font-semibold text-[#111827] tabular-nums">
                        ₹{Math.round(r.amount || 0).toLocaleString('en-IN')}
                      </span>
                      <span className="text-neutral-500 text-xs tabular-nums w-8 text-right">
                        {r.percentage}%
                      </span>
                    </div>
                  </div>
                  <div className="h-1.5 w-full bg-[#F3F4F6] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-rose-600 rounded-full transition-all duration-300"
                      style={{ width: `${Math.min(r.percentage, 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Weekly Waste Trend (Single-color Bar Chart in Accent Color) */}
          <Card className="flex flex-col justify-between">
            <CardHeader>
              <div>
                <CardTitle>Weekly Loss Trend</CardTitle>
                <CardDescription>Weekly procurement loss (INR) over the past 8 weeks</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="pt-2 flex-1 flex flex-col justify-end">
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={analytics.weekly_trend} margin={{ top: 12, right: 12, left: -14, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EEF0F3" />
                    <XAxis dataKey="week_label" tick={{ fontSize: 11, fill: '#8A92A0' }} axisLine={{ stroke: '#E8E8E4' }} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#8A92A0' }} axisLine={false} tickLine={false} tickFormatter={(val) => `₹${Math.round(val / 1000)}k`} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderRadius: '8px',
                        border: '1px solid #E8E8E4',
                        color: '#111827',
                        fontSize: '12px',
                        padding: '8px 12px',
                        boxShadow: '0 4px 12px -2px rgba(16, 24, 40, 0.08)',
                      }}
                      formatter={(val: any) => [`₹${Number(val).toLocaleString('en-IN')}`, 'Weekly Loss']}
                    />
                    <Bar isAnimationActive={false} dataKey="cost" fill="#2F5BEA" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Top Spoilage Items: Ranked Table with Inline Proportional Bars */}
      {analytics?.top_items?.length > 0 && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Top Spoilage Items</CardTitle>
              <CardDescription>Ranked high-loss ingredients with proportional quantity impact</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12 text-center">Rank</TableHead>
                  <TableHead>Item Name</TableHead>
                  <TableHead>Volume Loss Share</TableHead>
                  <TableHead align="right">Wasted Quantity</TableHead>
                  <TableHead align="right">Loss Value (INR)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {analytics.top_items.map((it: any, i: number) => {
                  const maxQty = analytics.top_items[0]?.quantity || 1;
                  const barPct = Math.round((it.quantity / maxQty) * 100);

                  return (
                    <TableRow key={i}>
                      <TableCell className="text-center font-semibold text-[#5B6472] tabular-nums">
                        {i + 1}
                      </TableCell>
                      <TableCell className="font-semibold text-neutral-900 text-sm">
                        <div className="flex items-center gap-2.5">
                          <IngredientIcon name={it.item_name} category={it.category} size="sm" />
                          <span>{it.item_name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="w-1/3">
                        <div className="flex items-center gap-3">
                          <div className="h-1.5 flex-1 bg-[#F3F4F6] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-rose-600 rounded-full"
                              style={{ width: `${barPct}%` }}
                            />
                          </div>
                          <span className="text-xs text-neutral-500 tabular-nums w-8">
                            {barPct}%
                          </span>
                        </div>
                      </TableCell>
                      <TableCell numeric className="font-medium text-[#111827]">
                        {it.quantity} {it.unit}
                      </TableCell>
                      <TableCell numeric className="font-semibold text-rose-700">
                        ₹{Math.round(it.cost || 0).toLocaleString('en-IN')}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Wastage Audit Log Table */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Wastage Audit Log</CardTitle>
            <CardDescription>Individual incident records and inspection timestamps</CardDescription>
          </div>
          <Select
            containerClassName="w-48"
            value={reasonFilter}
            onChange={(e) => setReasonFilter(e.target.value)}
          >
            <option value="all">All Waste Reasons</option>
            <option value="expired">Expired in Storage</option>
            <option value="spoilage">Quality Spoilage</option>
            <option value="overproduction">Over-preparation</option>
            <option value="handling_loss">Handling / Transit Damage</option>
          </Select>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <TableSkeleton rows={6} columns={6} />
          ) : logs.length === 0 ? (
            <EmptyState
              icon={<Trash2 className="w-6 h-6" />}
              title="No waste records logged"
              description="No incident records matching the selected reason filter."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Item</TableHead>
                  <TableHead>Root Cause</TableHead>
                  <TableHead align="right">Quantity</TableHead>
                  <TableHead align="right">Loss Value</TableHead>
                  <TableHead>Auditor Notes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="text-[#374151] tabular-nums font-normal">
                      {formatReadableDate(log.date)}
                    </TableCell>
                    <TableCell className="font-semibold text-neutral-900 text-sm">
                      <div className="flex items-center gap-2.5">
                        <IngredientIcon name={log.item_name} category={log.category} size="sm" />
                        <span>{log.item_name}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="capitalize text-xs font-medium text-[#4B5563]">
                        {log.reason?.replace('_', ' ')}
                      </span>
                    </TableCell>
                    <TableCell numeric className="font-medium text-[#111827]">
                      {log.quantity} {log.unit}
                    </TableCell>
                    <TableCell numeric className="font-semibold text-rose-700">
                      ₹{Math.round(log.cost_loss || 0).toLocaleString('en-IN')}
                    </TableCell>
                    <TableCell className="text-[#5B6472] text-xs truncate max-w-xs">
                      {log.notes || 'Routine floor audit'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
