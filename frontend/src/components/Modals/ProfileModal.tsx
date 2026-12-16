import React, { useState } from 'react';
import { 
  X, User, Mail, Shield, KeyRound, LogOut, Calendar, 
  CheckCircle2, Clock
} from 'lucide-react';
import { useAuth, type UserRole } from '../../context/AuthContext';
import { Button } from '../ui/Button';
import { ChangePasswordModal } from './ChangePasswordModal';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogout: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({ isOpen, onClose, onLogout }) => {
  const { user, role } = useAuth();
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  if (!isOpen) return null;

  const roleConfig: Record<UserRole, { label: string; badgeColor: string }> = {
    administrator: { label: 'System Administrator', badgeColor: 'bg-purple-50 text-purple-700 border-purple-200' },
    kitchen_manager: { label: 'Kitchen Manager', badgeColor: 'bg-[#F0E3DA] text-[#5C3A28] border-[#E0C8B8]' },
    store_operator: { label: 'Store Operator', badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  };

  const currentRole = role || 'store_operator';
  const userInitial = user?.name ? user.name.charAt(0).toUpperCase() : 'U';

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <div 
          className="fixed inset-0 bg-black/25 backdrop-blur-[2px] transition-opacity"
          onClick={onClose}
          aria-hidden="true"
        />

        {/* Modal Window */}
        <div 
          role="dialog"
          aria-modal="true"
          aria-labelledby="profile-modal-title"
          className="relative w-full max-w-md rounded-2xl glass-card-strong border border-[var(--glass-stroke)] shadow-[var(--glass-shadow)] p-6 z-10 animate-in fade-in zoom-in-95 duration-150"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-200/60">
            <h2 id="profile-modal-title" className="text-base font-semibold text-[#1F1A17]">
              User Profile
            </h2>
            <button
              onClick={onClose}
              className="w-7 h-7 rounded-lg text-[#6B5F57] hover:text-[#1F1A17] hover:bg-white/70 flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Close profile"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Profile Card */}
          <div className="py-5 space-y-4">
            <div className="flex items-center gap-3.5">
              <div className="w-14 h-14 rounded-full bg-[#F0E3DA] text-[#5C3A28] border border-[#E0C8B8] flex items-center justify-center text-xl font-semibold select-none flex-shrink-0">
                {userInitial}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-base font-semibold text-[#1F1A17] truncate">
                  {user?.name || 'Staff User'}
                </div>
                <div className="text-xs text-[#6B5F57] truncate mt-0.5 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#8F837A]" />
                  <span>{user?.email || 'user@kitcheniq.local'}</span>
                </div>
                <div className="mt-2">
                  <span className={`inline-block text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${roleConfig[currentRole]?.badgeColor}`}>
                    {roleConfig[currentRole]?.label}
                  </span>
                </div>
              </div>
            </div>

            {/* Account Details Box */}
            <div className="rounded-xl border border-[var(--glass-stroke)] bg-white/50 p-3.5 space-y-2 text-xs">
              <div className="flex items-center justify-between text-[#6B5F57]">
                <span className="flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-[#8F837A]" />
                  <span>Account Status</span>
                </span>
                <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Active
                </span>
              </div>
              <div className="flex items-center justify-between text-[#6B5F57]">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#8F837A]" />
                  <span>Session Telemetry</span>
                </span>
                <span className="font-medium text-[#1F1A17]">Authenticated</span>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-200/60 flex items-center justify-between gap-3">
            <Button
              variant="outline"
              size="sm"
              icon={<KeyRound className="w-3.5 h-3.5" />}
              onClick={() => setShowPasswordModal(true)}
              className="flex-1 text-xs"
            >
              Change Password
            </Button>
            <Button
              variant="destructive"
              size="sm"
              icon={<LogOut className="w-3.5 h-3.5" />}
              onClick={() => {
                onClose();
                onLogout();
              }}
              className="text-xs"
            >
              Sign out
            </Button>
          </div>
        </div>
      </div>

      {/* Change Password Modal */}
      <ChangePasswordModal
        isOpen={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
        isForced={false}
      />
    </>
  );
};
