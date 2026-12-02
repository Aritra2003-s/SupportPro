import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X, ArrowRight } from 'lucide-react';
import Logo from '@/components/common/Logo';
import ThemeToggle from '@/components/common/ThemeToggle';
import { cn } from '@/lib/utils';

const NAV_LINKS = [
  { label: 'Home', href: '#hero', id: 'hero' },
  { label: 'Features', href: '#features', id: 'features' },
  { label: 'How It Works', href: '#how-it-works', id: 'how-it-works' },
  { label: 'Pricing', href: '#pricing', id: 'pricing' },
  { label: 'About', href: '#about', id: 'about' },
  { label: 'Help', href: '#help', id: 'help' },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeId, setActiveId] = useState('hero');
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 12);
      const scrollPos = window.scrollY + 120;
      for (const link of [...NAV_LINKS].reverse()) {
        const el = document.getElementById(link.id);
        if (el && el.offsetTop <= scrollPos) {
          setActiveId(link.id);
          break;
        }
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleAnchorClick = (e, href, id) => {
    e.preventDefault();
    setMobileOpen(false);
    setActiveId(id);
    const target = document.querySelector(href);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header
      className={cn(
        'sticky top-0 z-50 w-full border-b transition-all duration-200',
        scrolled
          ? 'border-[var(--sp-border)] bg-[var(--sp-bg-main)]/85 backdrop-blur-xl shadow-lg shadow-black/15'
          : 'border-[var(--sp-border)]/40 bg-transparent backdrop-blur-sm'
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Left: SupportPro Logo & Brand */}
        <Logo to="/" />

        {/* Center: Navigation Links */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary Navigation">
          {NAV_LINKS.map((link) => {
            const isActive = activeId === link.id;
            return (
              <a
                key={link.id}
                href={link.href}
                onClick={(e) => handleAnchorClick(e, link.href, link.id)}
                className={cn(
                  'rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150',
                  isActive
                    ? 'bg-[#8B5CF6]/15 text-[#8B5CF6]'
                    : 'text-[var(--sp-text-secondary)] hover:bg-[var(--sp-bg-elevated)]/60 hover:text-[var(--sp-text-main)]'
                )}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        {/* Right: Theme Toggle, Login, Get Started */}
        <div className="hidden items-center gap-2.5 lg:flex">
          <ThemeToggle />

          <Link
            to="/login"
            className="inline-flex h-9 items-center rounded-lg border border-[var(--sp-border)] bg-[var(--sp-bg-card)]/80 px-4 text-sm font-medium text-[var(--sp-text-main)] transition-colors hover:border-[#8B5CF6]/50 hover:text-[#22D3EE]"
          >
            Login
          </Link>

          <Link
            to="/register"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#8B5CF6] px-4 text-sm font-semibold text-white shadow-sm shadow-[#8B5CF6]/25 transition-colors hover:bg-[#7C3AED]"
          >
            Get Started
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Mobile Controls */}
        <div className="flex items-center gap-2 lg:hidden">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--sp-border)] bg-[var(--sp-bg-card)] text-[var(--sp-text-main)]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Menu */}
      {mobileOpen && (
        <div className="border-t border-[var(--sp-border)] bg-[var(--sp-bg-section)] px-4 py-4 lg:hidden">
          <nav className="flex flex-col space-y-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.id}
                href={link.href}
                onClick={(e) => handleAnchorClick(e, link.href, link.id)}
                className={cn(
                  'rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  activeId === link.id
                    ? 'bg-[#8B5CF6]/15 text-[#8B5CF6]'
                    : 'text-[var(--sp-text-secondary)] hover:bg-[var(--sp-bg-elevated)] hover:text-[var(--sp-text-main)]'
                )}
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-[var(--sp-border)] pt-4">
            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className="inline-flex h-10 items-center justify-center rounded-lg border border-[var(--sp-border)] bg-[var(--sp-bg-card)] text-sm font-semibold text-[var(--sp-text-main)]"
            >
              Login
            </Link>
            <Link
              to="/register"
              onClick={() => setMobileOpen(false)}
              className="inline-flex h-10 items-center justify-center rounded-lg bg-[#8B5CF6] text-sm font-semibold text-white hover:bg-[#7C3AED]"
            >
              Get Started
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
