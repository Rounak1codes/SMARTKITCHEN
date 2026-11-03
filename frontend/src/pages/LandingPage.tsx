import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Sparkles, ArrowRight, ShieldCheck, TrendingDown, Clock, 
  BarChart3, RefreshCw, AlertCircle, CheckCircle2, ChevronRight,
  Database, Cpu, Layers, GitBranch, BookOpen, ExternalLink, Award,
  Zap, Check, Users, Shield, ArrowDownRight, Compass
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const LandingPage: React.FC = () => {
  const { switchDemoRole } = useAuth();

  // Interactive FEFO Mini-Demo State
  const [demoReqQty, setDemoReqQty] = useState<number>(35);

  const initialBatches = [
    { id: 'Batch A (Near Expiry)', expiryDays: 3, total: 20, color: 'border-orange-400 bg-orange-50/70 text-orange-900' },
    { id: 'Batch B (Mid Shelf)', expiryDays: 14, total: 30, color: 'border-teal-400 bg-teal-50/70 text-teal-900' },
    { id: 'Batch C (Fresh Delivery)', expiryDays: 45, total: 50, color: 'border-slate-300 bg-slate-50 text-slate-800' },
  ];

  // Compute allocation
  let rem = demoReqQty;
  const demoAllocations = initialBatches.map(b => {
    const take = Math.min(b.total, rem);
    rem = Math.max(0, rem - take);
    return {
      ...b,
      taken: take,
      remaining: b.total - take
    };
  });

  return (
    <div className="min-h-screen bg-[#F4F6FB] text-slate-900 selection:bg-[#EC5B24] selection:text-white font-sans">
      {/* Ixigo Super-App Navigation Bar */}
      <nav className="sticky top-0 z-40 bg-white/90 backdrop-blur-xl border-b border-slate-200/80 px-6 py-3.5 shadow-subtle">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#EC5B24] via-[#F44B1B] to-[#FF7539] flex items-center justify-center text-white shadow-ixigo">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-extrabold text-lg tracking-tight text-slate-900 flex items-center gap-2 font-display">
                Kitchen<span className="text-[#EC5B24]">IQ</span>
                <span className="text-[10px] font-bold bg-orange-500/10 text-[#EC5B24] border border-orange-500/20 px-2 py-0.5 rounded-full uppercase tracking-wider">
                  Academic Research
                </span>
              </div>
              <div className="text-[11px] font-semibold text-slate-400">BMSIT&M | Dept. of CSBS | 2026-27</div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Link
              to="/app/dashboard"
              className="px-5 py-2.5 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-[#EC5B24] via-[#F44B1B] to-[#FF7539] hover:from-[#DB4B15] hover:to-[#EC5B24] active:scale-95 shadow-ixigo hover:shadow-ixigo-lg transition-all flex items-center gap-2"
            >
              <span>Launch App</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-20 pb-16 px-6 max-w-7xl mx-auto text-center relative overflow-hidden">
        {/* Ambient Ixigo Coral & Navy Glow */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-[#EC5B24]/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-orange-500/10 text-[#EC5B24] text-xs font-bold mb-6 border border-orange-500/20 backdrop-blur-md">
          <Zap className="w-3.5 h-3.5 text-[#EC5B24]" />
          <span>EVS Academic Project — Smart Institutional Kitchen & Resource Conservation</span>
        </div>

        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight text-slate-900 max-w-4xl mx-auto leading-[1.12] font-display">
          Smart Kitchen Inventory & <br />
          <span className="bg-gradient-to-r from-[#EC5B24] via-[#FF7539] to-[#FFB300] bg-clip-text text-transparent">
            Predictive FEFO Engine
          </span>
        </h1>

        <p className="mt-6 text-base sm:text-xl text-slate-600 max-w-2xl mx-auto font-medium leading-relaxed">
          Engineered for institutional dining facilities. Eradicate perishable food spoilage using <strong className="text-slate-900">First-Expired, First-Out (FEFO)</strong> algorithmic dispatch and ML lead-time purchase suggestions.
        </p>

        {/* Dual CTAs & Role Launchers */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <Link
            to="/app/dashboard"
            className="px-8 py-3.5 rounded-2xl font-bold text-base text-white bg-gradient-to-r from-[#EC5B24] via-[#F44B1B] to-[#FF7539] hover:from-[#DB4B15] hover:to-[#EC5B24] active:scale-95 shadow-ixigo-lg transition-all flex items-center gap-2.5"
          >
            <span>Launch Live App</span>
            <ArrowRight className="w-5 h-5 text-white" />
          </Link>
          
          <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-white border border-slate-200 shadow-sm">
            <span className="text-xs text-slate-400 font-bold px-2 uppercase tracking-wider">Demo Role:</span>
            <button
              onClick={() => {
                switchDemoRole('manager');
                window.location.href = '/app/dashboard';
              }}
              className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#00BFA5] text-white shadow-sm hover:opacity-95 transition-all"
            >
              Manager
            </button>
            <button
              onClick={() => {
                switchDemoRole('admin');
                window.location.href = '/app/dashboard';
              }}
              className="px-3.5 py-1.5 rounded-xl text-xs font-bold hover:bg-slate-100 text-slate-700 transition-all"
            >
              Admin
            </button>
            <button
              onClick={() => {
                switchDemoRole('staff');
                window.location.href = '/app/dashboard';
              }}
              className="px-3.5 py-1.5 rounded-xl text-xs font-bold hover:bg-slate-100 text-slate-700 transition-all"
            >
              Staff
            </button>
          </div>
        </div>

        {/* Institutional Academic Badge */}
        <div className="mt-14 pt-8 border-t border-slate-200/80 max-w-3xl mx-auto flex flex-wrap items-center justify-center gap-6 text-xs text-slate-500 font-semibold">
          <div><strong className="text-slate-800">Institution:</strong> BMS Institute of Technology & Management</div>
          <div><strong className="text-slate-800">Department:</strong> Computer Science and Business Systems</div>
          <div><strong className="text-slate-800">Guide:</strong> Prof. Pradeep Kumar GM</div>
        </div>
      </section>

      {/* Problem Section: 4 Core Pain Points */}
      <section className="py-20 px-6 max-w-7xl mx-auto border-t border-slate-200/80">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="text-xs font-black uppercase tracking-widest text-[#EC5B24]">Operational Pain Points</span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mt-2 font-display">
            Why Manual Kitchen Registers & Spreadsheets Fail
          </h2>
          <p className="mt-3 text-slate-600 text-sm sm:text-base font-medium">
            In institutional dining serving 450+ diners per meal, paper-based stock accounting causes silent inventory leakages and staggering food spoilage.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              title: "Stock Shortages",
              desc: "Unexpected dry store stock-outs halt meal preparation, requiring emergency high-cost spot purchases from local vendors.",
              icon: AlertCircle,
              color: "text-rose-600 bg-rose-50 border-rose-200"
            },
            {
              title: "Excess Purchases",
              desc: "Kitchen managers over-order perishable produce and dairy without scientific demand forecasting, leading to over-saturation.",
              icon: TrendingDown,
              color: "text-amber-600 bg-amber-50 border-amber-200"
            },
            {
              title: "Expired Food Waste",
              desc: "Older batches get pushed to the back of cold rooms while newer supplies are consumed first (LIFO failure), causing spoilage.",
              icon: Clock,
              color: "text-orange-600 bg-orange-50 border-orange-200"
            },
            {
              title: "Slow Stock Checks",
              desc: "Staff spend 18+ hours per week manually auditing dusty register entries, prone to human transposition errors and missed audits.",
              icon: RefreshCw,
              color: "text-blue-600 bg-blue-50 border-blue-200"
            }
          ].map((item, i) => {
            const Icon = item.icon;
            return (
              <div key={i} className={`p-6 rounded-3xl border ${item.color} transition-all duration-300 hover:-translate-y-1 hover:shadow-ixigo bg-white`}>
                <div className="w-11 h-11 rounded-2xl flex items-center justify-center bg-white shadow-sm mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-extrabold text-base text-slate-900 font-display">{item.title}</h3>
                <p className="mt-2 text-xs text-slate-600 leading-relaxed font-medium">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Animated Stock Loss Flow */}
      <section className="py-20 px-6 max-w-7xl mx-auto bg-white rounded-3xl border border-slate-200/80 my-10 shadow-subtle">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="text-xs font-black uppercase tracking-widest text-[#EC5B24]">Dining Supply Pipeline</span>
          <h2 className="text-3xl font-extrabold text-slate-900 mt-1 font-display">
            Where Food Loss Occurs in Institutional Dining
          </h2>
          <p className="mt-2 text-slate-600 text-sm">
            KitchenIQ implements strict algorithmic control gates at each transfer point.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 relative">
          {[
            { step: '01', title: 'Procurement', desc: 'Over-ordering due to lack of diner-based ML forecasting', solution: 'Safety-stock & lead-time PO engine' },
            { step: '02', title: 'Cold Storage', desc: 'Batches expire unnoticed in back racks and chiller shelves', solution: 'Automated 3/7/14-day expiry board' },
            { step: '03', title: 'Preparation', desc: 'Kitchen workers issue freshest stock first, leaving older batches', solution: 'Strict FEFO multi-batch issuing' },
            { step: '04', title: 'Wastage Dump', desc: 'Food waste is dumped unrecorded without root-cause analytics', solution: 'Reason audit & SDG loss tracking' },
          ].map((s, idx) => (
            <div key={idx} className="glass-card p-6 rounded-2xl relative border border-slate-200">
              <div className="text-3xl font-black text-[#EC5B24]/25">{s.step}</div>
              <h3 className="font-extrabold text-lg text-slate-900 mt-1 font-display">{s.title}</h3>
              <div className="mt-3 text-xs text-rose-600 font-semibold">
                Leakage: {s.desc}
              </div>
              <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-teal-600 font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>{s.solution}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive FEFO Mini-Demo with Ixigo Travel Card Styling */}
      <section className="py-20 px-6 max-w-7xl mx-auto">
        <div className="glass-card p-8 sm:p-12 rounded-3xl border border-orange-500/20 bg-gradient-to-b from-white to-orange-50/20 shadow-ixigo">
          <div className="max-w-2xl">
            <span className="text-xs font-black uppercase tracking-widest text-[#EC5B24]">Interactive Simulator</span>
            <h2 className="text-3xl font-extrabold text-slate-900 mt-1 font-display">
              Experience the FEFO (First-Expired, First-Out) Engine
            </h2>
            <p className="mt-2 text-slate-600 text-sm font-medium">
              Drag the slider to request ingredients for lunch meal preparation. Notice how KitchenIQ draws exclusively from the batch expiring soonest first.
            </p>
          </div>

          <div className="mt-8 space-y-6">
            <div className="flex flex-wrap items-center gap-4 bg-white p-4 rounded-2xl border border-slate-200 w-fit">
              <span className="text-sm font-bold text-slate-800">Required Quantity:</span>
              <input 
                type="range" 
                min="5" 
                max="80" 
                step="5"
                value={demoReqQty} 
                onChange={(e) => setDemoReqQty(Number(e.target.value))}
                className="w-56 accent-[#EC5B24] cursor-pointer"
              />
              <span className="text-xl font-black text-[#EC5B24] font-mono tabular-nums">
                {demoReqQty} kg
              </span>
            </div>

            {/* Visual Batch Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {demoAllocations.map((b) => (
                <div key={b.id} className={`p-5 rounded-2xl border-2 ${b.color} relative transition-all`}>
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-sm">{b.id}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white shadow-xs uppercase">
                      {b.expiryDays}d to Expiry
                    </span>
                  </div>
                  <div className="mt-4 space-y-2">
                    <div className="flex justify-between text-xs font-semibold">
                      <span>Total Available:</span>
                      <strong className="font-mono">{b.total} kg</strong>
                    </div>
                    <div className="flex justify-between text-xs font-bold text-[#EC5B24]">
                      <span>FEFO Picked:</span>
                      <strong className="font-mono">{b.taken} kg</strong>
                    </div>
                    <div className="w-full h-3.5 rounded-full bg-slate-200 overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-[#EC5B24] to-[#FF7539] transition-all duration-300"
                        style={{ width: `${(b.taken / b.total) * 100}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-500 font-medium">
                      <span>Remaining Balance:</span>
                      <span className="font-mono font-bold">{b.remaining} kg</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="p-4 rounded-2xl bg-white border border-slate-200 text-xs text-slate-700 flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#00BFA5] flex-shrink-0" />
              <span className="leading-relaxed">
                <strong className="text-slate-900">FEFO Algorithm Verified:</strong> The engine depleted {demoAllocations[0].taken} kg from Batch A first, protecting older stock before dipping into newer batches.
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Sustainable Development Goals (SDG 12, 2, 9) */}
      <section className="py-20 px-6 max-w-7xl mx-auto border-t border-slate-200/80">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <span className="text-xs font-black uppercase tracking-widest text-[#00BFA5]">UN Sustainability Goals</span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mt-1 font-display">
            Directly Aligned with United Nations SDGs
          </h2>
          <p className="mt-2 text-slate-600 text-sm font-medium">
            Environmental Studies project tackling food loss and institutional efficiency.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-8 rounded-3xl bg-amber-500/10 border border-amber-500/30">
            <div className="w-12 h-12 rounded-2xl bg-[#FFB300] text-slate-900 font-black flex items-center justify-center text-lg mb-4 shadow-sm">
              12
            </div>
            <h3 className="font-extrabold text-lg text-slate-900 font-display">SDG 12: Responsible Consumption</h3>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed font-medium">
              Target 12.3: Halving institutional food waste by enforcing priority stock pull lists and recipe-to-attendance balancing.
            </p>
          </div>

          <div className="p-8 rounded-3xl bg-rose-500/10 border border-rose-500/30">
            <div className="w-12 h-12 rounded-2xl bg-rose-600 text-white font-black flex items-center justify-center text-lg mb-4 shadow-sm">
              2
            </div>
            <h3 className="font-extrabold text-lg text-slate-900 font-display">SDG 2: Zero Hunger</h3>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed font-medium">
              Target 2.1: Preventing edible surplus spoilage with 72-hour redistribution flags and safe menu reallocation.
            </p>
          </div>

          <div className="p-8 rounded-3xl bg-teal-500/10 border border-teal-500/30">
            <div className="w-12 h-12 rounded-2xl bg-[#00BFA5] text-white font-black flex items-center justify-center text-lg mb-4 shadow-sm">
              9
            </div>
            <h3 className="font-extrabold text-lg text-slate-900 font-display">SDG 9: Industry & Innovation</h3>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed font-medium">
              Target 9.4: Upgrading physical register auditing to intelligent ML predictive reordering and automated ledger workflows.
            </p>
          </div>
        </div>
      </section>

      {/* Expected Outcomes: 3 Targets with Explicit Academic Disclaimer */}
      <section className="py-20 px-6 max-w-7xl mx-auto">
        <div className="glass-card p-8 sm:p-12 rounded-3xl border border-slate-200 shadow-ixigo">
          <div className="text-center max-w-3xl mx-auto mb-10">
            <span className="text-xs font-black uppercase tracking-widest text-[#EC5B24]">Research Benchmarks</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mt-1 font-display">
              Project Evaluation Targets
            </h2>
            <div className="mt-4 p-4 rounded-2xl bg-orange-50 border border-orange-200 text-xs text-orange-900 font-semibold leading-relaxed">
              <strong>Academic Disclaimer:</strong> These are research evaluation targets, not achieved results. They are checked by comparing the manual process with the system on recorded or simulated data.
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-2xl bg-white border border-slate-200 text-center">
              <div className="text-5xl font-black text-[#EC5B24] font-mono tracking-tight">30%</div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mt-2">Target A</div>
              <h4 className="font-extrabold text-base text-slate-800 mt-2 font-display">Fewer Stock-outs & Overstock</h4>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                Simulated target benchmark comparing legacy spreadsheet logs against predictive lead-time safety stock buffers.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-white border border-slate-200 text-center">
              <div className="text-5xl font-black text-[#00BFA5] font-mono tracking-tight">95%</div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mt-2">Target B</div>
              <h4 className="font-extrabold text-base text-slate-800 mt-2 font-display">Reorder Alert Accuracy</h4>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                Evaluated by testing whether automated purchase triggers coincide with projected shortfall events over lead time.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-white border border-slate-200 text-center">
              <div className="text-5xl font-black text-[#0E1B48] font-mono tracking-tight">50%</div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mt-2">Target C</div>
              <h4 className="font-extrabold text-base text-slate-800 mt-2 font-display">Less Stock-Checking Time</h4>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                Measured reduction in human labor hours spent performing physical register counting vs instant digital batch audits.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Tech Stack Grid */}
      <section className="py-20 px-6 max-w-7xl mx-auto border-t border-slate-200/80">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <span className="text-xs font-black uppercase tracking-widest text-slate-400">System Architecture</span>
          <h2 className="text-3xl font-extrabold text-slate-900 mt-1 font-display">
            Engineered with Modern Technologies
          </h2>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { name: 'FastAPI (Python 3.11+)', cat: 'Backend REST API', icon: Cpu },
            { name: 'SQLAlchemy 2.0 & SQLite', cat: 'ORM & Postgres-Ready Schema', icon: Database },
            { name: 'Scikit-learn & Pandas', cat: 'ML Demand Forecasting', icon: TrendingDown },
            { name: 'React + TypeScript + Vite', cat: 'Frontend Application', icon: Layers },
            { name: 'Tailwind CSS & Ixigo Glass', cat: 'Luxury Design System', icon: Sparkles },
            { name: 'Recharts & Framer Motion', cat: 'Interactive Telemetry', icon: BarChart3 },
            { name: 'Role-Based Access Control', cat: 'Admin, Manager, Staff', icon: ShieldCheck },
            { name: 'APScheduler Background Engine', cat: 'Automated Expiry Scans', icon: Clock },
          ].map((t, idx) => {
            const Icon = t.icon;
            return (
              <div key={idx} className="p-5 rounded-2xl bg-white border border-slate-200 hover:border-orange-500/40 transition-colors">
                <Icon className="w-5 h-5 text-[#EC5B24] mb-2" />
                <div className="font-bold text-sm text-slate-800">{t.name}</div>
                <div className="text-[11px] text-slate-400 mt-0.5">{t.cat}</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Team & Guide Section */}
      <section className="py-20 px-6 max-w-7xl mx-auto bg-white rounded-3xl border border-slate-200/80 my-10 shadow-subtle">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-black uppercase tracking-widest text-[#EC5B24]">Academic Project Team</span>
          <h2 className="text-3xl font-extrabold text-slate-900 mt-1 font-display">
            BMS Institute of Technology & Management
          </h2>
          <p className="mt-2 text-slate-600 text-sm">
            Dept. of Computer Science and Business Systems (CSBS) | Environmental Studies Project (2026-27)
          </p>
        </div>

        {/* Project Guide Card */}
        <div className="max-w-md mx-auto mb-10 p-6 rounded-2xl bg-[#F4F6FB] border-2 border-orange-500/30 shadow-sm text-center">
          <div className="text-xs font-bold uppercase tracking-wider text-[#EC5B24]">Project Guide & Supervisor</div>
          <h3 className="font-extrabold text-lg text-slate-900 mt-1 font-display">Prof. Pradeep Kumar GM</h3>
          <div className="text-xs text-slate-500 mt-0.5">Assistant Professor, Dept. of CSBS, BMSIT&M</div>
        </div>

        {/* Student Team Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { name: 'Priyanshu Shekhar', usn: '1BY24CB042', role: 'Full-Stack & ML Forecasting' },
            { name: 'Rohit Kumar Yadav', usn: '1BY24CB048', role: 'FEFO Engine & Database Schema' },
            { name: 'Rounak Samanta', usn: '1BY24CB049', role: 'Reorder Engine & API Design' },
            { name: 'Mohd Umair Faiyaz', usn: '1BY24CB027', role: 'Wastage Analytics & SDG Impact' },
          ].map((mem, i) => (
            <div key={i} className="p-5 rounded-2xl bg-[#F4F6FB] border border-slate-200 text-center hover:border-orange-500/30 transition-colors">
              <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#EC5B24] to-[#FF7539] text-white font-bold flex items-center justify-center mx-auto mb-2 text-sm shadow-sm">
                {mem.name.charAt(0)}
              </div>
              <div className="font-bold text-sm text-slate-900">{mem.name}</div>
              <div className="text-xs font-mono text-[#EC5B24] font-semibold">{mem.usn}</div>
              <div className="text-[11px] text-slate-400 mt-1">{mem.role}</div>
            </div>
          ))}
        </div>
      </section>

      {/* IEEE References Section */}
      <section className="py-20 px-6 max-w-7xl mx-auto border-t border-slate-200/80">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-2 mb-6">
            <BookOpen className="w-5 h-5 text-[#EC5B24]" />
            <h2 className="text-2xl font-bold text-slate-900 font-display">Academic References (IEEE Style)</h2>
          </div>

          <div className="space-y-4 text-xs text-slate-600 font-serif leading-relaxed">
            <p>[1] S. Nahmias, "Perishable inventory theory: A review," <em>Operations Research</em>, vol. 30, no. 4, pp. 680–708, 1982.</p>
            <p>[2] F. Karaesmen, A. Scheller-Wolf, and B. Deniz, "Managing perishable and aging inventories: Review and future research directions," in <em>Planning Production and Inventories in the Extended Enterprise</em>. New York, NY, USA: Springer, 2011, pp. 393–436.</p>
            <p>[3] R. J. Hyndman and G. Athanasopoulos, <em>Forecasting: Principles and Practice</em>, 3rd ed. Melbourne, Australia: OTexts, 2021.</p>
            <p>[4] L. Breiman, "Random forests," <em>Machine Learning</em>, vol. 45, no. 1, pp. 5–32, 2001.</p>
            <p>[5] United Nations Environment Programme, <em>Food Waste Index Report 2021</em>. Nairobi, Kenya: UNEP, 2021.</p>
            <p>[6] F. Pedregosa et al., "Scikit-learn: Machine learning in Python," <em>J. Mach. Learn. Res.</em>, vol. 12, pp. 2825–2830, 2011.</p>
            <p>[7] W. McKinney, "Data structures for statistical computing in Python," in <em>Proc. 9th Python in Science Conf.</em>, 2010, pp. 56–61.</p>
            <p>[8] United Nations General Assembly, "Transforming our world: The 2030 Agenda for Sustainable Development," A/RES/70/1, 2015.</p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-10 px-6 border-t border-slate-200 text-center text-xs text-slate-400">
        <p>© 2026-2027 KitchenIQ. EVS Academic Project, Dept. of CSBS, BMSIT&M. All rights reserved.</p>
        <p className="mt-1">Crafted with Ixigo-inspired travel super-app visual architecture and real-time operations engine.</p>
      </footer>
    </div>
  );
};
