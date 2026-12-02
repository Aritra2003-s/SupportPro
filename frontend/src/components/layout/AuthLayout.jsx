import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Headphones,
  Sparkles,
  Zap,
  BarChart3,
  Bot,
  ShieldCheck,
  ArrowRight,
  PlayCircle,
  CheckCircle2,
  Sun,
  Moon,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const HIGHLIGHTS = [
  { icon: Zap, label: 'Track & Resolve', sub: 'Tickets Faster' },
  { icon: BarChart3, label: 'Powerful', sub: 'Analytics' },
  { icon: Bot, label: 'AI Assistant', sub: '& Smart Replies' },
  { icon: ShieldCheck, label: 'Secure &', sub: 'Reliable' },
];

export default function AuthLayout() {
  const { pathname } = useLocation();
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem('theme') === 'dark'
  );
  const [activeNav, setActiveNav] = useState('Home');

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#F5F6FB] text-foreground dark:bg-slate-950">
      {/* Subtle Background Blobs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-24 top-20 h-96 w-96 rounded-full bg-indigo-200/40 blur-3xl dark:bg-indigo-900/20" />
        <div className="absolute -right-24 bottom-10 h-[28rem] w-[28rem] rounded-full bg-violet-200/40 blur-3xl dark:bg-violet-900/20" />
      </div>

      {/* Top Navigation Bar */}
      <header className="relative z-20 mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/login" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#4F46E5] text-white shadow-sm">
            <Headphones className="h-5 w-5" />
          </div>
          <span className="text-lg font-bold tracking-tight">
            Support<span className="text-[#4F46E5]">Pro</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-7 text-sm font-medium text-muted-foreground md:flex">
          {['Home', 'Features', 'Pricing', 'About', 'Help'].map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => {
                setActiveNav(item);
                if (item !== 'Home') {
                  toast.success(`${item}: Sign in or create a free customer account to explore.`);
                }
              }}
              className={cn(
                'relative py-1 transition-colors hover:text-foreground',
                activeNav === item && 'font-semibold text-foreground'
              )}
            >
              {item}
              {activeNav === item && (
                <span className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-[#4F46E5]" />
              )}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setDarkMode((prev) => !prev)}
            aria-label="Toggle color theme"
            className="flex h-9 items-center gap-1.5 rounded-full border bg-card px-3 text-xs font-medium shadow-sm transition-colors hover:bg-muted"
          >
            {darkMode ? (
              <Sun className="h-3.5 w-3.5 text-amber-400" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-slate-600" />
            )}
          </button>
          <Link
            to="/register"
            className="rounded-full border bg-card px-4 py-1.5 text-xs font-medium shadow-sm transition-colors hover:bg-muted"
          >
            Need Help?
          </Link>
        </div>
      </header>

      {/* Main 2-Column Hero + Auth Workspace */}
      <main className="relative z-10 mx-auto grid max-w-7xl items-center gap-10 px-4 pb-12 pt-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:pt-8">
        {/* Left Hero Column */}
        <section className="space-y-6 lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white/90 px-3.5 py-1 text-xs font-medium text-[#4F46E5] shadow-sm dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-300">
            <Sparkles className="h-3.5 w-3.5" />
            AI-Powered Support Ticket Management
          </div>

          <div className="space-y-3">
            <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
              Smarter Support.
              <br />
              <span className="text-[#4F46E5]">Happier</span> Customers.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
              SupportPro helps you manage support tickets efficiently, resolve
              issues faster, and deliver exceptional customer experiences — all
              in one powerful platform.
            </p>
          </div>

          {/* 4 Feature Highlights */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {HIGHLIGHTS.map((h) => (
              <div key={h.label} className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-[#4F46E5] dark:bg-indigo-950/60 dark:text-indigo-400">
                  <h.icon className="h-4 w-4" />
                </div>
                <div className="text-xs leading-tight">
                  <p className="font-semibold text-slate-800 dark:text-slate-100">
                    {h.label}
                  </p>
                  <p className="text-slate-500 dark:text-slate-400">{h.sub}</p>
                </div>
              </div>
            ))}
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to={pathname === '/register' ? '/login' : '/register'}
              className="inline-flex items-center gap-2 rounded-lg bg-[#4F46E5] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
            >
              {pathname === '/register' ? 'Sign In Instead' : 'Get Started Free'}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={() =>
                toast.success('Role-isolated Admin, Agent & Customer portals powered by MERN + Socket.IO + OpenAI.')
              }
              className="inline-flex items-center gap-2 rounded-lg border bg-card px-5 py-2.5 text-sm font-semibold shadow-sm transition-colors hover:bg-muted"
            >
              Learn More
              <PlayCircle className="h-4 w-4 text-[#4F46E5]" />
            </button>
          </div>

          {/* Product Preview Mockup Card */}
          <div className="relative mt-4 hidden rounded-2xl border bg-card p-3 shadow-xl sm:block">
            {/* Floating Badge Top-Left */}
            <div className="absolute -left-4 top-4 z-10 inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-xs font-semibold shadow-md">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              Resolve Issues Faster
            </div>

            <div className="grid overflow-hidden rounded-xl border bg-background md:grid-cols-12">
              {/* Mini Dark Navy Sidebar */}
              <div className="bg-[#111827] p-3 text-white md:col-span-3">
                <div className="mb-4 flex items-center gap-2 text-xs font-bold">
                  <Headphones className="h-3.5 w-3.5 text-indigo-400" />
                  SupportPro
                </div>
                <div className="space-y-1.5 text-[11px] text-slate-400">
                  <div className="rounded bg-[#4F46E5] px-2 py-1 font-medium text-white">
                    Dashboard
                  </div>
                  <div className="px-2 py-1">Tickets</div>
                  <div className="px-2 py-1">Customers</div>
                  <div className="px-2 py-1">Agents</div>
                  <div className="px-2 py-1">Analytics</div>
                  <div className="px-2 py-1">Settings</div>
                </div>
              </div>

              {/* Mini Dashboard Content */}
              <div className="space-y-3 p-4 md:col-span-9">
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { label: 'Total Tickets', val: '2,480', delta: '+12%' },
                    { label: 'Open Tickets', val: '842', delta: '+8%' },
                    { label: 'Resolved', val: '1,621', delta: '+15%' },
                    { label: 'Satisfaction', val: '98%', delta: '+2%' },
                  ].map((m) => (
                    <div key={m.label} className="rounded-lg border bg-card p-2">
                      <p className="text-[9px] text-muted-foreground">{m.label}</p>
                      <div className="mt-0.5 flex items-baseline gap-1">
                        <span className="text-sm font-bold">{m.val}</span>
                        <span className="text-[9px] font-semibold text-emerald-600">
                          {m.delta}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2 rounded-lg border bg-card p-2.5">
                    <div className="mb-2 flex items-center justify-between text-[10px] font-semibold">
                      <span>Ticket Overview</span>
                      <span className="rounded border px-1.5 py-0.5 text-[9px] text-muted-foreground">
                        Last 30 Days
                      </span>
                    </div>
                    <svg viewBox="0 0 200 56" className="h-14 w-full">
                      <path
                        d="M0,45 L28,34 L55,40 L85,22 L115,30 L145,16 L175,24 L200,10 L200,56 L0,56 Z"
                        fill="rgba(79,70,229,0.12)"
                      />
                      <path
                        d="M0,45 L28,34 L55,40 L85,22 L115,30 L145,16 L175,24 L200,10"
                        fill="none"
                        stroke="#4F46E5"
                        strokeWidth="2"
                      />
                    </svg>
                  </div>

                  <div className="rounded-lg border bg-card p-2.5">
                    <p className="mb-1.5 text-[10px] font-semibold">
                      Ticket Status
                    </p>
                    <div className="flex items-center gap-2">
                      <div className="h-11 w-11 rounded-full border-4 border-[#4F46E5] border-r-amber-400 border-b-emerald-500" />
                      <div className="space-y-0.5 text-[9px] text-muted-foreground">
                        <p>• Open</p>
                        <p>• In Progress</p>
                        <p>• Resolved</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Floating Badge Bottom-Right */}
            <div className="absolute -bottom-3 right-6 inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-xs font-semibold shadow-md">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#4F46E5]" />
              Deliver Better Support
            </div>
          </div>
        </section>

        {/* Right Auth Card Column */}
        <section className="flex justify-center lg:col-span-5 lg:justify-end">
          <Outlet />
        </section>
      </main>
    </div>
  );
}
