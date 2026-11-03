import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Shield, Lock, Mail, ArrowRight, CheckCircle2, 
  Sparkles, Layers, ArrowDownRight, Package, Clock 
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Button, Input, Card, Badge, StatusDot } from '../components/ui';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login, switchDemoRole } = useAuth();
  const [email, setEmail] = useState('manager@kitcheniq.edu');
  const [password, setPassword] = useState('manager123');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      await login(email, password);
      navigate('/app/dashboard');
    } catch (err: any) {
      setError(err.message || 'Invalid credentials. Please verify your email and password.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoSwitch = async (role: 'admin' | 'manager' | 'staff') => {
    setError(null);
    setIsLoading(true);
    try {
      await switchDemoRole(role);
      navigate('/app/dashboard');
    } catch (err: any) {
      setError(err.message || 'Failed to switch demo account.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex bg-white text-neutral-900">
      {/* Left Pane: Login Form */}
      <div className="flex-1 flex flex-col justify-between p-6 sm:p-12 lg:p-16 max-w-xl mx-auto lg:mx-0">
        <div>
          {/* Logo Mark */}
          <div className="flex items-center gap-3 mb-10">
            <div className="w-9 h-9 rounded-xl bg-accent-600 flex items-center justify-center text-white shadow-xs">
              <Layers className="w-5 h-5 stroke-[1.75]" />
            </div>
            <div>
              <div className="text-base font-bold text-neutral-900 tracking-tight leading-none flex items-center gap-2">
                <span>KitchenIQ</span>
                <span className="text-xs font-medium text-neutral-500 px-1.5 py-0.2 rounded bg-neutral-100 border border-neutral-200/60">
                  v2.0
                </span>
              </div>
              <p className="text-xs text-neutral-500 mt-1">BMSIT&M Dining Complex</p>
            </div>
          </div>

          <div className="space-y-2 mb-8">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900">
              Sign in to your station
            </h1>
            <p className="text-sm text-neutral-500">
              Access institutional dining inventory, FEFO dispatch, and demand telemetry.
            </p>
          </div>

          {error && (
            <div className="mb-6 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Staff Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. manager@kitcheniq.edu"
              icon={<Mail className="w-4 h-4 text-neutral-400" />}
              required
            />

            <Input
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              icon={<Lock className="w-4 h-4 text-neutral-400" />}
              required
            />

            <Button
              type="submit"
              variant="primary"
              size="md"
              className="w-full justify-center h-10 mt-2"
              loading={isLoading}
              icon={<ArrowRight className="w-4 h-4" />}
            >
              Sign In to KitchenIQ
            </Button>
          </form>

          {/* Quick Demo Role Switcher */}
          <div className="mt-8 pt-6 border-t border-neutral-100 space-y-3">
            <div className="text-xs font-semibold text-neutral-600 uppercase tracking-wider">
              1-Click Demo Accounts
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleDemoSwitch('manager')}
                className="p-2.5 rounded-lg border border-neutral-200 bg-neutral-50 hover:bg-neutral-100/80 transition-all text-left cursor-pointer"
              >
                <div className="text-xs font-semibold text-neutral-900">Manager</div>
                <div className="text-xs text-neutral-500">Approval & Menu</div>
              </button>

              <button
                type="button"
                onClick={() => handleDemoSwitch('staff')}
                className="p-2.5 rounded-lg border border-neutral-200 bg-neutral-50 hover:bg-neutral-100/80 transition-all text-left cursor-pointer"
              >
                <div className="text-xs font-semibold text-neutral-900">Store Staff</div>
                <div className="text-xs text-neutral-500">FEFO & Stock</div>
              </button>

              <button
                type="button"
                onClick={() => handleDemoSwitch('admin')}
                className="p-2.5 rounded-lg border border-neutral-200 bg-neutral-50 hover:bg-neutral-100/80 transition-all text-left cursor-pointer"
              >
                <div className="text-xs font-semibold text-neutral-900">Admin</div>
                <div className="text-xs text-neutral-500">All Privileges</div>
              </button>
            </div>
          </div>
        </div>

        {/* Academic Footer */}
        <div className="pt-8 text-xs text-neutral-400 leading-relaxed border-t border-neutral-100 mt-8">
          Dept. of Computer Science & Business Systems • BMSIT&M Bengaluru • Academic Year 2026-27
        </div>
      </div>

      {/* Right Pane: Calm Product Preview */}
      <div className="hidden lg:flex flex-1 bg-neutral-50/80 border-l border-neutral-200/80 p-12 xl:p-16 flex-col justify-between items-center relative overflow-hidden">
        {/* Subtle grid pattern background */}
        <div className="absolute inset-0 bg-[radial-gradient(#E5E7EB_1px,transparent_1px)] [background-size:16px_16px] opacity-40 pointer-events-none" />

        <div className="w-full max-w-lg z-10 space-y-6">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-accent-50 text-accent-700 border border-accent-100 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              FEFO Priority Issuing Engine
            </span>
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-bold tracking-tight text-neutral-900">
              Institutional Dining Operations
            </h2>
            <p className="text-xs text-neutral-500 leading-relaxed">
              Real-time batch tracking, time-to-spoilage surveillance, and automated reorder alerts for high-volume student kitchens.
            </p>
          </div>

          {/* Product Snapshot Card */}
          <div className="bg-white rounded-2xl border border-neutral-200/90 shadow-sm p-5 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <div>
                <div className="text-xs font-semibold text-neutral-900">Live Dining Telemetry</div>
                <div className="text-xs text-neutral-500">480 Active Diners • BMSIT&M Mess</div>
              </div>
              <Badge status="healthy">Operational</Badge>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-2.5 rounded-xl bg-neutral-50 border border-neutral-200/60">
                <div className="text-xs text-neutral-500">Usable Stock</div>
                <div className="text-base font-bold text-neutral-900 tabular-nums">₹3.58L</div>
              </div>
              <div className="p-2.5 rounded-xl bg-neutral-50 border border-neutral-200/60">
                <div className="text-xs text-neutral-500">Near Expiry</div>
                <div className="text-base font-bold text-amber-700 tabular-nums">17 batches</div>
              </div>
              <div className="p-2.5 rounded-xl bg-neutral-50 border border-neutral-200/60">
                <div className="text-xs text-neutral-500">FEFO Rate</div>
                <div className="text-base font-bold text-emerald-700 tabular-nums">100%</div>
              </div>
            </div>

            {/* Mini Pick Queue */}
            <div className="space-y-2 pt-1">
              <div className="text-xs font-semibold text-neutral-700">Top Priority Dispatch</div>
              <div className="space-y-1.5 text-xs">
                <div className="p-2.5 rounded-lg border border-neutral-200/70 bg-neutral-50/50 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <StatusDot status="critical" />
                    <span className="font-medium text-neutral-900">Pasteurized Cow Milk</span>
                    <span className="font-mono text-neutral-400">#B-1042</span>
                  </div>
                  <span className="font-semibold text-neutral-900 tabular-nums">144 L</span>
                </div>

                <div className="p-2.5 rounded-lg border border-neutral-200/70 bg-neutral-50/50 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <StatusDot status="warning" />
                    <span className="font-medium text-neutral-900">Fresh Malai Paneer</span>
                    <span className="font-mono text-neutral-400">#B-1046</span>
                  </div>
                  <span className="font-semibold text-neutral-900 tabular-nums">54 kg</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="w-full max-w-lg z-10 text-xs text-neutral-500 flex items-center justify-between">
          <span>Targeting SDG 12 & SDG 2 Zero Waste</span>
          <span className="font-mono text-neutral-400">v2.0-STABLE</span>
        </div>
      </div>
    </div>
  );
};
