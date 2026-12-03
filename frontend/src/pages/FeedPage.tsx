import { useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, BookOpenText } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { AppShell } from '../components/AppShell';
import { EmptyState, ErrorState, LoadingState } from '../components/Feedback';
import { Pagination } from '../components/Pagination';
import { useAuth } from '../hooks/useAuth';
import { noticesApi, noticeKeys } from '../features/avisos/api';
import { FilterPanel } from '../features/avisos/FilterPanel';
import { NoticeCard } from '../features/avisos/NoticeCard';
import { SearchBar } from '../features/avisos/SearchBar';
import type { ListFilters } from '../types/api';

function positive(value: string | null, fallback: number): number {
  const number = Number(value);
  return value && Number.isSafeInteger(number) && number > 0 ? number : fallback;
}

export function FeedPage() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const filters: ListFilters = {
    q: params.get('q') || undefined, setorId: params.get('setorId') || undefined,
    categoriaId: params.get('categoriaId') || undefined,
    dataInicio: params.get('dataInicio') || undefined, dataFim: params.get('dataFim') || undefined,
    page: positive(params.get('page'), 1), pageSize: positive(params.get('pageSize'), 20),
  };
  const update = useCallback((next: ListFilters) => {
    const result = new URLSearchParams();
    for (const [key, value] of Object.entries(next)) {
      if (value !== undefined && value !== '' && !(key === 'page' && value === 1) && !(key === 'pageSize' && value === 20)) result.set(key, String(value));
    }
    setParams(result, { replace: true });
  }, [setParams]);
  const search = useCallback((q: string) => {
    const result = new URLSearchParams(window.location.search);
    if (q) result.set('q', q); else result.delete('q');
    result.delete('page');
    setParams(result, { replace: true });
  }, [setParams]);
  const list = useQuery({ queryKey: noticeKeys.list(user!.id, filters),
    queryFn: ({ signal }) => noticesApi.list(filters, signal) });
  const sectors = useQuery({ queryKey: noticeKeys.sectors,
    queryFn: ({ signal }) => noticesApi.sectors(signal), staleTime: 5 * 60_000 });
  const categories = useQuery({ queryKey: noticeKeys.categories,
    queryFn: ({ signal }) => noticesApi.categories(signal), staleTime: 5 * 60_000 });
  const returnTo = location.pathname + location.search;
  const total = list.data?.pagination.total ?? 0;
  return <AppShell title="Avisos universitários" eyebrow="FIQUE POR DENTRO">
    <div className="feed-intro"><p>Encontre os comunicados oficiais da universidade em um só lugar.</p>
      {user?.perfil === 'SETOR' && <Link className="btn btn-primary" to="/gerenciamento/novo">Publicar aviso <ArrowUpRight size={17} /></Link>}</div>
    <div className="search-panel"><SearchBar key={filters.q || ''} value={filters.q || ''} onSearch={search} />
      <FilterPanel key={[filters.setorId, filters.categoriaId, filters.dataInicio, filters.dataFim].join(':')}
        filters={filters} sectors={sectors.data?.data || []} categories={categories.data?.data || []} onChange={update} />
      {(sectors.isError || categories.isError) && <p className="field-error" role="alert">Não foi possível carregar as opções de filtro. <button className="text-action" onClick={() => { void sectors.refetch(); void categories.refetch(); }}>Tentar novamente</button></p>}
    </div>
    <div className="results-heading"><div><span className="eyebrow">RESULTADOS</span><h2>{list.isLoading ? 'Buscando comunicados…' : `${total} aviso${total === 1 ? '' : 's'} encontrado${total === 1 ? '' : 's'}`}</h2></div><span>Ordenados por publicação mais recente</span></div>
    {list.isLoading ? <LoadingState /> : list.isError ? <ErrorState error={list.error} retry={() => void list.refetch()} />
      : list.data?.data.length ? <div className="notice-grid">{list.data.data.map((notice) => <NoticeCard key={notice.id} notice={notice} returnTo={returnTo} />)}</div>
        : <EmptyState title="Nenhum aviso encontrado" action={<button className="btn btn-secondary mt-5" onClick={() => update({ page: 1 })}>Limpar filtros</button>}>
          Tente outro termo ou remova alguns filtros para ampliar os resultados.
        </EmptyState>}
    {list.data && <Pagination page={list.data.pagination.page} totalPages={list.data.pagination.totalPages} total={total} onPage={(page) => update({ ...filters, page })} />}
    <div className="feed-help"><BookOpenText size={19} /><span>Os avisos são publicados pelos setores institucionais responsáveis.</span></div>
  </AppShell>;
}
