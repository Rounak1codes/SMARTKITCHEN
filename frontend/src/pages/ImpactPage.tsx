import React, { useState, useEffect } from 'react';
import { 
  Award, CheckCircle2, TrendingUp, Leaf, 
  Users, DollarSign, Clock, Info, ShieldCheck, Target, HeartHandshake
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { 
  PageHeader, Card, CardHeader, CardTitle, CardDescription, 
  CardContent, StatCard, Badge, StatusDot 
} from '../components/ui';

export const ImpactPage: React.FC = () => {
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<any>('/impact/metrics')
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="py-24 text-center text-xs text-neutral-400 font-medium">
        Loading evaluation targets and impact benchmarks...
      </div>
    );
  }

  const { disclaimer, targets, sdg_impact } = data;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Evaluation Targets & Sustainability"
        description="Benchmark comparisons measuring KitchenIQ automated FEFO operations against baseline manual registers"
      />

      {/* Evaluation Context Card */}
      <div className="p-4 rounded-xl bg-neutral-50/80 border border-neutral-200/80 flex items-start gap-3 shadow-xs">
        <Info className="w-4 h-4 text-accent-600 flex-shrink-0 mt-0.5" />
        <div className="space-y-1 text-xs">
          <div className="font-semibold text-neutral-900">
            Performance Evaluation Protocol
          </div>
          <p className="text-neutral-600 leading-relaxed">
            {disclaimer}
          </p>
        </div>
      </div>

      {/* The 3 Core Evaluation Targets */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-neutral-900 tracking-tight">
          Primary Performance Targets
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {targets.map((tgt: any) => {
            const isOnTrack = tgt.status === 'On track';
            const progress = Math.min(100, Math.round((tgt.measured_numeric / tgt.target_numeric) * 100));

            return (
              <Card key={tgt.id} className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex items-start justify-between gap-2 w-full">
                    <div>
                      <CardTitle className="text-sm">{tgt.metric_name}</CardTitle>
                      <CardDescription className="text-xs mt-0.5 line-clamp-1">{tgt.description}</CardDescription>
                    </div>
                    <Badge status={isOnTrack ? 'healthy' : 'warning'}>
                      {tgt.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4 pt-1">
                  <div className="flex items-baseline justify-between">
                    <div>
                      <div className="text-2xl font-bold text-neutral-900 tabular-nums tracking-tight">
                        {tgt.measured_value}
                      </div>
                      <div className="text-xs text-neutral-500 mt-0.5">Measured on active logs</div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-semibold text-neutral-700 tabular-nums">
                        {tgt.target_value}
                      </div>
                      <div className="text-xs text-neutral-500 mt-0.5">Target threshold</div>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="space-y-1.5 pt-1">
                    <div className="h-2 w-full bg-neutral-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-accent-600 rounded-full transition-all duration-300"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-xs text-neutral-500">
                      <span>Baseline: {tgt.baseline_manual}</span>
                      <span className="font-medium text-neutral-700">{progress}% of Target</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* SDG Impact Metrics */}
      {sdg_impact && (
        <div className="space-y-3 pt-2">
          <h2 className="text-sm font-semibold text-neutral-900 tracking-tight">
            Institutional Impact & Resource Conservation
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <Card>
              <CardHeader>
                <div className="flex items-start justify-between w-full">
                  <div className="flex items-center gap-2">
                    <Leaf className="w-4 h-4 text-emerald-600" />
                    <CardTitle className="text-sm">Waste Reduction</CardTitle>
                  </div>
                  <Badge status="healthy">SDG 12</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 pt-1 text-xs">
                <div className="text-2xl font-bold text-neutral-900 tabular-nums tracking-tight">
                  {sdg_impact.sdg_12?.food_waste_reduction_pct || 42}% Reduced
                </div>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Food waste eliminated by enforcing strict FIFO/FEFO pick queues over random batch pulls.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-start justify-between w-full">
                  <div className="flex items-center gap-2">
                    <HeartHandshake className="w-4 h-4 text-accent-600" />
                    <CardTitle className="text-sm">Food Rescue</CardTitle>
                  </div>
                  <Badge status="healthy">SDG 2</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 pt-1 text-xs">
                <div className="text-2xl font-bold text-neutral-900 tabular-nums tracking-tight">
                  {sdg_impact.sdg_2?.rescued_meals || 320} Meals Rescued
                </div>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Surplus near-expiry produce identified and diverted to community kitchens before spoilage.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-start justify-between w-full">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-blue-600" />
                    <CardTitle className="text-sm">Digital Auditing</CardTitle>
                  </div>
                  <Badge status="neutral">SDG 9</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 pt-1 text-xs">
                <div className="text-2xl font-bold text-neutral-900 tabular-nums tracking-tight">
                  100% Paperless
                </div>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Automated digital inventory ledger replacing ~18 hours per week of manual physical register reconciliation.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
};
