import React, { useState, useEffect } from 'react';
import { X, CheckCircle, AlertTriangle, ArrowDownRight, PlusCircle, Trash2 } from 'lucide-react';
import { apiFetch } from '../../api/client';

interface ItemOption {
  id: number;
  name: string;
  category: string;
  unit: string;
  usable_stock: number;
  preferred_supplier?: string;
  cost_per_unit: number;
  storage_location?: string;
}

interface Props {
  actionType: 'receive_stock' | 'fefo_issue' | 'log_wastage' | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const QuickActionModals: React.FC<Props> = ({ actionType, onClose, onSuccess }) => {
  const [items, setItems] = useState<ItemOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Receive stock form
  const [receiveItemId, setReceiveItemId] = useState<number | ''>('');
  const [receiveBatchNo, setReceiveBatchNo] = useState(`B-${Date.now().toString().slice(-6)}`);
  const [receiveQty, setReceiveQty] = useState('');
  const [receiveExpiry, setReceiveExpiry] = useState('');
  const [receiveSupplier, setReceiveSupplier] = useState('');
  const [receiveCost, setReceiveCost] = useState('');
  const [receiveLocation, setReceiveLocation] = useState('');

  // FEFO Issue form
  const [fefoItemId, setFefoItemId] = useState<number | ''>('');
  const [fefoQty, setFefoQty] = useState('');
  const [fefoMeal, setFefoMeal] = useState('lunch');
  const [fefoDiners, setFefoDiners] = useState('480');
  const [fefoPreview, setFefoPreview] = useState<any | null>(null);

  // Wastage form
  const [wasteItemId, setWasteItemId] = useState<number | ''>('');
  const [wasteQty, setWasteQty] = useState('');
  const [wasteReason, setWasteReason] = useState('spoiled');
  const [wasteNotes, setWasteNotes] = useState('');

  useEffect(() => {
    if (actionType) {
      apiFetch<ItemOption[]>('/items').then(setItems).catch(console.error);
      setError(null);
      setFefoPreview(null);
    }
  }, [actionType]);

  if (!actionType) return null;

  // Handle Goods-in Submission
  const handleReceiveStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!receiveItemId || !receiveQty || !receiveExpiry) {
      setError('Please fill all required fields');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const selectedItem = items.find(i => i.id === Number(receiveItemId));
      await apiFetch('/batches', {
        method: 'POST',
        body: JSON.stringify({
          item_id: Number(receiveItemId),
          batch_number: receiveBatchNo,
          quantity: parseFloat(receiveQty),
          received_date: new Date().toISOString().split('T')[0],
          expiry_date: receiveExpiry,
          supplier: receiveSupplier || selectedItem?.preferred_supplier || 'Standard Mandi',
          cost_per_unit: parseFloat(receiveCost) || selectedItem?.cost_per_unit || 50.0,
          storage_location: receiveLocation || selectedItem?.storage_location || 'General Store',
        }),
      });
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Preview FEFO
  const handleFefoPreview = async () => {
    if (!fefoItemId || !fefoQty) return;
    try {
      const res = await apiFetch('/fefo/preview', {
        method: 'POST',
        body: JSON.stringify({
          item_id: Number(fefoItemId),
          quantity: parseFloat(fefoQty),
        }),
      });
      setFefoPreview(res);
      setError(null);
    } catch (err: any) {
      setError(err.message);
      setFefoPreview(null);
    }
  };

  // Commit FEFO Issue
  const handleFefoIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fefoItemId || !fefoQty) {
      setError('Please select an item and enter issue quantity');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await apiFetch('/fefo/issue', {
        method: 'POST',
        body: JSON.stringify({
          item_id: Number(fefoItemId),
          quantity: parseFloat(fefoQty),
          meal_type: fefoMeal,
          diners_count: parseInt(fefoDiners) || 450,
          notes: `Quick FEFO issued for ${fefoMeal}`,
        }),
      });
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Handle Wastage Submission
  const handleLogWastage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wasteItemId || !wasteQty) {
      setError('Please select an item and specify wasted quantity');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await apiFetch('/wastage', {
        method: 'POST',
        body: JSON.stringify({
          item_id: Number(wasteItemId),
          quantity: parseFloat(wasteQty),
          wastage_reason: wasteReason,
          action_notes: wasteNotes,
        }),
      });
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 backdrop-blur-[2px] p-4 animate-in fade-in">
      <div 
        className="w-full max-w-lg bg-white border border-[#E8E8E4] rounded-2xl shadow-[0_20px_40px_-15px_rgba(16,24,40,0.15)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#F0F0EE]">
          <div className="flex items-center gap-2.5">
            {actionType === 'receive_stock' && <PlusCircle className="w-4 h-4 text-accent-600" />}
            {actionType === 'fefo_issue' && <ArrowDownRight className="w-4 h-4 text-emerald-600" />}
            {actionType === 'log_wastage' && <Trash2 className="w-4 h-4 text-rose-600" />}
            <h3 className="font-semibold text-sm text-[#111827]">
              {actionType === 'receive_stock' && 'Receive New Stock (Goods-In)'}
              {actionType === 'fefo_issue' && 'Issue Stock (FEFO Dispatch)'}
              {actionType === 'log_wastage' && 'Log Kitchen Wastage & Food Loss'}
            </h3>
          </div>
          <button onClick={onClose} className="p-1 rounded text-[#9CA3AF] hover:text-[#111827] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="mx-6 mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* 1. Receive Stock Form */}
        {actionType === 'receive_stock' && (
          <form onSubmit={handleReceiveStock} className="p-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#374151] mb-1.5">Select Item *</label>
              <select
                value={receiveItemId}
                onChange={(e) => {
                  const id = Number(e.target.value);
                  setReceiveItemId(id);
                  const sel = items.find(i => i.id === id);
                  if (sel) {
                    setReceiveSupplier(sel.preferred_supplier || '');
                    setReceiveCost(sel.cost_per_unit.toString());
                    setReceiveLocation(sel.storage_location || '');
                  }
                }}
                required
                className="input-field"
              >
                <option value="">-- Choose inventory item --</option>
                {items.map(i => (
                  <option key={i.id} value={i.id}>
                    {i.name} ({i.category} - {i.usable_stock} {i.unit} in stock)
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1.5">Batch Number *</label>
                <input
                  type="text"
                  value={receiveBatchNo}
                  onChange={(e) => setReceiveBatchNo(e.target.value)}
                  required
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1.5">Quantity *</label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="e.g. 50"
                  value={receiveQty}
                  onChange={(e) => setReceiveQty(e.target.value)}
                  required
                  className="input-field"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1.5">Expiry Date *</label>
                <input
                  type="date"
                  value={receiveExpiry}
                  onChange={(e) => setReceiveExpiry(e.target.value)}
                  required
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1.5">Cost per Unit (INR)</label>
                <input
                  type="number"
                  step="0.01"
                  value={receiveCost}
                  onChange={(e) => setReceiveCost(e.target.value)}
                  className="input-field"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1.5">Supplier</label>
                <input
                  type="text"
                  value={receiveSupplier}
                  onChange={(e) => setReceiveSupplier(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1.5">Storage Bay</label>
                <input
                  type="text"
                  value={receiveLocation}
                  onChange={(e) => setReceiveLocation(e.target.value)}
                  className="input-field"
                />
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
              <button type="submit" disabled={loading} className="btn-primary">
                {loading ? 'Receiving...' : 'Record Goods-In'}
              </button>
            </div>
          </form>
        )}

        {/* 2. FEFO Issue Form */}
        {actionType === 'fefo_issue' && (
          <form onSubmit={handleFefoIssue} className="p-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#374151] mb-1.5">Select Item *</label>
              <select
                value={fefoItemId}
                onChange={(e) => {
                  setFefoItemId(Number(e.target.value));
                  setFefoPreview(null);
                }}
                required
                className="input-field"
              >
                <option value="">-- Choose item to issue --</option>
                {items.map(i => (
                  <option key={i.id} value={i.id}>
                    {i.name} (Usable Stock: {i.usable_stock} {i.unit})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1.5">Quantity *</label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="e.g. 25"
                  value={fefoQty}
                  onChange={(e) => {
                    setFefoQty(e.target.value);
                    setFefoPreview(null);
                  }}
                  required
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1.5">Meal Type</label>
                <select value={fefoMeal} onChange={(e) => setFefoMeal(e.target.value)} className="input-field">
                  <option value="breakfast">Breakfast</option>
                  <option value="lunch">Lunch</option>
                  <option value="snacks">Snacks</option>
                  <option value="dinner">Dinner</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1.5">Diners</label>
                <input
                  type="number"
                  value={fefoDiners}
                  onChange={(e) => setFefoDiners(e.target.value)}
                  className="input-field"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleFefoPreview}
              className="w-full py-2 px-3 rounded-lg border border-dashed border-emerald-400 bg-emerald-50 text-emerald-800 text-xs font-semibold hover:bg-emerald-100 transition-colors cursor-pointer"
            >
              Simulate FEFO Batch Allocation
            </button>

            {/* Live FEFO Visual Breakdown */}
            {fefoPreview && (
              <div className="p-3.5 rounded-xl bg-[#F9FAFB] border border-[#E8E8E4] text-xs space-y-2">
                <div className="font-semibold text-[#374151] flex items-center justify-between">
                  <span>FEFO Deduction Strategy:</span>
                  <span className="text-xs text-emerald-700 font-bold">{fefoPreview.allocations?.length} Batch(es) Used</span>
                </div>
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {fefoPreview.allocations?.map((alloc: any, idx: number) => (
                    <div key={idx} className="p-2.5 rounded-lg bg-white border border-[#E8E8E4] text-xs space-y-0.5">
                      <div className="flex justify-between font-medium">
                        <span className="text-emerald-700 font-semibold">Batch #{alloc.batch_number}</span>
                        <span>Deduct: <strong>{alloc.deducted_quantity} {fefoPreview.unit}</strong></span>
                      </div>
                      <div className="text-[#8A92A0] text-xs">
                        Expiry: {alloc.expiry_date} | Remaining in Batch: {alloc.remaining_in_batch} | Loc: {alloc.storage_location}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="text-xs text-[#5B6472] italic pt-1">{fefoPreview.explanation}</div>
              </div>
            )}

            <div className="pt-2 flex items-center justify-end gap-3">
              <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
              <button type="submit" disabled={loading} className="btn-primary">
                {loading ? 'Deducting...' : 'Confirm FEFO Issue'}
              </button>
            </div>
          </form>
        )}

        {/* 3. Log Wastage Form */}
        {actionType === 'log_wastage' && (
          <form onSubmit={handleLogWastage} className="p-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#374151] mb-1.5">Select Item *</label>
              <select
                value={wasteItemId}
                onChange={(e) => setWasteItemId(Number(e.target.value))}
                required
                className="input-field"
              >
                <option value="">-- Choose wasted item --</option>
                {items.map(i => (
                  <option key={i.id} value={i.id}>
                    {i.name} ({i.usable_stock} {i.unit} in stock)
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1.5">Quantity Wasted *</label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="e.g. 4.5"
                  value={wasteQty}
                  onChange={(e) => setWasteQty(e.target.value)}
                  required
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1.5">Root Cause *</label>
                <select value={wasteReason} onChange={(e) => setWasteReason(e.target.value)} className="input-field">
                  <option value="expired">Expired Date Reached</option>
                  <option value="spoiled">Spoiled / Rotting</option>
                  <option value="over_prepared">Over-Prepared Food</option>
                  <option value="damaged">Damaged in Transit / Storage</option>
                  <option value="handling_loss">Handling & Peeling Loss</option>
                  <option value="other">Other Reason</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#374151] mb-1.5">Audit Notes</label>
              <textarea
                rows={2}
                placeholder="Optional explanation for waste log audit..."
                value={wasteNotes}
                onChange={(e) => setWasteNotes(e.target.value)}
                className="input-field resize-none h-auto py-2"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
              <button type="submit" disabled={loading} className="btn-destructive">
                {loading ? 'Recording...' : 'Record Wastage'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
