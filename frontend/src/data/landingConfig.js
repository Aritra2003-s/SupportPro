/**
 * Centralized Landing Page Configuration
 * Keeps pricing plans, support contact info, and optional social URLs configurable.
 */

export const SUPPORT_CONFIG = {
  supportEmail: import.meta.env.VITE_SUPPORT_EMAIL || 'support@supportpro.com',
  githubUrl: import.meta.env.VITE_GITHUB_URL || '',
  linkedinUrl: import.meta.env.VITE_LINKEDIN_URL || '',
  xUrl: import.meta.env.VITE_X_URL || '',
};

export const PRICING_PLANS = [
  {
    id: 'starter',
    tier: 'FREE – Starter',
    price: '₹0',
    period: '/month',
    description: 'Essential ticket management for small support teams getting started.',
    popular: false,
    ctaLabel: 'Get Started Free',
    ctaTo: '/register',
    features: [
      'Basic ticket management',
      'Customer support portal',
      'Limited agent access',
      'Basic notifications',
      'Basic ticket tracking',
    ],
  },
  {
    id: 'pro',
    tier: 'PRO – Professional',
    price: '₹999',
    period: '/month',
    description: 'Complete real-time support, analytics, and AI assistance for growing teams.',
    popular: true,
    ctaLabel: 'Choose Pro',
    ctaTo: '/register',
    features: [
      'Everything in Starter',
      'Advanced ticket management',
      'Agent assignment',
      'Real-time conversations',
      'Advanced analytics',
      'AI-powered ticket assistance',
      'Priority support',
    ],
  },
  {
    id: 'enterprise',
    tier: 'ENTERPRISE – Business',
    price: 'Custom pricing',
    period: '',
    description: 'Tailored workflows, integrations, and governance for larger organizations.',
    popular: false,
    ctaLabel: 'Contact Sales',
    ctaTo: '#contact',
    features: [
      'Everything in Professional',
      'Custom workflows',
      'Advanced reporting',
      'Dedicated support',
      'Custom integrations',
      'Advanced access controls',
      'Enterprise onboarding',
    ],
  },
];
