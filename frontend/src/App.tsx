import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import { EmptyState } from './components/ui';
import { AuthProvider } from './context/AuthContext';
import ApiKeys from './pages/ApiKeys';
import AuditLogs from './pages/AuditLogs';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import Projects from './pages/Projects';
import Providers from './pages/Providers';

function NotFound() {
  return (
    <div className="panel">
      <EmptyState
        title="Page not found"
        action={
          <Link to="/dashboard" className="btn-primary">
            Back to overview
          </Link>
        }
      >
        The address does not match any page in the dashboard.
      </EmptyState>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/*"
            element={
              <ProtectedRoute>
                <Layout>
                  <Routes>
                    <Route path="/" element={<Navigate to="/dashboard" replace />} />
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/projects" element={<Projects />} />
                    <Route path="/projects/:projectId/api-keys" element={<ApiKeys />} />
                    <Route path="/projects/:projectId/providers" element={<Providers />} />
                    <Route path="/audit-logs" element={<AuditLogs />} />
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </Layout>
              </ProtectedRoute>
            }
          />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
