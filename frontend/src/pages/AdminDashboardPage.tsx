import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { Building2, FileText, Plus, Users } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { ErrorState, LoadingState } from '../components/Feedback';
import { adminApi, adminKeys } from '../features/admin/api';

export function AdminDashboardPage() {
  const query = useQuery({ queryKey: adminKeys.dashboard, queryFn: ({ signal }) => adminApi.dashboard(signal) });
  return <AppShell title="Painel administrativo" eyebrow="ADMINISTRAÇÃO INSTITUCIONAL">
    <p className="page-intro">Gerencie setores, responsáveis e contas da comunidade universitária.</p>
    {query.isLoading ? <LoadingState label="Carregando indicadores…" /> : query.isError ? <ErrorState error={query.error} retry={() => void query.refetch()} /> : query.data && <div className="admin-metrics">
      {[
        { label: 'Alunos cadastrados', count: query.data.alunos, Icon: Users },
        { label: 'Responsáveis', count: query.data.responsaveis, Icon: Users },
        { label: 'Setores ativos', count: query.data.setoresAtivos, Icon: Building2 },
        { label: 'Setores inativos', count: query.data.setoresInativos, Icon: Building2 },
        { label: 'Avisos publicados', count: query.data.avisosPublicados, Icon: FileText },
      ].map(({ label, count, Icon }) => <div className="admin-metric" key={label}><Icon size={21} /><span>{label}</span><strong>{count}</strong></div>)}
    </div>}
    <div className="admin-shortcuts"><Link className="btn btn-primary" to="/admin/setores/novo"><Plus size={17} /> Cadastrar setor</Link>
      <Link className="btn btn-secondary" to="/admin/responsaveis/novo">Cadastrar responsável</Link>
      <Link className="btn btn-secondary" to="/admin/usuarios">Gerenciar usuários</Link></div>
  </AppShell>;
}
