import React, { useState, useEffect } from 'react';
import { useOutletContext, useNavigate } from 'react-router-dom';
import { 
  Clock, AlertTriangle, ArrowDownRight, Calendar, 
  MapPin, RefreshCw, HeartHandshake, CheckCircle2, ChevronRight
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { 
  PageHeader, Card, CardHeader, CardTitle, CardDescription, 
  CardContent, Button, Badge, StatusDot, EmptyState 
} from '../components/ui';

export const ExpiryPage: React.FC = () => {
  const { triggerQuickAction } = useOutletContext<{ triggerQuickAction: (action: string) => void }>();
  const navigate = useNavigate();

  const [boardData, setBoardData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const fetchBoard = async () => {
    try {
      const res = await apiFetch<any>('/batches/expiring-board');
      setBoardData(res);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBoard();
    const handleRefresh = () => fetchBoard();
    window.addEventListener('kitcheniq-refresh', handleRefresh);
    return () => window.removeEventListener('kitcheniq-refresh', handleRefresh);
  }, []);

  const handleAction = (batch: any, actionType: string) => {
    if (actionType === 'issue_fefo') {
      triggerQuickAction('fefo_issue');
    } else if (actionType === 'add_to_menu') {
      navigate('/app/menu');
    } else if (actionType === 'donate') {
      setActionNotice(`Batch #${batch.batch_number} (${batch.quantity} ${batch.unit} of ${batch.item_name}) logged for community kitchen donation under SDG 2 protocol.`);
      setTimeout(() => setActionNotice(null), 6000);
    }
  };

  if (loading || !boardData) {
    return (
      <div className="py-24 text-center text-xs text-neutral-400 font-medium">
        Loading batch expiry surveillance board...
      </div>
    );
  }

  const columns = [
    {
      id: 'within_3_days',
      title: 'Critical Expiry',
      subtitle: '≤ 3 days remaining',
      status: 'critical' as const,
      badgeLabel: 'Critical',
      batches: boardData.within_3_days || []
    },
    {
      id: 'within_7_days',
      title: 'Near Expiry',
      subtitle: '4 to 7 days remaining',
      status: 'warning' as const,
      badgeLabel: 'Warning',
      batches: boardData.within_7_days || []
    },
    {
      id: 'within_14_days',
      title: 'Upcoming Expiry',
      subtitle: '8 to 14 days remaining',
      status: 'neutral' as const,
      badgeLabel: 'Monitoring',
      batches: boardData.within_14_days || []
    }
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Expiry Risk Kanban"
        description="Surveillance board tracking stock batches approaching spoilage thresholds to prioritize consumption or rescue"
        primaryAction={
          <Button
            variant="primary"
            size="sm"
            icon={<ArrowDownRight className="w-3.5 h-3.5" />}
            onClick={() => triggerQuickAction('fefo_issue')}
          >
            Issue Stock (FEFO)
          </Button>
        }
        secondaryActions={
          <Button
            variant="secondary"
            size="sm"
            icon={<RefreshCw className="w-3.5 h-3.5" />}
            onClick={fetchBoard}
          >
            Refresh
          </Button>
        }
      />

      {actionNotice && (
        <div className="p-3.5 rounded-xl bg-emerald-50/80 border border-emerald-200/80 text-xs text-emerald-800 flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span className="font-medium">{actionNotice}</span>
        </div>
      )}

      {/* Kanban Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        {columns.map((col) => (
          <div 
            key={col.id} 
            className="rounded-xl border border-neutral-200/80 bg-neutral-50/60 flex flex-col overflow-hidden shadow-xs"
          >
            {/* Column Header */}
            <div className="px-4 py-3.5 border-b border-neutral-200/80 flex items-center justify-between bg-white">
              <div className="flex items-center gap-2.5">
                <StatusDot status={col.status} />
                <div>
                  <h3 className="text-sm font-semibold text-neutral-900 leading-tight">
                    {col.title}
                  </h3>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    {col.subtitle}
                  </p>
                </div>
              </div>
              <span className="text-xs font-semibold text-neutral-700 tabular-nums px-2 py-0.5 rounded-md bg-neutral-100 border border-neutral-200/80">
                {col.batches.length}
              </span>
            </div>

            {/* Column Cards Container */}
            <div className="p-3 space-y-3 min-h-[380px]">
              {col.batches.length === 0 ? (
                <div className="py-16 text-center text-xs text-neutral-400 font-medium">
                  No batches in this expiry window
                </div>
              ) : (
                col.batches.map((b: any) => (
                  <div
                    key={b.batch_id}
                    className="p-3.5 rounded-xl bg-white border border-neutral-200/80 shadow-xs space-y-2.5 hover:border-neutral-300 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold text-neutral-900 text-sm leading-snug">
                          {b.item_name}
                        </div>
                        <div className="flex items-center gap-1.5 mt-1">
                          <span className="font-mono text-xs px-1.5 py-0.2 rounded bg-neutral-100 text-neutral-600 border border-neutral-200/60">
                            #{b.batch_number}
                          </span>
                        </div>
                      </div>
                      <Badge status={col.status}>
                        {b.days_until_expiry}d left
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs pt-1.5 border-t border-neutral-100">
                      <div>
                        <span className="text-neutral-500">Remaining: </span>
                        <span className="font-semibold text-neutral-900 tabular-nums">
                          {b.quantity} {b.unit}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-neutral-500">Loss Risk: </span>
                        <span className="font-semibold text-rose-600 tabular-nums">
                          ₹{Math.round(b.cost_loss_risk || 0).toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs text-neutral-500 pt-0.5">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-neutral-400" />
                        <span>{b.storage_location || 'General Store'}</span>
                      </span>
                      <span>Expires: {b.expiry_date}</span>
                    </div>

                    {/* One-click Action Triggers */}
                    <div className="pt-2 border-t border-neutral-100 flex items-center justify-end gap-1.5">
                      {col.id === 'within_3_days' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleAction(b, 'donate')}
                          className="h-7 px-2.5 text-xs text-neutral-600 hover:text-neutral-900"
                        >
                          Donate
                        </Button>
                      )}
                      {col.id === 'within_7_days' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleAction(b, 'add_to_menu')}
                          className="h-7 px-2.5 text-xs text-accent-600 hover:text-accent-700"
                        >
                          Add to Menu
                        </Button>
                      )}
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleAction(b, 'issue_fefo')}
                        className="h-7 px-2.5 text-xs"
                      >
                        Issue Now
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
