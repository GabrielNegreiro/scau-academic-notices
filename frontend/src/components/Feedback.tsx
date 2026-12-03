import { AlertCircle, Inbox, RefreshCw } from 'lucide-react';
import type { ReactNode } from 'react';
import { errorMessage } from '../lib/http';

export function LoadingState({ label = 'Carregando avisos…' }: { label?: string }) {
  return <div className="loading-state" role="status" aria-live="polite"><span className="spinner" /><span>{label}</span></div>;
}

export function ErrorState({ error, retry }: { error: unknown; retry?: () => void }) {
  return <div className="feedback-card error-card" role="alert"><AlertCircle size={25} />
    <div><strong>Não foi possível carregar os dados</strong><p>{errorMessage(error)}</p>
      {retry && <button className="text-action mt-3" onClick={retry}><RefreshCw size={16} /> Tentar novamente</button>}
    </div></div>;
}

export function EmptyState({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return <div className="empty-state"><span className="empty-icon"><Inbox size={25} /></span><h2>{title}</h2><p>{children}</p>{action}</div>;
}

export function Notice({ tone = 'success', children }: { tone?: 'success' | 'error' | 'info'; children: ReactNode }) {
  return <div className={`notice notice-${tone}`} role={tone === 'error' ? 'alert' : 'status'}>{children}</div>;
}
