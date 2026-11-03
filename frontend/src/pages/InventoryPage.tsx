import React, { useState, useEffect, useMemo } from 'react';
import { useOutletContext } from 'react-router-dom';
import { 
  Package, Search, Download, Plus, ChevronDown, ChevronUp, 
  MapPin, X, SlidersHorizontal 
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { 
  PageHeader, Card, Button, Input, Select, Badge, 
  StatusDot, Table, TableHeader, TableBody, TableRow, 
  TableHead, TableCell, EmptyState, TableSkeleton, IngredientIcon 
} from '../components/ui';

export const InventoryPage: React.FC = () => {
  const { triggerQuickAction } = useOutletContext<{ triggerQuickAction: (action: string) => void }>();
  const { canAccess } = useAuth();

  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('name');
  const [expandedItemId, setExpandedItemId] = useState<number | null>(null);
  const [dense, setDense] = useState(false);

  // Add Item Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [newItemCat, setNewItemCat] = useState('grain');
  const [newItemUnit, setNewItemUnit] = useState('kg');
  const [newItemReorder, setNewItemReorder] = useState('20');
  const [newItemSafety, setNewItemSafety] = useState('10');
  const [newItemCost, setNewItemCost] = useState('50');
  const [newItemSupplier, setNewItemSupplier] = useState('');
  const [newItemLocation, setNewItemLocation] = useState('');
  const [newItemQty, setNewItemQty] = useState('25');

  const fetchItems = async () => {
    try {
      let url = `/items?sort_by=${sortBy}`;
      if (selectedCategory !== 'all') url += `&category=${selectedCategory}`;
      if (statusFilter !== 'all') url += `&status_filter=${statusFilter}`;
      if (search) url += `&search=${encodeURIComponent(search)}`;

      const res = await apiFetch<any[]>(url);
      setItems(res);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
    const handleRefresh = () => fetchItems();
    window.addEventListener('kitcheniq-refresh', handleRefresh);
    return () => window.removeEventListener('kitcheniq-refresh', handleRefresh);
  }, [selectedCategory, statusFilter, sortBy, search]);

  const handleExportCsv = () => {
    window.open('http://127.0.0.1:8000/api/v1/items/export/csv', '_blank');
  };

  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/items', {
        method: 'POST',
        body: JSON.stringify({
          name: newItemName,
          category: newItemCat,
          unit: newItemUnit,
          reorder_level: parseFloat(newItemReorder),
          safety_stock: parseFloat(newItemSafety),
          cost_per_unit: parseFloat(newItemCost),
          preferred_supplier: newItemSupplier,
          storage_location: newItemLocation,
          initial_quantity: parseFloat(newItemQty),
        }),
      });
      setShowAddModal(false);
      fetchItems();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const categories = ['all', 'grain', 'pulse', 'dairy', 'vegetable', 'oil', 'spice', 'beverage', 'condiment'];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'in_stock':
        return <Badge status="healthy">In Stock</Badge>;
      case 'low':
        return <Badge status="warning">Low Stock</Badge>;
      case 'critical':
        return <Badge status="critical">Critical Buffer</Badge>;
      case 'expiring_soon':
        return <Badge status="warning">Expiring Soon</Badge>;
      case 'expired':
        return <Badge status="critical">Expired Batch</Badge>;
      case 'out_of_stock':
        return <Badge status="neutral">Out of Stock</Badge>;
      default:
        return <Badge status="neutral">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Inventory Master"
        description="Catalog of 60+ institutional food items, batch-level expiry timestamps, and reorder thresholds"
        primaryAction={
          <Button
            variant="primary"
            size="md"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => triggerQuickAction('receive_stock')}
          >
            Receive Stock
          </Button>
        }
        secondaryActions={
          <div className="flex items-center gap-2.5">
            <Button
              variant="secondary"
              size="md"
              icon={<Download className="w-3.5 h-3.5" />}
              onClick={handleExportCsv}
            >
              Export CSV
            </Button>
            {canAccess(['admin', 'kitchen_manager']) && (
              <Button
                variant="outline"
                size="md"
                icon={<Plus className="w-3.5 h-3.5" />}
                onClick={() => setShowAddModal(true)}
              >
                Add Item
              </Button>
            )}
          </div>
        }
      />

      {/* Unified Toolbar */}
      <Card className="p-3.5">
        <div className="flex flex-col lg:flex-row gap-3 items-center justify-between">
          {/* Search */}
          <div className="w-full lg:w-80">
            <Input
              containerClassName="w-full"
              placeholder="Search items, codes, suppliers..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              icon={<Search className="w-3.5 h-3.5" />}
              actionRight={search ? (
                <button onClick={() => setSearch('')} className="text-[#9CA3AF] hover:text-[#111827] cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : undefined}
            />
          </div>

          {/* Filter Controls */}
          <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto justify-end">
            {/* Category Dropdown */}
            <Select
              containerClassName="w-36"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c === 'all' ? 'All Categories' : c.charAt(0).toUpperCase() + c.slice(1)}
                </option>
              ))}
            </Select>

            {/* Status Dropdown */}
            <Select
              containerClassName="w-36"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Statuses</option>
              <option value="in_stock">In Stock</option>
              <option value="low">Low Stock</option>
              <option value="critical">Critical Buffer</option>
              <option value="expiring_soon">Expiring Soon</option>
              <option value="expired">Expired Batch</option>
              <option value="out_of_stock">Out of Stock</option>
            </Select>

            {/* Sort Dropdown */}
            <Select
              containerClassName="w-40"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="name">Sort: Name (A-Z)</option>
              <option value="usable_stock">Sort: Stock Level</option>
              <option value="category">Sort: Category</option>
              <option value="reorder_level">Sort: Reorder Point</option>
            </Select>

            {/* Density Toggle */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setDense(!dense)}
              className="text-[#5B6472]"
              title="Toggle Row Density"
              icon={<SlidersHorizontal className="w-3.5 h-3.5" />}
            >
              {dense ? 'Comfortable' : 'Compact'}
            </Button>
          </div>
        </div>
      </Card>

      {/* Main Table Container */}
      <Card className="overflow-hidden">
        {loading ? (
          <TableSkeleton rows={8} columns={7} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<Package className="w-6 h-6" />}
            title="No inventory items found"
            description="No items match your active search and status filter criteria."
            action={{
              label: 'Reset Filters',
              onClick: () => {
                setSearch('');
                setSelectedCategory('all');
                setStatusFilter('all');
              },
            }}
          />
        ) : (
          <div>
            <Table>
              <TableHeader className="sticky top-0 z-10">
                <TableRow>
                  <TableHead>Item & Code</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead align="right">Usable Stock</TableHead>
                  <TableHead align="right">Reorder Level</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead align="right">Valuation</TableHead>
                  <TableHead>Storage Bay</TableHead>
                  <TableHead align="right">Batches</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => {
                  const isExpanded = expandedItemId === item.id;
                  const rowPadding = dense ? 'py-2 px-4' : 'py-3.5 px-4';

                  return (
                    <React.Fragment key={item.id}>
                      <TableRow
                        onClick={() => setExpandedItemId(isExpanded ? null : item.id)}
                        className={`cursor-pointer ${isExpanded ? 'bg-[#F9FAFB]' : ''}`}
                      >
                        <TableCell className={rowPadding}>
                          <div className="flex items-center gap-3">
                            <IngredientIcon name={item.name} category={item.category} size="md" />
                            <div>
                              <div className="font-semibold text-neutral-900 text-sm">
                                {item.name}
                              </div>
                              <div className="text-xs text-neutral-500 font-mono mt-0.5">
                                {item.code || `ITM-${item.id}`}
                              </div>
                            </div>
                          </div>
                        </TableCell>

                        <TableCell className={rowPadding}>
                          <span className="capitalize text-[#4B5563] text-xs font-medium">
                            {item.category}
                          </span>
                        </TableCell>

                        <TableCell numeric className={rowPadding}>
                          <span className="font-semibold text-[#111827]">
                            {item.usable_stock}
                          </span>
                          <span className="text-xs text-[#8A92A0] ml-1">
                            {item.unit}
                          </span>
                        </TableCell>

                        <TableCell numeric className={rowPadding}>
                          <span className="text-[#5B6472]">
                            {item.reorder_level} {item.unit}
                          </span>
                        </TableCell>

                        <TableCell className={rowPadding}>
                          {getStatusBadge(item.status)}
                        </TableCell>

                        <TableCell numeric className={rowPadding}>
                          <span className="font-semibold text-[#111827]">
                            ₹{Math.round(item.stock_value || 0).toLocaleString('en-IN')}
                          </span>
                        </TableCell>

                        <TableCell className={rowPadding}>
                          <span className="text-[#5B6472] text-xs flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-[#9CA3AF]" />
                            <span>{item.storage_location || 'General Store'}</span>
                          </span>
                        </TableCell>

                        <TableCell align="right" className={rowPadding}>
                          <span className="inline-flex items-center gap-1.5 text-[#5B6472] font-medium text-xs group-hover:text-accent-600">
                            <span>{item.batches?.length || 0}</span>
                            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                          </span>
                        </TableCell>
                      </TableRow>

                      {/* Inline Expandable Batches Sub-Table */}
                      {isExpanded && (
                        <TableRow className="bg-[#F9FAFB] hover:bg-[#F9FAFB]">
                          <TableCell colSpan={8} className="p-0 border-y border-[#E8E8E4]">
                            <div className="p-5 bg-[#F9FAFB] space-y-3">
                              <div className="flex items-center justify-between text-xs font-semibold text-[#374151] pb-1">
                                <span>Active FEFO Batches for {item.name} (Ordered by Earliest Expiry):</span>
                                <span className="text-xs font-normal text-neutral-500">
                                  Preferred Supplier: {item.preferred_supplier || 'Central Mandi / KMF'}
                                </span>
                              </div>

                              {(!item.batches || item.batches.length === 0) ? (
                                <div className="p-6 text-center text-xs text-[#8A92A0] bg-white rounded-lg border border-[#E8E8E4]">
                                  No active batches recorded for this item.
                                </div>
                              ) : (
                                <div className="rounded-lg border border-[#E8E8E4] overflow-hidden bg-white shadow-xs">
                                  <table className="w-full text-left text-xs">
                                    <thead className="bg-[#F9FAFB] border-b border-[#E8E8E4] text-[#5B6472] font-semibold text-xs">
                                      <tr>
                                        <th className="py-2.5 px-3.5">Batch Number</th>
                                        <th className="py-2.5 px-3.5">Received Date</th>
                                        <th className="py-2.5 px-3.5">Expiry Date</th>
                                        <th className="py-2.5 px-3.5">Days Remaining</th>
                                        <th className="py-2.5 px-3.5 text-right">Available Quantity</th>
                                        <th className="py-2.5 px-3.5">Bay Location</th>
                                        <th className="py-2.5 px-3.5 text-right">Unit Cost</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#F0F0EE]">
                                      {item.batches.map((b: any) => {
                                        const days = b.days_until_expiry;
                                        return (
                                          <tr key={b.id} className="hover:bg-[#F9FAFB]">
                                            <td className="py-2.5 px-3.5">
                                              <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-[#F3F4F6] text-[#374151] border border-[#E5E7EB]">
                                                #{b.batch_number}
                                              </span>
                                            </td>
                                            <td className="py-2.5 px-3.5 text-[#5B6472] tabular-nums">
                                              {b.received_date}
                                            </td>
                                            <td className="py-2.5 px-3.5 text-[#111827] tabular-nums font-medium">
                                              {b.expiry_date}
                                            </td>
                                            <td className="py-2.5 px-3.5">
                                              <span className={`inline-flex items-center gap-1.5 font-medium ${
                                                days < 0 ? 'text-red-700 font-bold' :
                                                days <= 3 ? 'text-rose-700' :
                                                days <= 7 ? 'text-amber-700' :
                                                'text-emerald-700'
                                              }`}>
                                                <StatusDot status={days < 0 || days <= 3 ? 'critical' : days <= 7 ? 'warning' : 'healthy'} />
                                                <span>{days < 0 ? 'Expired' : `${days}d left`}</span>
                                              </span>
                                            </td>
                                            <td className="py-2.5 px-3.5 text-right font-semibold text-[#111827] tabular-nums">
                                              {b.quantity} {item.unit}
                                            </td>
                                            <td className="py-2.5 px-3.5 text-[#5B6472]">
                                              {b.storage_location || item.storage_location || 'Bay 1'}
                                            </td>
                                            <td className="py-2.5 px-3.5 text-right text-[#5B6472] tabular-nums">
                                              ₹{b.cost_per_unit || item.cost_per_unit}
                                            </td>
                                          </tr>
                                        );
                                      })}
                                    </tbody>
                                  </table>
                                </div>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </React.Fragment>
                  );
                })}
              </TableBody>
            </Table>
            <div className="px-5 py-3 border-t border-[#E8E8E4] flex items-center justify-between text-xs text-[#5B6472] bg-white">
              <span>Showing {items.length} inventory items</span>
              <span className="text-xs text-neutral-500">Click any row to inspect active batches</span>
            </div>
          </div>
        )}
      </Card>

      {/* Add Item Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-lg bg-white border border-[#E8E8E4] rounded-2xl shadow-[0_20px_40px_-15px_rgba(16,24,40,0.15)] p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#F0F0EE]">
              <h3 className="font-semibold text-sm text-[#111827]">
                Register New Catalog Item
              </h3>
              <button onClick={() => setShowAddModal(false)} className="text-[#9CA3AF] hover:text-[#111827] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateItem} className="space-y-4">
              <Input
                label="Item Name *"
                placeholder="e.g. Sona Masoori Raw Rice"
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                required
              />

              <div className="grid grid-cols-2 gap-3.5">
                <Select
                  label="Category"
                  value={newItemCat}
                  onChange={(e) => setNewItemCat(e.target.value)}
                >
                  {categories.filter(c => c !== 'all').map(c => (
                    <option key={c} value={c}>{c.toUpperCase()}</option>
                  ))}
                </Select>
                <Input
                  label="Unit of Measurement"
                  value={newItemUnit}
                  onChange={(e) => setNewItemUnit(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <Input
                  label="Reorder Level"
                  type="number"
                  value={newItemReorder}
                  onChange={(e) => setNewItemReorder(e.target.value)}
                />
                <Input
                  label="Safety Stock"
                  type="number"
                  value={newItemSafety}
                  onChange={(e) => setNewItemSafety(e.target.value)}
                />
                <Input
                  label="Unit Cost (₹)"
                  type="number"
                  value={newItemCost}
                  onChange={(e) => setNewItemCost(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <Input
                  label="Preferred Supplier"
                  placeholder="e.g. Karnataka Milk Federation"
                  value={newItemSupplier}
                  onChange={(e) => setNewItemSupplier(e.target.value)}
                />
                <Input
                  label="Storage Bay"
                  placeholder="e.g. Dry Store Bay 2"
                  value={newItemLocation}
                  onChange={(e) => setNewItemLocation(e.target.value)}
                />
              </div>

              <div className="pt-3 flex justify-end gap-2.5 border-t border-[#F0F0EE]">
                <Button variant="ghost" size="md" type="button" onClick={() => setShowAddModal(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="md" type="submit">
                  Save Catalog Item
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
