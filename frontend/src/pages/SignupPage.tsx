import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, Building2, Check, Eye, EyeOff, KeyRound, Lock, Mail, User } from 'lucide-react';
import { apiFetch } from '../api/client';
import { ForkcastLogo } from '../components/ui/Logo';
import { SeedTrayScene } from '../components/brand/SeedTrayScene';
import { AUTH_CSS } from '../components/brand/authStyles';

// 'create': start a new organization (you become its administrator).
// 'join': join an existing one with an invite code from its administrator.
type SignupMode = 'create' | 'join';

export const SignupPage: React.FC = () => {
  const navigate = useNavigate();
  // Invite links look like /signup?invite=KIQ-STAFF-...: open straight in join mode.
  const [searchParams] = useSearchParams();
  const inviteFromLink = searchParams.get('invite') ?? '';

  useEffect(() => {
    document.title = 'Create an account · Forkcast';
  }, []);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [mode, setMode] = useState<SignupMode>(inviteFromLink ? 'join' : 'create');
  const [organizationName, setOrganizationName] = useState('');
  const [inviteCode, setInviteCode] = useState(inviteFromLink);

  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const criteria = [
    { ok: password.length >= 10, label: '10+ characters' },
    { ok: /[A-Z]/.test(password), label: 'Uppercase letter' },
    { ok: /[a-z]/.test(password), label: 'Lowercase letter' },
    { ok: /[^A-Za-z]/.test(password), label: 'Number or symbol' },
  ];
  const strengthScore = criteria.filter((c) => c.ok).length;
  const strengthLabel = strengthScore === 4 ? 'Strong' : strengthScore === 3 ? 'Good' : strengthScore >= 1 ? 'Weak' : '';
  const strengthColor = strengthScore === 4 ? '#2E7329' : strengthScore === 3 ? '#2F7352' : strengthScore === 2 ? '#C98912' : '#DF4F2E';
  const mismatch = confirmPassword.length > 0 && password !== confirmPassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!name.trim()) {
      setErrorMessage('Enter your full name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMessage('Enter a valid email address.');
      return;
    }
    if (password.length < 10) {
      setErrorMessage('Your password needs at least 10 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('The two passwords don’t match.');
      return;
    }
    if (mode === 'create' && !organizationName.trim()) {
      setErrorMessage('Enter your kitchen’s name.');
      return;
    }
    if (mode === 'join' && !inviteCode.trim()) {
      setErrorMessage('Enter the invite code from your administrator.');
      return;
    }

    setIsLoading(true);
    try {
      await apiFetch('/auth/signup', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          organization_name: mode === 'create' ? organizationName.trim() : undefined,
          invite_code: mode === 'join' ? inviteCode.trim() : undefined,
        }),
      });
      navigate('/login?message=' + encodeURIComponent('Your account is ready. Sign in to continue.'));
    } catch (err: any) {
      setErrorMessage(err.message || 'We couldn’t create the account. Check the details and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fc-auth">
      <style>{AUTH_CSS}</style>

      <section className="fc-auth-stage" aria-labelledby="fc-signup-headline">
        <div className="fc-auth-stage-inner">
          <Link to="/login" className="fc-auth-brand" aria-label="Forkcast sign in">
            <ForkcastLogo variant="dark" markSize={36} wordmarkClassName="text-[22px]" animated />
          </Link>
          <div className="fc-auth-copy">
            <h2 id="fc-signup-headline" className="fc-auth-headline">
              Set up your store room
              <br />
              <span>in one sitting.</span>
            </h2>
            <ul className="fc-auth-points">
              <li>
                <Check size={16} aria-hidden="true" />
                Start a new kitchen and you become its administrator.
              </li>
              <li>
                <Check size={16} aria-hidden="true" />
                Invite managers and store staff with single-use codes that carry their role.
              </li>
              <li>
                <Check size={16} aria-hidden="true" />
                Your kitchen’s stock, menus and orders stay separate from every other organization.
              </li>
            </ul>
          </div>
          <div className="fc-auth-scene-full">
            <SeedTrayScene />
          </div>
          <div className="fc-auth-scene-compact">
            <SeedTrayScene compact />
          </div>
        </div>
      </section>

      <main className="fc-auth-panel">
        <div className="fc-auth-card is-wide">
          <header className="fc-auth-card-head">
            <h1>Create an account</h1>
            <p>Start Forkcast for your kitchen, or join your team with an invite code.</p>
          </header>

          {errorMessage && (
            <div className="fc-auth-notice is-error" role="alert">
              <AlertCircle size={16} aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="fc-segment" role="group" aria-label="Account type" style={{ marginBottom: 22 }}>
              <button type="button" aria-pressed={mode === 'create'} onClick={() => setMode('create')}>
                Start a new kitchen
              </button>
              <button type="button" aria-pressed={mode === 'join'} onClick={() => setMode('join')}>
                Join with invite code
              </button>
            </div>

            {mode === 'create' ? (
              <div className="fc-field" key="org">
                <label htmlFor="org-name">Kitchen or organization name</label>
                <div className="fc-input">
                  <Building2 className="fc-input-icon" size={17} aria-hidden="true" />
                  <input
                    id="org-name"
                    type="text"
                    value={organizationName}
                    onChange={(e) => setOrganizationName(e.target.value)}
                    placeholder="e.g. Sunrise Hostel Mess"
                    autoComplete="organization"
                  />
                </div>
              </div>
            ) : (
              <div className="fc-field" key="invite">
                <label htmlFor="invite-code">Invite code</label>
                <div className="fc-input">
                  <KeyRound className="fc-input-icon" size={17} aria-hidden="true" />
                  <input
                    id="invite-code"
                    type="text"
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
                    placeholder="e.g. KIQ-STAFF-1A2B3C4D-5E6F7A8B"
                    autoComplete="off"
                    spellCheck={false}
                    style={{ fontFamily: 'var(--font-mono)', fontSize: 14 }}
                  />
                </div>
                <p className="fc-field-help">Your administrator creates this in Settings. It sets your role.</p>
              </div>
            )}

            <div className="fc-field">
              <label htmlFor="full-name">Full name</label>
              <div className="fc-input">
                <User className="fc-input-icon" size={17} aria-hidden="true" />
                <input
                  id="full-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Ramesh Kumar"
                  autoComplete="name"
                />
              </div>
            </div>

            <div className="fc-field">
              <label htmlFor="signup-email">Work email</label>
              <div className="fc-input">
                <Mail className="fc-input-icon" size={17} aria-hidden="true" />
                <input
                  id="signup-email"
                  type="email"
                  inputMode="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@yourkitchen.org"
                  autoComplete="email"
                />
              </div>
            </div>

            <div className="fc-field">
              <label htmlFor="signup-password">Password</label>
              <div className="fc-input">
                <Lock className="fc-input-icon" size={17} aria-hidden="true" />
                <input
                  id="signup-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  aria-describedby="pw-rules"
                  style={{ paddingRight: 48 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="fc-input-toggle"
                  aria-label={showPassword ? 'Hide passwords' : 'Show passwords'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              <div id="pw-rules" className="mt-2.5">
                <div className="flex items-center gap-3">
                  <div className="flex-1 grid grid-cols-4 gap-1" aria-hidden="true">
                    {[0, 1, 2, 3].map((i) => (
                      <span
                        key={i}
                        className="h-1.5 rounded-full transition-colors duration-component"
                        style={{ background: i < strengthScore ? strengthColor : '#DEE3DA' }}
                      />
                    ))}
                  </div>
                  <span className="text-xs font-semibold w-14 text-right" style={{ color: strengthScore ? strengthColor : '#5F6A60' }}>
                    {strengthLabel}
                  </span>
                </div>
                <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1">
                  {criteria.map((c) => (
                    <li key={c.label} className={`flex items-center gap-1.5 text-[13px] ${c.ok ? 'text-leaf-700' : 'text-tray-500'}`}>
                      <Check size={13} strokeWidth={3} className={c.ok ? 'opacity-100' : 'opacity-30'} aria-hidden="true" />
                      {c.label}
                      <span className="sr-only">{c.ok ? '(met)' : '(not met)'}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="fc-field">
              <label htmlFor="signup-confirm">Confirm password</label>
              <div className={`fc-input ${mismatch ? 'has-error' : ''}`}>
                <Lock className="fc-input-icon" size={17} aria-hidden="true" />
                <input
                  id="signup-confirm"
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  aria-invalid={mismatch}
                />
              </div>
              {mismatch && (
                <p className="fc-auth-error">
                  <AlertCircle size={14} aria-hidden="true" />
                  <span>The passwords don’t match yet.</span>
                </p>
              )}
            </div>

            <button type="submit" disabled={isLoading} className="fc-submit">
              <span>{isLoading ? 'Creating your account' : mode === 'create' ? 'Create kitchen' : 'Join kitchen'}</span>
              {isLoading ? (
                <span className="fc-loader fc-loader-light" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </span>
              ) : (
                <ArrowRight size={18} aria-hidden="true" className="fc-submit-arrow" />
              )}
            </button>
          </form>

          <p className="fc-auth-switch">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </div>
      </main>
    </div>
  );
};
