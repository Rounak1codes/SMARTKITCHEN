import React, { useState, useEffect } from 'react';
import { 
  RefreshCw, AlertTriangle, CheckCircle2, Save, Users, KeyRound, 
  Check, X, Copy, Trash2, UserPlus, Lock
} from 'lucide-react';
import { apiFetch, setAuthToken } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { 
  PageHeader, Card, CardHeader, CardTitle, CardDescription, 
  CardContent, Button, Input, Table, TableHeader, TableBody, 
  TableRow, TableHead, TableCell, Badge 
} from '../components/ui';

interface UserRecord {
  id: number;
  name: string;
  email: string;
  role: string;
  requested_role?: string;
  status: string;
  must_change_password: boolean;
  created_at: string;
  last_login_at?: string;
  approved_by?: string;
  approved_at?: string;
}

interface InviteRecord {
  id: number;
  role: string;
  created_by: string;
  created_at: string;
  expires_at: string;
  is_expired: boolean;
  is_used: boolean;
  used_by?: string;
  used_at?: string;
}

export const SettingsPage: React.FC = () => {
  const { user, canAccess } = useAuth();
  const isAdmin = canAccess(['administrator']);

  // Settings form states
  const [isResetting, setIsResetting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Operational parameters
  const [leadTime, setLeadTime] = useState('2');
  const [criticalWindow, setCriticalWindow] = useState('3');
  const [warningWindow, setWarningWindow] = useState('7');

  // User management states
  const [usersList, setUsersList] = useState<UserRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);

  // Invite codes states
  const [invitesList, setInvitesList] = useState<InviteRecord[]>([]);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteRole, setInviteRole] = useState<'store_operator' | 'kitchen_manager' | 'administrator'>('store_operator');
  const [inviteExpiryHours, setInviteExpiryHours] = useState(168); // 7 days
  const [generatedInviteCode, setGeneratedInviteCode] = useState<string | null>(null);
  const [isGeneratingInvite, setIsGeneratingInvite] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Temporary password reset display
  const [resetModalData, setResetModalData] = useState<{ userName: string; tempPass?: string } | null>(null);

  // Fetch settings & users
  const fetchSettings = async () => {
    try {
      const sRes = await apiFetch<Record<string, string>>('/admin/settings');
      if (sRes.lead_time_buffer_days) setLeadTime(sRes.lead_time_buffer_days);
      if (sRes.expiry_critical_window) setCriticalWindow(sRes.expiry_critical_window);
      if (sRes.expiry_warning_window) setWarningWindow(sRes.expiry_warning_window);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchUsers = async () => {
    if (!isAdmin) return;
    setIsLoadingUsers(true);
    try {
      const uRes = await apiFetch<UserRecord[]>('/admin/users');
      setUsersList(uRes);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoadingUsers(false);
    }
  };

  const fetchInvites = async () => {
    if (!isAdmin) return;
    try {
      const iRes = await apiFetch<InviteRecord[]>('/admin/invites');
      setInvitesList(iRes);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchSettings();
    if (isAdmin) {
      fetchUsers();
      fetchInvites();
    }
  }, [isAdmin]);

  const showNotification = (msg: string, isError: boolean = false) => {
    if (isError) {
      setErrorMessage(msg);
      setTimeout(() => setErrorMessage(null), 5000);
    } else {
      setStatusMessage(msg);
      setTimeout(() => setStatusMessage(null), 4000);
    }
  };

  // Operational settings save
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
      showNotification('System operational parameters successfully saved.');
    } catch (err: any) {
      showNotification(err.message, true);
    } finally {
      setIsSaving(false);
    }
  };

  // Reset demo data
  const handleResetDemoData = async () => {
    if (!confirm('This deletes everything in the demo kitchen, including accounts you added, and reloads the sample data. You will be signed out. Continue?')) {
      return;
    }
    setIsResetting(true);
    try {
      await apiFetch('/admin/reset-demo-data', { method: 'POST' });
      // The reset recreates the demo accounts, so the current session is no longer valid.
      setAuthToken(null);
      window.location.assign('/login?message=' + encodeURIComponent('Demo kitchen reset. Sign in with a demo account.'));
    } catch (err: any) {
      showNotification(err.message, true);
    } finally {
      setIsResetting(false);
    }
  };

  // User Actions: Approve pending user
  const handleApproveUser = async (userId: number, approvedRole?: string) => {
    try {
      await apiFetch(`/admin/users/${userId}/status`, {
        method: 'PUT',
        body: JSON.stringify({
          status: 'active',
          role: approvedRole,
        }),
      });
      showNotification('User successfully approved and activated.');
      fetchUsers();
    } catch (err: any) {
      showNotification(err.message, true);
    }
  };

  // User Actions: Reject pending user
  const handleRejectUser = async (userId: number) => {
    if (!confirm('Reject this registration request? The user will not be able to sign in.')) return;
    try {
      await apiFetch(`/admin/users/${userId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: 'rejected' }),
      });
      showNotification('Registration request rejected.');
      fetchUsers();
    } catch (err: any) {
      showNotification(err.message, true);
    }
  };

  // User Actions: Toggle disable/enable
  const handleToggleUserStatus = async (userRecord: UserRecord) => {
    const nextStatus = userRecord.status === 'active' ? 'disabled' : 'active';
    const actionWord = nextStatus === 'disabled' ? 'disable' : 'enable';
    if (!confirm(`Are you sure you want to ${actionWord} ${userRecord.name}?`)) return;

    try {
      await apiFetch(`/admin/users/${userRecord.id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus }),
      });
      showNotification(`User successfully ${actionWord}d.`);
      fetchUsers();
    } catch (err: any) {
      showNotification(err.message, true);
    }
  };

  // User Actions: Change Role
  const handleChangeRole = async (userId: number, newRole: string) => {
    try {
      await apiFetch(`/admin/users/${userId}/role`, {
        method: 'PUT',
        body: JSON.stringify({ role: newRole }),
      });
      showNotification('User role updated.');
      fetchUsers();
    } catch (err: any) {
      showNotification(err.message, true);
    }
  };

  // User Actions: Reset Password
  const handleResetPassword = async (userRecord: UserRecord) => {
    if (!confirm(`Reset password for ${userRecord.name}? A temporary password will be assigned and they will be forced to change it on their next login.`)) return;

    try {
      const res = await apiFetch<any>(`/admin/users/${userRecord.id}/reset-password`, {
        method: 'POST',
      });
      setResetModalData({
        userName: userRecord.name,
        tempPass: res.temporary_password,
      });
      fetchUsers();
    } catch (err: any) {
      showNotification(err.message, true);
    }
  };

  // Invite code creation
  const handleGenerateInvite = async () => {
    setIsGeneratingInvite(true);
    setCopiedCode(false);
    try {
      const res = await apiFetch<any>('/admin/invites', {
        method: 'POST',
        body: JSON.stringify({
          role: inviteRole,
          expires_in_days: Math.max(1, Math.round(inviteExpiryHours / 24)),
        }),
      });
      setGeneratedInviteCode(res.code);
      fetchInvites();
    } catch (err: any) {
      showNotification(err.message, true);
    } finally {
      setIsGeneratingInvite(false);
    }
  };

  // Revoke invite code
  const handleRevokeInvite = async (inviteId: number) => {
    if (!confirm('Revoke this invite code? It will no longer be valid for signups.')) return;
    try {
      await apiFetch(`/admin/invites/${inviteId}`, { method: 'DELETE' });
      showNotification('Invite code revoked.');
      fetchInvites();
    } catch (err: any) {
      showNotification(err.message, true);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 3000);
  };

  // Filtered users list
  const filteredUsers = usersList.filter(u => {
    if (statusFilter === 'all') return true;
    return u.status.toLowerCase() === statusFilter.toLowerCase();
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings & Administration"
        description="Configure inventory thresholds, manage staff accounts, and invite your team."
      />

      {statusMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span className="font-medium">{statusMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          <span className="font-medium">{errorMessage}</span>
        </div>
      )}

      {/* Operational Parameters & Demo Reset Grid */}
      <div className={`grid grid-cols-1 gap-6 items-start ${user?.is_demo_organization ? 'lg:grid-cols-2' : ''}`}>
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
                {isAdmin ? (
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
                    Parameters view-only for {user?.role}. Administrator role required to modify.
                  </div>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Demo Data Reset: only the demo kitchen can be reset */}
        {user?.is_demo_organization && (
        <Card className="flex flex-col justify-between">
          <CardHeader>
            <div>
              <CardTitle>Reset Demo Kitchen</CardTitle>
              <CardDescription className="text-xs mt-0.5">
                Reload the sample data in this demo kitchen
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
                Deletes everything in this demo kitchen, including accounts you added, then restores the demo logins. You will be signed out.
              </p>
            </div>

            <div className="pt-3 border-t border-neutral-100">
              {isAdmin ? (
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
                  Administrator role required to reset demo database.
                </div>
              )}
            </div>
          </CardContent>
        </Card>
        )}
      </div>

      {/* Admin User Management & Invite Code Section */}
      {isAdmin && (
        <div className="space-y-6">
          {/* User Management Section */}
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-accent-600" />
                    <span>User Directory & Access Control</span>
                  </CardTitle>
                  <CardDescription className="text-xs mt-0.5">
                    Approve pending signups, modify staff roles, force password resets, and manage account statuses.
                  </CardDescription>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowInviteModal(true)}
                    icon={<KeyRound className="w-3.5 h-3.5" />}
                  >
                    Invite Team Member
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={fetchUsers}
                    loading={isLoadingUsers}
                    icon={<RefreshCw className="w-3.5 h-3.5" />}
                  >
                    Refresh Users
                  </Button>
                </div>
              </div>

              {/* Status Filter Tabs */}
              <div className="flex items-center gap-1.5 pt-3 border-t border-neutral-100 overflow-x-auto">
                {(['all', 'pending', 'active', 'disabled', 'rejected'] as const).map((st) => {
                  const count = usersList.filter(u => st === 'all' || u.status.toLowerCase() === st).length;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors flex items-center gap-1.5 capitalize whitespace-nowrap ${
                        statusFilter === st
                          ? 'bg-accent-50 text-accent-700 border border-accent-200'
                          : 'text-neutral-600 hover:bg-neutral-100 border border-transparent'
                      }`}
                    >
                      <span>{st}</span>
                      <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                        statusFilter === st ? 'bg-accent-200/60 text-accent-800' : 'bg-neutral-200 text-neutral-600'
                      }`}>
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </CardHeader>

            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Staff Member</TableHead>
                      <TableHead>Role / Requested</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Account Flags</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredUsers.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-neutral-400 text-xs">
                          No users matching filter "{statusFilter}".
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredUsers.map((u) => {
                        const isSelf = u.id === user?.id;
                        const isPending = u.status === 'pending';

                        return (
                          <TableRow key={u.id}>
                            {/* Staff info */}
                            <TableCell>
                              <div className="font-medium text-neutral-900 flex items-center gap-1.5">
                                <span>{u.name}</span>
                                {isSelf && (
                                  <span className="text-[10px] font-semibold bg-accent-100 text-accent-800 px-1.5 py-0.2 rounded">
                                    You
                                  </span>
                                )}
                              </div>
                              <div className="font-mono text-neutral-500 text-xs">{u.email}</div>
                            </TableCell>

                            {/* Assigned or requested role */}
                            <TableCell>
                              {isPending ? (
                                <div className="space-y-0.5">
                                  <span className="text-[11px] font-medium text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 inline-block capitalize">
                                    Requested: {u.requested_role ? u.requested_role.replace('_', ' ') : 'Operator'}
                                  </span>
                                </div>
                              ) : (
                                <select
                                  value={u.role}
                                  disabled={isSelf}
                                  onChange={(e) => handleChangeRole(u.id, e.target.value)}
                                  className="text-xs border border-neutral-200 rounded-md px-2 py-1 bg-white text-neutral-800 font-medium focus:ring-1 focus:ring-accent-500 disabled:opacity-60 disabled:bg-neutral-50"
                                >
                                  <option value="store_operator">Store Operator</option>
                                  <option value="kitchen_manager">Kitchen Manager</option>
                                  <option value="administrator">Administrator</option>
                                </select>
                              )}
                            </TableCell>

                            {/* Status badge */}
                            <TableCell>
                              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full capitalize ${
                                u.status === 'active' 
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : u.status === 'pending'
                                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                  : u.status === 'disabled'
                                  ? 'bg-neutral-100 text-neutral-700 border border-neutral-300'
                                  : 'bg-rose-50 text-rose-700 border border-rose-200'
                              }`}>
                                {u.status}
                              </span>
                            </TableCell>

                            {/* Flags */}
                            <TableCell>
                              <div className="space-y-1 text-[11px]">
                                {u.must_change_password ? (
                                  <span className="text-amber-700 font-medium flex items-center gap-1">
                                    <AlertTriangle className="w-3 h-3" /> Password Reset Pending
                                  </span>
                                ) : (
                                  <span className="text-neutral-400">Regular</span>
                                )}
                              </div>
                            </TableCell>

                            {/* Action Buttons */}
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                {isPending ? (
                                  <>
                                    <Button
                                      variant="primary"
                                      size="sm"
                                      className="h-7 px-2.5 text-[11px] bg-emerald-600 hover:bg-emerald-700 text-white"
                                      onClick={() => handleApproveUser(u.id, u.requested_role || 'store_operator')}
                                      icon={<Check className="w-3 h-3" />}
                                    >
                                      Approve
                                    </Button>
                                    <Button
                                      variant="destructive"
                                      size="sm"
                                      className="h-7 px-2.5 text-[11px]"
                                      onClick={() => handleRejectUser(u.id)}
                                      icon={<X className="w-3 h-3" />}
                                    >
                                      Reject
                                    </Button>
                                  </>
                                ) : (
                                  <>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="h-7 px-2 text-[11px]"
                                      onClick={() => handleResetPassword(u)}
                                      title="Force password change"
                                      icon={<Lock className="w-3 h-3" />}
                                    >
                                      Reset
                                    </Button>

                                    {!isSelf && (
                                      <Button
                                        variant={u.status === 'active' ? 'outline' : 'primary'}
                                        size="sm"
                                        className="h-7 px-2.5 text-[11px]"
                                        onClick={() => handleToggleUserStatus(u)}
                                      >
                                        {u.status === 'active' ? 'Disable' : 'Enable'}
                                      </Button>
                                    )}
                                  </>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          {/* Invite Codes Management */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-amber-600" />
                    <span>Team Invites</span>
                  </CardTitle>
                  <CardDescription className="text-xs mt-0.5">
                    Each invite lets one person join your kitchen with the role you chose. Used or expired invites stop working.
                  </CardDescription>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setShowInviteModal(true)}
                  icon={<UserPlus className="w-3.5 h-3.5" />}
                >
                  Create Code
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Role</TableHead>
                    <TableHead>Created By</TableHead>
                    <TableHead>Expiry</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invitesList.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-6 text-neutral-400 text-xs">
                        No active or historical invite codes.
                      </TableCell>
                    </TableRow>
                  ) : (
                    invitesList.map((inv) => (
                      <TableRow key={inv.id}>
                        <TableCell className="font-semibold text-xs capitalize text-neutral-800">
                          {inv.role.replace('_', ' ')}
                        </TableCell>
                        <TableCell className="text-xs text-neutral-600">
                          {inv.created_by}
                        </TableCell>
                        <TableCell className="text-xs font-mono text-neutral-600">
                          {inv.expires_at ? new Date(inv.expires_at).toLocaleString() : 'Never'}
                        </TableCell>
                        <TableCell>
                          {inv.is_used ? (
                            <span className="text-[11px] font-semibold bg-neutral-100 text-neutral-700 px-2 py-0.5 rounded-full border border-neutral-200">
                              Used by {inv.used_by || 'User'}
                            </span>
                          ) : inv.is_expired ? (
                            <span className="text-[11px] font-semibold bg-rose-50 text-rose-700 px-2 py-0.5 rounded-full border border-rose-200">
                              Expired
                            </span>
                          ) : (
                            <span className="text-[11px] font-semibold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full border border-emerald-200">
                              Active / Ready
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          {!inv.is_used && !inv.is_expired && (
                            <Button
                              variant="destructive"
                              size="sm"
                              className="h-7 px-2 text-[11px]"
                              onClick={() => handleRevokeInvite(inv.id)}
                              icon={<Trash2 className="w-3 h-3" />}
                            >
                              Revoke
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Invite Code Generator Modal */}
      {showInviteModal && (
        <div className="fixed inset-0 z-50 bg-neutral-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-neutral-200 shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-accent-600" />
                <h3 className="text-base font-semibold text-neutral-900">Invite a Team Member</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowInviteModal(false);
                  setGeneratedInviteCode(null);
                }}
                className="text-neutral-400 hover:text-neutral-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {generatedInviteCode ? (
              <div className="space-y-4 py-2">
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-2">
                  <div className="font-semibold flex items-center gap-1.5 text-emerald-800">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Single-Use Invite Code Generated</span>
                  </div>
                  <p className="text-[11px] leading-relaxed">
                    Send this code (or the link below) to the person joining. They choose <strong>Join my team</strong> on the sign-up page and get the role you picked. It works once and is shown only now.
                  </p>
                </div>

                <div className="relative">
                  <div className="p-3 rounded-lg bg-neutral-100 font-mono text-sm font-semibold text-neutral-900 border border-neutral-300 break-all select-all">
                    {generatedInviteCode}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-2 w-full justify-center"
                    onClick={() => copyToClipboard(generatedInviteCode)}
                    icon={copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  >
                    {copiedCode ? 'Copied to Clipboard!' : 'Copy Code to Clipboard'}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-2 w-full justify-center"
                    onClick={() => copyToClipboard(`${window.location.origin}/signup?invite=${encodeURIComponent(generatedInviteCode)}`)}
                    icon={<Copy className="w-3.5 h-3.5" />}
                  >
                    Copy Sign-up Link
                  </Button>
                </div>

                <div className="pt-2">
                  <Button
                    variant="primary"
                    className="w-full justify-center"
                    onClick={() => {
                      setShowInviteModal(false);
                      setGeneratedInviteCode(null);
                    }}
                  >
                    Done
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-xs text-neutral-600 leading-relaxed">
                  People join your kitchen with a single-use invite. Pick the role they get and how long the invite stays valid.
                </p>

                <div>
                  <label htmlFor="invite-role" className="block text-xs font-semibold text-neutral-700 mb-1.5">
                    Role
                  </label>
                  <select
                    id="invite-role"
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as typeof inviteRole)}
                    className="w-full h-10 px-3 rounded-lg border border-neutral-300 text-xs bg-white text-neutral-900 focus:ring-2 focus:ring-accent-500/20 focus:border-accent-600"
                  >
                    <option value="store_operator">Store Operator: stock intake, FEFO issue, wastage</option>
                    <option value="kitchen_manager">Kitchen Manager: menus, forecasts, purchase orders</option>
                    <option value="administrator">Administrator: users, invites, settings</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                    Code Expiration Window
                  </label>
                  <select
                    value={inviteExpiryHours}
                    onChange={(e) => setInviteExpiryHours(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-lg border border-neutral-300 text-xs bg-white text-neutral-900 focus:ring-2 focus:ring-accent-500/20 focus:border-accent-600"
                  >
                    <option value={24}>24 Hours (1 Day)</option>
                    <option value={72}>72 Hours (3 Days)</option>
                    <option value={168}>7 Days (1 Week)</option>
                    <option value={720}>30 Days (1 Month)</option>
                  </select>
                </div>

                <div className="pt-3 flex items-center justify-end gap-2 border-t border-neutral-100">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowInviteModal(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    loading={isGeneratingInvite}
                    onClick={handleGenerateInvite}
                    icon={<KeyRound className="w-3.5 h-3.5" />}
                  >
                    Generate Code
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Password Reset Notification Modal */}
      {resetModalData && (
        <div className="fixed inset-0 z-50 bg-neutral-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-neutral-200 shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-neutral-100 text-emerald-800">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <h3 className="text-base font-semibold text-neutral-900">Password Reset Generated</h3>
            </div>

            <p className="text-xs text-neutral-600 leading-relaxed">
              Temporary password assigned for <strong>{resetModalData.userName}</strong>. They will be forced to choose a new password upon logging in.
            </p>

            <div className="p-3 rounded-lg bg-neutral-100 border border-neutral-300 font-mono text-sm font-semibold text-neutral-900 break-all select-all text-center">
              {resetModalData.tempPass}
            </div>

            <Button
              variant="outline"
              size="sm"
              className="w-full justify-center"
              onClick={() => copyToClipboard(resetModalData.tempPass || '')}
              icon={copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            >
              {copiedCode ? 'Copied Password!' : 'Copy Temporary Password'}
            </Button>

            <div className="pt-2">
              <Button
                variant="primary"
                className="w-full justify-center"
                onClick={() => setResetModalData(null)}
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
