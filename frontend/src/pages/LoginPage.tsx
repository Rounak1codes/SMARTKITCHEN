import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { KitchenIQLogoMark } from '../components/ui/Logo';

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

  // Field validation error states
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [termsError, setTermsError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  // Modals state
  const [activeModal, setActiveModal] = useState<'terms' | 'privacy' | 'support' | null>(null);
  const lastFocusedElementRef = useRef<HTMLElement | null>(null);

  // Email and password input refs for programmatic focus
  const emailInputRef = useRef<HTMLInputElement>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);
  const termsInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.title = 'KitchenIQ — Sign in to your station';
  }, []);

  // Check for redirect param
  const searchParams = new URLSearchParams(location.search);
  const redirectUrl = searchParams.get('redirect');
  const queryMessage = searchParams.get('message');

  // If already authenticated, redirect immediately
  useEffect(() => {
    if (isAuthenticated && role) {
      if (redirectUrl && redirectUrl.startsWith('/app/')) {
        navigate(redirectUrl, { replace: true });
      } else if (role === 'store_operator') {
        navigate('/app/station', { replace: true });
      } else {
        navigate('/app/dashboard', { replace: true });
      }
    }
  }, [isAuthenticated, role, navigate, redirectUrl]);

  // Monitor caps lock
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.getModifierState) {
      setCapsLockActive(e.getModifierState('CapsLock'));
    }
  };

  const handleKeyUp = (e: React.KeyboardEvent) => {
    if (e.getModifierState) {
      setCapsLockActive(e.getModifierState('CapsLock'));
    }
  };

  // Modal open/close helpers with focus management & escape key
  const openModal = (type: 'terms' | 'privacy' | 'support', triggerEl?: HTMLElement) => {
    lastFocusedElementRef.current = triggerEl || (document.activeElement as HTMLElement);
    setActiveModal(type);
    document.body.style.overflow = 'hidden';
  };

  const closeModal = () => {
    setActiveModal(null);
    document.body.style.overflow = '';
    if (lastFocusedElementRef.current) {
      lastFocusedElementRef.current.focus();
    }
  };

  // Keyboard accessibility for modals (Escape key & focus trap)
  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && activeModal) {
        closeModal();
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, [activeModal]);

  const handleTermsAgree = () => {
    setTermsAccepted(true);
    setTermsError(null);
    closeModal();
    if (termsInputRef.current) {
      termsInputRef.current.focus();
    }
  };

  // Form Submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    clearSessionExpiredNotice();

    let hasError = false;

    // Validate email
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setEmailError('Staff email address is required.');
      hasError = true;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setEmailError('Please enter a valid work email address.');
      hasError = true;
    } else {
      setEmailError(null);
    }

    // Validate password
    if (!password) {
      setPasswordError('Password is required to sign in.');
      hasError = true;
    } else {
      setPasswordError(null);
    }

    // Validate terms
    if (!termsAccepted) {
      setTermsError('You must accept the Terms & Conditions to sign in.');
      hasError = true;
    } else {
      setTermsError(null);
    }

    if (hasError) {
      if (!trimmedEmail) {
        emailInputRef.current?.focus();
      } else if (!password) {
        passwordInputRef.current?.focus();
      } else if (!termsAccepted) {
        termsInputRef.current?.focus();
      }
      return;
    }

    setIsLoading(true);
    try {
      const userProfile = await login(trimmedEmail, password, rememberMe);
      // Route by role
      if (redirectUrl && redirectUrl.startsWith('/app/')) {
        navigate(redirectUrl, { replace: true });
      } else if (userProfile.role === 'store_operator') {
        navigate('/app/station', { replace: true });
      } else {
        navigate('/app/dashboard', { replace: true });
      }
    } catch (err: any) {
      const msg = err.message || '';
      if (msg.includes('awaiting administrator approval')) {
        setServerError('Your account is awaiting administrator approval. You cannot sign in until approved.');
      } else if (msg.includes('disabled') || msg.includes('rejected')) {
        setServerError('This account has been disabled or rejected. Please contact your kitchen administrator.');
      } else if (msg.includes('temporarily locked')) {
        setServerError(msg);
      } else {
        setServerError('Incorrect email or password.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-root-wrapper">
      <style>{`
        .login-root-wrapper {
          min-height: 100vh;
          width: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 32px 16px;
          position: relative;
          background-color: #fbf3e8;
          color: #3b2415;
          font-family: 'Inter', system-ui, -apple-system, sans-serif;
          overflow-x: hidden;
          line-height: 1.5;
        }

        .login-backdrop {
          position: fixed;
          inset: 0;
          z-index: 0;
          pointer-events: none;
          overflow: hidden;
          background:
            radial-gradient(ellipse 70% 60% at 8% 12%, rgba(201, 132, 63, 0.28), transparent 70%),
            radial-gradient(ellipse 65% 55% at 92% 16%, rgba(125, 150, 129, 0.26), transparent 70%),
            radial-gradient(ellipse 80% 60% at 50% 95%, rgba(217, 119, 87, 0.22), transparent 70%),
            linear-gradient(180deg, #fbf3e8 0%, #efdcc4 100%);
        }

        .login-backdrop-grid {
          position: absolute;
          inset: 0;
          background-size: 28px 28px;
          background-image: radial-gradient(circle 1px at center, rgba(124, 77, 46, 0.11) 1px, transparent 1px);
          mask-image: radial-gradient(ellipse 85% 75% at 50% 50%, black 35%, transparent 95%);
          -webkit-mask-image: radial-gradient(ellipse 85% 75% at 50% 50%, black 35%, transparent 95%);
        }

        .login-orb {
          position: absolute;
          border-radius: 50%;
          filter: blur(80px);
          opacity: 0.55;
          pointer-events: none;
        }

        .login-orb-amber {
          width: 440px;
          height: 440px;
          background: radial-gradient(circle, #f5af65 0%, rgba(201, 132, 63, 0.4) 70%, transparent 100%);
          top: 15%;
          left: calc(50% - 380px);
          animation: floatAmber 18s ease-in-out infinite alternate;
        }

        .login-orb-sage {
          width: 480px;
          height: 480px;
          background: radial-gradient(circle, #a8c3ad 0%, rgba(125, 150, 129, 0.35) 70%, transparent 100%);
          bottom: 10%;
          right: calc(50% - 400px);
          animation: floatSage 22s ease-in-out infinite alternate;
        }

        @keyframes floatAmber {
          0% { transform: translate(0, 0) scale(1); }
          50% { transform: translate(45px, -35px) scale(1.08); }
          100% { transform: translate(-30px, 30px) scale(0.94); }
        }

        @keyframes floatSage {
          0% { transform: translate(0, 0) scale(1); }
          50% { transform: translate(-50px, 40px) scale(1.06); }
          100% { transform: translate(35px, -25px) scale(0.96); }
        }

        @media (prefers-reduced-motion: reduce) {
          .login-orb { animation: none !important; }
        }

        .login-main-container {
          position: relative;
          z-index: 1;
          width: 100%;
          max-width: 460px;
          display: flex;
          flex-direction: column;
          align-items: center;
        }

        /* Brand Header */
        .login-brand-header {
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          margin-bottom: 24px;
        }

        .login-brand-lockup {
          display: inline-flex;
          align-items: center;
          gap: 14px;
          text-decoration: none;
        }

        .login-brand-icon {
          width: 48px;
          height: 48px;
          border-radius: 14px;
          flex-shrink: 0;
          box-shadow: 0 4px 14px rgba(59, 36, 21, 0.22);
        }

        .login-wordmark {
          font-family: 'Outfit', sans-serif;
          font-size: 32px;
          font-weight: 700;
          letter-spacing: -0.03em;
          line-height: 1;
          display: flex;
          align-items: center;
        }

        .login-wordmark-kitchen {
          color: #3b2415;
        }

        .login-wordmark-iq {
          font-weight: 800;
          background: linear-gradient(135deg, #c9843f 0%, #7c4d2e 100%);
          -webkit-background-clip: text;
          background-clip: text;
          -webkit-text-fill-color: transparent;
          margin-left: 1px;
        }

        .login-tagline {
          font-size: 13px;
          color: #726257;
          margin-top: 8px;
          font-weight: 400;
          letter-spacing: -0.01em;
        }

        /* Glassmorphism Card */
        .login-card {
          width: 100%;
          background: linear-gradient(135deg, rgba(255, 255, 255, 0.65) 0%, rgba(255, 255, 255, 0.38) 100%);
          backdrop-filter: blur(22px) saturate(160%);
          -webkit-backdrop-filter: blur(22px) saturate(160%);
          border: 1px solid rgba(255, 255, 255, 0.85);
          border-radius: 24px;
          padding: 36px 32px 30px;
          box-shadow:
            inset 0 1px 1px 0 rgba(255, 255, 255, 0.95),
            0 4px 6px -1px rgba(124, 77, 46, 0.05),
            0 12px 28px -4px rgba(124, 77, 46, 0.12),
            0 24px 48px -12px rgba(59, 36, 21, 0.15);
        }

        @media (max-width: 480px) {
          .login-card {
            padding: 28px 22px 24px;
            border-radius: 20px;
          }
        }

        .login-card-header {
          margin-bottom: 24px;
        }

        .login-heading {
          font-family: 'Outfit', sans-serif;
          font-size: 26px;
          font-weight: 600;
          color: #3b2415;
          letter-spacing: -0.02em;
          line-height: 1.25;
          margin-bottom: 6px;
        }

        .login-subtext {
          font-size: 13px;
          color: #726257;
          line-height: 1.45;
        }

        /* Input Controls */
        .login-field-group {
          margin-bottom: 18px;
        }

        .login-field-label {
          display: block;
          font-size: 13px;
          font-weight: 500;
          color: #3b2415;
          margin-bottom: 6px;
        }

        .login-input-wrapper {
          position: relative;
          display: flex;
          align-items: center;
        }

        .login-input-icon {
          position: absolute;
          left: 16px;
          width: 18px;
          height: 18px;
          color: #8a786d;
          pointer-events: none;
          transition: color 0.2s ease;
        }

        .login-text-input {
          width: 100%;
          height: 50px;
          padding: 0 16px 0 46px;
          font-family: 'Inter', sans-serif;
          font-size: 14px;
          color: #3b2415;
          background: rgba(255, 255, 255, 0.55);
          border: 1.5px solid rgba(124, 77, 46, 0.18);
          border-radius: 12px;
          outline: none;
          transition: background-color 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
        }

        .login-text-input::placeholder {
          color: #a89a90;
        }

        .login-text-input:hover {
          background: rgba(255, 255, 255, 0.75);
          border-color: rgba(124, 77, 46, 0.32);
        }

        .login-text-input:focus {
          background: rgba(255, 255, 255, 0.95);
          border-color: #7c4d2e;
          box-shadow: 0 0 0 3.5px rgba(124, 77, 46, 0.25);
        }

        .login-text-input:focus + .login-input-icon,
        .login-input-wrapper:focus-within .login-input-icon {
          color: #7c4d2e;
        }

        .login-input-wrapper.has-error .login-text-input {
          border-color: #b91c1c;
          background: rgba(254, 242, 242, 0.85);
        }

        .login-toggle-pw {
          position: absolute;
          right: 12px;
          background: none;
          border: none;
          padding: 6px;
          color: #8a786d;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 6px;
          transition: color 0.15s ease;
        }

        .login-toggle-pw:hover {
          color: #3b2415;
        }

        .login-inline-error {
          display: flex;
          align-items: center;
          gap: 6px;
          color: #b91c1c;
          font-size: 12px;
          margin-top: 6px;
          font-weight: 500;
        }

        .login-caps-notice {
          display: flex;
          align-items: center;
          gap: 5px;
          color: #c9843f;
          font-size: 11px;
          font-weight: 600;
          margin-top: 5px;
        }

        /* Checkboxes */
        .login-checkbox-row {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          margin-bottom: 16px;
          cursor: pointer;
          user-select: none;
        }

        .login-checkbox-box {
          width: 18px;
          height: 18px;
          flex-shrink: 0;
          margin-top: 1.5px;
          background: rgba(255, 255, 255, 0.65);
          border: 1.5px solid rgba(124, 77, 46, 0.22);
          border-radius: 5px;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: background-color 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
        }

        .login-checkbox-box.checked {
          background: #7c4d2e;
          border-color: #7c4d2e;
        }

        .login-checkbox-label {
          font-size: 13px;
          color: #3b2415;
          line-height: 1.4;
        }

        .login-checkbox-label a {
          color: #7c4d2e;
          font-weight: 600;
          text-decoration: underline;
          text-underline-offset: 2px;
          cursor: pointer;
        }

        .login-checkbox-label a:hover {
          color: #3b2415;
        }

        /* Submit Button */
        .login-submit-btn {
          width: 100%;
          height: 48px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          background: linear-gradient(180deg, #7c4d2e 0%, #6b4226 100%);
          color: #ffffff;
          font-family: 'Inter', sans-serif;
          font-size: 14.5px;
          font-weight: 600;
          letter-spacing: -0.01em;
          border: 1px solid rgba(255, 255, 255, 0.2);
          border-radius: 12px;
          box-shadow: 0 4px 14px rgba(107, 66, 38, 0.35);
          cursor: pointer;
          transition: background 0.2s ease, transform 0.15s ease, box-shadow 0.2s ease;
          margin-top: 4px;
        }

        .login-submit-btn:hover:not(:disabled) {
          background: linear-gradient(180deg, #8a5533 0%, #754829 100%);
          transform: translateY(-1px);
          box-shadow: 0 6px 18px rgba(107, 66, 38, 0.42);
        }

        .login-submit-btn:disabled {
          opacity: 0.75;
          cursor: not-allowed;
        }

        .login-divider {
          width: 100%;
          height: 1px;
          background: rgba(124, 77, 46, 0.15);
          margin: 20px 0 16px;
        }

        .login-signup-link {
          text-align: center;
          font-size: 13px;
          color: #726257;
        }

        .login-signup-link a {
          color: #7c4d2e;
          font-weight: 600;
          text-decoration: underline;
          text-underline-offset: 2px;
          margin-left: 4px;
        }

        .login-security-notice {
          margin-top: 18px;
          padding: 10px 14px;
          background: rgba(124, 77, 46, 0.05);
          border: 1px solid rgba(124, 77, 46, 0.12);
          border-radius: 10px;
          font-size: 11.5px;
          color: #726257;
          line-height: 1.45;
          display: flex;
          align-items: center;
          gap: 10px;
          text-align: center;
          justify-content: center;
        }

        .login-footer {
          margin-top: 24px;
          text-align: center;
        }

        .login-footer-links {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 14px;
          font-size: 12.5px;
          color: #726257;
          margin-bottom: 8px;
        }

        .login-footer-links button {
          background: none;
          border: none;
          color: #726257;
          font-size: 12.5px;
          cursor: pointer;
          text-decoration: none;
          transition: color 0.15s ease;
        }

        .login-footer-links button:hover {
          color: #3b2415;
          text-decoration: underline;
        }

        .login-footer-copy {
          font-size: 11.5px;
          color: #8a786d;
        }

        /* Modal Dialog Styling */
        .login-modal-overlay {
          position: fixed;
          inset: 0;
          z-index: 9999;
          background: rgba(35, 20, 12, 0.55);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          animation: modalFadeIn 0.2s ease-out;
        }

        @keyframes modalFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        .login-modal-dialog {
          background: #ffffff;
          border-radius: 20px;
          max-width: 600px;
          width: 100%;
          max-height: 85vh;
          display: flex;
          flex-direction: column;
          box-shadow: 0 20px 40px rgba(35, 20, 12, 0.3);
          border: 1px solid rgba(124, 77, 46, 0.15);
          overflow: hidden;
          animation: modalPop 0.25s cubic-bezier(0.16, 1, 0.3, 1);
        }

        @keyframes modalPop {
          from { opacity: 0; transform: scale(0.95) translateY(8px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }

        .login-modal-header {
          padding: 20px 24px;
          border-bottom: 1px solid rgba(124, 77, 46, 0.1);
          display: flex;
          align-items: center;
          justify-content: space-between;
          background: #fbf3e8;
        }

        .login-modal-title {
          font-family: 'Outfit', sans-serif;
          font-size: 20px;
          font-weight: 600;
          color: #3b2415;
        }

        .login-modal-close-btn {
          width: 32px;
          height: 32px;
          border-radius: 8px;
          border: 1px solid rgba(124, 77, 46, 0.15);
          background: #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #726257;
          cursor: pointer;
          transition: all 0.15s ease;
        }

        .login-modal-close-btn:hover {
          background: #f6e8d5;
          color: #3b2415;
        }

        .login-modal-body {
          padding: 24px;
          overflow-y: auto;
          font-size: 13.5px;
          color: #3b2415;
          line-height: 1.6;
        }

        .login-modal-footer {
          padding: 16px 24px;
          border-top: 1px solid rgba(124, 77, 46, 0.1);
          background: #faf5f0;
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 12px;
        }

        .login-modal-sec-btn {
          padding: 9px 18px;
          font-size: 13px;
          font-weight: 500;
          background: #ffffff;
          border: 1px solid rgba(124, 77, 46, 0.2);
          border-radius: 8px;
          color: #3b2415;
          cursor: pointer;
        }

        .login-modal-pri-btn {
          padding: 9px 20px;
          font-size: 13px;
          font-weight: 600;
          background: #7c4d2e;
          border: none;
          border-radius: 8px;
          color: #ffffff;
          cursor: pointer;
        }

        .login-modal-pri-btn:hover {
          background: #6b4226;
        }
      `}</style>

      {/* Warm Ambient Backdrop */}
      <div className="login-backdrop">
        <div className="login-backdrop-grid" />
        <div className="login-orb login-orb-amber" />
        <div className="login-orb login-orb-sage" />
      </div>

      <div className="login-main-container">
        {/* Brand Header */}
        <div className="login-brand-header">
          <Link to="/" className="login-brand-lockup" aria-label="KitchenIQ">
            <KitchenIQLogoMark size={48} className="login-brand-icon" />
            <div className="login-wordmark">
              <span className="login-wordmark-kitchen">Kitchen</span>
              <span className="login-wordmark-iq">IQ</span>
            </div>
          </Link>
          <p className="login-tagline">Smart Kitchen Inventory &amp; FEFO Dispatch</p>
        </div>

        {/* Centered Glassmorphic Sign-In Card */}
        <div className="login-card">
          <div className="login-card-header">
            <h1 className="login-heading">Sign in to your station</h1>
            <p className="login-subtext">
              Enter your credentials to access inventory, recipes, and shift telemetry.
            </p>
          </div>

          {/* Session Expired / Query Notice */}
          {sessionExpiredNotice && !serverError && (
            <div
              style={{
                background: 'rgba(254, 243, 199, 0.9)',
                border: '1px solid #f59e0b',
                borderRadius: '10px',
                padding: '10px 14px',
                fontSize: '12px',
                color: '#92400e',
                marginBottom: '16px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <span>⏱</span>
              <span>{sessionExpiredNotice}</span>
            </div>
          )}

          {queryMessage && !serverError && (
            <div
              style={{
                background: 'rgba(236, 253, 245, 0.9)',
                border: '1px solid #10b981',
                borderRadius: '10px',
                padding: '10px 14px',
                fontSize: '12px',
                color: '#065f46',
                marginBottom: '16px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <span>✓</span>
              <span>{queryMessage}</span>
            </div>
          )}

          {/* Server Error Alert */}
          {serverError && (
            <div
              role="alert"
              style={{
                background: 'rgba(254, 242, 242, 0.95)',
                border: '1px solid #b91c1c',
                borderRadius: '10px',
                padding: '11px 14px',
                fontSize: '12.5px',
                color: '#991b1b',
                marginBottom: '18px',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '8px',
                lineHeight: 1.4,
              }}
            >
              <span style={{ fontSize: '14px', marginTop: '-1px' }}>⚠️</span>
              <span>{serverError}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} noValidate>
            {/* Email Field */}
            <div className="login-field-group">
              <label htmlFor="staff-email" className="login-field-label">
                Staff Email Address
              </label>
              <div className={`login-input-wrapper ${emailError ? 'has-error' : ''}`}>
                <input
                  ref={emailInputRef}
                  id="staff-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (emailError) setEmailError(null);
                  }}
                  placeholder="e.g. manager@kitcheniq.edu"
                  className="login-text-input"
                  autoComplete="email"
                />
                <svg
                  className="login-input-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="2" y="4" width="20" height="16" rx="2" />
                  <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                </svg>
              </div>
              {emailError && (
                <div className="login-inline-error">
                  <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                  <span>{emailError}</span>
                </div>
              )}
            </div>

            {/* Password Field */}
            <div className="login-field-group">
              <label htmlFor="staff-password" className="login-field-label">
                Password
              </label>
              <div className={`login-input-wrapper ${passwordError ? 'has-error' : ''}`}>
                <input
                  ref={passwordInputRef}
                  id="staff-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (passwordError) setPasswordError(null);
                  }}
                  onKeyDown={handleKeyDown}
                  onKeyUp={handleKeyUp}
                  placeholder="••••••••••••"
                  className="login-text-input"
                  autoComplete="current-password"
                  style={{ paddingRight: '48px', fontFamily: showPassword ? 'inherit' : 'monospace' }}
                />
                <svg
                  className="login-input-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="login-toggle-pw"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
              {capsLockActive && (
                <div className="login-caps-notice">
                  <span>⇪</span>
                  <span>Caps Lock is ON</span>
                </div>
              )}
              {passwordError && (
                <div className="login-inline-error">
                  <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                  <span>{passwordError}</span>
                </div>
              )}
            </div>

            {/* Remember Me Checkbox */}
            <div
              className="login-checkbox-row"
              onClick={() => setRememberMe(!rememberMe)}
            >
              <div className={`login-checkbox-box ${rememberMe ? 'checked' : ''}`}>
                {rememberMe && (
                  <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                )}
              </div>
              <span className="login-checkbox-label">Remember me on this terminal</span>
            </div>

            {/* Mandatory Terms Checkbox */}
            <div
              className="login-checkbox-row"
              onClick={() => {
                const nextVal = !termsAccepted;
                setTermsAccepted(nextVal);
                if (nextVal) setTermsError(null);
              }}
            >
              <div
                ref={termsInputRef as any}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    e.preventDefault();
                    setTermsAccepted(!termsAccepted);
                    if (!termsAccepted) setTermsError(null);
                  }
                }}
                className={`login-checkbox-box ${termsAccepted ? 'checked' : ''}`}
                style={termsError ? { borderColor: '#b91c1c', background: 'rgba(254, 242, 242, 0.85)' } : undefined}
              >
                {termsAccepted && (
                  <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                )}
              </div>
              <span className="login-checkbox-label">
                I agree to the{' '}
                <a
                  href="#terms"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    openModal('terms');
                  }}
                >
                  Terms &amp; Conditions
                </a>{' '}
                and acknowledge the{' '}
                <a
                  href="#privacy"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    openModal('privacy');
                  }}
                >
                  Privacy Policy
                </a>
                .
              </span>
            </div>
            {termsError && (
              <div className="login-inline-error" style={{ marginLeft: '28px', marginTop: '-8px', marginBottom: '14px' }}>
                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                <span>{termsError}</span>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="login-submit-btn"
            >
              {isLoading ? (
                <>
                  <span>Authenticating...</span>
                  <svg
                    style={{ animation: 'spin 0.8s linear infinite' }}
                    viewBox="0 0 24 24"
                    width="18"
                    height="18"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                  >
                    <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                  </svg>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <svg
                    viewBox="0 0 24 24"
                    width="17"
                    height="17"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                  >
                    <line x1="5" y1="12" x2="19" y2="12" />
                    <polyline points="12 5 19 12 12 19" />
                  </svg>
                </>
              )}
            </button>
          </form>

          {/* Divider & Sign Up */}
          <div className="login-divider" />
          <div className="login-signup-link">
            <span>Need a station account?</span>
            <Link to="/signup">Request access / Sign up</Link>
          </div>

          {/* Activity Monitoring Disclaimer Note */}
          <div className="login-security-notice">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0 }}>
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
            <span>Access is restricted to authorized staff. Activity on this system may be monitored and logged.</span>
          </div>
        </div>

        {/* Small Footer */}
        <footer className="login-footer">
          <div className="login-footer-links">
            <button type="button" onClick={() => openModal('terms')}>Terms &amp; Conditions</button>
            <span>•</span>
            <button type="button" onClick={() => openModal('privacy')}>Privacy Policy</button>
            <span>•</span>
            <button type="button" onClick={() => openModal('support')}>Support</button>
          </div>
          <div className="login-footer-copy">© 2026 KitchenIQ. All rights reserved.</div>
        </footer>
      </div>

      {/* MODAL DIALOGS */}
      {/* 1. Terms & Conditions Modal */}
      {activeModal === 'terms' && (
        <div className="login-modal-overlay" onClick={closeModal}>
          <div className="login-modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="login-modal-header">
              <h2 className="login-modal-title">Terms &amp; Conditions</h2>
              <button type="button" className="login-modal-close-btn" onClick={closeModal} aria-label="Close dialog">✕</button>
            </div>
            <div className="login-modal-body">
              <h3 style={{ fontWeight: 600, marginBottom: '6px' }}>1. Acceptance of Terms</h3>
              <p style={{ marginBottom: '16px' }}>
                By authenticating into KitchenIQ, accessing terminal sessions, or recording inventory transactions, you affirm that you are an authorized dining service employee or administrator and agree to abide by these Terms &amp; Conditions.
              </p>

              <h3 style={{ fontWeight: 600, marginBottom: '6px' }}>2. Authorized Institutional Use</h3>
              <p style={{ marginBottom: '16px' }}>
                KitchenIQ is licensed exclusively for internal food service management, recipe planning, inventory auditing, and FEFO (First-Expired, First-Out) operations across designated dining complexes and storage bays.
              </p>

              <h3 style={{ fontWeight: 600, marginBottom: '6px' }}>3. Account Credentials &amp; Terminal Security</h3>
              <p style={{ marginBottom: '16px' }}>
                Staff members are individually responsible for maintaining the confidentiality of their credentials. Sharing pin codes, passwords, or leaving active terminal sessions unattended is strictly prohibited under institutional audit rules.
              </p>

              <h3 style={{ fontWeight: 600, marginBottom: '6px' }}>4. Acceptable Use Policy</h3>
              <p style={{ marginBottom: '16px' }}>
                Users must not introduce malicious scripts, spoof barcode/lot identities, falsify expiry records, or disrupt automated reordering and waste telemetry.
              </p>

              <h3 style={{ fontWeight: 600, marginBottom: '6px' }}>5. Food Safety &amp; Data Accuracy</h3>
              <p style={{ marginBottom: '16px' }}>
                KitchenIQ provides algorithmic guidance for FEFO pick lists, expiry forecasts, and temperature thresholds. Kitchen operators must conduct standard sensory checks, physical seal validations, and HACCP compliance checks prior to food preparation.
              </p>

              <h3 style={{ fontWeight: 600, marginBottom: '6px' }}>6. System Telemetry &amp; Activity Monitoring</h3>
              <p style={{ marginBottom: '16px' }}>
                All dispatch authorizations, inventory adjustments, wastage logs, and override commands are cryptographically linked to active staff identities and time-stamped for regulatory compliance.
              </p>

              <h3 style={{ fontWeight: 600, marginBottom: '6px' }}>7. Intellectual Property</h3>
              <p style={{ marginBottom: '16px' }}>
                The KitchenIQ platform, predictive models, algorithms, branding, and documentation remain the proprietary intellectual property of KitchenIQ Operations.
              </p>

              <h3 style={{ fontWeight: 600, marginBottom: '6px' }}>8. System Availability &amp; Offline Cache</h3>
              <p style={{ marginBottom: '16px' }}>
                Kitchen terminals cache operational pick lists locally. System administrators reserve the right to perform routine telemetry synchronization, scheduled maintenance, and firmware updates during non-service hours.
              </p>

              <h3 style={{ fontWeight: 600, marginBottom: '6px' }}>9. Limitation of Liability</h3>
              <p style={{ marginBottom: '16px' }}>
                Under no circumstances shall KitchenIQ or its partners be liable for operational dining interruptions, food spoilage resulting from unverified override actions, or non-compliance with institutional refrigeration procedures.
              </p>

              <h3 style={{ fontWeight: 600, marginBottom: '6px' }}>10. Suspension &amp; Termination</h3>
              <p style={{ marginBottom: '16px' }}>
                Dining supervisors and system administrators reserve the right to immediately suspend or revoke terminal access upon detection of policy violations, unauthorized access, or safety breaches.
              </p>

              <h3 style={{ fontWeight: 600, marginBottom: '6px' }}>11. Modifications to Terms</h3>
              <p style={{ marginBottom: '16px' }}>
                These terms may be updated periodically to align with institutional dining standards and regional food hygiene regulations. Continued usage denotes acceptance of revised terms.
              </p>

              <h3 style={{ fontWeight: 600, marginBottom: '6px' }}>12. Contact &amp; Governance</h3>
              <p>
                Inquiries regarding compliance, data privacy, or terminal authorization policies should be directed to the dining operations administrative office or system support console.
              </p>
            </div>
            <div className="login-modal-footer">
              <button type="button" className="login-modal-sec-btn" onClick={closeModal}>Close</button>
              <button type="button" className="login-modal-pri-btn" onClick={handleTermsAgree}>I Agree</button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Privacy Policy Modal */}
      {activeModal === 'privacy' && (
        <div className="login-modal-overlay" onClick={closeModal}>
          <div className="login-modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="login-modal-header">
              <h2 className="login-modal-title">Privacy Policy</h2>
              <button type="button" className="login-modal-close-btn" onClick={closeModal} aria-label="Close dialog">✕</button>
            </div>
            <div className="login-modal-body">
              <h3 style={{ fontWeight: 600, marginBottom: '6px' }}>1. Information We Collect</h3>
              <p style={{ marginBottom: '16px' }}>
                KitchenIQ collects staff contact information (work email, role, institutional facility ID) and operational telemetry, including workstation login timestamps, barcode scans, inventory issue records, and wastage report authoring.
              </p>

              <h3 style={{ fontWeight: 600, marginBottom: '6px' }}>2. How Information is Used</h3>
              <p style={{ marginBottom: '16px' }}>
                Collected data powers FEFO stock dispatch recommendations, food wastage analytics, audit compliance logs, supplier quality tracking, and staff accountability reports.
              </p>

              <h3 style={{ fontWeight: 600, marginBottom: '6px' }}>3. Information Sharing &amp; Disclosure</h3>
              <p style={{ marginBottom: '16px' }}>
                We never sell, rent, or commercialize dining telemetry or staff identities. Data is accessible solely to authorized dining supervisors, audit inspectors, and designated institutional system administrators.
              </p>

              <h3 style={{ fontWeight: 600, marginBottom: '6px' }}>4. Terminal Cookies &amp; Local Storage</h3>
              <p style={{ marginBottom: '16px' }}>
                We use secure, HTTP-only session cookies and local storage tokens strictly to maintain staff terminal authentication and cache offline inventory manifests during kitchen connectivity drops.
              </p>

              <h3 style={{ fontWeight: 600, marginBottom: '6px' }}>5. Security &amp; Data Retention</h3>
              <p style={{ marginBottom: '16px' }}>
                All transaction data is encrypted in transit using TLS 1.3 and stored in compliant, encrypted relational databases. Audit trails are retained in accordance with institutional food safety compliance mandates.
              </p>

              <h3 style={{ fontWeight: 600, marginBottom: '6px' }}>6. User Access Rights &amp; Rectification</h3>
              <p>
                Staff members may review their recorded station shifts, access permissions, and activity logs by contacting the dining hall system administrator or inspecting profile telemetry in their user settings.
              </p>
            </div>
            <div className="login-modal-footer">
              <button type="button" className="login-modal-sec-btn" onClick={closeModal}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Support Modal */}
      {activeModal === 'support' && (
        <div className="login-modal-overlay" onClick={closeModal}>
          <div className="login-modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="login-modal-header">
              <h2 className="login-modal-title">KitchenIQ Terminal Support</h2>
              <button type="button" className="login-modal-close-btn" onClick={closeModal} aria-label="Close dialog">✕</button>
            </div>
            <div className="login-modal-body">
              <div style={{ background: '#fbf3e8', padding: '16px', borderRadius: '12px', border: '1px solid rgba(124, 77, 46, 0.15)', marginBottom: '18px' }}>
                <div style={{ fontWeight: 600, color: '#3b2415', marginBottom: '4px' }}>🚨 Shift Emergency Hotline</div>
                <div style={{ fontSize: '15px', fontWeight: 700, color: '#7c4d2e' }}>+1 (800) 555-KIQ-HELP</div>
                <div style={{ fontSize: '12px', color: '#726257', marginTop: '2px' }}>Internal Extension: <strong>x4802</strong> (Terminal Bay Support Desk)</div>
              </div>

              <h3 style={{ fontWeight: 600, marginBottom: '6px' }}>Operational Hours</h3>
              <p style={{ marginBottom: '16px' }}>
                Support is active across all institutional meal services: <strong>Breakfast (06:00 - 10:00)</strong>, <strong>Lunch (11:30 - 15:30)</strong>, and <strong>Dinner (18:00 - 22:30)</strong>. Critical dispatch support is on standby 24/7.
              </p>

              <h3 style={{ fontWeight: 600, marginBottom: '6px' }}>Email &amp; Ticket Inquiries</h3>
              <p style={{ marginBottom: '16px' }}>
                For non-urgent station account provisioning, barcode scanner pairing, or shift schedule alignments, please email <strong>station-support@kitcheniq.edu</strong>.
              </p>

              <h3 style={{ fontWeight: 600, marginBottom: '6px' }}>Hardware Guidance</h3>
              <p>
                If your physical touch display or thermal pick-list printer loses connectivity, perform a power cycle of the terminal switch, verify Ethernet cable seating, and request an IT terminal reset from your shift supervisor.
              </p>
            </div>
            <div className="login-modal-footer">
              <button type="button" className="login-modal-sec-btn" onClick={closeModal}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
