export function dateLabel(value: string | null): string {
  if (!value) return 'Data não informada';
  return new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Fortaleza', day: '2-digit',
    month: 'long', year: 'numeric' }).format(new Date(value));
}
