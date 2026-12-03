import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Search, X } from 'lucide-react';

export function SearchBar({ value, onSearch }: { value: string; onSearch(value: string): void }) {
  const [draft, setDraft] = useState(value);
  useEffect(() => {
    if (draft === value) return;
    const timer = window.setTimeout(() => onSearch(draft.trim()), 400);
    return () => window.clearTimeout(timer);
  }, [draft, value, onSearch]);
  const submit = (event: FormEvent) => { event.preventDefault(); onSearch(draft.trim()); };
  return <form className="search-field" role="search" onSubmit={submit}>
    <Search size={20} aria-hidden="true" /><label className="sr-only" htmlFor="notice-search">Pesquisar avisos</label>
    <input id="notice-search" type="search" value={draft} maxLength={150} placeholder="Pesquisar por título ou conteúdo…"
      onChange={(event) => setDraft(event.target.value)} />
    {draft && <button type="button" aria-label="Limpar busca" onClick={() => { setDraft(''); onSearch(''); }}><X size={18} /></button>}
    <button type="submit" className="search-submit">Buscar</button>
  </form>;
}
