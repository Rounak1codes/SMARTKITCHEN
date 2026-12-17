import React, { useState, useEffect } from 'react';
import { 
  ArrowDownRight, PlusCircle, Trash2, 
  CheckCircle2, AlertTriangle, 
  MapPin, RefreshCw, ChevronRight
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../api/client';
import { QuickActionModals } from '../components/Modals/QuickActionModals';
import { Button, Card, CardHeader, CardTitle, CardContent, PageHeader } from '../components/ui';

interface PickListItem {
  sequence: number;
  item_id: number;
  item_name: string;
  category: string;
  unit: string;
  batch_id: number;
  batch_number: string;
  expiry_date: string;
  days_to_expiry: number;
  storage_location: string;
  pick_quantity: number;
  available_in_batch: number;
  remaining_in_batch: number;
  meals_served: string[];
  shortfall: number;
  critical: boolean;
}

export const StationHomePage: React.FC = () => {
  const { user } = useAuth();
  const [modalAction, setModalAction] = useState<'receive_stock' | 'fefo_issue' | 'log_wastage' | null>(null);
  const [pickList, setPickList] = useState<PickListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPickList = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await apiFetch<any>('/fefo/pick-list');
      setPickList(data.pick_items || []);
    } catch (err: any) {
      console.error(err);
      setError('Unable to load today’s pick list. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPickList();
  }, []);

  const todayStr = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  const firstName = (user?.name || '').split(' ')[0];

  const actions = [
    {
      key: 'fefo_issue' as const,
      title: 'Issue stock',
      body: 'Send ingredients to the line. Forkcast picks the batch that expires first.',
      icon: ArrowDownRight,
      tone: 'bg-gradient-to-b from-[#6E4A33] to-[#4A2F1E] text-[#FBF5EA] border-[#382317]',
      wash: 'rgba(217,190,167,0.4)',
    },
    {
      key: 'receive_stock' as const,
      title: 'Receive stock',
      body: 'Log a delivery: batch number, expiry date and the bay it goes on.',
      icon: PlusCircle,
      tone: 'bg-gradient-to-b from-[#DDB389] to-[#C08A55] text-[#2D1D13] border-[#A8743F]',
      wash: 'rgba(244,212,138,0.38)',
    },
    {
      key: 'log_wastage' as const,
      title: 'Log wastage',
      body: 'Record spoiled, damaged or expired stock with a reason.',
      icon: Trash2,
      tone: 'bg-gradient-to-b from-[#E8603F] to-[#B83A1E] text-white border-[#8E2C17]',
      wash: 'rgba(255,192,174,0.4)',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={firstName ? `Good to see you, ${firstName}` : 'My station'}
        description={`${todayStr}. Issue, receive and log waste for today's shift.`}
        secondaryActions={
          <Button
            variant="outline"
            size="sm"
            onClick={fetchPickList}
            loading={isLoading}
            icon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Refresh
          </Button>
        }
      />

      {/* Three large touch targets for the shift's core jobs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 fc-stagger">
        {actions.map(({ key, title, body, icon: Icon, tone, wash }) => (
          <button
            key={key}
            type="button"
            onClick={() => setModalAction(key)}
            style={{ backgroundImage: `radial-gradient(90% 80% at 100% 0%, ${wash}, transparent 60%), var(--surface-card-fill)` }}
            className="group text-left rounded-2xl border border-cream-200 shadow-[var(--shadow-card)] hover:border-cocoa-300 hover:-translate-y-0.5 hover:shadow-elevated p-5 sm:p-6 transition-[transform,box-shadow,border-color] duration-component ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cocoa-500 focus-visible:ring-offset-2"
          >
            <span className={`w-12 h-12 rounded-xl flex items-center justify-center border shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_8px_16px_-10px_rgba(38,24,16,0.7)] transition-transform duration-component ease-out group-hover:scale-105 mb-4 ${tone}`}>
              <Icon className="w-6 h-6" aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-bold text-cream-900 mb-1 flex items-center gap-1.5">
              {title}
              <ChevronRight className="w-4 h-4 text-cream-500 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
            <span className="block text-sm text-cream-600 leading-relaxed">{body}</span>
          </button>
        ))}
      </div>

      {/* Today's FEFO Pick List Section */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <span>Today's pick list</span>
                <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-cream-100 text-cream-700 border border-cream-200 tabular-nums">
                  {pickList.length} {pickList.length === 1 ? 'batch' : 'batches'}
                </span>
              </CardTitle>
              <p className="text-sm text-cream-600 mt-1">
                Batches needed for today's planned menu, oldest first, with the bay to pick from.
              </p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {error && (
            <div className="p-4 bg-rose-50 border-b border-rose-100 text-xs text-rose-700 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {isLoading ? (
            <div className="p-12 text-center text-xs text-cream-500 space-y-2">
              <div className="w-6 h-6 border-2 border-accent-600 border-t-transparent rounded-full animate-spin mx-auto" />
              <p>Analyzing planned meal ingredients and stock expiry...</p>
            </div>
          ) : pickList.length === 0 ? (
            <div className="p-12 text-center text-neutral-500 space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
              <div className="text-sm font-semibold text-neutral-800">Nothing to pick right now</div>
              <p className="text-xs text-neutral-500 max-w-sm mx-auto">
                Today's menu is either fully issued or has no recipes linked yet. Use Issue stock above for anything off-menu.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-neutral-200 bg-neutral-50/80 text-neutral-600 font-semibold">
                    <th className="py-3 px-4 w-12 text-center">#</th>
                    <th className="py-3 px-4">Item & Category</th>
                    <th className="py-3 px-4">Batch Number</th>
                    <th className="py-3 px-4">Location</th>
                    <th className="py-3 px-4">Expiry Date</th>
                    <th className="py-3 px-4 text-right">Pick Qty</th>
                    <th className="py-3 px-4 text-right">Available</th>
                    <th className="py-3 px-4 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {pickList.map((item) => {
                    const isUrgent = item.days_to_expiry <= 3;
                    return (
                      <tr key={`${item.batch_id}-${item.sequence}`} className="hover:bg-neutral-50/80 transition-colors">
                        <td className="py-3.5 px-4 text-center font-mono text-neutral-500 font-medium">
                          {item.sequence}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-neutral-900">{item.item_name}</div>
                          <div className="text-[11px] text-cream-500 capitalize">{item.category.replace('_', ' ')}</div>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-neutral-700">
                          {item.batch_number}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5 text-neutral-700">
                            <MapPin className="w-3.5 h-3.5 text-cream-500 flex-shrink-0" />
                            <span>{item.storage_location || 'Bay 1'}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-neutral-700">{item.expiry_date}</span>
                            <span className={`text-[10px] font-semibold px-1.5 py-0.2 rounded-full ${
                              isUrgent 
                                ? 'bg-rose-100 text-rose-800' 
                                : item.days_to_expiry <= 7 
                                ? 'bg-amber-100 text-amber-800' 
                                : 'bg-neutral-100 text-neutral-600'
                            }`}>
                              {item.days_to_expiry}d
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-bold text-accent-700 font-mono">
                          {item.pick_quantity.toFixed(1)} {item.unit}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-neutral-600">
                          {item.available_in_batch.toFixed(1)} {item.unit}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setModalAction('fefo_issue')}
                            className="h-8 px-2.5 text-[11px]"
                          >
                            Issue Batch
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Action Modals */}
      <QuickActionModals
        actionType={modalAction}
        onClose={() => setModalAction(null)}
        onSuccess={() => {
          setModalAction(null);
          fetchPickList();
        }}
      />
    </div>
  );
};
