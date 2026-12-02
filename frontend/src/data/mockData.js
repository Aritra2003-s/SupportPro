export const MOCK_USERS = {
  admin: {
    _id: 'usr-admin-1',
    name: 'Alex Morgan',
    email: 'admin@supportpro.com',
    role: 'ADMIN',
    department: 'Support Operations',
    avatar: '',
  },
  agent: {
    _id: 'usr-agent-1',
    name: 'Sarah Jenkins',
    email: 'agent1@supportpro.com',
    role: 'AGENT',
    department: 'Technical Support',
    avatar: '',
  },
  customer: {
    _id: 'usr-cust-1',
    name: 'Emily Carter',
    email: 'customer1@supportpro.com',
    role: 'CUSTOMER',
    phone: '+1 (555) 234-8910',
    avatar: '',
  },
};

export const MOCK_TICKETS = [
  {
    _id: 'tkt-1',
    ticketId: 'TKT-00104',
    subject: 'Unable to export monthly analytics CSV',
    description:
      'Clicking Export CSV on the Analytics page returns a 500 error in Chrome and Firefox.',
    status: 'in_progress',
    priority: 'high',
    category: 'Technical Issue',
    customer: 'Emily Carter',
    assignedAgent: 'Sarah Jenkins',
    updatedAt: '12 mins ago',
  },
  {
    _id: 'tkt-2',
    ticketId: 'TKT-00103',
    subject: 'Double charge on November subscription invoice',
    description:
      'Two identical charges of $49.00 appeared for invoice #INV-2026-114.',
    status: 'open',
    priority: 'critical',
    category: 'Billing & Payments',
    customer: 'Emily Carter',
    assignedAgent: 'Marcus Vance',
    updatedAt: '45 mins ago',
  },
  {
    _id: 'tkt-3',
    ticketId: 'TKT-00102',
    subject: 'Okta SAML SSO metadata configuration',
    description:
      'Need ACS URL and Entity ID to complete enterprise SSO onboarding.',
    status: 'waiting_on_customer',
    priority: 'medium',
    category: 'Account Access',
    customer: 'David Kim',
    assignedAgent: 'Sarah Jenkins',
    updatedAt: '3 hours ago',
  },
  {
    _id: 'tkt-4',
    ticketId: 'TKT-00101',
    subject: 'Webhook signature verification failing in Node 20',
    description:
      'Our listener receives X-SupportPro-Signature but HMAC comparison returns false.',
    status: 'resolved',
    priority: 'high',
    category: 'Integrations',
    customer: 'Priya Patel',
    assignedAgent: 'Sarah Jenkins',
    updatedAt: '1 day ago',
  },
  {
    _id: 'tkt-5',
    ticketId: 'TKT-00100',
    subject: 'Request to increase API rate limit to 500 req/min',
    description:
      'Migrating legacy CRM tickets into SupportPro over the weekend.',
    status: 'open',
    priority: 'low',
    category: 'General Inquiry',
    customer: 'Liam OConnor',
    assignedAgent: 'Unassigned',
    updatedAt: '2 days ago',
  },
];

export const MOCK_KB_ARTICLES = [
  {
    id: 'kb-1',
    title: 'Configuring SAML 2.0 SSO with Okta & Azure AD',
    category: 'Authentication',
    readTime: '4 min read',
    updatedAt: 'Updated 2 days ago',
  },
  {
    id: 'kb-2',
    title: 'Verifying HMAC-SHA256 Webhook Signatures',
    category: 'Integrations',
    readTime: '3 min read',
    updatedAt: 'Updated 5 days ago',
  },
  {
    id: 'kb-3',
    title: 'Understanding SLA Response & Resolution Targets',
    category: 'Operations',
    readTime: '5 min read',
    updatedAt: 'Updated 1 week ago',
  },
  {
    id: 'kb-4',
    title: 'Managing Refunds & Subscription Proration',
    category: 'Billing',
    readTime: '3 min read',
    updatedAt: 'Updated 2 weeks ago',
  },
];

export const MOCK_NOTIFICATIONS = [
  {
    id: 'n-1',
    title: 'New Critical Ticket TKT-00103',
    message: 'Emily Carter reported a duplicate subscription charge.',
    time: '5m ago',
    unread: true,
  },
  {
    id: 'n-2',
    title: 'SLA Warning: TKT-00104',
    message: 'High-priority ticket due for update in 35 minutes.',
    time: '22m ago',
    unread: true,
  },
  {
    id: 'n-3',
    title: 'Customer Reply Received',
    message: 'David Kim replied to Okta SAML SSO metadata configuration.',
    time: '2h ago',
    unread: false,
  },
];
