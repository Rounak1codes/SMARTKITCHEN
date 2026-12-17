// Shared styles for the sign-in and sign-up screens.
export const AUTH_CSS = `
.fc-auth {
  min-height: 100vh; min-height: 100dvh;
  display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(440px, 1fr);
  background: var(--surface-canvas);
}
/* Stage: dark chocolate at the top melting into cream, like a hero shot. The 3D
   object floats in the dark part; the copy sits on solid cream for contrast. */
.fc-auth-stage {
  position: relative; overflow: hidden; color: #221A13;
  background:
    radial-gradient(55% 38% at 50% 34%, rgba(201,149,95,0.30), transparent 70%),
    linear-gradient(180deg, #22160F 0%, #3A2417 24%, #7A5137 44%, #C9955F 58%, #F4ECDF 72%, #F4ECDF 100%);
}
.fc-auth-stage-inner {
  position: relative; z-index: 1; height: 100%;
  display: flex; flex-direction: column; align-items: center;
  padding: clamp(28px, 4vw, 48px) clamp(28px, 5vw, 72px) clamp(32px, 6vh, 64px);
}
.fc-auth-brand { align-self: flex-start; border-radius: 10px; }
.fc-auth-object { flex: 1; width: 100%; max-width: 560px; min-height: 280px; animation: fc-fade 900ms var(--ease-out) both; }
.fc-auth-copy { text-align: center; max-width: 640px; animation: fc-rise 800ms var(--ease-out) 250ms both; }
.fc-auth-headline {
  font-family: var(--font-display);
  font-size: clamp(36px, 3.8vw, 60px); line-height: 0.98; letter-spacing: -0.045em; font-weight: 800;
  color: #22160F; margin: 0;
}
.fc-auth-headline span { color: #5C3B26; }
.fc-auth-tagline { margin: 16px auto 0; max-width: 48ch; font-size: 16px; line-height: 1.55; color: #5E5040; }
.fc-auth-points { margin: 22px auto 0; display: grid; gap: 10px; max-width: 46ch; text-align: left; }
.fc-auth-points li { display: flex; gap: 12px; align-items: flex-start; font-size: 15px; line-height: 1.5; color: #463B2F; }
.fc-auth-points svg { flex-shrink: 0; margin-top: 3px; color: #5C3B26; }

.fc-auth-panel {
  display: flex; flex-direction: column; justify-content: center; align-items: center;
  padding: 40px clamp(20px, 4vw, 56px) 24px;
  position: relative;
}
.fc-auth-card { width: 100%; max-width: 400px; animation: fc-rise 600ms var(--ease-out) 150ms both; }
.fc-auth-card.is-wide { max-width: 460px; }
.fc-auth-card-head h1 {
  font-family: var(--font-display); font-size: 34px; line-height: 1.05; letter-spacing: -0.035em; font-weight: 700; color: var(--text-primary);
}
.fc-auth-card-head p { margin-top: 8px; color: var(--text-secondary); font-size: 15px; }
.fc-auth-card form { margin-top: 28px; }

.fc-auth-notice {
  display: flex; gap: 10px; align-items: flex-start;
  margin-top: 20px; padding: 11px 14px; border-radius: 10px;
  font-size: 14px; line-height: 1.45; border: 1px solid;
  animation: fc-rise 320ms var(--ease-out) both;
}
.fc-auth-notice svg { flex-shrink: 0; margin-top: 2px; }
.fc-auth-notice.is-warning { background: #FDF6E4; border-color: #F4D48A; color: #644210; }
.fc-auth-notice.is-success { background: #F7F0EA; border-color: #D9BEA7; color: #382317; }
.fc-auth-notice.is-error { background: #FFF2EE; border-color: #FFC0AE; color: #7D2917; }

.fc-field { margin-bottom: 18px; }
.fc-field label, .fc-field-row label { display: block; font-size: 14px; font-weight: 600; color: var(--text-primary); margin-bottom: 7px; }
.fc-field-row { display: flex; justify-content: space-between; align-items: baseline; }
.fc-field-help { margin-top: 6px; font-size: 13px; color: var(--text-tertiary); }
.fc-input { position: relative; }
.fc-input input, .fc-input select {
  width: 100%; height: 50px; padding: 0 16px 0 44px;
  font-size: 16px; color: var(--text-primary);
  background: #FFFFFF; border: 1.5px solid var(--border-strong); border-radius: 10px;
  transition: border-color 140ms var(--ease-out), box-shadow 240ms var(--ease-out), background-color 140ms;
}
.fc-input.no-icon input, .fc-input.no-icon select { padding-left: 16px; }
.fc-input input::placeholder { color: #74644F; }
.fc-input input:hover, .fc-input select:hover { border-color: #AD9A80; }
.fc-input input:focus, .fc-input select:focus { outline: none; border-color: var(--brand-500); box-shadow: 0 0 0 4px rgba(122,81,55,0.16); }
.fc-input.has-error input { border-color: #C13D20; background: #FFF9F7; }
.fc-input.has-error input:focus { box-shadow: 0 0 0 4px rgba(193,61,32,0.14); }
.fc-input-icon { position: absolute; left: 15px; top: 50%; transform: translateY(-50%); color: #74644F; pointer-events: none; transition: color 140ms var(--ease-out); }
.fc-input:focus-within .fc-input-icon { color: var(--brand-600); }
.fc-input-toggle {
  position: absolute; right: 5px; top: 50%; transform: translateY(-50%);
  width: 40px; height: 40px; border-radius: 8px; display: grid; place-items: center;
  color: #5E5040; transition: background-color 140ms, color 140ms;
}
.fc-input-toggle:hover { background: #F5EDE0; color: var(--text-primary); }

.fc-auth-error { display: flex; gap: 6px; align-items: center; margin-top: 7px; font-size: 13px; font-weight: 500; color: #9C311A; animation: fc-rise 240ms var(--ease-out) both; }
.fc-auth-error svg { flex-shrink: 0; }
.fc-auth-hint { margin-top: 7px; font-size: 13px; color: #7E530C; font-weight: 500; }

.fc-link-btn, .fc-inline-link {
  font-size: 13px; font-weight: 600; color: var(--brand-600);
  text-decoration: underline; text-decoration-color: rgba(92,59,38,0.3); text-underline-offset: 3px;
  transition: text-decoration-color 140ms, color 140ms;
}
.fc-inline-link { font-size: inherit; }
.fc-link-btn:hover, .fc-inline-link:hover { color: var(--brand-800); text-decoration-color: currentColor; }

.fc-check { position: relative; display: flex; gap: 11px; align-items: flex-start; padding: 6px 0; font-size: 14px; color: var(--text-secondary); cursor: pointer; line-height: 1.45; }
.fc-check input { position: absolute; left: 0; top: 7px; opacity: 0; width: 20px; height: 20px; margin: 0; cursor: pointer; }
.fc-check-box {
  flex-shrink: 0; width: 20px; height: 20px; margin-top: 1px; border-radius: 6px;
  display: grid; place-items: center; color: transparent; pointer-events: none;
  background: #FFFFFF; border: 1.5px solid var(--border-strong);
  transition: background-color 160ms var(--ease-out), border-color 160ms var(--ease-out), transform 160ms var(--ease-out), color 120ms;
}
.fc-check:hover .fc-check-box { border-color: #AD9A80; }
.fc-check input:checked + .fc-check-box { background: var(--brand-600); border-color: var(--brand-600); color: #FFFFFF; transform: scale(1.04); }
.fc-check input:focus-visible + .fc-check-box { outline: 2px solid var(--brand-600); outline-offset: 2px; }
.fc-check.has-error .fc-check-box { border-color: #C13D20; }

.fc-segment { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; padding: 4px; border-radius: 12px; background: #EFE5D6; }
.fc-segment button {
  height: 42px; border-radius: 9px; font-size: 14px; font-weight: 600; color: var(--text-secondary);
  transition: background-color 200ms var(--ease-out), color 200ms var(--ease-out), box-shadow 200ms var(--ease-out);
}
.fc-segment button:hover { color: var(--text-primary); }
.fc-segment button[aria-pressed="true"] { background: #FFFFFF; color: var(--brand-800); box-shadow: 0 1px 2px rgba(34, 22, 15,0.12); }

.fc-submit {
  position: relative; overflow: hidden;
  margin-top: 22px; width: 100%; height: 52px;
  display: flex; align-items: center; justify-content: center; gap: 10px;
  font-size: 16px; font-weight: 650; color: #FFFFFF;
  background: var(--brand-600); border: 1px solid var(--brand-800); border-radius: 10px;
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.14), 0 10px 22px -12px rgba(38,24,16,0.55);
  transition: background-color 140ms var(--ease-out), transform 140ms var(--ease-out), box-shadow 240ms var(--ease-out);
}
.fc-submit:hover:not(:disabled) { background: var(--brand-700); box-shadow: inset 0 1px 0 rgba(255,255,255,0.14), 0 14px 26px -12px rgba(38,24,16,0.6); }
.fc-submit:hover:not(:disabled) .fc-submit-arrow { transform: translateX(3px); }
.fc-submit:active:not(:disabled) { transform: translateY(1px) scale(0.99); }
.fc-submit:disabled { cursor: progress; opacity: 0.92; }
.fc-submit-arrow { transition: transform 200ms var(--ease-out); }
.fc-auth.is-signed-in .fc-submit { background: #5C3B26; border-color: #4A2F1E; }
.fc-loader-light > span { background: #FBF5EA !important; }
.fc-loader-light > span:nth-child(3) { background: #FA9679 !important; }

.fc-auth-switch { margin-top: 24px; padding-top: 20px; border-top: 1px solid var(--border); font-size: 14px; color: var(--text-secondary); }
.fc-auth-switch a { font-weight: 650; color: var(--brand-600); text-underline-offset: 3px; }
.fc-auth-switch a:hover { color: var(--brand-800); text-decoration: underline; }
.fc-auth-secure { margin-top: 14px; display: flex; gap: 8px; align-items: flex-start; font-size: 13px; color: var(--text-tertiary); line-height: 1.45; }
.fc-auth-secure svg { flex-shrink: 0; margin-top: 1px; color: var(--brand-500); }

.fc-auth-footer { margin-top: 40px; display: flex; flex-wrap: wrap; gap: 4px 18px; align-items: center; justify-content: center; font-size: 13px; color: var(--text-tertiary); }
.fc-auth-footer button { color: var(--text-secondary); padding: 6px 0; }
.fc-auth-footer button:hover { color: var(--text-primary); text-decoration: underline; text-underline-offset: 3px; }

.fc-auth-handoff {
  position: fixed; inset: 0; z-index: 60; display: grid; place-items: center;
  background: #22160F;
  clip-path: circle(0% at 70% 60%);
  animation: fc-handoff 620ms var(--ease-in-out) forwards;
}
@keyframes fc-handoff { to { clip-path: circle(150% at 70% 60%); } }

.fc-modal-overlay {
  position: fixed; inset: 0; z-index: 50; display: grid; place-items: center; padding: 16px;
  background: rgba(19,14,10,0.48);
  animation: fc-fade 200ms var(--ease-out) both;
}
.fc-modal {
  width: 100%; max-width: 540px; max-height: min(82vh, 720px); display: flex; flex-direction: column;
  background: #FFFBF4; border: 1px solid var(--border); border-radius: 16px;
  box-shadow: 0 28px 60px -16px rgba(38,24,16,0.35);
  animation: fc-modal-in 280ms var(--ease-out) both;
}
@keyframes fc-modal-in { from { opacity: 0; transform: translateY(12px) scale(0.98); } to { opacity: 1; transform: none; } }
.fc-modal-head { display: flex; justify-content: space-between; align-items: center; padding: 18px 20px 14px 24px; border-bottom: 1px solid var(--border); }
.fc-modal-head h2 { font-size: 20px; letter-spacing: -0.025em; }
.fc-modal-close { width: 40px; height: 40px; border-radius: 8px; display: grid; place-items: center; color: var(--text-secondary); }
.fc-modal-close:hover { background: #F5EDE0; color: var(--text-primary); }
.fc-modal-body { padding: 18px 24px 8px; overflow-y: auto; font-size: 14.5px; line-height: 1.6; color: var(--text-secondary); }
.fc-modal-body h3 { font-family: var(--font-sans); font-size: 14.5px; font-weight: 650; color: var(--text-primary); margin: 14px 0 3px; letter-spacing: 0; }
.fc-modal-body h3:first-child { margin-top: 0; }
.fc-modal-body p { margin-bottom: 6px; }
.fc-modal-body ol { margin: 12px 0 8px 20px; list-style: decimal; }
.fc-modal-body li { margin-bottom: 6px; padding-left: 4px; }
.fc-modal-body strong { color: var(--text-primary); }
.fc-modal-foot { display: flex; justify-content: flex-end; gap: 10px; padding: 14px 20px 18px; border-top: 1px solid var(--border); }

@media (max-width: 1024px) {
  .fc-auth { grid-template-columns: 1fr; }
  .fc-auth-stage {
    background:
      radial-gradient(60% 40% at 50% 34%, rgba(201,149,95,0.30), transparent 70%),
      linear-gradient(180deg, #22160F 0%, #3A2417 22%, #7A5137 40%, #C9955F 52%, #F4ECDF 62%, #F4ECDF 100%);
  }
  .fc-auth-stage-inner { padding: 20px 22px 24px; }
  .fc-auth-object { flex: none; height: 240px; min-height: 0; max-width: 340px; }
  .fc-auth-headline { font-size: clamp(30px, 6.4vw, 44px); }
  .fc-auth-tagline { font-size: 15px; margin-top: 10px; }
  .fc-auth-points { display: none; }
  .fc-auth-panel { justify-content: flex-start; padding-top: 32px; }
}
@media (max-width: 480px) {
  .fc-auth-tagline { display: none; }
  .fc-auth-card-head h1 { font-size: 30px; }
}
@media (max-height: 820px) and (min-width: 1025px) {
  .fc-auth-headline { font-size: clamp(32px, 3.2vw, 48px); }
  .fc-auth-object { min-height: 220px; }
}
`;
