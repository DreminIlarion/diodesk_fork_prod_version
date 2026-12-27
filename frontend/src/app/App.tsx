import '@/shared/ui/workspace.css';


import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from '@/shared/theme/ThemeContext';
import Layout from '@/widgets/layout/Layout';
import ProtectedRoute from './router/ProtectedRoute';
import { Toaster } from '@/shared/ui/toaster';
import { Loader2 } from 'lucide-react';
import { NotificationsProvider } from '@/entities/notification/model/NotificationsContext';

const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center">
    <Loader2 className="w-12 h-12 text-[var(--accent)] animate-spin" />
  </div>
);

const LazyRoute = ({ children }: { children: React.ReactNode }) => (
  <Suspense fallback={<PageLoader />}>{children}</Suspense>
);

const LoginPage = lazy(() => import('@/pages/login/LoginPage'));
const RecoveryPage = lazy(() => import('@/pages/reset-password/RecoveryPage'));
const RegisterPage = lazy(() => import('@/pages/register/RegisterPage'));
const AnalyticsPage = lazy(() => import('@/pages/analytics/AnalyticsPage'));
const DashboardPage = lazy(() => import('@/pages/dashboard/DashboardPage'));
const TicketsPage = lazy(() => import('@/pages/tickets/TicketsPage'));
const NewTicketPage = lazy(() => import('@/pages/new-ticket/NewTicketPage'));
const TicketDetailPage = lazy(() => import('@/pages/ticket-detail/TicketDetailPage'));
const CounterpartiesPage = lazy(() => import('@/pages/counterparties/CounterpartiesPage'));
const NewCounterpartyPage = lazy(() => import('@/pages/new-counterparty/NewCounterpartyPage'));
const CounterpartyDetailPage = lazy(() => import('@/pages/counterparty-detail/CounterpartyDetailPage'));
const MyCompanyPage = lazy(() => import('@/pages/my-company/MyCompanyPage'));
const InvitationsPage = lazy(() => import('@/pages/invitations/InvitationsPage'));
const NotificationsPage = lazy(() => import('@/pages/notifications/NotificationsPage'));
const ProfilePage = lazy(() => import('@/pages/profile/ProfilePage'));
const SupportPage = lazy(() => import('@/pages/support/SupportPage'));

const ProjectsPage = lazy(() => import('@/pages/projects/ProjectsPage'));
const NewProjectPage = lazy(() => import('@/pages/new-project/NewProjectPage'));
const ProjectDetailPage = lazy(() => import('@/pages/project-detail/ProjectDetailPage'));
const ProjectStagesPage = lazy(() => import('@/pages/project-stages/ProjectStagesPage'));
const ProductsTab = lazy(() => import('@/pages/products/ProductsPage'));
const CreateProductPage = lazy(() => import('@/pages/create-product/CreateProductPage'));
const TaskEditorPage = lazy(() => import('@/pages/tasks/TaskEditorPage'));
const TaskDetailPage = lazy(() => import('@/pages/tasks/TaskDetailPage'));
const TasksPage = lazy(() => import('@/pages/tasks/TasksPage'));
const LurvDetailPage = lazy(() => import('@/pages/lurv-detail/LurvDetailPage'));
const FeedbacksPage = lazy(() => import('@/pages/feedbacks/FeedbacksPage'));

const WorkflowPage = lazy(() => import('@/pages/workflow/WorkflowPage'));
const GlobalPage = lazy(() => import('@/pages/global/GlobalPage'));


const PrivacyPolicyPage = lazy(() => import('@/pages/privacy-policy/PrivacyPolicyPage'));
const TermsPage = lazy(() => import('@/pages/terms/TermsPage'));


