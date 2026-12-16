import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { 
  Utensils, Download, ArrowDownRight 
} from 'lucide-react';
import { apiFetch, API_BASE_URL } from '../api/client';
import { 
  PageHeader, Card, StatCard, Button, SegmentedControl, 
  Select, Table, TableHeader, TableBody, TableRow, TableHead, 
  TableCell, EmptyState, TableSkeleton, IngredientIcon 
} from '../components/ui';

const formatReadableDate = (dateStr: string): string => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};

export const ConsumptionPage: React.FC = () => {
  const { triggerQuickAction } = useOutletContext<{ triggerQuickAction: (action: string) => void }>();
  const [logs, setLogs] = useState<any[]>([]);
  const [summary, setSummary] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedMeal, setSelectedMeal] = useState('all');
  const [daysFilter, setDaysFilter] = useState(30);

  const fetchConsumption = async () => {
    try {
      let url = `/consumption?days=${daysFilter}`;
      if (selectedMeal !== 'all') url += `&meal_type=${selectedMeal}`;
      const res = await apiFetch<any[]>(url);
      setLogs(res);

      const sumRes = await apiFetch<any>('/consumption/summary');
      setSummary(sumRes);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConsumption();
    const handleRefresh = () => fetchConsumption();
    window.addEventListener('kitcheniq-refresh', handleRefresh);
    return () => window.removeEventListener('kitcheniq-refresh', handleRefresh);
  }, [selectedMeal, daysFilter]);

  const handleExportCsv = () => {
    window.open(`${API_BASE_URL}/reports/consumption/csv?days=${daysFilter}`, '_blank');
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Meal Consumption Ledger"
        description="Audit ledger of ingredient inventory consumed across Breakfast, Lunch, Snacks, and Dinner"
        primaryAction={
          <Button
            variant="primary"
            size="md"
            icon={<ArrowDownRight className="w-4 h-4" />}
            onClick={() => triggerQuickAction('fefo_issue')}
          >
            Issue Stock (FEFO)
          </Button>
        }
        secondaryActions={
          <Button
            variant="secondary"
            size="md"
            icon={<Download className="w-3.5 h-3.5" />}
            onClick={handleExportCsv}
          >
            Export CSV
          </Button>
        }
      />

      {/* Summary KPI Cards by Meal Type */}
      {summary && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {summary.meals?.map((m: any, idx: number) => (
            <StatCard
              key={idx}
              label={`${m.meal_type.toUpperCase()} COST`}
              value={`₹${Math.round(m.cost || 0).toLocaleString('en-IN')}`}
              secondaryText={`${m.count} logs • Avg ${m.avg_diners} diners`}
            />
          ))}
        </div>
      )}

      {/* Toolbar */}
      <Card className="p-3.5">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <SegmentedControl
            options={[
              { value: 'all', label: 'All Meals' },
              { value: 'breakfast', label: 'Breakfast' },
              { value: 'lunch', label: 'Lunch' },
              { value: 'snacks', label: 'Snacks' },
              { value: 'dinner', label: 'Dinner' },
            ]}
            value={selectedMeal}
            onChange={(v) => setSelectedMeal(v)}
          />

          <div className="flex items-center gap-2.5">
            <span className="text-xs text-[#5B6472]">Period:</span>
            <Select
              containerClassName="w-36"
              value={String(daysFilter)}
              onChange={(e) => setDaysFilter(Number(e.target.value))}
            >
              <option value="7">Last 7 Days</option>
              <option value="30">Last 30 Days</option>
              <option value="90">Last 90 Days</option>
            </Select>
          </div>
        </div>
      </Card>

      {/* Consumption Table */}
      <Card className="overflow-hidden">
        {loading ? (
          <TableSkeleton rows={8} columns={8} />
        ) : logs.length === 0 ? (
          <EmptyState
            icon={<Utensils className="w-6 h-6" />}
            title="No consumption records found"
            description="No meal consumption transactions logged for the selected filter."
            action={{
              label: 'Reset Filters',
              onClick: () => {
                setSelectedMeal('all');
                setDaysFilter(30);
              },
            }}
          />
        ) : (
          <Table>
            <TableHeader className="sticky top-0 z-10">
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Meal Session</TableHead>
                <TableHead>Item Name</TableHead>
                <TableHead>Batch #</TableHead>
                <TableHead align="right">Consumed Qty</TableHead>
                <TableHead align="right">Diners</TableHead>
                <TableHead align="right">Cost (INR)</TableHead>
                <TableHead>Logged By</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map((log) => {
                const dateVal = log.transaction_date || log.date || log.created_at;
                return (
                  <TableRow key={log.id}>
                    <TableCell className="text-neutral-600 tabular-nums font-normal text-xs">
                      {formatReadableDate(dateVal)}
                    </TableCell>
                    <TableCell>
                      <span className="capitalize font-medium text-neutral-900 text-xs px-2 py-0.5 rounded bg-neutral-100 border border-neutral-200/60">
                        {log.meal_type || 'Lunch'}
                      </span>
                    </TableCell>
                    <TableCell className="font-semibold text-neutral-900 text-sm">
                      <div className="flex items-center gap-2.5">
                        <IngredientIcon name={log.item_name} category={log.category} size="sm" />
                        <span>{log.item_name}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      {log.batch_number ? (
                        <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-neutral-100 text-neutral-600 border border-neutral-200/60">
                          #{log.batch_number}
                        </span>
                      ) : (
                        <span className="text-neutral-400 text-xs font-mono">
                          Auto-FEFO
                        </span>
                      )}
                    </TableCell>
                    <TableCell numeric>
                      <span className="font-semibold text-neutral-900 tabular-nums">
                        {log.quantity} {log.unit}
                      </span>
                    </TableCell>
                    <TableCell numeric className="text-neutral-600 tabular-nums">
                      {log.diners_count || 480}
                    </TableCell>
                    <TableCell numeric className="font-semibold text-neutral-900 tabular-nums">
                      ₹{Math.round(log.total_cost || 0).toLocaleString('en-IN')}
                    </TableCell>
                    <TableCell className="text-neutral-500 text-xs">
                      {log.created_by || log.logged_by || 'Kitchen Staff'}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
};
