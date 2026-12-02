import Logo from '@/components/common/Logo';

export default function Footer() {
  const scrollTo = (e, id) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <footer className="bg-[var(--sp-bg-section)] py-14 text-sm text-[var(--sp-text-secondary)]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Column 1: Brand */}
          <div>
            <Logo to="/" />
            <p className="mt-3 text-xs font-semibold text-[var(--sp-text-main)]">
              Smarter Support. Happier Customers.
            </p>
            <p className="mt-2 max-w-xs text-xs leading-relaxed text-[var(--sp-text-muted)]">
              AI-powered real-time customer support and ticket management
              platform for Admins, Agents, and Customers.
            </p>
          </div>

          {/* Column 2: Product */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--sp-text-main)]">
              Product
            </h4>
            <ul className="mt-3 space-y-2.5 text-xs">
              <li>
                <a
                  href="#features"
                  onClick={(e) => scrollTo(e, 'features')}
                  className="transition-colors hover:text-[#22D3EE]"
                >
                  Features
                </a>
              </li>
              <li>
                <a
                  href="#pricing"
                  onClick={(e) => scrollTo(e, 'pricing')}
                  className="transition-colors hover:text-[#22D3EE]"
                >
                  Pricing
                </a>
              </li>
              <li>
                <a
                  href="#how-it-works"
                  onClick={(e) => scrollTo(e, 'how-it-works')}
                  className="transition-colors hover:text-[#22D3EE]"
                >
                  How It Works
                </a>
              </li>
              <li>
                <a
                  href="#help"
                  onClick={(e) => scrollTo(e, 'help')}
                  className="transition-colors hover:text-[#22D3EE]"
                >
                  Help Center
                </a>
              </li>
            </ul>
          </div>

          {/* Column 3: Company */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--sp-text-main)]">
              Company
            </h4>
            <ul className="mt-3 space-y-2.5 text-xs">
              <li>
                <a
                  href="#about"
                  onClick={(e) => scrollTo(e, 'about')}
                  className="transition-colors hover:text-[#22D3EE]"
                >
                  About
                </a>
              </li>
              <li>
                <a
                  href="#contact"
                  onClick={(e) => scrollTo(e, 'contact')}
                  className="transition-colors hover:text-[#22D3EE]"
                >
                  Contact
                </a>
              </li>
            </ul>
          </div>

          {/* Column 4: Legal */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--sp-text-main)]">
              Legal
            </h4>
            <ul className="mt-3 space-y-2.5 text-xs">
              <li>
                <a
                  href="#help"
                  onClick={(e) => scrollTo(e, 'help')}
                  className="transition-colors hover:text-[#22D3EE]"
                >
                  Privacy Policy
                </a>
              </li>
              <li>
                <a
                  href="#help"
                  onClick={(e) => scrollTo(e, 'help')}
                  className="transition-colors hover:text-[#22D3EE]"
                >
                  Terms and Conditions
                </a>
              </li>
              <li>
                <a
                  href="#help"
                  onClick={(e) => scrollTo(e, 'help')}
                  className="transition-colors hover:text-[#22D3EE]"
                >
                  Cookie Policy
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-[var(--sp-border)] pt-6 text-xs text-[var(--sp-text-muted)] sm:flex-row">
          <p>© {new Date().getFullYear()} SupportPro. All rights reserved.</p>
          <p>Built for real-time customer support operations.</p>
        </div>
      </div>
    </footer>
  );
}
