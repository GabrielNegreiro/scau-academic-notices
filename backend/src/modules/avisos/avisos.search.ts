import type { SearchQuery } from './avisos.schema.js';

export interface SearchFilters {
  q?: string;
  setorId?: string;
  categoriaId?: string;
  publishedFrom?: Date;
  publishedBefore?: Date;
}

const localDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Fortaleza', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZoneName: 'longOffset',
});

/** Converts a calendar day in Fortaleza to the UTC instant at its local midnight. */
export function fortalezaMidnight(day: string): Date {
  const nominalUtc = new Date(`${day}T12:00:00.000Z`);
  const zoneName = localDate.formatToParts(nominalUtc).find((part) => part.type === 'timeZoneName')?.value;
  const offset = /^GMT([+-])(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(zoneName ?? '');
  if (!offset) throw new Error('Fuso America/Fortaleza indisponível');
  const offsetSeconds = (Number(offset[2]) * 3600 + Number(offset[3]) * 60 + Number(offset[4] ?? 0))
    * (offset[1] === '+' ? 1 : -1);
  const midnightUtc = Date.parse(`${day}T00:00:00.000Z`) - offsetSeconds * 1000;
  return new Date(midnightUtc);
}

function nextDay(day: string): string {
  const date = new Date(`${day}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().split('T', 1)[0]!;
}

export function searchFilters(query: SearchQuery): SearchFilters {
  return {
    ...(query.q ? { q: query.q } : {}),
    ...(query.setorId ? { setorId: query.setorId } : {}),
    ...(query.categoriaId ? { categoriaId: query.categoriaId } : {}),
    ...(query.dataInicio ? { publishedFrom: fortalezaMidnight(query.dataInicio) } : {}),
    ...(query.dataFim ? { publishedBefore: fortalezaMidnight(nextDay(query.dataFim)) } : {}),
  };
}

/** Escape PostgreSQL LIKE wildcards so the search term is interpreted literally. */
export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}