export default function App() {
  return (
    <NotificationsProvider>
      <ThemeProvider>
        <>
          <Routes>
            <Route path="/login" element={<LazyRoute><LoginPage /></LazyRoute>} />
            <Route path="/forgot-password" element={<LazyRoute><RecoveryPage /></LazyRoute>} />
            <Route path="/reset-password" element={<LazyRoute><RecoveryPage reset /></LazyRoute>} />
            <Route path="/auth/invite/accept" element={<LazyRoute><RegisterPage /></LazyRoute>} />

            <Route
              path="/privacy"
              element={
                <LazyRoute>
                  <PrivacyPolicyPage />
                </LazyRoute>
              }
            />

            <Route
              path="/terms"
              element={
                <LazyRoute>
                  <TermsPage />
                </LazyRoute>
              }
            />


            <Route
              path="/global"
              element={
                <LazyRoute>
                  <ProtectedRoute>
                    <GlobalPage />
                  </ProtectedRoute>
                </LazyRoute>
              }
            />
            <Route element={<Layout />}>
              <Route path="/analytics" element={<LazyRoute><AnalyticsPage /></LazyRoute>} />
              <Route path="/dashboard" element={<LazyRoute><DashboardPage /></LazyRoute>} />

              <Route path="/lurvs" element={<LazyRoute><LurvDetailPage /></LazyRoute>} />

              <Route path="/workflows" element={<LazyRoute><ProtectedRoute><WorkflowPage /></ProtectedRoute></LazyRoute>} />

              <Route path="/global" element={<LazyRoute><GlobalPage /></LazyRoute>} />




              <Route path="/tasks/new" element={<LazyRoute><ProtectedRoute><TaskEditorPage /></ProtectedRoute></LazyRoute>} />
              <Route path="/tasks/:taskId/edit" element={<LazyRoute><ProtectedRoute><TaskEditorPage /></ProtectedRoute></LazyRoute>} />
              <Route path="/tasks/:taskId" element={<LazyRoute><ProtectedRoute><TaskDetailPage /></ProtectedRoute></LazyRoute>} />
              <Route path="/tasks" element={<LazyRoute><ProtectedRoute><TasksPage /></ProtectedRoute></LazyRoute>} />
              <Route path="/tickets" element={<LazyRoute><TicketsPage /></LazyRoute>} />
              <Route path="/tickets/new" element={<LazyRoute><NewTicketPage /></LazyRoute>} />
              <Route path="/tickets/:ticketNumber" element={<LazyRoute><TicketDetailPage /></LazyRoute>} />
              <Route path="/counterparties" element={<LazyRoute><CounterpartiesPage /></LazyRoute>} />
              <Route path="/counterparties/new" element={<LazyRoute><NewCounterpartyPage /></LazyRoute>} />
              <Route path="/counterparties/:id" element={<LazyRoute><CounterpartyDetailPage /></LazyRoute>} />
              <Route path="/projects" element={<LazyRoute><ProjectsPage /></LazyRoute>} />
              <Route path="/projects/new" element={<LazyRoute><NewProjectPage /></LazyRoute>} />
              <Route path="/projects/:id" element={<LazyRoute><ProjectDetailPage /></LazyRoute>} />
              <Route
                path="/projects/:id/stages"
                element={
                  <LazyRoute>
                    <ProjectStagesPage />
                  </LazyRoute>
                }
              />
              <Route path="/my-company" element={<LazyRoute><ProtectedRoute><MyCompanyPage /></ProtectedRoute></LazyRoute>} />
              <Route path="/invitations" element={<LazyRoute><ProtectedRoute><InvitationsPage /></ProtectedRoute></LazyRoute>} />
              <Route path="/products" element={<LazyRoute><ProtectedRoute><ProductsTab /></ProtectedRoute></LazyRoute>} />
              <Route path="/products/:productId/edit" element={<LazyRoute><ProtectedRoute><CreateProductPage /></ProtectedRoute></LazyRoute>} />
              <Route path="/products/new" element={<LazyRoute><ProtectedRoute><CreateProductPage /></ProtectedRoute></LazyRoute>} />
              <Route path="/notifications" element={<LazyRoute><NotificationsPage /></LazyRoute>} />
              <Route path="/profile" element={<LazyRoute><ProfilePage /></LazyRoute>} />
              <Route path="/support" element={<LazyRoute><SupportPage /></LazyRoute>} />


              <Route path="/feedbacks" element={<LazyRoute><FeedbacksPage /></LazyRoute>} />
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
            </Route>
          </Routes>
          <Toaster />
        </>
      </ThemeProvider>
    </NotificationsProvider>
  );
}
