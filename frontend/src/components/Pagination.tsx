import { ChevronLeft, ChevronRight } from 'lucide-react';

interface Props {
  page: number;
  totalPages: number;
  total: number;
  onPage(page: number): void;
}

export function Pagination({ page, totalPages, total, onPage }: Props) {
  if (totalPages <= 1) return null;
  return <nav className="pagination" aria-label="Paginação">
    <span>{total} resultado{total === 1 ? '' : 's'} · página {page} de {totalPages}</span>
    <div><button className="pagination-button" onClick={() => onPage(page - 1)} disabled={page <= 1} aria-label="Página anterior"><ChevronLeft size={18} /></button>
      <span className="pagination-current" aria-current="page">{page}</span>
      <button className="pagination-button" onClick={() => onPage(page + 1)} disabled={page >= totalPages} aria-label="Próxima página"><ChevronRight size={18} /></button></div>
  </nav>;
}
