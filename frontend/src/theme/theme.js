/**
 * Centralized Theme System for SupportPro
 * Midnight Navy Dark AI SaaS tokens with full light-mode parity via CSS variables.
 */

export const THEME = {
  brand: {
    name: 'SupportPro',
    tagline: 'Smarter Support. Happier Customers.',
  },
  colors: {
    sidebarBg: 'bg-[var(--sp-bg-section)]',
    sidebarBorder: 'border-[var(--sp-border)]',
    sidebarText: 'text-[var(--sp-text-secondary)]',
    sidebarTextMuted: 'text-[var(--sp-text-muted)]',
    sidebarHover: 'hover:bg-[var(--sp-bg-elevated)] hover:text-[var(--sp-text-main)]',
    sidebarActive:
      'bg-[#8B5CF6]/15 text-[#8B5CF6] dark:text-[#F8FAFC] border border-[#8B5CF6]/30 shadow-sm',
    contentBg: 'bg-[var(--sp-bg-main)]',
    cardBg: 'bg-[var(--sp-bg-card)]',
    elevatedBg: 'bg-[var(--sp-bg-elevated)]',
    primaryGradient: 'from-[#8B5CF6] to-[#22D3EE]',
  },
  layout: {
    sidebarWidth: 'w-64',
    sidebarCollapsedWidth: 'w-[72px]',
    topbarHeight: 'h-14',
    borderRadius: 'rounded-xl',
  },
};
