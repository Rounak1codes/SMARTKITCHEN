import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { ForkcastLogo } from '../components/ui/Logo';
import { LANDING_CSS } from './landingStyles';

// three.js is only needed here and on the auth pages, so it loads in its own chunk.
const Forkcast3D = lazy(() => import('../components/brand/Forkcast3D'));

const HEADLINE = ['Oldest', 'batch', 'out', 'first.'];

const STEPS = [
  { title: 'Receive', body: 'Log each delivery as a batch: supplier, cost, received date and expiry date.' },
  { title: 'Store', body: 'Put it on a storage bay, so anyone can find it during service.' },
  { title: 'Issue', body: 'Pick lists always point at the batch that expires first, and where it sits.' },
  { title: 'Forecast', body: '7- and 14-day demand for every ingredient, from the models that fit it best.' },
  { title: 'Order', body: 'Suggested quantities, grouped by supplier into purchase orders.' },
];

const KITCHENS = ['Hostel messes', 'School & college canteens', 'Corporate cafeterias', 'Hospital kitchens'];

const ROLES = [
  { name: 'Store staff', body: 'Issue, receive and log waste from a shared tablet, with big touch targets.' },
  { name: 'Kitchen managers', body: 'Plan weekly menus, check forecasts and turn suggestions into orders.' },
  { name: 'Administrators', body: 'Set up the kitchen, invite the team with single-use codes and review the audit log.' },
];

/** Adds .is-in to [data-reveal] elements as they scroll into view. */
function useReveal(root: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const targets = el.querySelectorAll<HTMLElement>('[data-reveal]');
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      targets.forEach((t) => t.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      }),
      { threshold: 0.15, rootMargin: '0px 0px -8% 0px' },
    );
    targets.forEach((t) => io.observe(t));
    return () => io.disconnect();
  }, [root]);
}

const ObjectSlot: React.FC<{ variant: 'fork' | 'stack' | 'bars'; className: string; scrollTurn?: boolean }> = (props) => (
  <Suspense fallback={<div className={props.className} aria-hidden="true" />}>
    <Forkcast3D {...props} />
  </Suspense>
);

