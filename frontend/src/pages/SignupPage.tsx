import React, { Suspense, lazy, useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, Building2, Check, Eye, EyeOff, KeyRound, Lock, Mail, User } from 'lucide-react';
import { apiFetch } from '../api/client';
import { ForkcastLogo } from '../components/ui/Logo';
import { AUTH_CSS } from '../components/brand/authStyles';

const Forkcast3D = lazy(() => import('../components/brand/Forkcast3D'));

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

  // Must match validate_password_strength in backend/app/core/security.py. The old
  // checklist accepted "number OR symbol", so passwords it showed as Strong were
  // rejected by the server, and no account was created.
  const criteria = [
    { ok: password.length >= 10, label: '10+ characters', missing: 'at least 10 characters' },
    { ok: /[A-Z]/.test(password), label: 'Uppercase letter', missing: 'an uppercase letter' },
    { ok: /[a-z]/.test(password), label: 'Lowercase letter', missing: 'a lowercase letter' },
    { ok: /[0-9]/.test(password), label: 'Number', missing: 'a number' },
    { ok: /[!@#$%^&*()_+\-=[\]{}|;:,.<>?~/`'"\\]/.test(password), label: 'Symbol (!@#$…)', missing: 'a symbol such as ! @ # $ or %' },
  ];
  const strengthScore = criteria.filter((c) => c.ok).length;
  const allMet = strengthScore === criteria.length;
  const strengthLabel = allMet ? 'Strong' : strengthScore === 4 ? 'Good' : strengthScore >= 1 ? 'Weak' : '';
  const strengthColor = allMet ? '#5C3B26' : strengthScore === 4 ? '#7A5137' : strengthScore >= 2 ? '#C98912' : '#DF4F2E';
  const mismatch = confirmPassword.length > 0 && password !== confirmPassword;

  // The error box sits above a long form; bring it into view so it can't be missed.
  const errorRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!errorMessage || !errorRef.current) return;
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    errorRef.current.scrollIntoView({ block: 'center', behavior: smooth ? 'smooth' : 'auto' });
    errorRef.current.focus({ preventScroll: true });
  }, [errorMessage]);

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
    const unmet = criteria.filter((c) => !c.ok).map((c) => c.missing);
    if (unmet.length) {
      setErrorMessage(`Your password still needs ${unmet.join(', ')}.`);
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
      const res = await apiFetch<{ message?: string }>('/auth/signup', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          organization_name: mode === 'create' ? organizationName.trim() : undefined,
          invite_code: mode === 'join' ? inviteCode.trim() : undefined,
        }),
      });
      // The server gives the same reply for new and already-registered emails (so the
      // form can't reveal who has an account); the wording covers both cases.
      const message =
        res?.message ||
        'If this email is new, your account is ready with the password you just chose. If it was already registered, its existing password still applies. Please sign in.';
      navigate('/login?message=' + encodeURIComponent(message));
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
          <Link to="/" className="fc-auth-brand" aria-label="Forkcast home">
            <ForkcastLogo variant="dark" markSize={36} wordmarkClassName="text-[22px]" animated />
          </Link>
          <div className="fc-auth-object">
            <Suspense fallback={null}>
              <Forkcast3D variant="stack" className="w-full h-full" />
            </Suspense>
          </div>
          <div className="fc-auth-copy">
            <h2 id="fc-signup-headline" className="fc-auth-headline">
              Set up your store room
              <span> in one sitting.</span>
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
        </div>
      </section>

      <main className="fc-auth-panel">
        <div className="fc-auth-card is-wide">
          <header className="fc-auth-card-head">
            <h1>Create an account</h1>
            <p>Start Forkcast for your kitchen, or join your team with an invite code.</p>
          </header>

          {errorMessage && (
            <div ref={errorRef} tabIndex={-1} className="fc-auth-notice is-error" role="alert">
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
                  <div className="flex-1 grid grid-cols-5 gap-1" aria-hidden="true">
                    {criteria.map((_, i) => (
                      <span
                        key={i}
                        className="h-1.5 rounded-full transition-colors duration-component"
                        style={{ background: i < strengthScore ? strengthColor : '#EADFCD' }}
                      />
                    ))}
                  </div>
                  <span className="text-xs font-semibold w-14 text-right" style={{ color: strengthScore ? strengthColor : '#74644F' }}>
                    {strengthLabel}
                  </span>
                </div>
                <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1">
                  {criteria.map((c) => (
                    <li key={c.label} className={`flex items-center gap-1.5 text-[13px] ${c.ok ? 'text-cocoa-700' : 'text-cream-500'}`}>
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
