<<<<<<< HEAD
# SupportPro — Enterprise AI-Powered Support Ticket Management System

SupportPro is a full-stack MERN enterprise customer support and ticketing platform featuring role-based portals (Admin, Support Agent, and Customer), real-time Socket.IO messaging, configurable SLA & workflow automation, OpenAI-powered ticket triage and assistance, advanced 8-dimension analytics with CSV/PDF reporting, HMAC-signed webhooks with retries, scoped API keys, and interactive Swagger/OpenAPI documentation.

---

## Table of Contents

- [Core Features](#core-features)
- [Role-Based Portals](#role-based-portals)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Backend Setup](#backend-setup)
  - [Frontend Setup](#frontend-setup)
  - [Docker Deployment](#docker-deployment)
- [Default Accounts (After Seeding)](#default-accounts-after-seeding)
- [API Documentation & Integrations](#api-documentation--integrations)
- [Testing & Build](#testing--build)

---

## Core Features

### 1. Ticket Management System
- Full ticket lifecycle (`OPEN` → `IN_PROGRESS` → `RESOLVED` → `CLOSED`, plus `REOPENED` and `ESCALATED`).
- **Table & Kanban Views**, multi-field search (Ticket ID, subject, category, customer name/email), filtering, sorting, and server-side pagination.
- **Bulk Operations**: Bulk agent assignment and bulk status updates.
- **Ticket Conversations & Activity Timeline**: Public customer/agent replies, private internal agent notes (never exposed to customers), file attachments via Multer/Cloudinary, and full audit history (`ActivityLog`).

### 2. Customer & Agent Management
- **Customer Management**: Server-side paginated customer directory, duplicate email validation, block/unblock controls, customer ticket statistics via MongoDB aggregation, and detailed customer activity profiles.
- **Agent Management**: Agent directory, availability status (`available`, `busy`, `offline`), workload & capacity tracking, performance metrics, and optional **round-robin / capacity-aware auto-assignment** considering active status and category skills.

### 3. Workflow & SLA Management
- Backend-enforced status transition state machine preventing invalid transitions.
- Configurable **SLA Policies** (`SlaPolicy`) by priority (`URGENT`, `HIGH`, `MEDIUM`, `LOW`) for first response and resolution deadlines, plus business hours and escalation rules.
- Automated `node-cron` SLA checker (`src/jobs/slaChecker.js`) that detects overdue/breached tickets and notifies assigned agents and administrators.
- Configurable **Workflow Rules** (`WorkflowRule`) with execution logs.

### 4. Real-Time Communication (Socket.IO)
- JWT-authenticated Socket.IO connections with room-level authorization (customers cannot join other customers' ticket rooms).
- Real-time events: `ticket:created`, `ticket:updated`, `ticket:assigned`, `ticket:statusChanged`, `message:new`, `notification:new`, `notification:read`, `agent:online`, and `agent:offline`.
- Persistent MongoDB notifications with live unread counters.

### 5. AI-Powered Support Assistant (OpenAI)
- **Automatic Ticket Triage**: Structured classification, priority prediction, sentiment analysis, ticket summarization, and suggested next action (`POST /api/v1/ai/analyze-ticket`) validated with Joi schemas.
- **Agent Assist**: Editable AI reply suggestions (`POST /api/v1/ai/suggest-reply`) and duplicate ticket detection (`POST /api/v1/ai/duplicates`) with human-in-the-loop approval before applying changes.
- **Customer Support Chatbot**: Self-service conversational assistant (`/dashboard/ai-assistant`).
- **AI Insights & Governance**: Admin AI Insights Dashboard (`/admin/ai-assistant`), daily per-user usage limits (`AI_DAILY_LIMIT`), route rate limiting (`aiLimiter`), and MongoDB `aiLogs` auditing. Credentials remain strictly server-side.

### 6. Analytics, Reports & API Integrations
- **8-Dimension Analytics** (`GET /api/v1/analytics/advanced`): Total ticket metrics, daily trends, resolution & first-response time by priority, agent leaderboard, Customer Satisfaction (CSAT) distribution, priority breakdown, SLA compliance, and overdue ticket tracking.
- **Reports & Export**: Daily, Weekly, Monthly, Agent Performance, Customer, and Ticket reports (`GET /api/v1/reports/:type`) with rate-limited **CSV** and **PDF** (`pdfkit`) exports (`GET /api/v1/reports/:type/export?format=csv|pdf`).
- **Webhooks & Security**: Outgoing webhooks for `ticket.created`, `ticket.updated`, `ticket.assigned`, `ticket.resolved`, `ticket.closed`, and `comment.added` with HMAC-SHA256 signing (`X-SupportPro-Signature`), exponential-backoff retries, delivery logs, manual retry, and signature verification (`POST /api/v1/webhooks/verify-signature`).
- **API Key Authentication**: Scoped `X-API-Key` authentication (`sp_live_...` keys stored as SHA-256 hashes) managed from the Admin Panel (`/admin/webhooks`).
- **Swagger / OpenAPI 3.0**: Interactive API documentation served at `/api-docs` and raw spec at `/api-docs.json`.

---

## Role-Based Portals & Architecture

All three panels are separate, role-locked frontend experiences sharing one authentication system, Express/Socket.IO backend, business logic layer, and MongoDB database:

```text
Authentication System (Login • Register • JWT • Role-based Redirect)
  ├── ADMIN    ──▶ /admin/*  (Admin Dashboard — 14 pages)
  ├── AGENT    ──▶ /agent/*  (Agent Workspace — 11 pages)
  └── CUSTOMER ──▶ /user/*   (Customer Portal — 9 pages)
        │
        ▼
Shared Backend (Node.js + Express.js)
  Authentication • Authorization • REST APIs • Socket.IO • AI Services • SLA/Workflows
        │
        ▼
MongoDB Database
  Users • Tickets • Messages • Notifications • Workflows • Audit Logs
```

| Portal | Base Route | Role | Key Capabilities |
|---|---|---|---|
| **Admin Portal** | `/admin/*` | `ADMIN` | Admin dashboard, all tickets, customers, agents, workflows, SLA management, analytics & CSV/PDF reports, AI insights, knowledge base, notifications, integrations & API keys, activity logs, security & permissions, system settings |
| **Agent Workspace** | `/agent/*` | `AGENT` | Agent dashboard, assigned & authorized tickets, conversations, customers, knowledge base, AI assistant, notifications, personal performance & reports, profile & settings |
| **Customer Portal** | `/user/*` | `CUSTOMER` | Customer dashboard (`/user/dashboard`), my tickets, create ticket, ticket history, knowledge base, AI support assistant, notifications, my profile & account settings |

---

## Tech Stack

- **Frontend:** React 19, Vite 8, Tailwind CSS, Radix UI / Shadcn-style components, Redux Toolkit, React Router 7, React Hook Form + Zod, Recharts, Socket.IO Client, Axios, Lucide React
- **Backend:** Node.js, Express 5, MongoDB & Mongoose 9, Socket.IO 4, JWT (`jsonwebtoken`) & `bcryptjs`, Joi validation, Helmet, CORS, `express-rate-limit`, `express-mongo-sanitize`, `hpp`, `node-cron`, Nodemailer, Multer & Cloudinary, OpenAI SDK, PDFKit, Swagger UI Express

---

## Project Structure

```text
Customer Support MERN/
├── backend/
│   ├── server.js                  # HTTP server, MongoDB connection, Socket.IO & SLA cron bootstrap
│   ├── app.js                     # Express middleware, Swagger UI (/api-docs), API routes & error handler
│   ├── Dockerfile
│   ├── package.json
│   ├── postman/                   # Postman collection exports
│   ├── tests/
│   │   └── smoke.test.js          # Node test runner smoke tests
│   └── src/
│       ├── config/                # db.js, cloudinary.js, openai.js, socket.js, swagger.js
│       ├── controllers/           # HTTP route handlers
│       ├── jobs/                  # slaChecker.js scheduled SLA monitor
│       ├── middleware/            # authenticate (JWT + X-API-Key), authorize (RBAC), rateLimiter, validate, upload, errorHandler
│       ├── models/                # Mongoose schemas (Ticket, User, Comment, ApiKey, Webhook, WebhookLog, AiLog, SlaPolicy, WorkflowRule, etc.)
│       ├── routes/                # /api/v1 route modules
│       ├── seeders/               # seed.js initial data seeder
│       ├── services/              # Business logic (ticket, ai, analytics, report, webhook, sla, workflow, notification, etc.)
│       ├── utils/                 # ApiError, ApiResponse, asyncHandler, constants, paginate, tokenUtils
│       └── validators/            # Joi request schemas
├── frontend/
│   ├── Dockerfile
│   ├── package.json
│   └── src/
│       ├── api/                   # Axios instance & domain API clients
│       ├── app/                   # Redux store
│       ├── components/            # Common UI, layouts (Admin/Agent/User), Shadcn/Radix primitives
│       ├── features/              # Shared feature modules (auth, tickets, notifications, profile, etc.)
│       ├── panels/                # Independent role-based panel modules
│       │   ├── admin/             # AdminRoutes.jsx & adminNav.js
│       │   ├── agent/             # AgentRoutes.jsx & agentNav.js
│       │   └── customer/          # CustomerRoutes.jsx & customerNav.js
│       ├── hooks/                 # useAuth, useDebounce
│       ├── providers/             # SocketProvider
│       ├── routes/                # AppRoutes & ProtectedRoute
│       └── utils/                 # constants, formatters
├── docker-compose.yml
└── README.md
```

---

## Getting Started

### Prerequisites

- **Node.js** 18+ (Node 20+ recommended)
- **MongoDB** (local instance or MongoDB Atlas cluster)

### Backend Setup

```bash
cd backend
cp .env.example .env
npm install
```

Configure `backend/.env` with your environment variables:

| Variable | Description | Default / Example |
|---|---|---|
| `NODE_ENV` | Runtime environment | `development` |
| `PORT` | Backend HTTP port | `5000` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://localhost:27017/supportpro` |
| `JWT_ACCESS_SECRET` | Secret for signing access tokens | Required |
| `JWT_REFRESH_SECRET` | Secret for signing refresh tokens | Required |
| `JWT_ACCESS_EXPIRES` | Access token TTL | `15m` |
| `JWT_REFRESH_EXPIRES` | Refresh token TTL | `7d` |
| `CLIENT_URL` | Frontend origin for CORS & Socket.IO | `http://localhost:5173` |
| `OPENAI_API_KEY` | OpenAI API key (optional in dev; falls back cleanly if unset) | `sk-...` |
| `AI_DAILY_LIMIT` | Optional daily AI requests per user | `50` |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name (optional; local disk fallback supported) | `your_cloud_name` |
| `CLOUDINARY_API_KEY` | Cloudinary API key | `your_api_key` |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret | `your_api_secret` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `FROM_EMAIL` | Email notification settings | Optional |

Seed initial data and start the backend:

```bash
npm run seed
npm run dev        # Starts Express + Socket.IO on http://localhost:5000
```

### Frontend Setup

```bash
cd frontend
cp .env.example .env
npm install
npm run dev        # Starts Vite dev server on http://localhost:5173
```

`frontend/.env` variables:

```env
VITE_API_URL=http://localhost:5000/api/v1
VITE_SOCKET_URL=http://localhost:5000
VITE_APP_NAME=SupportPro
```

### Docker Deployment

```bash
docker compose up --build -d
```

- **Frontend:** `http://localhost:3000`
- **Backend Health:** `http://localhost:5000/api/v1/health`
- **Swagger UI:** `http://localhost:5000/api-docs`

---

## Default Accounts (After Seeding)

| Role | Email | Password |
|---|---|---|
| `ADMIN` | `admin@supportpro.com` | `Admin@123` |
| `AGENT` | `agent1@supportpro.com` | `Agent@123` |
| `AGENT` | `agent2@supportpro.com` | `Agent@123` |
| `CUSTOMER` | `customer1@supportpro.com` | `Customer@123` |
| `CUSTOMER` | `customer2@supportpro.com` | `Customer@123` |

---

## API Documentation & Integrations

- **Swagger UI:** `http://localhost:5000/api-docs`
- **OpenAPI 3.0 JSON:** `http://localhost:5000/api-docs.json`
- **Health Check:** `GET /health` or `GET /api/v1/health`
- **Primary Route Groups (`/api/v1`):**
  - `/auth` — Registration, login, refresh token, password reset
  - `/tickets` — CRUD, status transitions, assignment, bulk actions, activity timeline, CSAT
  - `/comments` — Public replies and staff-only internal notes
  - `/users` — Customer & agent management, availability, workload & performance
  - `/categories`, `/knowledge-articles`, `/canned-responses`, `/settings`
  - `/workflows` — Automated workflow rules & logs
  - `/analytics` — Role dashboards, 8-dimension advanced analytics (`/advanced`)
  - `/reports` — Report generation (`/:type`) and CSV/PDF export (`/:type/export`)
  - `/ai` — Ticket triage, reply suggestions, duplicate detection, chatbot, AI insights
  - `/webhooks` — Webhook registration, test delivery, logs, retries, HMAC signature verification
  - `/api-keys` — External REST API key lifecycle (`X-API-Key` header support)
  - `/notifications`, `/upload`

---

## Testing & Build

Run backend smoke tests:

```bash
cd backend
npm test
```

Build the frontend for production:

```bash
cd frontend
npm run build
```
=======
# SupportPro
>>>>>>> 3acec946fa61ee21a1d383e9f1342f46755dfe4b
