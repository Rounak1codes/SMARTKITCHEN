import React, { useState, useEffect } from 'react';
import { 
  ArrowDownRight, CheckCircle2, AlertTriangle, Clock, 
  MapPin, RefreshCw, Printer, AlertCircle, Check 
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { 
  PageHeader, Card, CardHeader, CardTitle, CardDescription, 
  CardContent, Button, Input, Select, Badge, StatusDot, Table, 
  TableHeader, TableBody, TableRow, TableHead, TableCell, EmptyState, IngredientIcon 
} from '../components/ui';

export const FEFOPage: React.FC = () => {
  const [items, setItems] = useState<any[]>([]);
  const [pickList, setPickList] = useState<any | null>(null);
  const [loadingPickList, setLoadingPickList] = useState(true);

  // Stock Issuer Form State
  const [selectedItemId, setSelectedItemId] = useState<number | ''>('');
  const [requestedQty, setRequestedQty] = useState('');
  const [mealType, setMealType] = useState('lunch');
  const [diners, setDiners] = useState('480');
  const [previewResult, setPreviewResult] = useState<any | null>(null);
  const [issueResult, setIssueResult] = useState<any | null>(null);
  const [isIssuing, setIsIssuing] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPickList = async () => {
    setLoadingPickList(true);
    try {
      const res = await apiFetch<any>('/fefo/pick-list');
      setPickList(res);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingPickList(false);
    }
  };

  useEffect(() => {
    apiFetch<any[]>('/items').then(setItems).catch(console.error);
    fetchPickList();
  }, []);

  const selectedItemObj = items.find(i => i.id === Number(selectedItemId));
  const parsedQty = parseFloat(requestedQty);
  const isQtyValid = !isNaN(parsedQty) && parsedQty > 0;
  const isOverStock = selectedItemObj && isQtyValid && parsedQty > (selectedItemObj.usable_stock || 0);

  const handleSimulate = async () => {
    if (!selectedItemId || !isQtyValid) return;
    setIsSimulating(true);
    setError(null);
    setIssueResult(null);
    try {
      const res = await apiFetch<any>('/fefo/preview', {
        method: 'POST',
        body: JSON.stringify({
          item_id: Number(selectedItemId),
          quantity: parsedQty,
          meal_type: mealType,
          diners_count: parseInt(diners) || 480,
        }),
      });
      setPreviewResult(res);
    } catch (err: any) {
      setError(err.message);
      setPreviewResult(null);
    } finally {
      setIsSimulating(false);
    }
  };

  const handleCommitIssue = async () => {
    if (!selectedItemId || !isQtyValid || isOverStock) return;
    setIsIssuing(true);
    setError(null);
    try {
      const res = await apiFetch<any>('/fefo/issue', {
        method: 'POST',
        body: JSON.stringify({
          item_id: Number(selectedItemId),
          quantity: parsedQty,
          meal_type: mealType,
          diners_count: parseInt(diners) || 480,
          notes: `Operational FEFO dispatch for ${mealType}`,
        }),
      });
      setIssueResult(res);
      setPreviewResult(null);
      setRequestedQty('');
      fetchPickList();
      apiFetch<any[]>('/items').then(setItems).catch(console.error);
      window.dispatchEvent(new Event('kitcheniq-refresh'));
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsIssuing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Printable Institutional Header (only shows during window.print()) */}
      <div className="print-only">
        <div className="flex justify-between items-baseline mb-2">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-black">BMSIT&M Hostel & Dining Complex</h1>
            <p className="text-xs text-neutral-600">KitchenIQ FEFO Pick List & Batch Dispatch Manifest</p>
          </div>
          <div className="text-right text-xs text-neutral-600">
            <div>Printed: {new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
            <div>Planned Diners: 480</div>
          </div>
        </div>
      </div>

      {/* Page Header */}
      <PageHeader
        title="FEFO Issue Engine & Pick List"
        description="First-Expired, First-Out rule engine ensuring oldest batches are consumed first for preparation"
        primaryAction={
          <Button
            variant="secondary"
            size="md"
            icon={<Printer className="w-4 h-4" />}
            onClick={() => window.print()}
          >
            Print Pick Sheet
          </Button>
        }
        secondaryActions={
          <Button
            variant="ghost"
            size="md"
            icon={<RefreshCw className={`w-4 h-4 ${loadingPickList ? 'animate-spin' : ''}`} />}
            onClick={fetchPickList}
          >
            Refresh
          </Button>
        }
      />

      {/* Two-Pane Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Pane: Stock Issue Terminal (Sticky) */}
        <div className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Issue Stock (FEFO Dispatch)</CardTitle>
                <CardDescription>Allocate batches automatically by earliest expiry date</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {error && (
                <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {issueResult && (
                <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold">Stock successfully issued!</div>
                    <div className="text-xs text-emerald-700 mt-0.5">
                      {issueResult.message || `Deducted ${issueResult.deducted_quantity} ${issueResult.unit}`}
                    </div>
                  </div>
                </div>
              )}

              {/* Item Selector */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#374151]">
                  Select Catalog Item *
                </label>
                <Select
                  value={selectedItemId}
                  onChange={(e) => {
                    setSelectedItemId(e.target.value ? Number(e.target.value) : '');
                    setPreviewResult(null);
                    setIssueResult(null);
                  }}
                >
                  <option value="">-- Choose item to issue --</option>
                  {items.map((it) => (
                    <option key={it.id} value={it.id}>
                      {it.name} ({it.usable_stock} {it.unit} usable • {it.batches?.length || 0} batches)
                    </option>
                  ))}
                </Select>
              </div>

              {/* Selected Item Telemetry Summary */}
              {selectedItemObj && (
                <div className="p-3.5 rounded-lg bg-[#F9FAFB] border border-[#E8E8E4] text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-[#5B6472]">Storage Location:</span>
                    <span className="font-medium text-[#111827]">
                      {selectedItemObj.storage_location || 'General Store'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5B6472]">Active Batches:</span>
                    <span className="font-medium text-[#111827]">
                      {selectedItemObj.batches?.length || 0}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5B6472]">Usable Active Stock:</span>
                    <span className="font-semibold text-[#111827] tabular-nums">
                      {selectedItemObj.usable_stock} {selectedItemObj.unit}
                    </span>
                  </div>
                </div>
              )}

              {/* Quantity, Meal, Diners */}
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <Input
                    label="Quantity *"
                    type="number"
                    step="0.1"
                    placeholder="e.g. 25"
                    value={requestedQty}
                    onChange={(e) => {
                      setRequestedQty(e.target.value);
                      setPreviewResult(null);
                    }}
                    actionRight={
                      selectedItemObj ? (
                        <span className="text-xs text-neutral-400 pr-2 font-medium">
                          {selectedItemObj.unit}
                        </span>
                      ) : undefined
                    }
                  />
                </div>
                <div>
                  <Select
                    label="Meal"
                    value={mealType}
                    onChange={(e) => setMealType(e.target.value)}
                  >
                    <option value="breakfast">Breakfast</option>
                    <option value="lunch">Lunch</option>
                    <option value="snacks">Snacks</option>
                    <option value="dinner">Dinner</option>
                  </Select>
                </div>
                <div>
                  <Input
                    label="Diners"
                    type="number"
                    value={diners}
                    onChange={(e) => setDiners(e.target.value)}
                  />
                </div>
              </div>

              {/* Allocation Simulation Preview */}
              {previewResult && (
                <div className="p-3.5 rounded-lg bg-[#F9FAFB] border border-[#E8E8E4] space-y-2 text-xs">
                  <div className="font-semibold text-[#111827] flex items-center justify-between pb-1.5 border-b border-[#F0F0EE]">
                    <span>Simulated FEFO Allocation</span>
                    <span className="text-xs text-[#5B6472]">
                      Total: {previewResult.requested_quantity} {previewResult.unit}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {previewResult.allocations?.map((al: any, i: number) => (
                      <div key={i} className="flex justify-between text-xs text-[#4B5563]">
                        <span>Batch #{al.batch_number} (Exp: {al.expiry_date})</span>
                        <span className="font-semibold text-[#111827] tabular-nums">
                          Deduct: {al.deducted_quantity} {previewResult.unit}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Action Buttons with Clear Disabled Explanations */}
              <div className="space-y-2.5 pt-2 border-t border-[#F0F0EE]">
                <div className="flex gap-2.5">
                  <Button
                    variant="secondary"
                    size="md"
                    className="flex-1"
                    onClick={handleSimulate}
                    disabled={!selectedItemId || !isQtyValid || isOverStock}
                    loading={isSimulating}
                  >
                    Simulate
                  </Button>
                  <Button
                    variant="primary"
                    size="md"
                    className="flex-1"
                    onClick={handleCommitIssue}
                    disabled={!selectedItemId || !isQtyValid || isOverStock}
                    loading={isIssuing}
                  >
                    Confirm & Issue
                  </Button>
                </div>

                {/* Validation hint */}
                {!selectedItemId ? (
                  <p className="text-xs text-[#8A92A0] text-center">
                    Select an item and quantity to calculate batch allocation
                  </p>
                ) : !isQtyValid ? (
                  <p className="text-xs text-amber-600 text-center font-medium">
                    Enter a quantity greater than 0
                  </p>
                ) : isOverStock ? (
                  <p className="text-xs text-red-600 text-center font-medium">
                    Requested {parsedQty} {selectedItemObj?.unit} exceeds usable balance of {selectedItemObj?.usable_stock} {selectedItemObj?.unit}
                  </p>
                ) : null}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Pane: Today's Menu Pick-List TABLE */}
        <div className="lg:col-span-8 space-y-4">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Today's Recipe Pick List</CardTitle>
                <CardDescription>
                  Ordered by earliest batch expiry for planned dining preparation
                </CardDescription>
              </div>
              {pickList?.plan_date && (
                <div className="text-xs text-[#5B6472] font-medium">
                  Plan Date: <span className="text-[#111827] font-semibold">{pickList.plan_date}</span>
                </div>
              )}
            </CardHeader>
            <CardContent className="p-0">
              {loadingPickList ? (
                <div className="p-10 text-center text-xs text-[#8A92A0]">
                  Computing planned recipes and FEFO pick queue...
                </div>
              ) : (!pickList || !pickList.picks || pickList.picks.length === 0) ? (
                <EmptyState
                  title="No active pick tasks"
                  description="All planned recipe ingredient batches have already been issued for today."
                />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-10 text-center px-2">Seq</TableHead>
                      <TableHead className="px-3">Item & Bay</TableHead>
                      <TableHead className="px-2.5">Batch #</TableHead>
                      <TableHead className="px-2.5">Expiry</TableHead>
                      <TableHead className="px-2.5">Risk</TableHead>
                      <TableHead align="right" className="px-3">Pick Qty</TableHead>
                      <TableHead className="px-3">Meal Purpose</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pickList.picks.map((task: any) => {
                      const isShortfall = task.batch_number === 'SHORTFALL';
                      const isUrgent = !isShortfall && task.days_to_expiry <= 3;

                      return (
                        <TableRow key={task.sequence} className={isShortfall ? 'bg-red-50/40 hover:bg-red-50/60' : ''}>
                          <TableCell className="text-center font-semibold text-[#5B6472] tabular-nums px-2">
                            {task.sequence}
                          </TableCell>

                          <TableCell className="px-3">
                            <div className="flex items-center gap-2.5">
                              <IngredientIcon name={task.item_name} category={task.category} size="sm" />
                              <div className="min-w-0">
                                <div className="font-semibold text-neutral-900 text-sm truncate max-w-[140px]">
                                  {task.item_name}
                                </div>
                                <div className="text-xs text-neutral-500 flex items-center gap-1 mt-0.5 truncate">
                                  <MapPin className="w-3 h-3 text-neutral-400 shrink-0" />
                                  <span className="truncate">{task.storage_location}</span>
                                </div>
                              </div>
                            </div>
                          </TableCell>

                          <TableCell className="px-2.5 whitespace-nowrap">
                            {isShortfall ? (
                              <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-red-100 text-red-800 font-semibold border border-red-200">
                                DEFICIT
                              </span>
                            ) : (
                              <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-[#F3F4F6] text-[#374151] border border-[#E5E7EB]">
                                #{task.batch_number}
                              </span>
                            )}
                          </TableCell>

                          <TableCell className="text-[#4B5563] tabular-nums font-medium px-2.5 whitespace-nowrap">
                            {isShortfall ? '—' : task.expiry_date}
                          </TableCell>

                          <TableCell className="px-2.5 whitespace-nowrap">
                            {isShortfall ? (
                              <Badge status="critical">Deficit</Badge>
                            ) : (
                              <Badge status={isUrgent ? 'critical' : task.days_to_expiry <= 7 ? 'warning' : 'healthy'}>
                                {task.days_to_expiry}d left
                              </Badge>
                            )}
                          </TableCell>

                          <TableCell numeric className="px-3 whitespace-nowrap">
                            <div className={`font-semibold tabular-nums ${task.batch_number === 'SHORTFALL' ? 'text-red-700' : 'text-[#111827]'}`}>
                              {Math.round(((task.pick_quantity ?? task.quantity) + Number.EPSILON) * 100) / 100} {task.unit}
                            </div>
                            {task.batch_number === 'SHORTFALL' ? (
                              <div className="text-xs text-red-600 font-semibold mt-0.5">
                                Deficit Shortfall
                              </div>
                            ) : null}
                          </TableCell>

                          <TableCell className="px-3">
                            <span className="text-xs text-[#5B6472] capitalize">
                              {task.used_for_meals}
                            </span>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
