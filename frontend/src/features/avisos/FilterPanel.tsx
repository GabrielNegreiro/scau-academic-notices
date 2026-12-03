import { useState } from 'react';
import type { FormEvent } from 'react';
import { Filter, RotateCcw, X } from 'lucide-react';
import type { Categoria, ListFilters, Setor } from '../../types/api';

type FilterField = 'q' | 'setorId' | 'categoriaId' | 'dataInicio' | 'dataFim';
interface Props {
  filters: ListFilters;
  sectors: Setor[];
  categories: Categoria[];
  onChange(next: ListFilters): void;
}

export function FilterPanel({ filters, sectors, categories, onChange }: Props) {
  const [draft, setDraft] = useState({ setorId: filters.setorId || '', categoriaId: filters.categoriaId || '',
    dataInicio: filters.dataInicio || '', dataFim: filters.dataFim || '' });
  const [error, setError] = useState('');

  const apply = (event: FormEvent) => {
    event.preventDefault();
    if (draft.dataInicio && draft.dataFim && draft.dataInicio > draft.dataFim) {
      setError('A data final deve ser igual ou posterior à data inicial.'); return;
    }
    setError('');
    onChange({ ...filters, setorId: draft.setorId || undefined, categoriaId: draft.categoriaId || undefined,
      dataInicio: draft.dataInicio || undefined, dataFim: draft.dataFim || undefined, page: 1 });
  };
  const clear = () => { setError(''); onChange({ page: 1, pageSize: filters.pageSize }); };
  const active: { field: FilterField; label: string }[] = [
    ...(filters.q ? [{ field: 'q' as const, label: `Busca: ${filters.q}` }] : []),
    ...(filters.setorId ? [{ field: 'setorId' as const, label: `Setor: ${sectors.find((s) => s.id === filters.setorId)?.nome || 'Selecionado'}` }] : []),
    ...(filters.categoriaId ? [{ field: 'categoriaId' as const, label: `Categoria: ${categories.find((c) => c.id === filters.categoriaId)?.nome || 'Selecionada'}` }] : []),
    ...(filters.dataInicio ? [{ field: 'dataInicio' as const, label: `Desde: ${filters.dataInicio}` }] : []),
    ...(filters.dataFim ? [{ field: 'dataFim' as const, label: `Até: ${filters.dataFim}` }] : []),
  ];
  return <section className="filter-section" aria-label="Filtros de avisos">
    <div className="filter-heading"><h2><Filter size={18} /> Filtrar avisos</h2><span>Encontre o que importa para você</span></div>
    <form onSubmit={apply} className="filter-grid">
      <div className="field"><label htmlFor="sector-filter">Setor</label><select id="sector-filter" value={draft.setorId} onChange={(e) => setDraft({ ...draft, setorId: e.target.value })}>
        <option value="">Todos os setores</option>{sectors.map((sector) => <option key={sector.id} value={sector.id}>{sector.nome} ({sector.sigla})</option>)}
      </select></div>
      <div className="field"><label htmlFor="category-filter">Categoria</label><select id="category-filter" value={draft.categoriaId} onChange={(e) => setDraft({ ...draft, categoriaId: e.target.value })}>
        <option value="">Todas as categorias</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.nome}</option>)}
      </select></div>
      <div className="field"><label htmlFor="start-filter">De</label><input id="start-filter" type="date" value={draft.dataInicio} onChange={(e) => setDraft({ ...draft, dataInicio: e.target.value })} /></div>
      <div className="field"><label htmlFor="end-filter">Até</label><input id="end-filter" type="date" value={draft.dataFim} onChange={(e) => setDraft({ ...draft, dataFim: e.target.value })} /></div>
      <button className="btn btn-secondary filter-apply" type="submit">Aplicar filtros</button>
    </form>
    {error && <p className="field-error" role="alert">{error}</p>}
    {active.length > 0 && <div className="active-filters" aria-label="Filtros ativos"><span>ATIVOS</span>
      {active.map(({ field, label }) => <button key={field} className="filter-chip" aria-label={`Remover ${label}`} onClick={() => onChange({ ...filters, [field]: undefined, page: 1 })}>{label}<X size={14} /></button>)}
      <button className="clear-filters" onClick={clear}><RotateCcw size={15} /> Limpar filtros</button>
    </div>}
  </section>;
}
