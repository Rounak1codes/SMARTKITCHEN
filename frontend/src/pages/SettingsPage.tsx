import React, { useState, useEffect } from 'react';
import { 
  Settings, Users, Shield, RefreshCw, AlertTriangle, 
  CheckCircle2, Lock, Save 
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { 
  PageHeader, Card, CardHeader, CardTitle, CardDescription, 
  CardContent, Button, Input, Table, TableHeader, TableBody, 
  TableRow, TableHead, TableCell, Badge, StatusDot 
} from '../components/ui';

export const SettingsPage: React.FC = () => {
  const { user, canAccess } = useAuth();
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [usersList, setUsersList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isResetting, setIsResetting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  // Operational parameters state
  const [leadTime, setLeadTime] = useState('2');
  const [criticalWindow, setCriticalWindow] = useState('3');
  const [warningWindow, setWarningWindow] = useState('7');

  const fetchAdminData = async () => {
    try {
      const sRes = await apiFetch<Record<string, string>>('/admin/settings');
      setSettings(sRes);
      if (sRes.lead_time_buffer_days) setLeadTime(sRes.lead_time_buffer_days);
      if (sRes.expiry_critical_window) setCriticalWindow(sRes.expiry_critical_window);
      if (sRes.expiry_warning_window) setWarningWindow(sRes.expiry_warning_window);

      if (canAccess(['admin'])) {
        const uRes = await apiFetch<any[]>('/admin/users');
        setUsersList(uRes);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await apiFetch('/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({
          lead_time_buffer_days: leadTime,
          expiry_critical_window: criticalWindow,
          expiry_warning_window: warningWindow,
        }),
      });
      setSaveMessage('System operational parameters successfully saved.');
      setTimeout(() => setSaveMessage(null), 4000);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetDemoData = async () => {
    if (!confirm('This will wipe all transactions and restore pristine factory demo state with 60 items, batches, and 180-day consumption history. Proceed?')) {
      return;
    }
    setIsResetting(true);
    try {
      const res = await apiFetch<any>('/admin/reset-demo-data', { method: 'POST' });
      setSaveMessage(res.message);
      fetchAdminData();
      window.dispatchEvent(new Event('kitcheniq-refresh'));
      setTimeout(() => setSaveMessage(null), 6000);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Settings & Administration"
        description="Configure inventory lead buffers, expiry alert windows, user credentials, and factory demo data"
      />

      {saveMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-50/80 border border-emerald-200/80 text-xs text-emerald-800 flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span className="font-medium">{saveMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Thresholds & Operational Parameters */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Inventory & Alert Thresholds</CardTitle>
              <CardDescription className="text-xs mt-0.5">
                Parameters driving automated reorder formulas and FEFO urgency levels
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveSettings} className="space-y-4 text-xs">
              <Input
                label="Lead Time Buffer (Days)"
                type="number"
                value={leadTime}
                onChange={(e) => setLeadTime(e.target.value)}
                hint="Used in: Order = ForecastDemand(LeadTime) + SafetyStock - UsableStock"
              />

              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Critical Expiry Window (Days)"
                  type="number"
                  value={criticalWindow}
                  onChange={(e) => setCriticalWindow(e.target.value)}
                  hint="Urgent FEFO pick and donation trigger"
                />
                <Input
                  label="Warning Expiry Window (Days)"
                  type="number"
                  value={warningWindow}
                  onChange={(e) => setWarningWindow(e.target.value)}
                  hint="Flags batches for upcoming weekly menus"
                />
              </div>

              <div className="pt-3 flex items-center justify-between border-t border-neutral-100">
                {canAccess(['admin']) ? (
                  <Button
                    variant="primary"
                    size="sm"
                    type="submit"
                    loading={isSaving}
                    icon={<Save className="w-3.5 h-3.5" />}
                  >
                    Save Parameters
                  </Button>
                ) : (
                  <div className="text-xs text-neutral-500 italic">
                    Parameters view-only for {user?.role}. Admin role required to modify.
                  </div>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Demo Data Reset & Diagnostics */}
        <Card className="flex flex-col justify-between">
          <CardHeader>
            <div>
              <CardTitle>Factory Demo Data Reset</CardTitle>
              <CardDescription className="text-xs mt-0.5">
                Restore the database to pristine benchmark simulation state
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <p className="text-neutral-600 leading-relaxed">
              Reset all current transactions, stock deductions, and newly created POs back to the 
              pristine 60-item Indian institutional catalog with 180 days of realistic benchmark consumption logs.
            </p>

            <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200/80 text-xs text-amber-900 space-y-1">
              <div className="font-semibold flex items-center gap-1.5 text-amber-800">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Administrator Privileged Action</span>
              </div>
              <p className="text-xs text-amber-700">
                Wipes active mock transactions. Ideal before presentations, grading, or demonstration walk-throughs.
              </p>
            </div>

            <div className="pt-3 border-t border-neutral-100">
              {canAccess(['admin']) ? (
                <Button
                  variant="destructive"
                  size="sm"
                  type="button"
                  onClick={handleResetDemoData}
                  disabled={isResetting}
                  loading={isResetting}
                  icon={<RefreshCw className="w-3.5 h-3.5" />}
                >
                  Reset Demo Data to Factory State
                </Button>
              ) : (
                <div className="text-xs text-neutral-500 italic">
                  Switch to Administrator role to reset demo database.
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* User Management Section */}
      {canAccess(['admin']) && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Authorized Operators & Roles</CardTitle>
              <CardDescription className="text-xs mt-0.5">
                Active staff directory with role-based access permissions
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Staff Name</TableHead>
                  <TableHead>Email Address</TableHead>
                  <TableHead>Assigned Role</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {usersList.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className="font-medium text-neutral-900">
                      {u.name}
                    </TableCell>
                    <TableCell className="font-mono text-neutral-600 text-xs">
                      {u.email}
                    </TableCell>
                    <TableCell>
                      <span className="capitalize text-xs font-medium text-neutral-700 px-2 py-0.5 rounded bg-neutral-100 border border-neutral-200/60">
                        {u.role.replace('_', ' ')}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge status="healthy">Active</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