export const LandingPage: React.FC = () => {
  const rootRef = useRef<HTMLDivElement>(null);
  const [solidNav, setSolidNav] = useState(false);
  useReveal(rootRef);

  useEffect(() => {
    document.title = 'Forkcast · Stock, expiry and demand forecasting for institutional kitchens';
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setSolidNav(window.scrollY > window.innerHeight * 0.35));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <div className="lp" ref={rootRef}>
      <style>{LANDING_CSS}</style>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-white focus:px-3 focus:py-2 focus:rounded-lg">
        Skip to content
      </a>

      <header className={`lp-nav ${solidNav ? 'is-solid' : ''}`}>
        <Link to="/" aria-label="Forkcast home" className="no-underline">
          <ForkcastLogo markSize={34} variant="dark" wordmarkClassName="text-[22px]" />
        </Link>
        <nav className="lp-nav-links" aria-label="Page sections">
          <a href="#why">Why Forkcast</a>
          <a href="#how">How it works</a>
          <a href="#features">What it does</a>
          <a href="#who">Who it's for</a>
        </nav>
        <div className="lp-nav-actions">
          <Link to="/login" className="lp-pill lp-pill-ghost">Sign in</Link>
          <Link to="/signup" className="lp-pill lp-pill-solid">Create account</Link>
        </div>
      </header>

      <main id="main">
        <section className="lp-hero" aria-labelledby="lp-title">
          <div className="lp-hero-stage">
            <ObjectSlot variant="fork" className="lp-hero-object" scrollTurn />
          </div>
          <div className="lp-hero-copy">
            <h1 id="lp-title" aria-label="Oldest batch out first.">
              {HEADLINE.map((w, i) => (
                <React.Fragment key={w}>
                  <span className={`lp-word ${i >= 2 ? 'lp-accent' : ''}`} style={{ ['--i' as string]: i }} aria-hidden="true">{w}</span>
                  {i < HEADLINE.length - 1 && ' '}
                </React.Fragment>
              ))}
            </h1>
            <p className="lp-hero-lede">
              Stock, expiry and demand forecasting for institutional kitchens. Forkcast tracks every delivery as a batch,
              tells your team which one to use first, and forecasts what you'll need before you run out.
            </p>
            <div className="lp-hero-ctas">
              <Link to="/signup" className="lp-pill lp-pill-dark lp-pill-lg">
                Start your kitchen <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link to="/login" className="lp-pill lp-pill-line lp-pill-lg">Sign in</Link>
            </div>
          </div>
        </section>

        <section id="why" className="lp-section" aria-labelledby="lp-why">
          <div className="lp-label-row" data-reveal><h2 id="lp-why" className="lp-label">Why kitchens switch:</h2></div>
          <div className="lp-prose" data-reveal>
            <p>
              Kitchens that run on paper registers and spreadsheets run out of staples, over-buy perishables, and throw
              away older stock that got pushed behind newer deliveries.
            </p>
            <p>Forkcast replaces the register with three habits:</p>
            <ol className="lp-points">
              <li><span>[1]</span><span>Every delivery is a batch with its own expiry date and storage bay.</span></li>
              <li><span>[2]</span><span>Staff always issue the batch that expires first: first-expired, first-out.</span></li>
              <li><span>[3]</span><span>Orders follow a forecast of what each ingredient will actually be needed, not a guess.</span></li>
            </ol>
          </div>
        </section>

        <section id="how" className="lp-section" aria-labelledby="lp-how">
          <div className="lp-label-row" data-reveal><h2 id="lp-how" className="lp-label">How it works:</h2></div>
          <ol className="lp-steps">
            {STEPS.map((s, i) => (
              <li key={s.title} data-reveal style={{ ['--d' as string]: `${i * 90}ms` }}>
                <span className="lp-step-num">0{i + 1}</span>
                <h3 className="lp-step-title">{s.title}</h3>
                <p className="lp-step-body">{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="features" className="lp-section" aria-labelledby="lp-features">
          <div className="lp-label-row" data-reveal><h2 id="lp-features" className="lp-label">What it does:</h2></div>
          <div className="lp-cards">
            <article className="lp-card lp-card-choc" data-reveal style={{ ['--d' as string]: '0ms' }}>
              <h3>Receive</h3>
              <p className="lp-card-sub">Every batch on record</p>
              <ObjectSlot variant="stack" className="lp-card-object" />
              <p className="lp-card-body">Deliveries logged with expiry dates, costs and bays. Alerts fire before anything expires.</p>
            </article>
            <article className="lp-card lp-card-vanilla" data-reveal style={{ ['--d' as string]: '120ms' }}>
              <h3>Issue</h3>
              <p className="lp-card-sub">Oldest batch out first</p>
              <ObjectSlot variant="fork" className="lp-card-object" />
              <p className="lp-card-body">FEFO pick lists mapped to storage bays, so nothing gets pushed to the back and forgotten.</p>
            </article>
            <article className="lp-card lp-card-caramel" data-reveal style={{ ['--d' as string]: '240ms' }}>
              <h3>Forecast</h3>
              <p className="lp-card-sub">Order what you'll use</p>
              <ObjectSlot variant="bars" className="lp-card-object" />
              <p className="lp-card-body">Per-ingredient demand forecasts feed reorder quantities, grouped by supplier.</p>
            </article>
          </div>
        </section>

        <section id="who" className="lp-section" aria-labelledby="lp-who">
          <div className="lp-label-row" data-reveal><h2 id="lp-who" className="lp-label">Who it's for:</h2></div>
          <div className="lp-who">
            <ul className="lp-kitchens">
              {KITCHENS.map((k, i) => (
                <li key={k} data-reveal style={{ ['--d' as string]: `${i * 80}ms` }}>{k}</li>
              ))}
            </ul>
            <div className="lp-roles">
              {ROLES.map((r, i) => (
                <div key={r.name} className="lp-role" data-reveal style={{ ['--d' as string]: `${200 + i * 90}ms` }}>
                  <h4>{r.name}</h4>
                  <p>{r.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="lp-close" aria-labelledby="lp-close">
          <h2 id="lp-close" data-reveal>Start with your next delivery.</h2>
          <p data-reveal style={{ ['--d' as string]: '120ms' }}>
            Create your kitchen, then invite your team with a single-use code.
          </p>
          <div className="lp-hero-ctas" data-reveal style={{ ['--d' as string]: '220ms' }}>
            <Link to="/signup" className="lp-pill lp-pill-solid lp-pill-lg">
              Create account <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link to="/login" className="lp-pill lp-pill-ghost lp-pill-lg">Sign in</Link>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <ForkcastLogo markSize={26} variant="dark" wordmarkClassName="text-[17px]" />
        <nav aria-label="Footer">
          <Link to="/login">Sign in</Link>
          <Link to="/signup">Create account</Link>
          <a href="#main">Back to top</a>
        </nav>
        <span>© {new Date().getFullYear()} Forkcast</span>
      </footer>
    </div>
  );
};
