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
  font-size: clamp(17px, 1.6vw, 21px); line-height: 1.5; text-wrap: pretty;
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
.lp-role h3 { text-wrap: wrap; font-family: var(--font-mono); font-size: 13px; letter-spacing: 0.06em; text-transform: uppercase; color: var(--cocoa); margin: 0 0 6px; font-weight: 600; }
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

/* ---------- capability strip ---------- */
.lp-marquee { background: var(--choc); color: #FBF5EA; overflow: hidden; padding: clamp(18px, 2vw, 26px) 0; }
.lp-marquee-track {
  list-style: none; margin: 0; padding: 0; display: flex; width: max-content;
  animation: lp-marquee 52s linear infinite;
}
.lp-marquee:hover .lp-marquee-track { animation-play-state: paused; }
.lp-marquee li {
  display: flex; align-items: center; white-space: nowrap; padding-right: clamp(28px, 3vw, 44px);
  font-family: var(--font-display); font-weight: 700; letter-spacing: -0.03em; font-size: clamp(22px, 2.4vw, 34px);
}
.lp-marquee li::before {
  content: ''; flex: none; width: 10px; height: 10px; border-radius: 50%;
  background: var(--biscuit); margin-right: clamp(28px, 3vw, 44px);
}
@keyframes lp-marquee { to { transform: translateX(-50%); } }

/* ---------- a batch's life (sticky scroll) ---------- */
.lp-life { position: relative; height: 340vh; margin-top: clamp(56px, 9vw, 112px); }
.lp-life-sticky {
  position: sticky; top: 0; height: 100vh; height: 100svh;
  display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr); gap: clamp(32px, 5vw, 80px);
  align-items: center; padding: 96px clamp(16px, 3vw, 32px) 32px;
}
.lp-life-copy { align-self: stretch; display: flex; flex-direction: column; justify-content: center; }
.lp-life-stages { --stage-size: clamp(30px, 4.2vw, 60px); list-style: none; margin: clamp(28px, 4vw, 48px) 0 0; padding: 0; display: grid; gap: 4px; }
.lp-life-stages li { display: grid; grid-template-rows: auto 0fr; transition: grid-template-rows 520ms var(--ease-out); }
.lp-life-stages li.is-active { grid-template-rows: auto 1fr; }
.lp-life-stages button {
  display: flex; align-items: center; gap: 16px; background: none; border: 0; padding: 2px 0; margin: 0;
  cursor: pointer; text-align: left; color: #74644F;
  font-family: var(--font-display); font-weight: 750; letter-spacing: -0.04em; line-height: 1.05;
  font-size: var(--stage-size);
  transition: color 300ms var(--ease-out);
}
.lp-life-stages button:hover { color: var(--cocoa); }
.lp-life-stages li.is-active button { color: var(--choc); }
.lp-life-swatch {
  flex: none; width: 0.42em; height: 0.42em; border-radius: 5px; box-shadow: inset 0 0 0 1px rgba(34,22,15,0.18);
  transform: scale(0.7); transition: transform 400ms var(--ease-out);
}
.lp-life-stages li.is-active .lp-life-swatch { transform: scale(1); }
.lp-life-body {
  /* Indent to line up with the stage name (swatch is 0.42em of the name size, plus the 16px gap). */
  min-height: 0; overflow: hidden; margin: 0; padding-left: calc(var(--stage-size) * 0.42 + 16px);
  max-width: 480px; font-size: 17px; line-height: 1.5; color: var(--ink-2); text-wrap: pretty;
  opacity: 0; transition: opacity 400ms var(--ease-out);
}
.lp-life-stages li.is-active .lp-life-body { opacity: 1; padding-top: 6px; padding-bottom: 14px; }

