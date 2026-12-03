import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../hooks/useAuth';

export function ProtectedRoute({ setorOnly = false, adminOnly = false, allowPasswordChange = false }: {
  setorOnly?: boolean; adminOnly?: boolean; allowPasswordChange?: boolean;
}) {
  const { ready, user } = useAuth();
  const location = useLocation();
  if (!ready) return <div className="min-h-screen grid place-items-center" role="status">Verificando sessão…</div>;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  if (user.deveAlterarSenha && !allowPasswordChange) return <Navigate to="/alterar-senha" replace />;
  if (setorOnly && user.perfil !== 'SETOR') return <Navigate to="/403" replace />;
  if (adminOnly && user.perfil !== 'ADMIN') return <Navigate to="/403" replace />;
  return <Outlet />;
}
