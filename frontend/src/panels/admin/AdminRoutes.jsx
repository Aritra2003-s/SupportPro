import { lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import AdminLayout from '@/layouts/AdminLayout';

const Dashboard = lazy(() => import('@/pages/admin/Dashboard'));
const Tickets = lazy(() => import('@/pages/admin/Tickets'));
const CreateTicketPage = lazy(() => import('@/features/tickets/CreateTicketPage'));
const TicketDetailPage = lazy(() => import('@/features/tickets/TicketDetailPage'));
const Customers = lazy(() => import('@/pages/admin/Customers'));
const CustomerDetailPage = lazy(() => import('@/features/admin/customers/CustomerDetailPage'));
const Agents = lazy(() => import('@/pages/admin/Agents'));
const AgentDetailPage = lazy(() => import('@/features/admin/agents/AgentDetailPage'));
const Workflows = lazy(() => import('@/pages/admin/Workflows'));
const SLA = lazy(() => import('@/pages/admin/SLA'));
const Assignments = lazy(() => import('@/pages/admin/Assignments'));
const Escalations = lazy(() => import('@/pages/admin/Escalations'));
const Analytics = lazy(() => import('@/pages/admin/Analytics'));
const Reports = lazy(() => import('@/pages/admin/Reports'));
const AIAssistant = lazy(() => import('@/pages/admin/AIAssistant'));
const AIInsights = lazy(() => import('@/pages/admin/AIInsights'));
const KnowledgeBase = lazy(() => import('@/pages/admin/KnowledgeBase'));
const Notifications = lazy(() => import('@/pages/admin/Notifications'));
const Integrations = lazy(() => import('@/pages/admin/Integrations'));
const ActivityLogs = lazy(() => import('@/pages/admin/ActivityLogs'));
const Security = lazy(() => import('@/pages/admin/Security'));
const CategoryListPage = lazy(() => import('@/features/admin/categories/CategoryListPage'));
const Settings = lazy(() => import('@/pages/admin/Settings'));

export default function AdminRoutes() {
  return (
    <Routes>
      <Route element={<AdminLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="tickets" element={<Tickets />} />
        <Route path="tickets/new" element={<CreateTicketPage />} />
        <Route path="tickets/:id" element={<TicketDetailPage />} />
        <Route path="customers" element={<Customers />} />
        <Route path="customers/:id" element={<CustomerDetailPage />} />
        <Route path="agents" element={<Agents />} />
        <Route path="agents/:id" element={<AgentDetailPage />} />
        <Route path="workflows" element={<Workflows />} />
        <Route path="assignments" element={<Assignments />} />
        <Route path="sla" element={<SLA />} />
        <Route path="escalations" element={<Escalations />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="reports" element={<Reports />} />
        <Route path="ai-assistant" element={<AIAssistant />} />
        <Route path="ai-insights" element={<AIInsights />} />
        <Route path="knowledge-base" element={<KnowledgeBase />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="webhooks" element={<Integrations />} />
        <Route path="activity-logs" element={<ActivityLogs />} />
        <Route path="security" element={<Security />} />
        <Route path="categories" element={<CategoryListPage />} />
        <Route path="administration" element={<Navigate to="/admin/security" replace />} />
        <Route path="settings" element={<Settings />} />
      </Route>
    </Routes>
  );
}
