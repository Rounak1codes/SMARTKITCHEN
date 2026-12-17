import React, { useState, useEffect } from 'react';
import { 
  Calendar, Plus, Trash2, X 
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { 
  PageHeader, Card, CardHeader, CardTitle, CardDescription, 
  CardContent, Button, Input, Select, Badge, Table, 
  TableHeader, TableBody, TableRow, TableHead, TableCell, EmptyState 
} from '../components/ui';

const formatReadableDate = (dateStr: string): string => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
};

export const MenuPage: React.FC = () => {
  const { canAccess } = useAuth();
  const [plans, setPlans] = useState<any[]>([]);
  const [recipes, setRecipes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // New Meal Plan Modal
  const [showAddPlan, setShowAddPlan] = useState(false);
  const [planDate, setPlanDate] = useState(new Date().toISOString().split('T')[0]);
  const [mealType, setMealType] = useState('lunch');
  const [selectedRecipeId, setSelectedRecipeId] = useState<number | ''>('');
  const [plannedDiners, setPlannedDiners] = useState('480');

  const [inspectedPlan, setInspectedPlan] = useState<any | null>(null);

  const fetchMenuData = async () => {
    try {
      const pRes = await apiFetch<any[]>('/menu/plans?days=7');
      setPlans(pRes);
      if (pRes.length > 0 && !inspectedPlan) {
        setInspectedPlan(pRes[0]);
      }
      const rRes = await apiFetch<any[]>('/menu/recipes');
      setRecipes(rRes);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMenuData();
  }, []);

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecipeId) return;
    try {
      await apiFetch('/menu/plans', {
        method: 'POST',
        body: JSON.stringify({
          plan_date: planDate,
          meal_type: mealType,
          recipe_id: Number(selectedRecipeId),
          planned_diners: parseInt(plannedDiners) || 480,
          notes: 'Scheduled dining session',
        }),
      });
      setShowAddPlan(false);
      fetchMenuData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDeletePlan = async (id: number) => {
    if (!confirm('Are you sure you want to remove this planned meal session?')) return;
    try {
      await apiFetch(`/menu/plans/${id}`, { method: 'DELETE' });
      fetchMenuData();
      if (inspectedPlan?.id === id) setInspectedPlan(null);
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Group plans by Date
  const plansByDate: Record<string, any[]> = {};
  plans.forEach(p => {
    if (!plansByDate[p.plan_date]) plansByDate[p.plan_date] = [];
    plansByDate[p.plan_date].push(p);
  });

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Menu planner"
        description="Plan the week’s meals and see which ingredients you’ll be short of before the day arrives."
        primaryAction={
          canAccess(['admin', 'kitchen_manager']) ? (
            <Button
              variant="primary"
              size="md"
              icon={<Plus className="w-4 h-4" />}
              onClick={() => setShowAddPlan(true)}
            >
              Schedule Meal
            </Button>
          ) : undefined
        }
      />

      {/* Main Two-Pane Schedule Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Pane: 7-Day Schedule List */}
        <div className="lg:col-span-7 space-y-4">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Upcoming 7-Day Dining Schedule</CardTitle>
                <CardDescription>Scheduled Breakfast, Lunch, Snacks, and Dinner sessions</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-5 pt-3">
              {loading ? (
                <div className="py-12 text-center text-xs text-[#74644F]">Loading dining schedule...</div>
              ) : Object.keys(plansByDate).length === 0 ? (
                <EmptyState
                  icon={<Calendar className="w-6 h-6" />}
                  title="No meals scheduled"
                  description="No menu sessions scheduled for the upcoming 7-day period."
                  action={
                    canAccess(['admin', 'kitchen_manager']) ? {
                      label: 'Schedule a Meal',
                      onClick: () => setShowAddPlan(true),
                    } : undefined
                  }
                />
              ) : (
                Object.entries(plansByDate).map(([dateStr, dayPlans]) => (
                  <div key={dateStr} className="space-y-2.5">
                    <div className="text-xs font-semibold text-[#221A13] pb-1.5 border-b border-[#F5EDE0] flex items-center justify-between">
                      <span className="font-semibold">{formatReadableDate(dateStr)}</span>
                      <span className="text-xs font-normal text-neutral-500">
                        {dayPlans.length} meal session(s)
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {dayPlans.map((plan) => {
                        const isSelected = inspectedPlan?.id === plan.id;
                        return (
                          <div
                            key={plan.id}
                            onClick={() => setInspectedPlan(plan)}
                            className={`p-3.5 rounded-xl border text-xs cursor-pointer transition-all ${
                              isSelected
                                ? 'bg-accent-50/50 border-accent-500 shadow-sm'
                                : 'bg-white border-[#EADFCD] hover:border-[#D6C6AE] shadow-xs'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="capitalize font-semibold text-[#221A13]">
                                {plan.meal_type}
                              </span>
                              <span className="text-xs text-neutral-500 tabular-nums">
                                {plan.planned_diners} diners
                              </span>
                            </div>
                            <div className="text-xs text-[#463B2F] font-medium mt-1 truncate">
                              {plan.recipe_name}
                            </div>
                            <div className="flex items-center justify-between text-xs text-neutral-500 mt-2.5 pt-2 border-t border-[#F5EDE0]">
                              <span>Est. ₹{Math.round(plan.estimated_cost_inr || 0).toLocaleString('en-IN')}</span>
                              {canAccess(['admin']) && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeletePlan(plan.id);
                                  }}
                                  className="text-cream-500 hover:text-red-600 transition-colors cursor-pointer"
                                  title="Delete meal session"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Pane: Selected Session Ingredient Demands */}
        <div className="lg:col-span-5 lg:sticky lg:top-20 space-y-4">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Session Ingredient Demand</CardTitle>
                <CardDescription>
                  {inspectedPlan
                    ? `${inspectedPlan.recipe_name} (${inspectedPlan.meal_type} • ${formatReadableDate(inspectedPlan.plan_date)})`
                    : 'Select a meal session to inspect required ingredients'}
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {!inspectedPlan ? (
                <div className="p-8 text-center text-xs text-[#74644F]">
                  Select a planned meal from the calendar to inspect required ingredient batches.
                </div>
              ) : (
                <div className="divide-y divide-[#F5EDE0]">
                  <div className="p-3.5 bg-[#FCF8F1] text-xs flex justify-between">
                    <span className="text-[#5E5040]">Planned Attendance:</span>
                    <span className="font-semibold text-[#221A13] tabular-nums">
                      {inspectedPlan.planned_diners} Diners
                    </span>
                  </div>

                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Ingredient</TableHead>
                        <TableHead align="right">Required</TableHead>
                        <TableHead align="right">In Stock</TableHead>
                        <TableHead>Safety</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {!inspectedPlan.ingredients?.length && (
                        <TableRow>
                          <TableCell colSpan={4} className="py-6 text-center text-cream-600">
                            This meal has no recipe ingredients linked yet, so there's nothing to check against stock.
                          </TableCell>
                        </TableRow>
                      )}
                      {inspectedPlan.ingredients?.map((ing: any, i: number) => {
                        const isShort = (ing.current_stock || 0) < (ing.total_required || 0);
                        return (
                          <TableRow key={i}>
                            <TableCell className="font-medium text-[#221A13]">
                              {ing.item_name}
                            </TableCell>
                            <TableCell numeric className="font-semibold text-[#221A13]">
                              {ing.total_required} {ing.unit}
                            </TableCell>
                            <TableCell numeric className="tabular-nums text-[#5E5040]">
                              {ing.current_stock} {ing.unit}
                            </TableCell>
                            <TableCell>
                              {isShort ? (
                                <Badge status="critical">Shortfall</Badge>
                              ) : (
                                <Badge status="healthy">Covered</Badge>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Add Plan Modal */}
      {showAddPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 p-4">
          <div className="w-full max-w-md bg-white border border-[#EADFCD] rounded-2xl shadow-[0_20px_40px_-15px_rgba(34, 22, 15,0.15)] p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#F5EDE0]">
              <h3 className="font-semibold text-sm text-[#221A13]">
                Schedule Dining Session
              </h3>
              <button onClick={() => setShowAddPlan(false)} className="text-cream-500 hover:text-[#221A13] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreatePlan} className="space-y-4">
              <Input
                label="Date *"
                type="date"
                value={planDate}
                onChange={(e) => setPlanDate(e.target.value)}
                required
              />

              <div className="grid grid-cols-2 gap-3.5">
                <Select
                  label="Meal Session"
                  value={mealType}
                  onChange={(e) => setMealType(e.target.value)}
                >
                  <option value="breakfast">Breakfast</option>
                  <option value="lunch">Lunch</option>
                  <option value="snacks">Snacks</option>
                  <option value="dinner">Dinner</option>
                </Select>
                <Input
                  label="Diners Count"
                  type="number"
                  value={plannedDiners}
                  onChange={(e) => setPlannedDiners(e.target.value)}
                />
              </div>

              <Select
                label="Recipe / Menu Item *"
                value={selectedRecipeId}
                onChange={(e) => setSelectedRecipeId(e.target.value ? Number(e.target.value) : '')}
                required
              >
                <option value="">-- Choose Recipe --</option>
                {recipes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.category})
                  </option>
                ))}
              </Select>

              <div className="pt-3 flex justify-end gap-2.5 border-t border-[#F5EDE0]">
                <Button variant="ghost" size="md" type="button" onClick={() => setShowAddPlan(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="md" type="submit" disabled={!selectedRecipeId}>
                  Save Plan
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
