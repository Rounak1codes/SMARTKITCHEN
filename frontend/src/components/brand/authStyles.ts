// Shared styles for the sign-in and sign-up screens.
// Layout: a dark cocoa stage (headline + 3D object) on the left, and a white
// rounded panel holding the form on the right, inset so the stage frames it.
export const AUTH_CSS = `
.fc-auth {
  --fc-coral: #F0563A;
  --fc-coral-deep: #D93A2B;
  min-height: 100vh; min-height: 100dvh;
  display: grid; grid-template-columns: minmax(0, 1fr) minmax(460px, 1fr);
  background: #211A16;
}
.fc-sr { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; border: 0; }

.fc-auth-stage {
  position: relative; overflow: hidden; color: #F4ECDF;
  background:
    radial-gradient(48% 36% at 50% 78%, rgba(240,86,58,0.16), transparent 70%),
    radial-gradient(70% 50% at 20% 0%, rgba(201,149,95,0.10), transparent 70%),
    #211A16;
}
/* Thin concentric rings behind the headline, as in a product shot. */
.fc-auth-rings {
  position: absolute; left: 50%; top: 34%; width: 520px; aspect-ratio: 1; transform: translate(-50%, -50%);
  border-radius: 50%; pointer-events: none;
  background:
    radial-gradient(circle, transparent 0 calc(50% - 1px), rgba(244,236,223,0.10) calc(50% - 1px) 50%, transparent 50%),
    radial-gradient(circle, transparent 0 calc(33% - 1px), rgba(244,236,223,0.08) calc(33% - 1px) 33%, transparent 33%);
  animation: fc-fade 1200ms var(--ease-out) both;
}
.fc-auth-stage-inner {
  position: sticky; top: 0; z-index: 1; height: 100vh; height: 100dvh; max-height: 100%;
  display: flex; flex-direction: column; align-items: center;
  padding: clamp(28px, 4vw, 52px) clamp(28px, 5vw, 72px) clamp(32px, 6vh, 64px);
}
.fc-auth-kicker { font-size: 14px; color: rgba(244,236,223,0.72); text-align: center; animation: fc-fade 900ms var(--ease-out) both; }
.fc-auth-brand { border-radius: 10px; }
.fc-auth-stage .fc-auth-brand { align-self: flex-start; }
.fc-auth-copy { text-align: center; max-width: 640px; animation: fc-rise 800ms var(--ease-out) 150ms both; }
.fc-auth-headline {
  font-family: var(--font-display);
  font-size: clamp(44px, 5.2vw, 80px); line-height: 0.94; letter-spacing: -0.05em; font-weight: 700;
  color: #FBF5EA; margin: 0;
}
.fc-auth-headline span { display: block; color: #F7B48F; }
.fc-auth-tagline { margin: 16px auto 0; max-width: 46ch; font-size: 16px; line-height: 1.55; color: rgba(244,236,223,0.72); }
.fc-auth-points { margin: 22px auto 0; display: grid; gap: 10px; max-width: 46ch; text-align: left; }
.fc-auth-points li { display: flex; gap: 12px; align-items: flex-start; font-size: 15px; line-height: 1.5; color: rgba(244,236,223,0.82); }
.fc-auth-points svg { flex-shrink: 0; margin-top: 3px; color: #F7B48F; }
.fc-auth-object { flex: 1; width: 100%; max-width: 560px; min-height: 280px; margin-top: 8px; animation: fc-fade 900ms var(--ease-out) both; }
.fc-auth-stage.is-phone .fc-auth-stage-inner { padding-bottom: 0; }
.fc-auth-stage.is-phone .fc-auth-copy { margin-top: clamp(40px, 9vh, 110px); }
.fc-auth-stage.is-phone .fc-auth-object { max-width: 620px; margin-bottom: -40px; }

.fc-auth-panel {
  position: relative; margin: 12px 12px 12px 0;
  display: flex; flex-direction: column; align-items: center;
  padding: clamp(24px, 3.4vw, 44px) clamp(24px, 4vw, 56px) 24px;
  background: #FFFFFF; border-radius: 40px;
  box-shadow: 0 30px 80px -30px rgba(0,0,0,0.6);
}
.fc-auth-topbar { width: 100%; display: flex; justify-content: space-between; align-items: center; gap: 16px; }
.fc-auth-toplink {
  display: inline-flex; align-items: center; gap: 8px; padding: 8px 12px; margin-right: -12px; border-radius: 999px;
  font-size: 14px; font-weight: 550; color: var(--text-primary); transition: background-color 140ms;
}
.fc-auth-toplink:hover { background: #F6F0E8; }
.fc-auth-card { width: 100%; max-width: 440px; margin: auto 0; padding: 32px 0; animation: fc-rise 600ms var(--ease-out) 150ms both; }
.fc-auth-card.is-wide { max-width: 480px; }
.fc-auth-card-head h1 {
  font-family: var(--font-display); font-size: clamp(40px, 3.6vw, 54px); line-height: 1; letter-spacing: -0.045em; font-weight: 500; color: var(--text-primary);
}
.fc-auth-card-head p { margin-top: 12px; color: var(--text-secondary); font-size: 15px; }
.fc-auth-card form { margin-top: 30px; }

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
  width: 100%; height: 56px; padding: 0 22px 0 50px;
  font-size: 16px; color: var(--text-primary);
  background: #FFFFFF; border: 1.5px solid #E6DED3; border-radius: 999px;
  transition: border-color 140ms var(--ease-out), box-shadow 240ms var(--ease-out), background-color 140ms;
}
.fc-input select { appearance: none; }
.fc-input.no-icon input, .fc-input.no-icon select { padding-left: 26px; }
.fc-input input::placeholder { color: #6E6253; }
.fc-input input:hover, .fc-input select:hover { border-color: #CDBFAE; }
.fc-input input:focus, .fc-input select:focus { outline: none; border-color: var(--fc-coral); box-shadow: 0 0 0 4px rgba(240,86,58,0.14); }
.fc-input.has-error input { border-color: #C13D20; background: #FFF9F7; }
.fc-input.has-error input:focus { box-shadow: 0 0 0 4px rgba(193,61,32,0.14); }
.fc-input-icon { position: absolute; left: 20px; top: 50%; transform: translateY(-50%); color: #74644F; pointer-events: none; transition: color 140ms var(--ease-out); }
.fc-input:focus-within .fc-input-icon { color: var(--fc-coral-deep); }
.fc-input-toggle {
  position: absolute; right: 8px; top: 50%; transform: translateY(-50%);
  width: 42px; height: 42px; border-radius: 999px; display: grid; place-items: center;
  color: #6E6253; transition: background-color 140ms, color 140ms;
}
.fc-input-toggle:hover { background: #F6F0E8; color: var(--text-primary); }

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

.fc-forgot { display: inline-block; margin: 12px 0 0 26px; color: #C8401F; text-decoration-color: transparent; }
.fc-forgot:hover { color: var(--fc-coral-deep); }

.fc-submit {
  position: relative; overflow: hidden;
  margin-top: 24px; width: 100%; height: 56px;
  display: flex; align-items: center; justify-content: center; gap: 10px;
  font-size: 16px; font-weight: 600; color: #FFFFFF;
  background: linear-gradient(100deg, #E8452B 0%, #F25C33 45%, #E9516B 100%);
  border: 0; border-radius: 999px;
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.22), 0 14px 28px -14px rgba(217,58,43,0.75);
  transition: filter 160ms var(--ease-out), transform 140ms var(--ease-out), box-shadow 240ms var(--ease-out);
}
.fc-submit:hover:not(:disabled) { filter: brightness(1.05) saturate(1.05); box-shadow: inset 0 1px 0 rgba(255,255,255,0.22), 0 18px 32px -14px rgba(217,58,43,0.8); }
.fc-submit:active:not(:disabled) { transform: translateY(1px) scale(0.99); }
.fc-submit:disabled { cursor: progress; opacity: 0.92; }
.fc-submit-arrow { transition: transform 200ms var(--ease-out); }
.fc-submit:hover:not(:disabled) .fc-submit-arrow { transform: translateX(3px); }
.fc-auth.is-signed-in .fc-submit { background: #5C3B26; }
.fc-loader-light > span { background: #FBF5EA !important; }
.fc-loader-light > span:nth-child(3) { background: #FFD3C2 !important; }

.fc-auth-switch { margin-top: 24px; padding-top: 20px; border-top: 1px solid var(--border); font-size: 14px; color: var(--text-secondary); }
.fc-auth-switch a { font-weight: 650; color: #C8401F; text-underline-offset: 3px; }
.fc-auth-switch a:hover { color: var(--fc-coral-deep); text-decoration: underline; }
.fc-auth-secure { margin-top: 18px; display: flex; gap: 8px; align-items: flex-start; font-size: 13px; color: var(--text-tertiary); line-height: 1.45; }
.fc-auth-secure svg { flex-shrink: 0; margin-top: 1px; color: var(--brand-500); }

.fc-auth-footer { width: 100%; display: flex; flex-wrap: wrap; gap: 8px 18px; align-items: center; justify-content: space-between; font-size: 13px; color: var(--text-tertiary); }
.fc-auth-footer-links { display: flex; gap: 18px; }
.fc-auth-footer button { color: var(--text-primary); padding: 6px 0; }
.fc-auth-footer button:hover { text-decoration: underline; text-underline-offset: 3px; }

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
  .fc-auth-rings { width: 380px; top: 30%; }
  .fc-auth-stage-inner { position: relative; height: auto; padding: 22px 22px 28px; }
  .fc-auth-stage.is-phone .fc-auth-copy { margin-top: 28px; }
  .fc-auth-object { flex: none; height: 280px; min-height: 0; max-width: 380px; }
  .fc-auth-stage.is-phone .fc-auth-object { margin-bottom: -20px; }
  .fc-auth-headline { font-size: clamp(38px, 8vw, 56px); }
  .fc-auth-tagline { font-size: 15px; margin-top: 10px; }
  .fc-auth-points { display: none; }
  .fc-auth-panel { margin: 0 8px 8px; border-radius: 32px; }
}
@media (max-width: 480px) {
  .fc-auth-kicker, .fc-auth-tagline { display: none; }
  .fc-auth-object { height: 220px; }
  .fc-auth-panel { padding: 22px 18px 18px; }
  .fc-auth-card { padding: 24px 0; }
}
@media (max-height: 820px) and (min-width: 1025px) {
  .fc-auth-stage.is-phone .fc-auth-copy { margin-top: 36px; }
  .fc-auth-headline { font-size: clamp(40px, 4.4vw, 64px); }
  .fc-auth-object { min-height: 220px; }
}
`;
