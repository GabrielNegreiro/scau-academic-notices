import { ArrowUpRight, CalendarDays, Building2 } from 'lucide-react';
import { Link } from 'react-router';
import type { AvisoResumo } from '../../types/api';
import { dateLabel } from '../../lib/date';

export function NoticeCard({ notice, returnTo }: { notice: AvisoResumo; returnTo: string }) {
  return <article className="notice-card">
    <div className="notice-card-top"><span className="category-pill">{notice.categoria.nome}</span><span className="notice-date"><CalendarDays size={15} />{dateLabel(notice.dataPublicacao)}</span></div>
    <h2><Link to={`/avisos/${notice.id}`} state={{ from: returnTo }}>{notice.titulo}</Link></h2>
    <p>{notice.resumo}</p>
    <div className="notice-card-bottom"><span><Building2 size={16} />{notice.setor.nome} <small>· {notice.setor.sigla}</small></span>
      <Link to={`/avisos/${notice.id}`} state={{ from: returnTo }} className="card-link">Ver detalhes <ArrowUpRight size={17} /></Link></div>
  </article>;
}
