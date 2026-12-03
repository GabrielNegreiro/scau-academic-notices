import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Building2, CalendarDays, UserRound } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router';
import { AppShell } from '../components/AppShell';
import { ErrorState, LoadingState } from '../components/Feedback';
import { noticesApi, noticeKeys } from '../features/avisos/api';
import { dateLabel } from '../lib/date';
import { ApiError } from '../lib/http';

export function DetailPage() {
  const { id = '' } = useParams();
  const location = useLocation();
  const from = typeof location.state === 'object' && location.state && 'from' in location.state
    && typeof location.state.from === 'string' && (location.state.from.startsWith('/avisos') || location.state.from.startsWith('/gerenciamento'))
    ? location.state.from : '/avisos';
  const query = useQuery({ queryKey: noticeKeys.detail(id), queryFn: ({ signal }) => noticesApi.detail(id, signal) });
  return <AppShell title="Detalhes do aviso" eyebrow="COMUNICADO INSTITUCIONAL">
    <Link className="back-link" to={from}><ArrowLeft size={17} /> Voltar aos avisos</Link>
    {query.isLoading ? <LoadingState label="Carregando comunicado…" /> : query.isError ?
      query.error instanceof ApiError && query.error.status === 404
        ? <div className="feedback-card"><strong>Aviso não encontrado ou indisponível.</strong><p>O comunicado pode ter sido arquivado ou removido da área ativa.</p></div>
        : <ErrorState error={query.error} retry={() => void query.refetch()} />
      : query.data && <article className="detail-article">
        <div className="detail-top"><span className="category-pill">{query.data.categoria.nome}</span><span className="detail-status">Comunicado oficial</span></div>
        <h2>{query.data.titulo}</h2>
        <div className="detail-meta"><span><Building2 size={17} />{query.data.setor.nome} ({query.data.setor.sigla})</span>
          <span><CalendarDays size={17} />{dateLabel(query.data.dataPublicacao)}</span>
          <span><UserRound size={17} />{query.data.autor.nome}</span></div>
        <div className="detail-rule" /><div className="detail-body">{query.data.conteudo}</div>
        <div className="detail-footer">Publicado por {query.data.setor.nome}</div>
      </article>}
  </AppShell>;
}
