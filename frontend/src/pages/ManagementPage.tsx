import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, CalendarDays, Edit3, Eye, Plus, Trash2 } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { AppShell } from '../components/AppShell';
import { EmptyState, ErrorState, LoadingState, Notice } from '../components/Feedback';
import { Pagination } from '../components/Pagination';
import { useAuth } from '../hooks/useAuth';
import { noticesApi, noticeKeys } from '../features/avisos/api';
import { ConfirmDialog } from '../features/avisos/ConfirmDialog';
import { dateLabel } from '../lib/date';
import { errorMessage } from '../lib/http';
import type { AvisoResumo } from '../types/api';

export function ManagementPage() {
  const { user } = useAuth();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<AvisoResumo | null>(null);
  const [archiveError, setArchiveError] = useState('');
  const [success, setSuccess] = useState(typeof location.state === 'object' && location.state && 'message' in location.state
    && typeof location.state.message === 'string' ? location.state.message : '');
  const query = useQuery({ queryKey: noticeKeys.own(user!.id, page), queryFn: ({ signal }) => noticesApi.own(page, signal) });
  const sectors = useQuery({ queryKey: noticeKeys.sectors, queryFn: ({ signal }) => noticesApi.sectors(signal), staleTime: 5 * 60_000 });
  const sectorName = sectors.data?.data.find((item) => item.id === user?.setorId)?.nome;
  const archive = useMutation({ mutationFn: noticesApi.archive,
    onSuccess: async () => {
      setSelected(null); setArchiveError(''); setSuccess('Aviso excluído com sucesso.');
      if (query.data?.data.length === 1 && page > 1) setPage(page - 1);
      await queryClient.invalidateQueries({ queryKey: noticeKeys.all });
    },
    onError: (error) => setArchiveError(errorMessage(error)),
  });
  const choose = (notice: AvisoResumo) => { setArchiveError(''); setSelected(notice); };

  return <AppShell title="Gerenciar avisos" eyebrow="ÁREA DO SETOR">
    <div className="management-intro"><p>{sectorName ? `Comunicados ativos de ${sectorName}.` : 'Acompanhe e atualize os comunicados do seu setor.'}</p>
      <Link className="btn btn-primary" to="/gerenciamento/novo"><Plus size={18} /> Publicar novo aviso</Link></div>
    {success && <Notice>{success}</Notice>}
    <div className="management-heading"><div><span className="eyebrow">PUBLICAÇÕES ATIVAS</span><h2>{query.isLoading ? 'Carregando…' : `${query.data?.pagination.total || 0} aviso${query.data?.pagination.total === 1 ? '' : 's'}`}</h2></div><span>Somente avisos do seu setor</span></div>
    {query.isLoading ? <LoadingState label="Carregando avisos do setor…" /> : query.isError ? <ErrorState error={query.error} retry={() => void query.refetch()} />
      : query.data?.data.length ? <div className="management-list">
        <div className="management-head"><span>COMUNICADO</span><span>CATEGORIA</span><span>PUBLICAÇÃO</span><span>AÇÕES</span></div>
        {query.data.data.map((notice) => <article className="management-row" key={notice.id}>
          <div className="management-title"><strong>{notice.titulo}</strong><small>{notice.resumo}</small></div>
          <span className="category-pill">{notice.categoria.nome}</span><span className="management-date"><CalendarDays size={15} />{dateLabel(notice.dataPublicacao)}</span>
          <div className="management-actions"><Link to={`/avisos/${notice.id}`} state={{ from: '/gerenciamento' }} aria-label={`Ver ${notice.titulo}`} title="Ver aviso"><Eye size={18} /></Link>
            <Link to={`/gerenciamento/${notice.id}/editar`} aria-label={`Editar ${notice.titulo}`} title="Editar aviso"><Edit3 size={18} /></Link>
            <button aria-label={`Excluir ${notice.titulo}`} title="Excluir aviso" onClick={() => choose(notice)}><Trash2 size={18} /></button></div>
        </article>)}</div>
        : <EmptyState title="Nenhum aviso publicado" action={<Link className="btn btn-primary mt-5" to="/gerenciamento/novo">Publicar primeiro aviso <ArrowUpRight size={17} /></Link>}>Seu setor ainda não possui comunicados ativos.</EmptyState>}
    {query.data && <Pagination page={query.data.pagination.page} totalPages={query.data.pagination.totalPages} total={query.data.pagination.total} onPage={setPage} />}
    {selected && <ConfirmDialog title={selected.titulo} busy={archive.isPending} error={archiveError}
      onCancel={() => { if (!archive.isPending) setSelected(null); }} onConfirm={() => archive.mutate(selected.id)} />}
  </AppShell>;
}
