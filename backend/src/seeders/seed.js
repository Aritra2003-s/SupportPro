/**
 * Database Seeder
 * Seeds initial Super Admin, Support Agents, Customer accounts,
 * default Categories, and sample Tickets.
 * Usage: npm run seed
 */

require('dotenv').config();
const mongoose = require('mongoose');
const colors = require('colors');
const User = require('../models/User');
const Category = require('../models/Category');
const Ticket = require('../models/Ticket');
const Comment = require('../models/Comment');
const ActivityLog = require('../models/ActivityLog');
const { ROLES, TICKET_STATUS, TICKET_PRIORITY } = require('../utils/constants');

const seedUsers = [
  {
    name: 'System Admin',
    email: 'admin@supportpro.com',
    password: 'Admin@123',
    role: ROLES.ADMIN,
    department: 'Administration',
    isActive: true,
    isVerified: true,
  },
  {
    name: 'Sarah Jenkins',
    email: 'agent1@supportpro.com',
    password: 'Agent@123',
    role: ROLES.AGENT,
    department: 'Technical Support',
    isActive: true,
    isVerified: true,
  },
  {
    name: 'Marcus Vance',
    email: 'agent2@supportpro.com',
    password: 'Agent@123',
    role: ROLES.AGENT,
    department: 'Billing & Accounts',
    isActive: true,
    isVerified: true,
  },
  {
    name: 'Emily Carter',
    email: 'customer1@supportpro.com',
    password: 'Customer@123',
    role: ROLES.CUSTOMER,
    phone: '+1-555-0101',
    isActive: true,
    isVerified: true,
  },
  {
    name: 'David Kim',
    email: 'customer2@supportpro.com',
    password: 'Customer@123',
    role: ROLES.CUSTOMER,
    phone: '+1-555-0102',
    isActive: true,
    isVerified: true,
  },
];

const seedCategories = [
  {
    name: 'Technical Issue',
    description: 'Bugs, crashes, or integration errors',
    color: '#2563EB',
  },
  {
    name: 'Billing & Payments',
    description: 'Invoices, refunds, and subscription questions',
    color: '#059669',
  },
  {
    name: 'Account Access',
    description: 'Login, SSO, permissions, and password issues',
    color: '#7C3AED',
  },
  {
    name: 'Feature Request',
    description: 'Suggestions and product enhancements',
    color: '#D97706',
  },
  {
    name: 'General Inquiry',
    description: 'General questions and onboarding support',
    color: '#64748B',
  },
];

const seedDatabase = async () => {
  try {
    const mongoUri =
      process.env.MONGODB_URI || 'mongodb://localhost:27017/supportpro';
    await mongoose.connect(mongoUri);
    console.log(colors.cyan(`Connected to MongoDB: ${mongoose.connection.host}`));

    // Clear existing collections
    await Promise.all([
      User.deleteMany({}),
      Category.deleteMany({}),
      Ticket.deleteMany({}),
      Comment.deleteMany({}),
      ActivityLog.deleteMany({}),
    ]);
    console.log(colors.yellow('Cleared existing collections.'));

    // Create users
    const createdUsers = [];
    for (const userData of seedUsers) {
      const user = await User.create(userData);
      createdUsers.push(user);
      console.log(
        colors.green(`Created [${user.role}]: ${user.name} (${user.email})`)
      );
    }

    // Create categories
    const createdCategories = [];
    for (const catData of seedCategories) {
      const cat = await Category.create(catData);
      createdCategories.push(cat);
      console.log(colors.blue(`Created category: ${cat.name}`));
    }

    const agent1 = createdUsers.find((u) => u.email === 'agent1@supportpro.com');
    const agent2 = createdUsers.find((u) => u.email === 'agent2@supportpro.com');
    const customer1 = createdUsers.find(
      (u) => u.email === 'customer1@supportpro.com'
    );
    const customer2 = createdUsers.find(
      (u) => u.email === 'customer2@supportpro.com'
    );

    // Create sample tickets
    const sampleTickets = [
      {
        subject: 'Unable to export monthly analytics CSV',
        description:
          'When clicking the Export CSV button on the Analytics page, the browser shows a 500 error in the network tab. Tested in Chrome and Firefox.',
        status: TICKET_STATUS.IN_PROGRESS,
        priority: TICKET_PRIORITY.HIGH,
        category: createdCategories[0]._id,
        customer: customer1._id,
        assignedAgent: agent1._id,
        tags: ['export', 'analytics', 'bug'],
      },
      {
        subject: 'Double charge on November subscription invoice',
        description:
          'I noticed two identical charges of $49.00 on my credit card statement for invoice #INV-2026-114. Please issue a refund for the duplicate charge.',
        status: TICKET_STATUS.OPEN,
        priority: TICKET_PRIORITY.URGENT,
        category: createdCategories[1]._id,
        customer: customer1._id,
        assignedAgent: agent2._id,
        tags: ['billing', 'refund'],
      },
      {
        subject: 'Need SSO SAML configuration guide for Okta',
        description:
          'Our security team is setting up Okta SSO for 45 seats. Could you share the ACS URL and Entity ID requirements?',
        status: TICKET_STATUS.REOPENED,
        priority: TICKET_PRIORITY.MEDIUM,
        category: createdCategories[2]._id,
        customer: customer2._id,
        assignedAgent: agent1._id,
        tags: ['sso', 'okta'],
      },
      {
        subject: 'Add dark mode support for customer portal',
        description:
          'It would be great to have a dark mode toggle in the customer dashboard for late-night support sessions.',
        status: TICKET_STATUS.OPEN,
        priority: TICKET_PRIORITY.LOW,
        category: createdCategories[3]._id,
        customer: customer2._id,
        tags: ['ui', 'enhancement'],
      },
    ];

    for (const tData of sampleTickets) {
      const ticket = await Ticket.create(tData);
      await ActivityLog.create({
        ticket: ticket._id,
        performedBy: tData.customer,
        action: 'ticket_created',
        description: `Ticket ${ticket.ticketId} created`,
      });
      console.log(colors.magenta(`Created ticket: ${ticket.ticketId} — ${ticket.subject}`));
    }

    console.log(colors.bold.green('\nDatabase seeded successfully!'));
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error(colors.red('Seeding failed:'), error);
    await mongoose.disconnect();
    process.exit(1);
  }
};

seedDatabase();
