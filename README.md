# 🚀 SupportPro – AI-Powered Customer Support Management Platform

### Smarter Support. Happier Customers.

**SupportPro** is a full-stack, AI-powered customer support and ticket management platform built using the MERN stack. It helps businesses streamline customer support operations through centralized ticket management, role-based dashboards, real-time communication, automated workflows, SLA monitoring, and AI-assisted support.

The platform provides dedicated workspaces for **Administrators, Support Agents, and Customers**, enabling teams to manage support requests efficiently, improve response times, and deliver a better customer experience.

---

## ✨ Key Features

### 1. 🎫 Advanced Ticket Management
- Create, update, assign, resolve, close, and reopen support tickets.
- Unique ticket ID generation.
- Multiple ticket priorities: Low, Medium, High, and Urgent.
- Ticket statuses: Open, In Progress, Resolved, Closed, Reopened, and Escalated.
- Table and Kanban ticket views.
- Search, filtering, sorting, and server-side pagination.
- Bulk ticket assignment and status updates.
- Complete ticket activity timeline.
- Public replies and private internal notes.
- File attachments and ticket history.

### 2. 👥 Role-Based Access Control

SupportPro includes three independent role-based portals.

**Admin Portal**
- Monitor overall support operations.
- Manage customers and support agents.
- Assign and manage tickets.
- Configure SLA policies and workflow rules.
- Monitor agent performance.
- Access analytics and business reports.
- Manage knowledge base articles.
- Review audit logs and system activities.
- Manage integrations and API keys.

**Agent Workspace**
- View assigned tickets and workloads.
- Manage ticket status and priorities.
- Communicate with customers in real time.
- Add internal notes and public replies.
- Access AI-powered reply suggestions.
- Search knowledge base articles.
- Monitor personal performance and activity.

**Customer Portal**
- Register and manage customer accounts.
- Create new support tickets.
- Track ticket status in real time.
- Communicate with support agents.
- View ticket history.
- Access the knowledge base.
- Use the AI support assistant.
- Receive notifications and submit feedback.

### 3. ⚡ Real-Time Communication
- Real-time updates using Socket.IO.
- Live ticket creation and assignment notifications.
- Real-time ticket status updates.
- Instant customer-agent messaging.
- Persistent notifications with unread counters.
- Agent online/offline presence.
- Authorized ticket-based communication rooms.

### 4. 🤖 AI-Powered Support Assistant
- Automatic ticket classification.
- AI-based priority suggestions.
- Customer sentiment analysis.
- Ticket summarization.
- Suggested customer replies.
- Duplicate ticket detection.
- AI-powered customer support chatbot.
- AI insights for administrators.
- Human approval before applying AI-generated suggestions.

### 5. ⏱️ SLA & Workflow Automation
- Configurable SLA policies.
- First-response and resolution deadlines.
- Business-hours configuration.
- Automatic overdue ticket detection.
- SLA breach notifications.
- Ticket escalation management.
- Configurable workflow automation rules.
- Scheduled SLA monitoring using node-cron.

### 6. 📊 Analytics & Reporting
- Overall ticket statistics.
- Daily ticket trends.
- Resolution and first-response time analysis.
- Agent performance leaderboard.
- Customer satisfaction (CSAT) distribution.
- Priority-wise ticket breakdown.
- SLA compliance monitoring.
- Overdue ticket tracking.
- CSV and PDF report exports.

### 7. 🔐 Security & Integrations
- JWT-based authentication.
- Password hashing with bcryptjs.
- Role-based authorization.
- API key authentication.
- Rate limiting and security middleware.
- Input validation using Joi.
- HMAC-SHA256 signed webhooks.
- Webhook delivery logs and retry mechanism.
- Swagger / OpenAPI 3.0 API documentation.

---

## 🛠️ Technology Stack

