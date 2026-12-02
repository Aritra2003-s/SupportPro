import { lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import CustomerLayout from '@/layouts/CustomerLayout';

const Dashboard = lazy(() => import('@/pages/customer/Dashboard'));
const MyTickets = lazy(() => import('@/pages/customer/MyTickets'));
const CreateTicket = lazy(() => import('@/pages/customer/CreateTicket'));
const TicketDetails = lazy(() => import('@/pages/customer/TicketDetails'));
const TicketHistory = lazy(() => import('@/pages/customer/TicketHistory'));
const ConversationsPage = lazy(() => import('@/features/portal/ConversationsPage'));
const Profile = lazy(() => import('@/pages/customer/Profile'));
const Notifications = lazy(() => import('@/pages/customer/Notifications'));
const KnowledgeBase = lazy(() => import('@/pages/customer/KnowledgeBase'));
const AIAssistant = lazy(() => import('@/pages/customer/AIAssistant'));
const Settings = lazy(() => import('@/pages/customer/Settings'));

export default function CustomerRoutes() {
  return (
    <Routes>
      <Route element={<CustomerLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="tickets" element={<MyTickets />} />
        <Route path="create-ticket" element={<CreateTicket />} />
        <Route path="tickets/new" element={<CreateTicket />} />
        <Route path="tickets/:id" element={<TicketDetails />} />
        <Route path="history" element={<TicketHistory />} />
        <Route path="conversations" element={<ConversationsPage />} />
        <Route path="profile" element={<Profile />} />
        <Route path="notifications" element={<Notifications />} />
        <Route
          path="help-center"
          element={
            <KnowledgeBase
              title="Knowledge Base"
              subtitle="Find answers, guides, and troubleshooting steps."
            />
          }
        />
        <Route path="ai-assistant" element={<AIAssistant />} />
        <Route path="settings" element={<Settings />} />
      </Route>
    </Routes>
  );
}
