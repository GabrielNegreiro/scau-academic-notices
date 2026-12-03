import { useEffect, useRef } from 'react';
import { AlertTriangle, X } from 'lucide-react';

export function ConfirmDialog({ title, busy, error, onCancel, onConfirm }: {
  title: string;
  busy: boolean;
  error: string;
  onCancel(): void;
  onConfirm(): void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  useEffect(() => {
    previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const dialog = ref.current;
    dialog?.showModal();
    return () => { dialog?.close(); previousFocus.current?.focus(); };
  }, []);
  return <dialog ref={ref} className="confirm-dialog" aria-labelledby="confirm-title"
    onCancel={(event) => { event.preventDefault(); if (!busy) onCancel(); }}>
    <div className="confirm-inner"><button className="icon-button confirm-close" aria-label="Fechar confirmação" onClick={onCancel} disabled={busy}><X size={20} /></button>
      <span className="confirm-icon"><AlertTriangle size={25} /></span><h2 id="confirm-title">Excluir aviso?</h2>
      <p>Deseja excluir o aviso <strong>“{title}”</strong>?</p><p className="confirm-secondary">Ele deixará de aparecer no feed. A interface atual não permite desfazer esta ação.</p>
      {error && <div className="notice notice-error" role="alert">{error}</div>}
      <div className="confirm-actions"><button className="btn btn-secondary" onClick={onCancel} disabled={busy}>Cancelar</button>
        <button className="btn btn-danger" onClick={onConfirm} disabled={busy}>{busy ? 'Excluindo…' : 'Confirmar exclusão'}</button></div>
    </div>
  </dialog>;
}
