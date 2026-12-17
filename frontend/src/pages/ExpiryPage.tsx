import React, { useState, useEffect } from 'react';
import { useOutletContext, useNavigate } from 'react-router-dom';
import { 
  ArrowDownRight, MapPin, RefreshCw, CheckCircle2
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { 
  PageHeader, Button, Badge, StatusDot 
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
    window.addEventListener('forkcast:refresh', handleRefresh);
    return () => window.removeEventListener('forkcast:refresh', handleRefresh);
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
      <div className="py-24 text-center text-xs text-cream-500 font-medium">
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
      // Header wash and count chip in the column's urgency colour.
      head: 'bg-gradient-to-b from-[#FFE6DE] to-[#FFF4EF] border-[#FBC3B2]',
      chip: 'bg-[#C13D20] text-white',
      batches: boardData.within_3_days || []
    },
    {
      id: 'within_7_days',
      title: 'Near Expiry',
      subtitle: '4 to 7 days remaining',
      status: 'warning' as const,
      badgeLabel: 'Warning',
      head: 'bg-gradient-to-b from-[#FBEDC8] to-[#FDF6E4] border-[#F0D58F]',
      chip: 'bg-[#7E530C] text-white',
      batches: boardData.within_7_days || []
    },
    {
      id: 'within_14_days',
      title: 'Upcoming Expiry',
      subtitle: '8 to 14 days remaining',
      status: 'neutral' as const,
      badgeLabel: 'Monitoring',
      head: 'bg-gradient-to-b from-[#F1E4D6] to-[#FBF5EC] border-[#DCC3A9]',
      chip: 'bg-[#5C3B26] text-[#FBF5EA]',
      batches: boardData.within_14_days || []
    }
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Expiry board"
        description="Batches grouped by how soon they expire, so the oldest get used or rescued first."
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
            className="rounded-2xl border border-[#EADFCD] bg-[#F8F1E6]/70 flex flex-col overflow-hidden shadow-[var(--shadow-card)]"
          >
            {/* Column Header */}
            <div className={`px-4 py-3.5 border-b flex items-center justify-between ${col.head}`}>
              <div className="flex items-center gap-2.5">
                <StatusDot status={col.status} />
                <div>
                  <h3 className="font-display text-[16px] font-bold tracking-[-0.02em] text-[#22160F] leading-tight">
                    {col.title}
                  </h3>
                  <p className="text-xs text-[#5E5040] mt-0.5">
                    {col.subtitle}
                  </p>
                </div>
              </div>
              <span className={`text-xs font-bold tabular-nums min-w-[28px] text-center px-2 py-1 rounded-full ${col.chip}`}>
                {col.batches.length}
              </span>
            </div>

            {/* Column Cards Container */}
            <div className="p-3 space-y-3 min-h-[380px]">
              {col.batches.length === 0 ? (
                <div className="py-16 text-center text-xs text-cream-500 font-medium">
                  No batches in this expiry window
                </div>
              ) : (
                col.batches.map((b: any) => (
                  <div
                    key={b.batch_id}
                    className="p-3.5 rounded-xl bg-gradient-to-b from-white to-[#FFFBF4] border border-[#EADFCD] shadow-[0_1px_2px_rgba(34,22,15,0.05)] space-y-2.5 hover:border-[#D6C6AE] hover:shadow-[var(--shadow-lift)] hover:-translate-y-px transition-[border-color,box-shadow,transform] duration-200"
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
                        <MapPin className="w-3.5 h-3.5 text-cream-500" />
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
