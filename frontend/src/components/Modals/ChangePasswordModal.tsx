import React, { useState } from 'react';
import { Lock, Eye, EyeOff, AlertCircle, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button, Input } from '../ui';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  isForced?: boolean;
}

export const ChangePasswordModal: React.FC<Props> = ({ isOpen, onClose, isForced = false }) => {
  const { changePassword } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  if (!isOpen) return null;

  // Real-time password strength calculation
  const lengthValid = newPassword.length >= 10;
  const upperValid = /[A-Z]/.test(newPassword);
  const lowerValid = /[a-z]/.test(newPassword);
  const digitValid = /[0-9]/.test(newPassword);
  const specialValid = /[^A-Za-z0-9]/.test(newPassword);

  const passedCriteria = [lengthValid, upperValid, lowerValid, digitValid, specialValid].filter(Boolean).length;
  const strengthScore = passedCriteria; // 0 to 5

  const getStrengthMeta = () => {
    if (newPassword.length === 0) return { label: 'Empty', color: 'bg-neutral-200', pct: '0%' };
    if (strengthScore <= 2) return { label: 'Weak', color: 'bg-rose-500', pct: '30%' };
    if (strengthScore <= 4) return { label: 'Good', color: 'bg-amber-500', pct: '70%' };
    return { label: 'Strong', color: 'bg-emerald-600', pct: '100%' };
  };

  const strengthMeta = getStrengthMeta();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (newPassword !== confirmPassword) {
      setError('New passwords do not match.');
      return;
    }

    if (newPassword.length < 10) {
      setError('New password must be at least 10 characters long.');
      return;
    }

    if (strengthScore < 5) {
      setError('Please meet all password complexity requirements.');
      return;
    }

    setIsLoading(true);
    try {
      await changePassword(currentPassword, newPassword, confirmPassword);
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        onClose();
      }, 1200);
    } catch (err: any) {
      setError(err.message || 'Failed to change password. Please check your current password.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
      <div className="w-full max-w-md bg-white rounded-xl shadow-xl border border-[#E8E8E4] overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="px-6 pt-6 pb-4 border-b border-[#E8E8E4] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-accent-50 text-accent-600 flex items-center justify-center border border-accent-100">
              <ShieldCheck className="w-4 h-4 stroke-[2]" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-neutral-900 leading-tight">
                {isForced ? 'Password Update Required' : 'Change Password'}
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                {isForced
                  ? 'Your administrator required you to set a new password on your next login.'
                  : 'Update your station password to keep your account secure.'}
              </p>
            </div>
          </div>
          {!isForced && (
            <button
              onClick={onClose}
              className="text-neutral-400 hover:text-neutral-700 text-sm p-1 rounded-md transition-colors"
            >
              ✕
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div role="alert" aria-live="assertive" className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>Password updated successfully!</span>
            </div>
          )}

          {/* Current Password */}
          <div className="space-y-1">
            <label className="block text-xs font-medium text-neutral-700">Current Password</label>
            <div className="relative">
              <input
                type={showCurrent ? 'text' : 'password'}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                required
                className="w-full h-10 px-3 pr-10 text-sm bg-white border border-[#E5E7EB] rounded-lg text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-accent-500/20 focus:border-accent-500 transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowCurrent(!showCurrent)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 p-1"
                aria-label={showCurrent ? 'Hide password' : 'Show password'}
              >
                {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* New Password */}
          <div className="space-y-1">
            <label className="block text-xs font-medium text-neutral-700">New Password (Min 10 chars)</label>
            <div className="relative">
              <input
                type={showNew ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new strong password"
                required
                className="w-full h-10 px-3 pr-10 text-sm bg-white border border-[#E5E7EB] rounded-lg text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-accent-500/20 focus:border-accent-500 transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowNew(!showNew)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 p-1"
                aria-label={showNew ? 'Hide password' : 'Show password'}
              >
                {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {/* Strength Meter */}
            {newPassword.length > 0 && (
              <div className="pt-1.5 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-neutral-500">
                  <span>Strength</span>
                  <span className="font-medium text-neutral-700">{strengthMeta.label}</span>
                </div>
                <div className="h-1.5 w-full bg-neutral-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${strengthMeta.color} transition-all duration-200`}
                    style={{ width: strengthMeta.pct }}
                  />
                </div>
                <div className="grid grid-cols-2 gap-1 text-[11px] text-neutral-500 pt-1">
                  <span className={lengthValid ? 'text-emerald-700 font-medium' : ''}>✓ 10+ characters</span>
                  <span className={upperValid ? 'text-emerald-700 font-medium' : ''}>✓ Uppercase letter</span>
                  <span className={lowerValid ? 'text-emerald-700 font-medium' : ''}>✓ Lowercase letter</span>
                  <span className={digitValid && specialValid ? 'text-emerald-700 font-medium' : ''}>✓ Number & Symbol</span>
                </div>
              </div>
            )}
          </div>

          {/* Confirm Password */}
          <div className="space-y-1">
            <label className="block text-xs font-medium text-neutral-700">Confirm New Password</label>
            <div className="relative">
              <input
                type={showConfirm ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-type new password"
                required
                className="w-full h-10 px-3 pr-10 text-sm bg-white border border-[#E5E7EB] rounded-lg text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-accent-500/20 focus:border-accent-500 transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 p-1"
                aria-label={showConfirm ? 'Hide password' : 'Show password'}
              >
                {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="pt-3 flex items-center justify-end gap-2.5">
            {!isForced && (
              <Button type="button" variant="outline" onClick={onClose} disabled={isLoading}>
                Cancel
              </Button>
            )}
            <Button
              type="submit"
              variant="primary"
              disabled={isLoading || success || strengthScore < 5 || newPassword !== confirmPassword}
            >
              {isLoading ? 'Updating...' : 'Update Password'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

