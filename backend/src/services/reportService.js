/**
 * Report Service
 * Generates Daily, Weekly, Monthly, Agent Performance, Customer, and Ticket reports
 * and exports them in CSV or PDF format.
 */

const PDFDocument = require('pdfkit');
const Ticket = require('../models/Ticket');
const User = require('../models/User');
const analyticsService = require('./analyticsService');
const { ROLES, TICKET_STATUS } = require('../utils/constants');
const ApiError = require('../utils/ApiError');

const REPORT_TYPES = ['daily', 'weekly', 'monthly', 'agents', 'customers', 'tickets'];

const escapeCsvCell = (value) => {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (str.includes('"') || str.includes(',') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const aggregatePeriodReport = async (format, daysBack, title) => {
  const since = new Date();
  since.setDate(since.getDate() - daysBack);
  since.setHours(0, 0, 0, 0);

  const rows = await Ticket.aggregate([
    { $match: { isDeleted: false, createdAt: { $gte: since } } },
    {
      $group: {
        _id: { $dateToString: { format, date: '$createdAt' } },
        created: { $sum: 1 },
        resolved: {
          $sum: {
            $cond: [
              { $in: ['$status', [TICKET_STATUS.RESOLVED, TICKET_STATUS.CLOSED]] },
              1,
              0,
            ],
          },
        },
        slaBreached: { $sum: { $cond: ['$slaBreached', 1, 0] } },
        avgRating: { $avg: '$satisfaction.rating' },
      },
    },
    { $sort: { _id: -1 } },
  ]);

  return {
    title,
    columns: [
      { key: 'period', label: 'Period' },
      { key: 'created', label: 'Tickets Created' },
      { key: 'resolved', label: 'Resolved' },
      { key: 'resolutionRate', label: 'Resolution %' },
      { key: 'slaBreached', label: 'SLA Breached' },
      { key: 'avgRating', label: 'Avg CSAT' },
    ],
    rows: rows.map((r) => ({
      period: r._id,
      created: r.created,
      resolved: r.resolved,
      resolutionRate: r.created > 0 ? `${Math.round((r.resolved / r.created) * 100)}%` : '0%',
      slaBreached: r.slaBreached,
      avgRating: r.avgRating ? r.avgRating.toFixed(2) : 'N/A',
    })),
  };
};

const reportService = {
  REPORT_TYPES,

  async generateReport(type, { limit = 100 } = {}) {
    if (!REPORT_TYPES.includes(type)) {
      throw ApiError.badRequest(
        `Invalid report type. Supported types: ${REPORT_TYPES.join(', ')}`
      );
    }

    if (type === 'daily') {
      return aggregatePeriodReport('%Y-%m-%d', 30, 'Daily Support Report (Last 30 Days)');
    }
    if (type === 'weekly') {
      return aggregatePeriodReport('%G-W%V', 84, 'Weekly Support Report (Last 12 Weeks)');
    }
    if (type === 'monthly') {
      return aggregatePeriodReport('%Y-%m', 365, 'Monthly Support Report (Last 12 Months)');
    }

    if (type === 'agents') {
      const agents = await analyticsService.getAgentAnalytics();
      return {
        title: 'Agent Performance Report',
        columns: [
          { key: 'name', label: 'Agent Name' },
          { key: 'email', label: 'Email' },
          { key: 'department', label: 'Department' },
          { key: 'total', label: 'Assigned' },
          { key: 'open', label: 'Open' },
          { key: 'resolved', label: 'Resolved' },
          { key: 'resolutionRate', label: 'Resolution %' },
          { key: 'avgRating', label: 'Avg CSAT' },
        ],
        rows: agents.map((a) => ({
          name: a.name,
          email: a.email,
          department: a.department,
          total: a.total,
          open: a.open,
          resolved: a.resolved,
          resolutionRate: `${a.resolutionRate}%`,
          avgRating: a.avgRating ? `${a.avgRating}/5` : 'N/A',
        })),
      };
    }

    if (type === 'customers') {
      const customers = await User.find({ role: ROLES.CUSTOMER })
        .select('name email phone isActive createdAt')
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean();

      const ticketAgg = await Ticket.aggregate([
        { $match: { isDeleted: false } },
        {
          $group: {
            _id: '$customer',
            totalTickets: { $sum: 1 },
            resolvedTickets: {
              $sum: {
                $cond: [
                  { $in: ['$status', [TICKET_STATUS.RESOLVED, TICKET_STATUS.CLOSED]] },
                  1,
                  0,
                ],
              },
            },
            avgRating: { $avg: '$satisfaction.rating' },
          },
        },
      ]);

      const aggMap = ticketAgg.reduce((acc, item) => {
        acc[String(item._id)] = item;
        return acc;
      }, {});

      return {
        title: 'Customer Support Report',
        columns: [
          { key: 'name', label: 'Customer Name' },
          { key: 'email', label: 'Email' },
          { key: 'status', label: 'Status' },
          { key: 'totalTickets', label: 'Total Tickets' },
          { key: 'resolvedTickets', label: 'Resolved' },
          { key: 'avgRating', label: 'Avg CSAT' },
        ],
        rows: customers.map((c) => {
          const stats = aggMap[String(c._id)] || {};
          return {
            name: c.name,
            email: c.email,
            status: c.isActive ? 'Active' : 'Blocked',
            totalTickets: stats.totalTickets || 0,
            resolvedTickets: stats.resolvedTickets || 0,
            avgRating: stats.avgRating ? stats.avgRating.toFixed(2) : 'N/A',
          };
        }),
      };
    }

    // type === 'tickets'
    const tickets = await Ticket.find({ isDeleted: false })
      .populate('customer', 'name email')
      .populate('assignedAgent', 'name')
      .populate('category', 'name')
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return {
      title: 'Tickets Report',
      columns: [
        { key: 'ticketId', label: 'Ticket ID' },
        { key: 'subject', label: 'Subject' },
        { key: 'status', label: 'Status' },
        { key: 'priority', label: 'Priority' },
        { key: 'category', label: 'Category' },
        { key: 'customer', label: 'Customer' },
        { key: 'agent', label: 'Assigned Agent' },
        { key: 'slaBreached', label: 'SLA Breached' },
        { key: 'createdAt', label: 'Created Date' },
      ],
      rows: tickets.map((t) => ({
        ticketId: t.ticketId,
        subject: t.subject,
        status: t.status,
        priority: t.priority,
        category: t.category?.name || 'Uncategorized',
        customer: t.customer?.name || t.customer?.email || 'Unknown',
        agent: t.assignedAgent?.name || 'Unassigned',
        slaBreached: t.slaBreached ? 'Yes' : 'No',
        createdAt: new Date(t.createdAt).toISOString().slice(0, 10),
      })),
    };
  },

  buildCsv(report) {
    const header = report.columns.map((c) => escapeCsvCell(c.label)).join(',');
    const body = report.rows
      .map((row) =>
        report.columns.map((c) => escapeCsvCell(row[c.key])).join(',')
      )
      .join('\n');
    return `${header}\n${body}`;
  },

  buildPdfBuffer(report) {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 40, size: 'A4', layout: 'landscape' });
      const chunks = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // Header
      doc
        .fontSize(18)
        .font('Helvetica-Bold')
        .fillColor('#1E293B')
        .text(`SupportPro — ${report.title}`);
      doc
        .fontSize(9)
        .font('Helvetica')
        .fillColor('#64748B')
        .text(`Generated at: ${new Date().toISOString()}  |  Total rows: ${report.rows.length}`);
      doc.moveDown(1);

      const pageWidth = doc.page.width - 80;
      const colCount = report.columns.length || 1;
      const colWidth = pageWidth / colCount;
      const startX = 40;

      const drawHeaderRow = (y) => {
        doc.rect(startX, y, pageWidth, 22).fill('#2563EB');
        doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(8);
        report.columns.forEach((col, idx) => {
          doc.text(col.label, startX + idx * colWidth + 4, y + 7, {
            width: colWidth - 8,
            ellipsis: true,
            lineBreak: false,
          });
        });
      };

      let y = doc.y;
      drawHeaderRow(y);
      y += 24;

      doc.font('Helvetica').fontSize(8).fillColor('#0F172A');
      report.rows.forEach((row, rowIndex) => {
        if (y > doc.page.height - 55) {
          doc.addPage();
          y = 40;
          drawHeaderRow(y);
          y += 24;
          doc.font('Helvetica').fontSize(8).fillColor('#0F172A');
        }

        if (rowIndex % 2 === 1) {
          doc.rect(startX, y - 2, pageWidth, 18).fill('#F8FAFC');
          doc.fillColor('#0F172A');
        }

        report.columns.forEach((col, idx) => {
          const val = row[col.key] ?? '';
          doc.text(String(val), startX + idx * colWidth + 4, y + 3, {
            width: colWidth - 8,
            ellipsis: true,
            lineBreak: false,
          });
        });

        y += 18;
      });

      doc.end();
    });
  },
};

module.exports = reportService;