### Frontend
| Technology | Purpose |
|---|---|
| React 19 | Frontend UI development |
| Vite 8 | Development server and build tool |
| Tailwind CSS | Styling and responsive layouts |
| Radix UI | Accessible UI primitives |
| Redux Toolkit | Global state management |
| React Router 7 | Client-side routing |
| React Hook Form | Form management |
| Zod | Frontend schema validation |
| Recharts | Analytics and data visualization |
| Socket.IO Client | Real-time communication |
| Axios | HTTP requests and API integration |
| Lucide React | Icons |

### Backend
| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express 5 | REST API development |
| MongoDB | NoSQL database |
| Mongoose 9 | MongoDB object modeling |
| Socket.IO 4 | Real-time communication |
| JWT | Authentication and authorization |
| bcryptjs | Password hashing |
| Joi | Backend request validation |
| Helmet | HTTP security headers |
| CORS | Cross-origin resource sharing |
| express-rate-limit | API rate limiting |
| express-mongo-sanitize | NoSQL injection protection |
| HPP | HTTP parameter pollution protection |
| node-cron | Scheduled background jobs |
| Nodemailer | Email notifications |
| Multer | File upload handling |
| Cloudinary | Cloud file storage |
| OpenAI SDK | AI-powered support features |
| PDFKit | PDF report generation |
| Swagger UI Express | API documentation |

### Development & Deployment
- Git and GitHub – Version control
- Docker – Containerization
- Docker Compose – Multi-container deployment
- Postman – API testing
- Swagger / OpenAPI – API documentation

---

## 🏗️ System Architecture

SupportPro follows a role-based architecture with a shared backend and centralized MongoDB database.

```text
                    SUPPORTPRO PLATFORM
                            |
                     Authentication
                            |
              Role-Based Access Control
                            |
          +-----------------+-----------------+
          |                 |                 |
       ADMIN              AGENT           CUSTOMER
          |                 |                 |
     Admin Panel       Agent Workspace    Customer Portal
          |                 |                 |
          +-----------------+-----------------+
                            |
                    REST API / Socket.IO
                            |
                    Node.js + Express
                            |
          +-----------------+-----------------+
          |                 |                 |
      Controllers        Services         Middleware
          |                 |                 |
          +-----------------+-----------------+
                            |
                    MongoDB + Mongoose
                            |
          +-----------------+-----------------+
          |                 |                 |
       Tickets           Users          Notifications
          |                 |                 |
       Messages         Audit Logs       Workflows
```

---

## 📁 Project Structure

```text
SupportPro/
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── jobs/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── seeders/
│   │   ├── services/
│   │   ├── utils/
│   │   └── validators/
│   │
│   ├── tests/
│   ├── postman/
│   ├── app.js
│   ├── server.js
│   ├── Dockerfile
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── app/
│   │   ├── components/
│   │   ├── features/
│   │   ├── panels/
│   │   │   ├── admin/
│   │   │   ├── agent/
│   │   │   └── customer/
│   │   ├── hooks/
│   │   ├── providers/
│   │   ├── routes/
│   │   └── utils/
│   │
│   ├── Dockerfile
│   └── package.json
│
├── docker-compose.yml
└── README.md
```

---

## 🚀 Future Enhancements

Potential areas for future development:

- Advanced AI-powered customer support automation.
- Multi-language customer support.
- Advanced SLA prediction and performance insights.
- Additional third-party CRM integrations.
- Scalable multi-instance real-time infrastructure.
- Advanced customer feedback and satisfaction analysis.
- 
---

## 👨‍💻 Author

**Aritra Sarkar**

- GitHub: [@Aritra2003-s](https://github.com/Aritra2003-s)

---

## 📄 License

This project is currently available for educational and portfolio purposes. Add a `LICENSE` file to the repository if you intend to distribute it under a specific open-source license.

---

<p align="center">
  <strong>SupportPro – Smarter Support. Happier Customers.</strong>
  <br/>
  Built with ❤️ using the MERN Stack.
</p>