.lp-life-visual {
  margin: 0; justify-self: center; width: min(100%, calc((100svh - 230px) * 1.2));
  background: linear-gradient(180deg, var(--choc-2), var(--choc)); border-radius: 4px;
  padding: clamp(18px, 2.4vw, 32px); color: #FBF5EA;
}
.lp-life-tray { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: clamp(8px, 1vw, 14px); }
.lp-life-cell {
  position: relative; aspect-ratio: 1 / 1.05; border-radius: 6px; overflow: hidden;
  background: rgba(251,245,234,0.06); box-shadow: inset 0 0 0 1px rgba(251,245,234,0.1);
  transition: transform 500ms var(--ease-out), box-shadow 400ms var(--ease-out);
}
.lp-life-fill {
  position: absolute; inset: 0; transform-origin: bottom;
  transition: transform 800ms var(--ease-out), background-color 500ms var(--ease-out);
}
.lp-life-days {
  position: absolute; top: 7px; right: 7px; padding: 1px 7px; border-radius: 999px;
  background: rgba(34,22,15,0.78); color: #FBF5EA;
  font-family: var(--font-mono); font-size: 11px; font-weight: 600; font-variant-numeric: tabular-nums;
}
.lp-life-cell.is-followed { box-shadow: 0 0 0 2px #FBF5EA, 0 12px 24px rgba(0,0,0,0.35); transform: scale(1.04); z-index: 1; }
.lp-life-cell.is-first { box-shadow: 0 0 0 2px #FBF5EA, 0 14px 28px rgba(0,0,0,0.4); }
.lp-life-fork {
  position: absolute; top: 7px; left: 7px; width: 24px; height: 24px; border-radius: 50%;
  display: grid; place-items: center; background: var(--choc);
  animation: lp-pop 520ms var(--ease-out);
}
.lp-life-caption {
  display: flex; align-items: baseline; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  margin-top: clamp(14px, 2vw, 22px); font-size: 14px; color: #EAD9C2;
}
.lp-life-count { font-size: 15px; }
.lp-life-count b {
  display: inline-block; font-family: var(--font-display); font-weight: 800; letter-spacing: -0.03em;
  font-size: clamp(32px, 3vw, 44px); color: #FBF5EA; font-variant-numeric: tabular-nums;
  animation: lp-tick 520ms var(--ease-out);
}
@keyframes lp-tick { from { opacity: 0; transform: translateY(45%); } to { opacity: 1; transform: none; } }
@keyframes lp-pop { from { opacity: 0; transform: scale(0.4); } to { opacity: 1; transform: none; } }

/* ---------- FAQ ---------- */
.lp { interpolate-size: allow-keywords; }
.lp-faq { margin: clamp(28px, 4vw, 48px) 0 0 auto; max-width: 980px; border-top: 1px solid var(--rule); }
.lp-faq-item { border-bottom: 1px solid var(--rule); }
.lp-faq-item summary {
  list-style: none; cursor: pointer; display: flex; align-items: center; justify-content: space-between; gap: 24px;
  padding: clamp(18px, 2vw, 26px) 0;
  font-family: var(--font-display); font-weight: 700; letter-spacing: -0.03em; line-height: 1.15;
  font-size: clamp(20px, 2.2vw, 30px); color: var(--choc);
  transition: color 160ms var(--ease-out);
}
.lp-faq-item summary::-webkit-details-marker { display: none; }
.lp-faq-item summary:hover { color: var(--cocoa); }
.lp-faq-icon { flex: none; width: 26px; height: 26px; transition: transform 360ms var(--ease-out); }
.lp-faq-item[open] .lp-faq-icon { transform: rotate(45deg); }
.lp-faq-item::details-content {
  block-size: 0; overflow: hidden;
  transition: block-size 420ms var(--ease-out), content-visibility 420ms allow-discrete;
}
.lp-faq-item[open]::details-content { block-size: auto; }
.lp-faq-item p { margin: 0; padding: 0 48px 26px 0; max-width: 68ch; font-size: 17px; line-height: 1.55; color: var(--ink-2); }

/* ---------- motion ---------- */
.lp [data-reveal] { opacity: 0; transform: translateY(28px); transition: opacity 800ms var(--ease-out), transform 900ms var(--ease-out); transition-delay: var(--d, 0ms); }
.lp [data-reveal].is-in { opacity: 1; transform: none; }
.lp .lp-label-row[data-reveal] { --rule-scale: 0; transform: none; }
.lp .lp-label-row[data-reveal].is-in { --rule-scale: 1; }
/* Starts at 0.01, not 0: looks the same, but browsers skip fully transparent text
   when timing LCP, so the headline only counted once the last word had faded in. */
.lp-hero h1 .lp-word { opacity: 0.01; transform: translateY(0.4em) rotate(2deg); animation: lp-word 900ms var(--ease-out) forwards; animation-delay: calc(250ms + var(--i) * 80ms); }
.lp-hero-lede, .lp-hero-ctas { opacity: 0; animation: lp-fade 900ms var(--ease-out) forwards; }
.lp-hero-lede { animation-delay: 750ms; }
.lp-hero-ctas { animation-delay: 900ms; }
@keyframes lp-word { from { opacity: 0.01; } to { opacity: 1; transform: none; } }
@keyframes lp-fade { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }

@media (prefers-reduced-motion: reduce) {
  .lp [data-reveal], .lp-hero h1 .lp-word, .lp-hero-lede, .lp-hero-ctas { opacity: 1 !important; transform: none !important; animation: none !important; transition: none !important; }
  .lp .lp-label-row[data-reveal] { --rule-scale: 1; }
  .lp-marquee-track { animation: none; width: auto; flex-wrap: wrap; justify-content: center; row-gap: 10px; padding: 0 16px; }
  .lp-marquee li[aria-hidden] { display: none; }
  .lp-life *, .lp-faq-item::details-content { transition: none !important; animation: none !important; }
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
  .lp-life { height: 320vh; }
  .lp-life-sticky { grid-template-columns: 1fr; gap: 20px; align-content: center; padding-top: 84px; padding-bottom: 20px; }
  .lp-life-copy { align-self: auto; }
  .lp-life-stages { margin-top: 18px; gap: 0; }
  .lp-life-stages { --stage-size: clamp(24px, 5vw, 36px); }
  .lp-life-body { font-size: 15px; }
  .lp-life-visual { width: min(100%, 460px, calc((100svh - 400px) * 1.25)); }
}
@media (max-width: 520px) {
  .lp-nav { height: 64px; }
  .lp-nav .lp-pill { height: 36px; padding: 0 14px; font-size: 13px; }
  .lp-nav .lp-pill-solid { display: none; }
  .lp-steps { grid-template-columns: 1fr; }
  .lp-hero-stage { height: 62svh; min-height: 400px; padding-top: 64px; }
  .lp-hero-ctas .lp-pill { width: 100%; justify-content: center; }
  .lp-life-sticky { padding-top: 76px; }
  .lp-life-visual { padding: 14px; }
  .lp-life-tray { gap: 6px; }
  .lp-life-caption { font-size: 12px; margin-top: 10px; }
  .lp-life-count b { font-size: 28px; }
  .lp-faq-item p { padding-right: 0; }
}
`;
