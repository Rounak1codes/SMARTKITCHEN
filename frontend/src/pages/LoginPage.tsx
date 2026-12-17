import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, Check, Clock, Eye, EyeOff, Lock, Mail, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ForkcastLogo } from '../components/ui/Logo';
import { SeedTrayScene } from '../components/brand/SeedTrayScene';
import { AUTH_CSS } from '../components/brand/authStyles';

type ModalKind = 'terms' | 'privacy' | 'support' | 'forgot';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated, role, sessionExpiredNotice, clearSessionExpiredNotice } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockActive, setCapsLockActive] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [nudge, setNudge] = useState(0);

  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [termsError, setTermsError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const [activeModal, setActiveModal] = useState<ModalKind | null>(null);
  const lastFocusedElementRef = useRef<HTMLElement | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const emailInputRef = useRef<HTMLInputElement>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);
  const termsInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.title = 'Sign in · Forkcast';
  }, []);

  const searchParams = new URLSearchParams(location.search);
  const redirectUrl = searchParams.get('redirect');
  const queryMessage = searchParams.get('message');

  // Already signed in: go straight to the right home
  useEffect(() => {
    if (isAuthenticated && role && !signedIn) {
      if (redirectUrl && redirectUrl.startsWith('/app/')) {
        navigate(redirectUrl, { replace: true });
      } else if (role === 'store_operator') {
        navigate('/app/station', { replace: true });
      } else {
        navigate('/app/dashboard', { replace: true });
      }
    }
  }, [isAuthenticated, role, navigate, redirectUrl, signedIn]);

  const trackCapsLock = (e: React.KeyboardEvent) => {
    if (e.getModifierState) setCapsLockActive(e.getModifierState('CapsLock'));
  };

  const openModal = (type: ModalKind) => {
    lastFocusedElementRef.current = document.activeElement as HTMLElement;
    setActiveModal(type);
    document.body.style.overflow = 'hidden';
  };

  const closeModal = () => {
    setActiveModal(null);
    document.body.style.overflow = '';
    lastFocusedElementRef.current?.focus();
  };

  // Escape closes; Tab stays inside the dialog
  useEffect(() => {
    if (!activeModal) return;
    dialogRef.current?.querySelector<HTMLElement>('button')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeModal();
      if (e.key === 'Tab' && dialogRef.current) {
        const items = Array.from(dialogRef.current.querySelectorAll<HTMLElement>('button, a[href], input'));
        if (!items.length) return;
        const firstEl = items[0];
        const lastEl = items[items.length - 1];
        if (e.shiftKey && document.activeElement === firstEl) {
          e.preventDefault();
          lastEl.focus();
        } else if (!e.shiftKey && document.activeElement === lastEl) {
          e.preventDefault();
          firstEl.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeModal]);

  const handleTermsAgree = () => {
    setTermsAccepted(true);
    setTermsError(null);
    setActiveModal(null);
    document.body.style.overflow = '';
    termsInputRef.current?.focus();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    clearSessionExpiredNotice();

    let hasError = false;
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setEmailError('Enter your work email address.');
      hasError = true;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setEmailError('That doesn’t look like an email address. Check for typos.');
      hasError = true;
    } else {
      setEmailError(null);
    }

    if (!password) {
      setPasswordError('Enter your password.');
      hasError = true;
    } else {
      setPasswordError(null);
    }

    if (!termsAccepted) {
      setTermsError('Accept the Terms and Privacy Policy to sign in.');
      hasError = true;
    } else {
      setTermsError(null);
    }

    if (hasError) {
      if (!trimmedEmail) emailInputRef.current?.focus();
      else if (!password) passwordInputRef.current?.focus();
      else if (!termsAccepted) termsInputRef.current?.focus();
      return;
    }

    setIsLoading(true);
    try {
      const userProfile = await login(trimmedEmail, password, rememberMe);
      setSignedIn(true);
      const go = () => {
        if (redirectUrl && redirectUrl.startsWith('/app/')) {
          navigate(redirectUrl, { replace: true });
        } else if (userProfile.role === 'store_operator') {
          navigate('/app/station', { replace: true });
        } else {
          navigate('/app/dashboard', { replace: true });
        }
      };
      // A short branded hand-off; skipped when the user prefers less motion
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) go();
      else window.setTimeout(go, 650);
    } catch (err: any) {
      const msg = err.message || '';
      if (msg.includes('awaiting administrator approval')) {
        setServerError('Your account is waiting for an administrator to approve it. You can sign in once it’s approved.');
      } else if (msg.includes('disabled') || msg.includes('rejected')) {
        setServerError('This account has been disabled or rejected. Ask your kitchen administrator to check it.');
      } else if (msg.includes('temporarily locked')) {
        setServerError(msg);
      } else {
        setServerError('Incorrect email or password. Check both and try again.');
      }
      setIsLoading(false);
    }
  };

  const errorLine = (msg: string, id: string) => (
    <p id={id} className="fc-auth-error" role="alert">
      <AlertCircle size={14} aria-hidden="true" />
      <span>{msg}</span>
    </p>
  );

  return (
    <div className={`fc-auth ${signedIn ? 'is-signed-in' : ''}`}>
      <style>{AUTH_CSS}</style>

      <section className="fc-auth-stage" aria-labelledby="fc-auth-headline">
        <div className="fc-auth-stage-inner">
          <Link to="/login" className="fc-auth-brand" aria-label="Forkcast home">
            <ForkcastLogo variant="dark" markSize={36} wordmarkClassName="text-[22px]" animated />
          </Link>

          <div className="fc-auth-copy">
            <h2 id="fc-auth-headline" className="fc-auth-headline">
              Oldest batch out first.
              <br />
              <span>Next week’s order, already forecast.</span>
            </h2>
            <p className="fc-auth-tagline">
              Forkcast tracks every delivery as a batch, tells your team which one to use first, and forecasts what the
              kitchen will need before it runs out.
            </p>
          </div>

          <div className="fc-auth-scene-full">
            <SeedTrayScene nudge={nudge} />
          </div>
          <div className="fc-auth-scene-compact">
            <SeedTrayScene compact />
          </div>
        </div>
      </section>

      <main className="fc-auth-panel">
        <div className="fc-auth-card">
          <header className="fc-auth-card-head">
            <h1>Sign in</h1>
            <p>Use the work email your administrator set up for you.</p>
          </header>

          {sessionExpiredNotice && !serverError && (
            <div className="fc-auth-notice is-warning" role="status">
              <Clock size={16} aria-hidden="true" />
              <span>{sessionExpiredNotice}</span>
            </div>
          )}
          {queryMessage && !serverError && (
            <div className="fc-auth-notice is-success" role="status">
              <Check size={16} aria-hidden="true" />
              <span>{queryMessage}</span>
            </div>
          )}
          {serverError && (
            <div className="fc-auth-notice is-error" role="alert">
              <AlertCircle size={16} aria-hidden="true" />
              <span>{serverError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate onFocus={() => setNudge((n) => (n === 0 ? 1 : n))}>
            <div className="fc-field">
              <label htmlFor="staff-email">Work email</label>
              <div className={`fc-input ${emailError ? 'has-error' : ''}`}>
                <Mail className="fc-input-icon" size={17} aria-hidden="true" />
                <input
                  ref={emailInputRef}
                  id="staff-email"
                  name="email"
                  type="email"
                  inputMode="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (emailError) setEmailError(null);
                  }}
                  placeholder="you@yourkitchen.org"
                  autoComplete="username email"
                  aria-invalid={!!emailError}
                  aria-describedby={emailError ? 'email-error' : undefined}
                />
              </div>
              {emailError && errorLine(emailError, 'email-error')}
            </div>

            <div className="fc-field">
              <div className="fc-field-row">
                <label htmlFor="staff-password">Password</label>
                <button type="button" className="fc-link-btn" onClick={() => openModal('forgot')}>
                  Forgot password?
                </button>
              </div>
              <div className={`fc-input ${passwordError ? 'has-error' : ''}`}>
                <Lock className="fc-input-icon" size={17} aria-hidden="true" />
                <input
                  ref={passwordInputRef}
                  id="staff-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (passwordError) setPasswordError(null);
                  }}
                  onKeyDown={trackCapsLock}
                  onKeyUp={trackCapsLock}
                  autoComplete="current-password"
                  aria-invalid={!!passwordError}
                  aria-describedby={passwordError ? 'password-error' : capsLockActive ? 'caps-note' : undefined}
                  style={{ paddingRight: 48 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="fc-input-toggle"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {capsLockActive && (
                <p id="caps-note" className="fc-auth-hint">
                  Caps Lock is on.
                </p>
              )}
              {passwordError && errorLine(passwordError, 'password-error')}
            </div>

            <label className="fc-check">
              <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />
              <span className="fc-check-box" aria-hidden="true">
                <Check size={12} strokeWidth={3} />
              </span>
              <span>Keep me signed in on this device</span>
            </label>

            <div className={`fc-check ${termsError ? 'has-error' : ''}`}>
              <input
                ref={termsInputRef}
                id="terms-accept"
                type="checkbox"
                checked={termsAccepted}
                onChange={(e) => {
                  setTermsAccepted(e.target.checked);
                  if (e.target.checked) setTermsError(null);
                }}
                aria-invalid={!!termsError}
                aria-describedby={termsError ? 'terms-error' : undefined}
              />
              <span className="fc-check-box" aria-hidden="true">
                <Check size={12} strokeWidth={3} />
              </span>
              <span>
                <label htmlFor="terms-accept" className="cursor-pointer">I agree to the </label>
                <button type="button" className="fc-inline-link" onClick={() => openModal('terms')}>
                  Terms
                </button>{' '}
                and{' '}
                <button type="button" className="fc-inline-link" onClick={() => openModal('privacy')}>
                  Privacy Policy
                </button>
              </span>
            </div>
            {termsError && errorLine(termsError, 'terms-error')}

            <button type="submit" disabled={isLoading || signedIn} className="fc-submit">
              <span aria-live="polite">
                {signedIn ? 'Opening your kitchen' : isLoading ? 'Checking your details' : 'Sign in'}
              </span>
              {signedIn ? (
                <Check size={18} aria-hidden="true" />
              ) : isLoading ? (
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
            New kitchen, or joining with an invite code? <Link to="/signup">Create an account</Link>
          </p>

          <p className="fc-auth-secure">
            <ShieldCheck size={15} aria-hidden="true" />
            Sign-ins and stock changes are recorded in your organization’s audit log.
          </p>
        </div>

        <footer className="fc-auth-footer">
          <button type="button" onClick={() => openModal('terms')}>Terms</button>
          <button type="button" onClick={() => openModal('privacy')}>Privacy</button>
          <button type="button" onClick={() => openModal('support')}>Help</button>
          <span>© {new Date().getFullYear()} Forkcast</span>
        </footer>
      </main>

      {signedIn && (
        <div className="fc-auth-handoff" aria-hidden="true">
          <ForkcastLogo variant="dark" markSize={56} wordmarkClassName="text-[30px]" animated />
        </div>
      )}

      {activeModal && (
        <div className="fc-modal-overlay" onClick={closeModal}>
          <div
            ref={dialogRef}
            className="fc-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="fc-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="fc-modal-head">
              <h2 id="fc-modal-title">
                {activeModal === 'terms' && 'Terms of use'}
                {activeModal === 'privacy' && 'Privacy Policy'}
                {activeModal === 'support' && 'Getting help'}
                {activeModal === 'forgot' && 'Reset your password'}
              </h2>
              <button type="button" className="fc-modal-close" onClick={closeModal} aria-label="Close">
                <X size={18} />
              </button>
            </div>
            <div className="fc-modal-body">
              {activeModal === 'terms' && <TermsContent />}
              {activeModal === 'privacy' && <PrivacyContent />}
              {activeModal === 'support' && <SupportContent />}
              {activeModal === 'forgot' && <ForgotContent />}
            </div>
            <div className="fc-modal-foot">
              <button type="button" className="btn-secondary" onClick={closeModal}>
                Close
              </button>
              {activeModal === 'terms' && (
                <button type="button" className="btn-primary" onClick={handleTermsAgree}>
                  I agree
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const TermsContent = () => (
  <>
    <h3>1. Who may use Forkcast</h3>
    <p>By signing in you confirm you are a member of your organization’s kitchen team or an administrator, and that you agree to these terms.</p>
    <h3>2. What it is for</h3>
    <p>Forkcast is for your kitchen’s own stock control: receiving deliveries, issuing stock first-expired-first-out, menu planning, forecasting and reordering.</p>
    <h3>3. Your account</h3>
    <p>Keep your password to yourself and sign out of shared devices when you’re done. Don’t sign in as someone else.</p>
    <h3>4. Acceptable use</h3>
    <p>Don’t falsify expiry dates, delivery records or wastage entries, and don’t try to disrupt the service or reach another organization’s data.</p>
    <h3>5. Food safety</h3>
    <p>Pick lists and forecasts are guidance. Staff still carry out the usual checks on smell, look, seals and storage before food is prepared.</p>
    <h3>6. Activity records</h3>
    <p>Sign-ins, stock adjustments, issues and write-offs are recorded against the signed-in user with a timestamp in your organization’s audit log.</p>
    <h3>7. Access</h3>
    <p>Your administrator can suspend or remove your access at any time.</p>
    <h3>8. Changes</h3>
    <p>These terms may change. Continuing to use Forkcast after a change means you accept the new terms.</p>
  </>
);

const PrivacyContent = () => (
  <>
    <h3>What we store</h3>
    <p>Your name, work email and role, plus the stock activity you record: deliveries, issues, consumption, wastage and changes to menus and orders.</p>
    <h3>Why</h3>
    <p>To show which batch to use first, forecast demand, suggest orders, report wastage and keep an audit trail for your kitchen.</p>
    <h3>Who can see it</h3>
    <p>Only people in your organization, according to their role. Each organization’s data is kept separate. It is not sold.</p>
    <h3>In your browser</h3>
    <p>While you are signed in, your session token is kept in this tab’s session storage. Signing out removes it.</p>
    <h3>Your rights</h3>
    <p>Ask your administrator to review, correct or remove your account details.</p>
  </>
);

const SupportContent = () => (
  <>
    <p>Your organization’s Forkcast administrator manages accounts, roles and invite codes.</p>
    <h3>Can’t sign in?</h3>
    <p>Check the email address, then ask your administrator to confirm your account is active or to reset your password.</p>
    <h3>Joining a kitchen?</h3>
    <p>Ask your administrator for an invite code, then choose “Create an account” on the sign-in page.</p>
  </>
);

const ForgotContent = () => (
  <>
    <p>Forkcast passwords are reset by your organization’s administrator.</p>
    <ol>
      <li>Ask your administrator to reset your password from the team list in Settings.</li>
      <li>Sign in with the temporary password they give you.</li>
      <li>Forkcast will ask you to choose a new password straight away.</li>
    </ol>
  </>
);
