// Landing page styles ("cookies & cream"). Scoped under .lp.
export const LANDING_CSS = `
.lp {
  --choc: #22160F;
  --choc-2: #3A2417;
  --cocoa: #5C3B26;
  --biscuit: #C9955F;
  --cream: #F4ECDF;
  --vanilla: #FBF6EE;
  --ink: #221A13;
  --ink-2: #5E5040;
  --rule: #D6C6AE;
  --coral: #F16C4B;
  background: var(--vanilla);
  color: var(--ink);
  font-family: var(--font-sans);
  overflow-x: clip;
}
.lp a:not(.lp-pill) { color: inherit; }
.lp :focus-visible { outline: 2px solid var(--coral); outline-offset: 3px; border-radius: 6px; }

/* ---------- nav ---------- */
.lp-nav {
  position: fixed; inset: 0 0 auto 0; z-index: 40;
  display: flex; align-items: center; justify-content: space-between; gap: 16px;
  height: 72px; padding: 0 clamp(16px, 3vw, 32px);
  color: #FBF5EA;
  transition: background-color 380ms var(--ease-out), box-shadow 380ms var(--ease-out);
}
.lp-nav.is-solid { background: var(--choc); box-shadow: 0 1px 0 rgba(251,245,234,0.08); }
.lp-nav-links { display: flex; gap: 4px; }
.lp-nav-links a {
  font-size: 14px; font-weight: 600; text-decoration: none; padding: 7px 13px; border-radius: 999px;
  color: #EAD9C2; transition: background-color 140ms var(--ease-out), color 140ms var(--ease-out);
}
.lp-nav-links a:hover { background: rgba(251,245,234,0.12); color: #FBF5EA; }
.lp-nav-actions { display: flex; align-items: center; gap: 8px; }
.lp-pill {
  display: inline-flex; align-items: center; gap: 8px; height: 40px; padding: 0 18px;
  border-radius: 999px; font-size: 14px; font-weight: 650; text-decoration: none; white-space: nowrap;
  transition: transform 140ms var(--ease-out), background-color 140ms var(--ease-out), border-color 140ms var(--ease-out);
}
.lp-pill:active { transform: scale(0.97); }
.lp-pill-ghost { border: 1.5px solid rgba(251,245,234,0.55); color: #FBF5EA; }
.lp-pill-ghost:hover { border-color: #FBF5EA; background: rgba(251,245,234,0.08); }
.lp-pill-solid { background: #FBF5EA; color: var(--choc); }
.lp-pill-solid:hover { background: #FFFFFF; }
.lp-pill-dark { background: var(--cocoa); color: #FBF5EA; }
.lp-pill-dark:hover { background: #4A2F1E; }
.lp-pill-line { border: 1.5px solid var(--cocoa); color: var(--cocoa); }
.lp-pill-line:hover { background: rgba(92,59,38,0.08); }
.lp-pill-lg { height: 52px; padding: 0 26px; font-size: 16px; }

/* ---------- hero ---------- */
.lp-hero { position: relative; background: var(--cream); }
.lp-hero-stage {
  position: relative; height: min(66svh, 640px); min-height: 440px;
  background:
    radial-gradient(60% 45% at 50% 38%, rgba(201,149,95,0.28), transparent 70%),
    linear-gradient(180deg, var(--choc) 0%, var(--choc-2) 32%, #7A5137 58%, var(--biscuit) 78%, var(--cream) 100%);
  display: grid; place-items: center; padding-top: 72px;
}
.lp-hero-object { width: min(560px, 86vw); height: min(54svh, 520px); min-height: 300px; }
.lp-hero-copy {
  position: relative; text-align: center; max-width: 980px; margin: 0 auto;
  padding: 8px clamp(20px, 4vw, 40px) clamp(64px, 10vh, 112px);
}
.lp-hero h1 {
  font-family: var(--font-display); font-weight: 800; color: var(--choc);
  font-size: clamp(44px, 8.4vw, 112px); line-height: 0.96; letter-spacing: -0.045em; margin: 0;
}
.lp-hero h1 .lp-word { display: inline-block; }
.lp-hero h1 .lp-accent { color: var(--cocoa); }
.lp-hero-lede {
  margin: 26px auto 0; max-width: 620px; color: var(--ink-2);
  font-size: clamp(17px, 1.6vw, 21px); line-height: 1.5;
}
.lp-hero-ctas { margin-top: 34px; display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; }

/* ---------- body sections ---------- */
.lp-section { padding: clamp(56px, 9vw, 112px) clamp(16px, 3vw, 32px) 0; }
.lp-label-row { position: relative; padding-top: 14px; }
.lp-label-row::before {
  content: ''; position: absolute; inset: 0 0 auto 0; height: 1px; background: var(--ink);
  transform-origin: left; transform: scaleX(var(--rule-scale, 1));
  transition: transform 900ms var(--ease-out);
}
.lp-label {
  font-family: var(--font-mono); font-size: 14px; font-weight: 500; letter-spacing: 0.06em;
  text-transform: uppercase; color: var(--ink); margin: 0;
}
.lp-prose {
  max-width: 680px; margin: clamp(36px, 5vw, 64px) auto 0; padding-left: clamp(0px, 8vw, 120px);
  font-size: clamp(18px, 1.5vw, 21px); line-height: 1.45; color: var(--ink);
}
.lp-prose p { margin: 0 0 22px; }
.lp-points { list-style: none; padding: 0; margin: 30px 0 0; display: grid; gap: 18px; }
.lp-points li { display: grid; grid-template-columns: 40px 1fr; align-items: baseline; }
.lp-points li span:first-child { font-family: var(--font-mono); font-size: 13px; color: var(--ink-2); }

.lp-steps { list-style: none; padding: 0; margin: clamp(36px, 5vw, 64px) 0 0; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 0; }
.lp-steps li { padding: 0 20px 0 0; }
.lp-steps li + li { border-left: 1px solid var(--rule); padding-left: 20px; }
.lp-step-num { font-family: var(--font-mono); font-size: 13px; color: #C13D20; font-weight: 600; }
.lp-step-title { font-family: var(--font-display); font-size: clamp(24px, 2.4vw, 34px); font-weight: 750; letter-spacing: -0.03em; margin: 10px 0 10px; color: var(--choc); }
.lp-step-body { font-size: 15px; line-height: 1.5; color: var(--ink-2); margin: 0; }

/* ---------- flavour cards ---------- */
.lp-cards { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: clamp(14px, 2vw, 24px); margin-top: clamp(36px, 5vw, 56px); }
.lp-card {
  position: relative; display: flex; flex-direction: column; align-items: center; text-align: center;
  min-height: clamp(500px, 44vw, 600px); border-radius: 4px; padding: clamp(28px, 3vw, 40px) 24px 32px; overflow: hidden;
}
.lp-card h3 { font-family: var(--font-display); font-size: clamp(34px, 3.6vw, 52px); font-weight: 800; letter-spacing: -0.045em; line-height: 1; margin: 0; }
.lp-card-sub { margin: 10px 0 0; font-size: 17px; font-weight: 550; }
.lp-card-object { flex: 1; width: 100%; min-height: 260px; }
.lp-card-body { margin: 0; max-width: 300px; font-size: 15px; line-height: 1.5; }
.lp-card-choc { background: linear-gradient(180deg, #3A2417 0%, #5C3B26 55%, #8A5A36 100%); color: #FBF5EA; }
.lp-card-choc .lp-card-sub, .lp-card-choc .lp-card-body { color: #EAD9C2; }
.lp-card-vanilla { background: linear-gradient(180deg, #FFFBF4 0%, #F4E6D1 55%, #E2C9A8 100%); color: var(--choc); box-shadow: inset 0 0 0 1px #EADFCD; }
.lp-card-vanilla .lp-card-sub, .lp-card-vanilla .lp-card-body { color: #4A2F1E; }
.lp-card-caramel { background: linear-gradient(180deg, #F4D48A 0%, #E1A75A 55%, #C9763F 100%); color: var(--choc); }
.lp-card-caramel .lp-card-sub, .lp-card-caramel .lp-card-body { color: #3A2417; }

/* ---------- who ---------- */
.lp-who { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); gap: clamp(32px, 5vw, 80px); margin-top: clamp(36px, 5vw, 64px); }
.lp-kitchens { list-style: none; margin: 0; padding: 0; }
.lp-kitchens li {
  font-family: var(--font-display); font-weight: 750; letter-spacing: -0.04em; color: var(--choc);
  font-size: clamp(32px, 4.6vw, 64px); line-height: 1.08; padding: 6px 0; border-bottom: 1px solid var(--rule);
}
.lp-roles { display: grid; gap: 22px; align-content: start; }
.lp-role h4 { font-family: var(--font-mono); font-size: 13px; letter-spacing: 0.06em; text-transform: uppercase; color: var(--cocoa); margin: 0 0 6px; font-weight: 600; }
.lp-role p { margin: 0; font-size: 16px; line-height: 1.5; color: var(--ink); }

/* ---------- closing ---------- */
.lp-close {
  margin-top: clamp(72px, 10vw, 128px); text-align: center; color: #FBF5EA;
  padding: clamp(160px, 18vw, 240px) 20px clamp(80px, 10vw, 120px);
  background: linear-gradient(180deg, var(--vanilla) 0%, var(--biscuit) 9%, #7A5137 18%, var(--choc-2) 28%, var(--choc) 46%);
}
.lp-close h2 { font-family: var(--font-display); font-weight: 800; letter-spacing: -0.045em; line-height: 0.98; font-size: clamp(40px, 7vw, 96px); margin: 0 auto; max-width: 900px; }
.lp-close p { margin: 22px auto 0; max-width: 520px; color: #EAD9C2; font-size: 18px; line-height: 1.5; }
.lp-close .lp-hero-ctas { margin-top: 32px; }
.lp-footer {
  background: var(--choc); color: #CDB79C; font-size: 14px;
  display: flex; flex-wrap: wrap; gap: 16px 28px; align-items: center; justify-content: space-between;
  padding: 26px clamp(16px, 3vw, 32px) 32px; border-top: 1px solid rgba(251,245,234,0.1);
}
.lp-footer nav { display: flex; gap: 22px; }
.lp-footer a { text-decoration: none; }
.lp-footer a:hover { color: #FBF5EA; text-decoration: underline; text-underline-offset: 4px; }

/* ---------- motion ---------- */
.lp [data-reveal] { opacity: 0; transform: translateY(28px); transition: opacity 800ms var(--ease-out), transform 900ms var(--ease-out); transition-delay: var(--d, 0ms); }
.lp [data-reveal].is-in { opacity: 1; transform: none; }
.lp .lp-label-row[data-reveal] { --rule-scale: 0; transform: none; }
.lp .lp-label-row[data-reveal].is-in { --rule-scale: 1; }
.lp-hero h1 .lp-word { opacity: 0; transform: translateY(0.4em) rotate(2deg); animation: lp-word 900ms var(--ease-out) forwards; animation-delay: calc(250ms + var(--i) * 80ms); }
.lp-hero-lede, .lp-hero-ctas { opacity: 0; animation: lp-fade 900ms var(--ease-out) forwards; }
.lp-hero-lede { animation-delay: 750ms; }
.lp-hero-ctas { animation-delay: 900ms; }
@keyframes lp-word { to { opacity: 1; transform: none; } }
@keyframes lp-fade { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }

@media (prefers-reduced-motion: reduce) {
  .lp [data-reveal], .lp-hero h1 .lp-word, .lp-hero-lede, .lp-hero-ctas { opacity: 1 !important; transform: none !important; animation: none !important; transition: none !important; }
  .lp .lp-label-row[data-reveal] { --rule-scale: 1; }
}

/* ---------- responsive ---------- */
@media (max-width: 1023px) {
  .lp-nav-links { display: none; }
  .lp-steps { grid-template-columns: repeat(2, minmax(0, 1fr)); row-gap: 32px; }
  .lp-steps li + li { border-left: 0; padding-left: 0; }
  .lp-steps li { padding-right: 16px; border-top: 1px solid var(--rule); padding-top: 16px; }
  .lp-cards { grid-template-columns: 1fr; }
  .lp-card { min-height: 480px; }
  .lp-who { grid-template-columns: 1fr; }
  .lp-prose { padding-left: 0; }
}
@media (max-width: 520px) {
  .lp-nav { height: 64px; }
  .lp-nav .lp-pill { height: 36px; padding: 0 14px; font-size: 13px; }
  .lp-nav .lp-pill-solid { display: none; }
  .lp-steps { grid-template-columns: 1fr; }
  .lp-hero-stage { height: 62svh; min-height: 400px; padding-top: 64px; }
  .lp-hero-ctas .lp-pill { width: 100%; justify-content: center; }
}
`;
