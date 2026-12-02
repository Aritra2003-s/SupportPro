/**
 * OpenAPI 3.0 Specification for SupportPro REST API
 */

const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'SupportPro Enterprise Support REST API',
    version: '1.0.0',
    description:
      'REST APIs for Tickets, Customers, Agents, Notifications, Reports (CSV/PDF), Analytics, Webhooks, and API Key Management.',
  },
  servers: [
    {
      url: '/api/v1',
      description: 'SupportPro API v1',
    },
  ],
  components: {
    securitySchemes: {
      BearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
      ApiKeyAuth: {
        type: 'apiKey',
        in: 'header',
        name: 'X-API-Key',
      },
    },
    schemas: {
      ApiResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string' },
          data: { type: 'object' },
        },
      },
      TicketInput: {
        type: 'object',
        required: ['subject', 'description'],
        properties: {
          subject: { type: 'string', example: 'Unable to access billing portal' },
          description: { type: 'string', example: 'Receiving 403 error after SSO login.' },
          priority: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] },
          category: { type: 'string', description: 'Category ObjectId' },
        },
      },
      WebhookInput: {
        type: 'object',
        required: ['name', 'url', 'events'],
        properties: {
          name: { type: 'string', example: 'CRM Sync' },
          url: { type: 'string', format: 'uri', example: 'https://example.com/webhooks/supportpro' },
          events: {
            type: 'array',
            items: {
              type: 'string',
              enum: [
                'ticket.created',
                'ticket.updated',
                'ticket.assigned',
                'ticket.resolved',
                'ticket.closed',
                'comment.added',
              ],
            },
          },
          maxRetries: { type: 'integer', minimum: 0, maximum: 5, default: 3 },
        },
      },
    },
  },
  security: [{ BearerAuth: [] }, { ApiKeyAuth: [] }],
  tags: [
    { name: 'Tickets', description: 'Ticket lifecycle & assignment endpoints' },
    { name: 'Customers', description: 'Customer management endpoints' },
    { name: 'Agents', description: 'Support agent management & performance' },
    { name: 'Notifications', description: 'User & staff notifications' },
    { name: 'Reports', description: 'Report generation and CSV/PDF export' },
    { name: 'Analytics', description: 'Advanced support analytics' },
    { name: 'Webhooks', description: 'Outgoing webhooks, retries & HMAC verification' },
    { name: 'API Keys', description: 'External REST API key management' },
  ],
  paths: {
    '/tickets': {
      get: {
        tags: ['Tickets'],
        summary: 'List tickets with search, filter, sort, and pagination',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
          { name: 'status', in: 'query', schema: { type: 'string' } },
          { name: 'priority', in: 'query', schema: { type: 'string' } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
        ],
        responses: { 200: { description: 'Paginated tickets list' }, 401: { description: 'Unauthorized' } },
      },
      post: {
        tags: ['Tickets'],
        summary: 'Create a new support ticket',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/TicketInput' } } },
        },
        responses: { 201: { description: 'Ticket created' }, 400: { description: 'Validation error' } },
      },
    },
    '/tickets/{id}': {
      get: {
        tags: ['Tickets'],
        summary: 'Get ticket details by ID',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Ticket details' }, 404: { description: 'Not found' } },
      },
      patch: {
        tags: ['Tickets'],
        summary: 'Update ticket details',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Ticket updated' } },
      },
      delete: {
        tags: ['Tickets'],
        summary: 'Soft-delete a ticket (Admin)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Ticket deleted' } },
      },
    },
    '/tickets/{id}/status': {
      patch: {
        tags: ['Tickets'],
        summary: 'Transition ticket status',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Status updated' } },
      },
    },
    '/tickets/{id}/assign': {
      patch: {
        tags: ['Tickets'],
        summary: 'Assign ticket to an agent',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Ticket assigned' } },
      },
    },
    '/users/customers': {
      get: {
        tags: ['Customers'],
        summary: 'List customers with pagination and search',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
        ],
        responses: { 200: { description: 'Customer list' } },
      },
      post: {
        tags: ['Customers'],
        summary: 'Create a customer account (Admin)',
        responses: { 201: { description: 'Customer created' } },
      },
    },
    '/users/customers/{id}': {
      get: {
        tags: ['Customers'],
        summary: 'Get customer details and ticket statistics',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Customer details' } },
      },
    },
    '/users/agents': {
      get: {
        tags: ['Agents'],
        summary: 'List support agents and workload',
        responses: { 200: { description: 'Agent list' } },
      },
      post: {
        tags: ['Agents'],
        summary: 'Create a support agent (Admin)',
        responses: { 201: { description: 'Agent created' } },
      },
    },
    '/users/agents/{id}': {
      get: {
        tags: ['Agents'],
        summary: 'Get agent profile and performance metrics',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Agent profile' } },
      },
    },
    '/notifications': {
      get: {
        tags: ['Notifications'],
        summary: 'Get notifications for the authenticated user',
        responses: { 200: { description: 'Notifications list and unread count' } },
      },
    },
    '/notifications/{id}/read': {
      patch: {
        tags: ['Notifications'],
        summary: 'Mark a notification as read',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Marked as read' } },
      },
    },
    '/notifications/read-all': {
      patch: {
        tags: ['Notifications'],
        summary: 'Mark all notifications as read',
        responses: { 200: { description: 'All marked as read' } },
      },
    },
    '/reports/{type}': {
      get: {
        tags: ['Reports'],
        summary: 'Generate a structured report in JSON',
        parameters: [
          {
            name: 'type',
            in: 'path',
            required: true,
            schema: { type: 'string', enum: ['daily', 'weekly', 'monthly', 'agents', 'customers', 'tickets'] },
          },
        ],
        responses: { 200: { description: 'Report JSON data' } },
      },
    },
    '/reports/{type}/export': {
      get: {
        tags: ['Reports'],
        summary: 'Export a report as CSV or PDF',
        parameters: [
          {
            name: 'type',
            in: 'path',
            required: true,
            schema: { type: 'string', enum: ['daily', 'weekly', 'monthly', 'agents', 'customers', 'tickets'] },
          },
          {
            name: 'format',
            in: 'query',
            schema: { type: 'string', enum: ['csv', 'pdf'], default: 'csv' },
          },
        ],
        responses: {
          200: { description: 'Downloadable CSV or PDF file' },
          429: { description: 'Rate limit exceeded' },
        },
      },
    },
    '/analytics/advanced': {
      get: {
        tags: ['Analytics'],
        summary: 'Retrieve 8-dimension advanced analytics (tickets, trends, resolution, agents, CSAT, priority, SLA, overdue)',
        parameters: [
          { name: 'range', in: 'query', schema: { type: 'string', enum: ['7d', '30d', '90d'], default: '30d' } },
        ],
        responses: { 200: { description: 'Advanced analytics payload' } },
      },
    },
    '/webhooks': {
      get: { tags: ['Webhooks'], summary: 'List configured webhooks', responses: { 200: { description: 'Webhooks list' } } },
      post: {
        tags: ['Webhooks'],
        summary: 'Register a new webhook endpoint',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/WebhookInput' } } },
        },
        responses: { 201: { description: 'Webhook created' } },
      },
    },
    '/webhooks/verify-signature': {
      post: {
        tags: ['Webhooks'],
        summary: 'Verify an HMAC-SHA256 webhook signature',
        responses: { 200: { description: 'Verification result ({ valid: boolean })' } },
      },
    },
    '/api-keys': {
      get: { tags: ['API Keys'], summary: 'List API keys (masked prefixes)', responses: { 200: { description: 'API keys list' } } },
      post: { tags: ['API Keys'], summary: 'Create a new API key', responses: { 201: { description: 'Raw API key returned once' } } },
    },
  },
};

module.exports = swaggerSpec;
