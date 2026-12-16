import React, { useState, useEffect } from 'react';
import { 
  ArrowDownRight, PlusCircle, Trash2, 
  CheckCircle2, AlertTriangle, 
  MapPin, RefreshCw, ChevronRight
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../api/client';
import { QuickActionModals } from '../components/Modals/QuickActionModals';
import { Button, Card, CardHeader, CardTitle, CardContent } from '../components/ui';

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

  return (
    <div className="space-y-6">
      {/* Station Operator Greeting & Shift Header */}
      <div className="bg-white rounded-xl border border-neutral-200/80 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              Station Operator Mode
            </span>
            <span className="text-xs text-neutral-400">•</span>
            <span className="text-xs font-medium text-neutral-500">{todayStr}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-900">
            Welcome back, {user?.name || 'Operator'}
          </h1>
          <p className="text-xs text-neutral-500 mt-0.5">
            Execute First-Expired, First-Out picks, log incoming vendor inventory, and register shift waste.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchPickList}
            loading={isLoading}
            icon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Refresh List
          </Button>
        </div>
      </div>

      {/* 3 Large Action Cards (Touch targets min 44px) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
        {/* Issue Stock Card */}
        <button
          type="button"
          onClick={() => setModalAction('fefo_issue')}
          className="group text-left bg-white rounded-xl border-2 border-emerald-500/20 hover:border-emerald-500 hover:shadow-md p-5 sm:p-6 transition-all focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200/60 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <ArrowDownRight className="w-6 h-6 stroke-[2]" />
            </div>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-md">
              FEFO Priority
            </span>
          </div>
          <h2 className="text-base font-bold text-neutral-900 mb-1 flex items-center gap-1.5 group-hover:text-emerald-700 transition-colors">
            <span>Issue Stock</span>
            <ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
          </h2>
          <p className="text-xs text-neutral-500 leading-relaxed">
            Dispatch ingredients to the cooking line. Batches are automatically prioritized by earliest expiration date.
          </p>
        </button>

        {/* Receive Stock Card */}
        <button
          type="button"
          onClick={() => setModalAction('receive_stock')}
          className="group text-left bg-white rounded-xl border-2 border-accent-500/20 hover:border-accent-600 hover:shadow-md p-5 sm:p-6 transition-all focus:outline-none focus:ring-2 focus:ring-accent-500/20"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-accent-50 text-accent-600 flex items-center justify-center border border-accent-200/60 group-hover:bg-accent-600 group-hover:text-white transition-colors">
              <PlusCircle className="w-6 h-6 stroke-[2]" />
            </div>
            <span className="text-xs font-semibold text-accent-700 bg-accent-50 px-2 py-1 rounded-md">
              Intake
            </span>
          </div>
          <h2 className="text-base font-bold text-neutral-900 mb-1 flex items-center gap-1.5 group-hover:text-accent-700 transition-colors">
            <span>Receive Stock</span>
            <ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
          </h2>
          <p className="text-xs text-neutral-500 leading-relaxed">
            Log incoming vendor shipments, verify expiration dates, record batch numbers, and assign shelf bays.
          </p>
        </button>

        {/* Log Waste Card */}
        <button
          type="button"
          onClick={() => setModalAction('log_wastage')}
          className="group text-left bg-white rounded-xl border-2 border-rose-500/20 hover:border-rose-500 hover:shadow-md p-5 sm:p-6 transition-all focus:outline-none focus:ring-2 focus:ring-rose-500/20"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-200/60 group-hover:bg-rose-600 group-hover:text-white transition-colors">
              <Trash2 className="w-6 h-6 stroke-[2]" />
            </div>
            <span className="text-xs font-semibold text-rose-700 bg-rose-50 px-2 py-1 rounded-md">
              Deduction
            </span>
          </div>
          <h2 className="text-base font-bold text-neutral-900 mb-1 flex items-center gap-1.5 group-hover:text-rose-700 transition-colors">
            <span>Log Wastage</span>
            <ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
          </h2>
          <p className="text-xs text-neutral-500 leading-relaxed">
            Record spoiled, damaged, or expired stock with reason categories and notes to maintain inventory accuracy.
          </p>
        </button>
      </div>

      {/* Today's FEFO Pick List Section */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <span>Today's FEFO Pick List</span>
                <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-700 border border-neutral-200">
                  {pickList.length} Batches
                </span>
              </CardTitle>
              <p className="text-xs text-neutral-500 mt-1">
                Batches required for planned menus today, sorted by priority and storage location.
              </p>
            </div>
            <div className="text-xs text-neutral-500 font-medium">
              Target shift: <span className="text-neutral-800 font-semibold">All Meals Today</span>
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
            <div className="p-12 text-center text-xs text-neutral-400 space-y-2">
              <div className="w-6 h-6 border-2 border-accent-600 border-t-transparent rounded-full animate-spin mx-auto" />
              <p>Analyzing planned meal ingredients and stock expiry...</p>
            </div>
          ) : pickList.length === 0 ? (
            <div className="p-12 text-center text-neutral-500 space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
              <div className="text-sm font-semibold text-neutral-800">No Pending Picks For Today</div>
              <p className="text-xs text-neutral-500 max-w-sm mx-auto">
                All ingredients for today's menu are either already issued or no active recipes require dispatches right now.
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
                          <div className="text-[11px] text-neutral-400 capitalize">{item.category.replace('_', ' ')}</div>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-neutral-700">
                          {item.batch_number}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5 text-neutral-700">
                            <MapPin className="w-3.5 h-3.5 text-neutral-400 flex-shrink-0" />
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
