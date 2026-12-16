import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  Lock, Mail, User, KeyRound, CheckCircle2, 
  AlertCircle, ArrowRight, Eye, EyeOff, Layers, ShieldCheck,
  Check, X
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { Button, KitchenIQLogo } from '../components/ui';

type SignupRole = 'store_operator' | 'kitchen_manager' | 'administrator';

interface PasswordCriteria {
  minLen: boolean;
  hasUpper: boolean;
  hasLower: boolean;
  hasNumberOrSpecial: boolean;
}

export const SignupPage: React.FC = () => {
  const navigate = useNavigate();

  useEffect(() => {
    document.title = 'KitchenIQ';
  }, []);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<SignupRole>('store_operator');
  const [inviteCode, setInviteCode] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingSuccess, setPendingSuccess] = useState(false);

  // Live password validation
  const criteria: PasswordCriteria = {
    minLen: password.length >= 10,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasNumberOrSpecial: /[^A-Za-z]/.test(password),
  };

  const strengthScore = [
    criteria.minLen,
    criteria.hasUpper,
    criteria.hasLower,
    criteria.hasNumberOrSpecial,
  ].filter(Boolean).length;

  const strengthLabel = 
    strengthScore === 4 ? 'Strong' :
    strengthScore === 3 ? 'Good' :
    strengthScore >= 1 ? 'Weak' : 'Too short';

  const strengthColor =
    strengthScore === 4 ? 'bg-emerald-500' :
    strengthScore === 3 ? 'bg-accent-500' :
    strengthScore === 2 ? 'bg-amber-500' : 'bg-rose-500';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    // Validation
    if (!name.trim()) {
      setErrorMessage('Please enter your full name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMessage('Please provide a valid institutional email address.');
      return;
    }
    if (password.length < 10) {
      setErrorMessage('Password must be at least 10 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }
    if (role === 'administrator' && !inviteCode.trim()) {
      setErrorMessage('An administrator invite code is required to create an Administrator account.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await apiFetch<any>('/auth/signup', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          role,
          invite_code: role === 'administrator' ? inviteCode.trim() : undefined,
        }),
      });

      if (response.status === 'pending') {
        // Pending approval flow
        setPendingSuccess(true);
      } else {
        // Admin active flow
        navigate('/login?message=Administrator account activated! Please sign in with your credentials.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Registration failed. Please check your information.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex bg-neutral-50 text-neutral-900 font-sans selection:bg-accent-100 selection:text-accent-900">
      {/* Left Column: Form Panel */}
      <div className="w-full lg:w-[500px] xl:w-[540px] flex-shrink-0 bg-white border-r border-neutral-200/80 flex flex-col justify-between p-6 sm:p-10 lg:p-12 shadow-sm min-h-screen">
        <div>
          {/* Logo & Brand */}
          <div className="mb-8">
            <KitchenIQLogo markSize={40} wordmarkClassName="text-[22px]" />
            <p className="text-xs text-neutral-500 mt-2">Smart Kitchen Inventory & FEFO Dispatch</p>
          </div>

          {/* Heading */}
          <div className="space-y-1.5 mb-6">
            <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
              Create an account
            </h1>
            <p className="text-xs text-neutral-500">
              Request station access or activate an administrator profile.
            </p>
          </div>

          {/* Pending Approval Confirmation View */}
          {pendingSuccess ? (
            <div className="space-y-5 py-4">
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-900 space-y-2">
                <div className="flex items-center gap-2 font-semibold text-sm text-emerald-800">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                  <span>Request Submitted Successfully</span>
                </div>
                <p className="text-xs text-emerald-700 leading-relaxed">
                  Your request was sent to an administrator. You cannot log in until an administrator approves your account.
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-neutral-50 border border-neutral-200 text-xs text-neutral-600 space-y-1">
                <div><strong>Requested Role:</strong> <span className="capitalize">{role.replace('_', ' ')}</span></div>
                <div><strong>Email:</strong> <span className="font-mono">{email}</span></div>
              </div>

              <div className="pt-2">
                <Button
                  variant="primary"
                  type="button"
                  onClick={() => navigate('/login')}
                  className="w-full h-11 text-xs font-semibold justify-center"
                >
                  Return to Sign In
                </Button>
              </div>
            </div>
          ) : (
            <>
              {/* Error Notice */}
              {errorMessage && (
                <div 
                  role="alert" 
                  aria-live="polite" 
                  className="mb-5 p-3 rounded-xl bg-rose-50 border border-rose-200/80 text-xs text-rose-800 flex items-start gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                  <span className="font-medium leading-relaxed">{errorMessage}</span>
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Full Name */}
                <div>
                  <label htmlFor="signup-name" className="block text-xs font-medium text-neutral-700 mb-1.5">
                    Full Name
                  </label>
                  <div className="relative">
                    <input
                      id="signup-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Ramesh Kumar"
                      className="w-full h-10 px-3.5 pl-10 rounded-lg border border-neutral-300 text-xs bg-white text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-accent-500/20 focus:border-accent-600 transition-all"
                    />
                    <User className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3 pointer-events-none" />
                  </div>
                </div>

                {/* Email */}
                <div>
                  <label htmlFor="signup-email" className="block text-xs font-medium text-neutral-700 mb-1.5">
                    Institutional Email Address
                  </label>
                  <div className="relative">
                    <input
                      id="signup-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. ramesh@kitcheniq.edu"
                      className="w-full h-10 px-3.5 pl-10 rounded-lg border border-neutral-300 text-xs bg-white text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-accent-500/20 focus:border-accent-600 transition-all"
                    />
                    <Mail className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3 pointer-events-none" />
                  </div>
                </div>

                {/* Role Radio Cards */}
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-2">
                    Select Your Operational Role
                  </label>
                  <div className="space-y-2">
                    {/* Store Operator */}
                    <label 
                      className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
                        role === 'store_operator'
                          ? 'border-accent-600 bg-accent-50/40 ring-1 ring-accent-600'
                          : 'border-neutral-200 hover:border-neutral-300 bg-white'
                      }`}
                    >
                      <input
                        type="radio"
                        name="role"
                        value="store_operator"
                        checked={role === 'store_operator'}
                        onChange={() => setRole('store_operator')}
                        className="mt-0.5 text-accent-600 focus:ring-accent-500"
                      />
                      <div className="text-xs">
                        <div className="font-semibold text-neutral-900">Store Operator</div>
                        <div className="text-[11px] text-neutral-500 mt-0.5">
                          Receive shipments, pick inventory by FEFO, and log kitchen wastage (Requires Admin Approval).
                        </div>
                      </div>
                    </label>

                    {/* Kitchen Manager */}
                    <label 
                      className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
                        role === 'kitchen_manager'
                          ? 'border-accent-600 bg-accent-50/40 ring-1 ring-accent-600'
                          : 'border-neutral-200 hover:border-neutral-300 bg-white'
                      }`}
                    >
                      <input
                        type="radio"
                        name="role"
                        value="kitchen_manager"
                        checked={role === 'kitchen_manager'}
                        onChange={() => setRole('kitchen_manager')}
                        className="mt-0.5 text-accent-600 focus:ring-accent-500"
                      />
                      <div className="text-xs">
                        <div className="font-semibold text-neutral-900">Kitchen Manager</div>
                        <div className="text-[11px] text-neutral-500 mt-0.5">
                          Manage weekly meal menus, demand forecasts, and approve purchase orders (Requires Admin Approval).
                        </div>
                      </div>
                    </label>

                    {/* Administrator */}
                    <label 
                      className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
                        role === 'administrator'
                          ? 'border-accent-600 bg-accent-50/40 ring-1 ring-accent-600'
                          : 'border-neutral-200 hover:border-neutral-300 bg-white'
                      }`}
                    >
                      <input
                        type="radio"
                        name="role"
                        value="administrator"
                        checked={role === 'administrator'}
                        onChange={() => setRole('administrator')}
                        className="mt-0.5 text-accent-600 focus:ring-accent-500"
                      />
                      <div className="text-xs">
                        <div className="font-semibold text-neutral-900 flex items-center gap-1.5">
                          <span>Administrator</span>
                          <span className="text-[10px] font-medium text-amber-700 bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200">
                            Invite Required
                          </span>
                        </div>
                        <div className="text-[11px] text-neutral-500 mt-0.5">
                          System configuration, user approval, and security settings.
                        </div>
                      </div>
                    </label>
                  </div>
                </div>

                {/* Conditional Invite Code Field for Administrator */}
                {role === 'administrator' && (
                  <div className="p-3 rounded-lg bg-amber-50/60 border border-amber-200/80 space-y-1.5">
                    <label htmlFor="signup-invite-code" className="block text-xs font-semibold text-amber-900">
                      Administrator Invite Code *
                    </label>
                    <div className="relative">
                      <input
                        id="signup-invite-code"
                        name="invite_code"
                        type="text"
                        required
                        value={inviteCode}
                        onChange={(e) => setInviteCode(e.target.value)}
                        placeholder="e.g. KIQ-INV-ABC123XYZ"
                        className="w-full h-10 px-3.5 pl-10 rounded-lg border border-amber-300 text-xs bg-white text-neutral-900 font-mono placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600"
                      />
                      <KeyRound className="w-4 h-4 text-amber-600 absolute left-3.5 top-3 pointer-events-none" />
                    </div>
                    <p className="text-[11px] text-amber-800">
                      Administrator signups require a valid single-use invite code generated by an existing administrator.
                    </p>
                  </div>
                )}

                {/* Password Field */}
                <div>
                  <label htmlFor="signup-password" className="block text-xs font-medium text-neutral-700 mb-1.5">
                    Password (Min. 10 Characters)
                  </label>
                  <div className="relative">
                    <input
                      id="signup-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full h-10 px-3.5 pl-10 pr-10 rounded-lg border border-neutral-300 text-xs bg-white text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-accent-500/20 focus:border-accent-600 font-mono transition-all"
                    />
                    <Lock className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3 pointer-events-none" />
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-2.5 text-neutral-400 hover:text-neutral-600 p-1 rounded"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  {/* Password Strength Meter */}
                  {password.length > 0 && (
                    <div className="mt-2 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-neutral-500">Strength:</span>
                        <span className="font-semibold text-neutral-700">{strengthLabel}</span>
                      </div>
                      <div className="w-full bg-neutral-100 rounded-full h-1.5 overflow-hidden flex gap-0.5">
                        <div className={`h-full transition-all ${strengthScore >= 1 ? strengthColor : 'bg-transparent'} flex-1`} />
                        <div className={`h-full transition-all ${strengthScore >= 2 ? strengthColor : 'bg-transparent'} flex-1`} />
                        <div className={`h-full transition-all ${strengthScore >= 3 ? strengthColor : 'bg-transparent'} flex-1`} />
                        <div className={`h-full transition-all ${strengthScore >= 4 ? strengthColor : 'bg-transparent'} flex-1`} />
                      </div>
                      <div className="grid grid-cols-2 gap-1 text-[10px] text-neutral-500 pt-1">
                        <span className={`flex items-center gap-1 ${criteria.minLen ? 'text-emerald-700 font-medium' : ''}`}>
                          {criteria.minLen ? <Check className="w-3 h-3 text-emerald-600" /> : <X className="w-3 h-3 text-neutral-400" />}
                          10+ characters
                        </span>
                        <span className={`flex items-center gap-1 ${criteria.hasUpper ? 'text-emerald-700 font-medium' : ''}`}>
                          {criteria.hasUpper ? <Check className="w-3 h-3 text-emerald-600" /> : <X className="w-3 h-3 text-neutral-400" />}
                          Uppercase letter
                        </span>
                        <span className={`flex items-center gap-1 ${criteria.hasLower ? 'text-emerald-700 font-medium' : ''}`}>
                          {criteria.hasLower ? <Check className="w-3 h-3 text-emerald-600" /> : <X className="w-3 h-3 text-neutral-400" />}
                          Lowercase letter
                        </span>
                        <span className={`flex items-center gap-1 ${criteria.hasNumberOrSpecial ? 'text-emerald-700 font-medium' : ''}`}>
                          {criteria.hasNumberOrSpecial ? <Check className="w-3 h-3 text-emerald-600" /> : <X className="w-3 h-3 text-neutral-400" />}
                          Number or symbol
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Confirm Password */}
                <div>
                  <label htmlFor="signup-confirm-password" className="block text-xs font-medium text-neutral-700 mb-1.5">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <input
                      id="signup-confirm-password"
                      name="confirm_password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full h-10 px-3.5 pl-10 pr-10 rounded-lg border border-neutral-300 text-xs bg-white text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-accent-500/20 focus:border-accent-600 font-mono transition-all"
                    />
                    <Lock className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3 pointer-events-none" />
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-2.5 text-neutral-400 hover:text-neutral-600 p-1 rounded"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Submit Button */}
                <div className="pt-2">
                  <Button
                    variant="primary"
                    type="submit"
                    disabled={isLoading}
                    loading={isLoading}
                    className="w-full h-11 text-xs font-semibold justify-center shadow-xs"
                    icon={<ArrowRight className="w-4 h-4" />}
                  >
                    {isLoading ? 'Submitting...' : role === 'administrator' ? 'Activate Admin Account' : 'Request Account Access'}
                  </Button>
                </div>
              </form>
            </>
          )}
        </div>

        {/* Footer Link to Sign In */}
        <div className="pt-6 border-t border-neutral-200/80 text-center text-xs text-neutral-500">
          <span>Already have an authorized account? </span>
          <Link 
            to="/login" 
            className="font-semibold text-accent-600 hover:text-accent-700 underline underline-offset-2"
          >
            Sign in
          </Link>
        </div>
      </div>

      {/* Right Column: Calm Product Preview Panel (hidden on screens < 1024px) */}
      <div className="hidden lg:flex flex-1 bg-gradient-to-br from-neutral-50 via-neutral-100/60 to-accent-50/30 p-12 items-center justify-center relative overflow-hidden">
        <div className="max-w-md w-full space-y-5 relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent-50 border border-accent-200/80 text-accent-700 text-xs font-medium">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Operational Role Boundaries</span>
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-bold tracking-tight text-neutral-900 leading-snug">
              Strict institutional authorization protects kitchen telemetry.
            </h2>
            <p className="text-xs text-neutral-600 leading-relaxed">
              Every staff member is verified. Operational permissions separate stock execution, management planning, and system administration.
            </p>
          </div>

          <div className="bg-white rounded-xl border border-neutral-200/90 shadow-sm p-4 space-y-3">
            <div className="text-xs font-semibold text-neutral-900 pb-2 border-b border-neutral-100">
              Role Permission Overview
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-neutral-600">Store Operator:</span>
                <span className="font-mono text-[11px] font-medium text-neutral-800">FEFO Dispatch, Stock Intake</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-neutral-600">Kitchen Manager:</span>
                <span className="font-mono text-[11px] font-medium text-neutral-800">Forecasts, Menu, PO Approval</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-neutral-600">Administrator:</span>
                <span className="font-mono text-[11px] font-medium text-neutral-800">Security, User Approvals, Invites</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
