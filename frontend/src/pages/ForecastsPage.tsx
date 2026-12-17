import React, { useState, useEffect } from 'react';
import { 
  RefreshCw, CheckCircle2 
} from 'lucide-react';
import { 
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, 
  CartesianGrid, Tooltip 
} from 'recharts';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { 
  PageHeader, Card, CardHeader, CardTitle, CardDescription, 
  CardContent, StatCard, Badge, Button, Select, Table, 
  TableHeader, TableBody, TableRow, TableHead, TableCell, StatusDot 
} from '../components/ui';

interface ForecastData {
  item_id: number;
  item_name: string;
  category: string;
  unit: string;
  best_model: string;
  models_evaluation: Array<{
    model_name: string;
    mae: number;
    rmse: number;
    description: string;
    is_best: boolean;
  }>;
  forecast_points: Array<{
    target_date: string;
    day_name: string;
    predicted_demand: number;
    confidence_lower: number;
    confidence_upper: number;
  }>;
  total_forecast_7d: number;
  total_forecast_14d: number;
  last_retrained_at: string;
}

export const ForecastsPage: React.FC = () => {
  const { canAccess } = useAuth();
  const [items, setItems] = useState<any[]>([]);
  const [selectedItemId, setSelectedItemId] = useState<number | null>(null);
  const [daysAhead, setDaysAhead] = useState<number>(14);
  const [forecastData, setForecastData] = useState<ForecastData | null>(null);
  const [loading, setLoading] = useState(false);
  const [isRetraining, setIsRetraining] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<any[]>('/items')
      .then((data) => {
        setItems(data);
        if (data.length > 0 && !selectedItemId) {
          setSelectedItemId(data[0].id);
        }
      })
      .catch(console.error);
  }, []);

  const fetchForecast = (itemId: number, days: number) => {
    setLoading(true);
    apiFetch<ForecastData>(`/forecasts/item/${itemId}?days_ahead=${days}`)
      .then(setForecastData)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (selectedItemId) {
      fetchForecast(selectedItemId, daysAhead);
    }
  }, [selectedItemId, daysAhead]);

  const handleRetrain = async () => {
    setIsRetraining(true);
    try {
      const res = await apiFetch<any>('/forecasts/retrain', { method: 'POST' });
      setToastMessage(res.message || 'Machine learning models retrained successfully.');
      if (selectedItemId) {
        fetchForecast(selectedItemId, daysAhead);
      }
      setTimeout(() => setToastMessage(null), 5000);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsRetraining(false);
    }
  };

  const selectedItem = items.find(i => i.id === selectedItemId);
  const totalDemand = forecastData 
    ? (daysAhead === 7 ? forecastData.total_forecast_7d : forecastData.total_forecast_14d)
    : 0;
  const avgDaily = forecastData 
    ? Math.round((totalDemand / daysAhead) * 10) / 10 
    : 0;

  // Format chart points with readable date labels
  const chartData = forecastData?.forecast_points.map(p => {
    const d = new Date(p.target_date);
    const dateLabel = isNaN(d.getTime()) 
      ? p.target_date 
      : d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
    return {
      ...p,
      displayDate: `${dateLabel} (${p.day_name.slice(0, 3)})`,
    };
  }) || [];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Forecasts"
        description="Expected demand per ingredient. Four models are compared per item and the most accurate one is used."
        primaryAction={
          canAccess(['admin']) ? (
            <Button
              variant="primary"
              size="sm"
              icon={<RefreshCw className={`w-3.5 h-3.5 ${isRetraining ? 'animate-spin' : ''}`} />}
              onClick={handleRetrain}
              loading={isRetraining}
            >
              Retrain ML Models
            </Button>
          ) : undefined
        }
      />

      {toastMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-50/80 border border-emerald-200/80 text-xs text-emerald-800 flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span className="font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Control Filter Bar */}
      <Card className="p-3.5">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <span className="text-xs text-neutral-600 font-medium whitespace-nowrap">Ingredient:</span>
            <Select
              containerClassName="w-72"
              value={String(selectedItemId || '')}
              onChange={(e) => setSelectedItemId(Number(e.target.value))}
            >
              {items.map((it) => (
                <option key={it.id} value={it.id}>
                  {it.name} ({it.category})
                </option>
              ))}
            </Select>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="text-xs text-neutral-600 font-medium whitespace-nowrap">Horizon:</span>
            <Select
              containerClassName="w-40"
              value={String(daysAhead)}
              onChange={(e) => setDaysAhead(Number(e.target.value))}
            >
              <option value="7">7 Days Ahead</option>
              <option value="14">14 Days Ahead</option>
            </Select>
          </div>
        </div>
      </Card>

      {/* Forecast Line Chart & Metric Summary */}
      {loading ? (
        <div className="h-64 rounded-xl bg-white border border-neutral-200/80 flex items-center justify-center text-xs text-cream-500 font-medium">
          Computing multi-model predictive forecast...
        </div>
      ) : forecastData ? (
        <div className="space-y-6">
          {/* Key Metrics Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <StatCard
              label="Selected Best Model"
              value={forecastData.best_model}
              statusDot="healthy"
              secondaryText="Lowest validation error (MAE)"
            />
            <StatCard
              label="Projected Total Demand"
              value={`${totalDemand.toLocaleString('en-IN')} ${selectedItem?.unit || 'kg'}`}
              secondaryText={`Over next ${daysAhead} days`}
            />
            <StatCard
              label="Daily Average Consumption"
              value={`${avgDaily.toLocaleString('en-IN')} ${selectedItem?.unit || 'kg'}`}
              secondaryText="Predicted daily demand rate"
            />
            <StatCard
              label="Safety Stock Buffer"
              value={`${selectedItem?.safety_stock || 0} ${selectedItem?.unit || 'kg'}`}
              secondaryText="Minimum lead-time buffer"
            />
          </div>

          {/* Projection Chart */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>
                  Projected Daily Demand: {selectedItem?.name} ({daysAhead}-Day Horizon)
                </CardTitle>
                <CardDescription className="text-xs mt-0.5">
                  Predicted quantity required for scheduled dining meal sessions ({selectedItem?.unit})
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="pt-2">
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height={260}>
                  <AreaChart data={chartData} margin={{ top: 12, right: 12, left: -14, bottom: 0 }}>
                    <defs>
                      <linearGradient id="forecastFill" x1="0" y1="0" x2="0" y2="1">
                        {/* Caramel wash under a chocolate line */}
                        <stop offset="0%" stopColor="#C9955F" stopOpacity={0.6} />
                        <stop offset="70%" stopColor="#D9BEA7" stopOpacity={0.18} />
                        <stop offset="100%" stopColor="#D9BEA7" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EADFCD" />
                    <XAxis 
                      dataKey="displayDate" 
                      tick={{ fontSize: 11, fill: '#74644F' }} 
                      axisLine={{ stroke: '#EADFCD' }} 
                      tickLine={false} 
                    />
                    <YAxis 
                      tick={{ fontSize: 11, fill: '#74644F' }} 
                      axisLine={false} 
                      tickLine={false} 
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#22160F',
                        borderRadius: '10px',
                        border: '1px solid #3A2417',
                        color: '#FBF5EA',
                        fontSize: '12px',
                        padding: '8px 12px',
                        boxShadow: '0 12px 24px -12px rgba(34, 22, 15, 0.5)',
                      }}
                      itemStyle={{ color: '#FBF5EA' }}
                      labelStyle={{ color: '#D9BEA7', marginBottom: 2 }}
                      cursor={{ stroke: '#BF9677', strokeWidth: 1, strokeDasharray: '4 4' }}
                      formatter={(val: any) => [`${val} ${selectedItem?.unit}`, 'Projected Demand']}
                    />
                    <Area 
                      isAnimationActive={false} 
                      type="monotone" 
                      dataKey="predicted_demand" 
                      stroke="#5C3B26"
                      strokeWidth={2.75}
                      strokeLinecap="round"
                      fill="url(#forecastFill)"
                      activeDot={{ r: 5, fill: '#5C3B26', stroke: '#FFFBF4', strokeWidth: 2.5 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Model Comparison Table */}
          <Card className="overflow-hidden">
            <CardHeader>
              <div>
                <CardTitle>Benchmarked Model Evaluation</CardTitle>
                <CardDescription className="text-xs mt-0.5">
                  Cross-validated performance metrics across the 4 trained Scikit-Learn pipelines
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Algorithm Pipeline</TableHead>
                    <TableHead>Pipeline Characteristics</TableHead>
                    <TableHead align="right">Mean Absolute Error (MAE)</TableHead>
                    <TableHead align="right">Root Mean Squared Error (RMSE)</TableHead>
                    <TableHead>Evaluation Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {forecastData.models_evaluation?.map((m, idx: number) => {
                    const isWinner = m.is_best;
                    return (
                      <TableRow key={idx} className={isWinner ? 'bg-neutral-50/70' : ''}>
                        <TableCell className="font-semibold text-neutral-900">
                          <div className="flex items-center gap-2">
                            <span>{m.model_name}</span>
                            {isWinner && <Badge status="healthy">Active Model</Badge>}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-neutral-500 max-w-xs">
                          {m.description}
                        </TableCell>
                        <TableCell numeric className="font-semibold text-neutral-900 tabular-nums">
                          {m.mae} {selectedItem?.unit}
                        </TableCell>
                        <TableCell numeric className="text-neutral-600 tabular-nums">
                          {m.rmse} {selectedItem?.unit}
                        </TableCell>
                        <TableCell>
                          {isWinner ? (
                            <span className="text-xs text-emerald-700 font-semibold flex items-center gap-1.5">
                              <StatusDot status="healthy" />
                              Selected
                            </span>
                          ) : (
                            <span className="text-xs text-cream-600">Benchmarked</span>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
};
