import { lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import AgentLayout from '@/layouts/AgentLayout';

const Dashboard = lazy(() => import('@/pages/agent/Dashboard'));
const AssignedTickets = lazy(() => import('@/pages/agent/AssignedTickets'));
const AuthorizedTickets = lazy(() => import('@/pages/agent/AuthorizedTickets'));
const TicketDetailPage = lazy(() => import('@/features/tickets/TicketDetailPage'));
const TicketConversation = lazy(() => import('@/pages/agent/TicketConversation'));
const Customers = lazy(() => import('@/pages/agent/Customers'));
const CustomerDetailPage = lazy(() => import('@/features/admin/customers/CustomerDetailPage'));
const InternalNotesPage = lazy(() => import('@/features/agent/InternalNotesPage'));
const KnowledgeBase = lazy(() => import('@/pages/agent/KnowledgeBase'));
const AIAssistant = lazy(() => import('@/pages/agent/AIAssistant'));
const Notifications = lazy(() => import('@/pages/agent/Notifications'));
const Performance = lazy(() => import('@/pages/agent/Performance'));
const Profile = lazy(() => import('@/pages/agent/Profile'));
const Settings = lazy(() => import('@/pages/agent/Settings'));

export default function AgentRoutes() {
  return (
    <Routes>
      <Route element={<AgentLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="tickets" element={<AssignedTickets />} />
        <Route path="authorized-tickets" element={<AuthorizedTickets />} />
        <Route path="tickets/:id" element={<TicketDetailPage />} />
        <Route path="conversations" element={<TicketConversation />} />
        <Route path="customers" element={<Customers />} />
        <Route path="customers/:id" element={<CustomerDetailPage />} />
        <Route path="internal-notes" element={<InternalNotesPage />} />
        <Route path="knowledge-base" element={<KnowledgeBase />} />
        <Route path="ai-assistant" element={<AIAssistant />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="performance" element={<Performance />} />
        <Route path="profile" element={<Profile />} />
        <Route path="settings" element={<Settings />} />
      </Route>
    </Routes>
  );
}
