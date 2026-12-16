import React, { useState, useEffect } from 'react';
import { 
  ShoppingCart, Download, CheckCircle2, 
  Building2, FileText, Plus 
} from 'lucide-react';
import { apiFetch, API_BASE_URL } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { 
  PageHeader, Card, CardHeader, CardTitle, CardDescription, 
  CardContent, Button, SegmentedControl, Badge, Table, TableHeader, 
  TableBody, TableRow, TableHead, TableCell, EmptyState, TableSkeleton, IngredientIcon 
} from '../components/ui';

const formatReadableDate = (dateStr: string): string => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};

export const ReordersPage: React.FC = () => {
  const { canAccess } = useAuth();
  const [groupedSuggestions, setGroupedSuggestions] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'suggestions' | 'orders'>('suggestions');
  const [generatingSupplier, setGeneratingSupplier] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      const sRes = await apiFetch<any[]>('/reorders/suggestions');
      setGroupedSuggestions(sRes);
      const oRes = await apiFetch<any[]>('/reorders/orders');
      setOrders(oRes);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleGeneratePO = async (supplier: string) => {
    setGeneratingSupplier(supplier);
    try {
      const res = await apiFetch<any>(`/reorders/orders/generate-from-supplier?supplier=${encodeURIComponent(supplier)}`, {
        method: 'POST',
      });
      setToastMsg(`Successfully generated Purchase Order ${res.po_number} for ${supplier}!`);
      fetchData();
      setActiveTab('orders');
      setTimeout(() => setToastMsg(null), 5000);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setGeneratingSupplier(null);
    }
  };

  const handleExportPoCsv = (poId: number) => {
    window.open(`${API_BASE_URL}/reorders/orders/${poId}/export/csv`, '_blank');
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Reorder Alerts & Purchase Orders"
        description="Autonomous procurement suggestions formulated from: Lead-Time Forecast + Safety Stock - Usable Stock"
        primaryAction={
          <SegmentedControl
            options={[
              { value: 'suggestions', label: 'Purchase Suggestions', count: groupedSuggestions.length },
              { value: 'orders', label: 'Generated POs', count: orders.length },
            ]}
            value={activeTab}
            onChange={(v) => setActiveTab(v as 'suggestions' | 'orders')}
          />
        }
      />

      {toastMsg && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {loading ? (
        <TableSkeleton rows={6} columns={6} />
      ) : activeTab === 'suggestions' ? (
        /* Suggestions Tab */
        groupedSuggestions.length === 0 ? (
          <EmptyState
            icon={<ShoppingCart className="w-6 h-6" />}
            title="All inventory buffers healthy"
            description="No items have breached reorder points or safety buffers across vendor lead times."
          />
        ) : (
          <div className="space-y-5">
            {groupedSuggestions.map((group, idx) => {
              const totalAmount = group.total_estimated_amount ?? group.total_estimated_cost_inr ?? 0;
              return (
                <Card key={idx} className="overflow-hidden">
                  <CardHeader>
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-neutral-100 text-neutral-600 flex items-center justify-center border border-neutral-200/80">
                        <Building2 className="w-4 h-4" />
                      </div>
                      <div>
                        <CardTitle className="text-sm font-semibold">{group.supplier}</CardTitle>
                        <CardDescription className="text-xs text-neutral-500 mt-0.5">
                          {group.items.length} items flagged for procurement • Est. Total: ₹{Math.round(totalAmount).toLocaleString('en-IN')}
                        </CardDescription>
                      </div>
                    </div>

                    {canAccess(['admin', 'kitchen_manager']) && (
                      <Button
                        variant="primary"
                        size="sm"
                        icon={<Plus className="w-3.5 h-3.5" />}
                        onClick={() => handleGeneratePO(group.supplier)}
                        loading={generatingSupplier === group.supplier}
                      >
                        Generate Official PO
                      </Button>
                    )}
                  </CardHeader>
                  <CardContent className="p-0">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Item & Code</TableHead>
                          <TableHead align="right">Usable Balance</TableHead>
                          <TableHead align="right">Safety Buffer</TableHead>
                          <TableHead align="right">Lead Time Forecast</TableHead>
                          <TableHead align="right">Suggested Order</TableHead>
                          <TableHead align="right">Est. Cost (INR)</TableHead>
                          <TableHead>Urgency</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {group.items.map((it: any) => {
                          const usable = it.current_usable_stock ?? it.current_stock ?? 0;
                          const safety = it.safety_stock ?? 0;
                          const forecast = it.forecast_demand_lead_time ?? it.forecast_demand ?? 0;
                          const suggested = it.suggested_order_quantity ?? it.suggested_order_qty ?? 0;
                          const cost = it.estimated_total_cost ?? it.estimated_cost_inr ?? 0;

                          return (
                            <TableRow key={it.item_id}>
                              <TableCell>
                                <div className="flex items-center gap-3">
                                  <IngredientIcon name={it.item_name} category={it.category} size="md" />
                                  <div>
                                    <div className="font-semibold text-neutral-900 text-sm">
                                      {it.item_name}
                                    </div>
                                    <div className="text-xs text-neutral-500 font-mono mt-0.5">
                                      {it.item_code || `ITEM-${it.item_id}`}
                                    </div>
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell numeric className="text-neutral-600 font-medium tabular-nums">
                                {usable} {it.unit}
                              </TableCell>
                              <TableCell numeric className="text-neutral-600 tabular-nums">
                                {safety} {it.unit}
                              </TableCell>
                              <TableCell numeric className="font-medium text-neutral-800 tabular-nums">
                                {forecast} {it.unit}
                              </TableCell>
                              <TableCell numeric>
                                <span className="font-semibold text-neutral-900 tabular-nums">
                                  {suggested} {it.unit}
                                </span>
                              </TableCell>
                              <TableCell numeric className="font-semibold text-neutral-900 tabular-nums">
                                ₹{Math.round(cost).toLocaleString('en-IN')}
                              </TableCell>
                              <TableCell>
                                <Badge status={it.urgency === 'critical' ? 'critical' : 'warning'}>
                                  {it.urgency === 'critical' ? 'Critical Buffer' : 'Reorder Due'}
                                </Badge>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )
      ) : (
        /* Generated Orders Tab */
        orders.length === 0 ? (
          <EmptyState
            icon={<FileText className="w-6 h-6" />}
            title="No purchase orders generated"
            description="Generate purchase orders from the suggestions tab to view PO records."
          />
        ) : (
          <Card className="overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>PO Number</TableHead>
                  <TableHead>Supplier</TableHead>
                  <TableHead>Created Date</TableHead>
                  <TableHead align="right">Items Count</TableHead>
                  <TableHead align="right">Total Valuation</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead align="right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((po) => (
                  <TableRow key={po.id}>
                    <TableCell>
                      <span className="font-mono text-xs px-2 py-0.5 rounded bg-[#F3F4F6] text-[#374151] border border-[#E5E7EB] font-semibold">
                        {po.po_number}
                      </span>
                    </TableCell>
                    <TableCell className="font-medium text-[#111827]">
                      {po.supplier}
                    </TableCell>
                    <TableCell className="text-[#374151] tabular-nums font-normal">
                      {formatReadableDate(po.created_at)}
                    </TableCell>
                    <TableCell numeric className="text-[#5B6472]">
                      {po.items_count || po.items?.length || 1}
                    </TableCell>
                    <TableCell numeric className="font-semibold text-[#111827]">
                      ₹{Math.round(po.total_cost_inr || 0).toLocaleString('en-IN')}
                    </TableCell>
                    <TableCell>
                      <Badge status={po.status === 'received' ? 'healthy' : 'neutral'}>
                        {po.status === 'received' ? 'Received' : 'Issued'}
                      </Badge>
                    </TableCell>
                    <TableCell align="right">
                      <Button
                        variant="secondary"
                        size="sm"
                        icon={<Download className="w-3.5 h-3.5" />}
                        onClick={() => handleExportPoCsv(po.id)}
                      >
                        Export CSV
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        )
      )}
    </div>
  );
};
