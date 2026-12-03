import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { AuthProvider } from './contexts/AuthProvider';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LoginPage } from './pages/LoginPage';
import { FeedPage } from './pages/FeedPage';
import { DetailPage } from './pages/DetailPage';
import { ManagementPage } from './pages/ManagementPage';
import { NewNoticePage } from './pages/NewNoticePage';
import { EditNoticePage } from './pages/EditNoticePage';
import { ForbiddenPage, NotFoundPage } from './pages/StatusPages';
import { RegisterPage } from './pages/RegisterPage';
import { ChangePasswordPage } from './pages/ChangePasswordPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminSectorsPage } from './pages/AdminSectorsPage';
import { AdminSectorFormPage } from './pages/AdminSectorFormPage';
import { AdminResponsiblePage } from './pages/AdminResponsiblePage';
import { AdminUsersPage } from './pages/AdminUsersPage';

export default function App() {
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: {
    staleTime: 30_000,
    retry: (failures, error) => failures < 1 && !(error instanceof Error && 'status' in error && error.status !== 0),
    refetchOnWindowFocus: false,
  } } }));
  return <QueryClientProvider client={queryClient}><BrowserRouter><AuthProvider>
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/cadastro" element={<RegisterPage />} />
      <Route path="/" element={<Navigate to="/avisos" replace />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/avisos" element={<FeedPage />} />
        <Route path="/avisos/:id" element={<DetailPage />} />
      </Route>
      <Route element={<ProtectedRoute allowPasswordChange />}>
        <Route path="/alterar-senha" element={<ChangePasswordPage />} />
      </Route>
      <Route element={<ProtectedRoute setorOnly />}>
        <Route path="/gerenciamento" element={<ManagementPage />} />
        <Route path="/gerenciamento/novo" element={<NewNoticePage />} />
        <Route path="/gerenciamento/:id/editar" element={<EditNoticePage />} />
      </Route>
      <Route element={<ProtectedRoute adminOnly />}>
        <Route path="/admin" element={<AdminDashboardPage />} />
        <Route path="/admin/setores" element={<AdminSectorsPage />} />
        <Route path="/admin/setores/novo" element={<AdminSectorFormPage />} />
        <Route path="/admin/setores/:id/editar" element={<AdminSectorFormPage />} />
        <Route path="/admin/responsaveis/novo" element={<AdminResponsiblePage />} />
        <Route path="/admin/usuarios" element={<AdminUsersPage />} />
      </Route>
      <Route path="/403" element={<ForbiddenPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  </AuthProvider></BrowserRouter></QueryClientProvider>;
}
