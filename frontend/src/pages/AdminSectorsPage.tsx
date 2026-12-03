import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useLocation } from 'react-router';
import { Plus } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { EmptyState, ErrorState, LoadingState, Notice } from '../components/Feedback';
import { Pagination } from '../components/Pagination';
import { adminApi, adminKeys } from '../features/admin/api';
import type { AdminSector } from '../features/admin/api';
import { AdminConfirmDialog } from '../features/admin/AdminConfirmDialog';
import { errorMessage } from '../lib/http';

export function AdminSectorsPage() {
  const client = useQueryClient();
  const location = useLocation();
  const [page, setPage] = useState(1);
  const [active, setActive] = useState('');
  const [selected, setSelected] = useState<AdminSector | null>(null);
  const [message, setMessage] = useState(typeof location.state === 'object' && location.state && 'message' in location.state && typeof location.state.message === 'string' ? location.state.message : '');
  const [failure, setFailure] = useState('');
  const query = useQuery({ queryKey: adminKeys.sectors(page, active),
    queryFn: ({ signal }) => adminApi.sectors(page, active, signal) });
  const mutation = useMutation({ mutationFn: ({ id, ativo }: { id: string; ativo: boolean }) => adminApi.sectorStatus(id, ativo),
    onSuccess: async () => { setSelected(null); setFailure(''); setMessage('Estado do setor atualizado.');
      await client.invalidateQueries({ queryKey: adminKeys.all }); },
    onError: (error) => setFailure(errorMessage(error)) });
  return <AppShell title="Gerenciar setores" eyebrow="ADMINISTRAÇÃO INSTITUCIONAL">
    <div className="admin-toolbar"><p>Cadastre unidades e controle o acesso institucional.</p><Link className="btn btn-primary" to="/admin/setores/novo"><Plus size={17} /> Novo setor</Link></div>
    {message && <Notice>{message}</Notice>}{failure && <Notice tone="error">{failure}</Notice>}
    <div className="admin-filter"><label htmlFor="sector-active">Estado</label><select id="sector-active" value={active} onChange={(event) => { setActive(event.target.value); setPage(1); }}>
      <option value="">Todos</option><option value="true">Ativos</option><option value="false">Inativos</option></select></div>
    {query.isLoading ? <LoadingState label="Carregando setores…" /> : query.isError ? <ErrorState error={query.error} retry={() => void query.refetch()} />
      : query.data?.data.length ? <div className="admin-list">{query.data.data.map((sector) => <article className="admin-list-row" key={sector.id}>
        <div><strong>{sector.nome}</strong><small>{sector.sigla} · {sector.totalResponsaveis} responsáveis · {sector.totalAvisos} avisos</small></div>
        <span className={`status-pill ${sector.ativo ? 'status-active' : 'status-inactive'}`}>{sector.ativo ? 'Ativo' : 'Inativo'}</span>
        <div className="admin-row-actions"><Link className="btn btn-secondary" to={`/admin/setores/${sector.id}/editar`}>Editar</Link>
          <button className="btn btn-secondary" onClick={() => { setFailure(''); setSelected(sector); }}>{sector.ativo ? 'Desativar' : 'Reativar'}</button></div>
      </article>)}</div> : <EmptyState title="Nenhum setor encontrado">Cadastre um setor ou ajuste o filtro.</EmptyState>}
    {query.data && <Pagination page={query.data.pagination.page} totalPages={query.data.pagination.totalPages} total={query.data.pagination.total} onPage={setPage} />}
    {selected && <AdminConfirmDialog title={selected.ativo ? 'Desativar setor?' : 'Reativar setor?'}
      description={selected.ativo ? `Responsáveis de ${selected.nome} perderão o acesso até a reativação. Os avisos publicados permanecerão disponíveis.` : `Reativar ${selected.nome}? Contas individualmente desativadas continuarão inativas.`}
      confirmLabel={selected.ativo ? 'Confirmar desativação' : 'Confirmar reativação'} busy={mutation.isPending} error={failure}
      onCancel={() => setSelected(null)} onConfirm={() => mutation.mutate({ id: selected.id, ativo: !selected.ativo })} />}
  </AppShell>;
}
