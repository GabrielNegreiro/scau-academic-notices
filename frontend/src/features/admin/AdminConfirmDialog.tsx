import { useEffect, useRef } from 'react';

export function AdminConfirmDialog({ title, description, confirmLabel, busy, error, onCancel, onConfirm }: {
  title: string; description: string; confirmLabel: string; busy: boolean; error?: string;
  onCancel(): void; onConfirm(): void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const previous = useRef<HTMLElement | null>(null);
  useEffect(() => {
    previous.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const dialog = ref.current;
    dialog?.showModal();
    return () => { dialog?.close(); previous.current?.focus(); };
  }, []);
  return <dialog ref={ref} className="confirm-dialog" aria-labelledby="admin-confirm-title"
    onCancel={(event) => { event.preventDefault(); if (!busy) onCancel(); }}>
    <div className="confirm-inner"><h2 id="admin-confirm-title">{title}</h2><p>{description}</p>
      {error && <div className="notice notice-error" role="alert">{error}</div>}
      <div className="confirm-actions"><button className="btn btn-secondary" onClick={onCancel} disabled={busy}>Cancelar</button>
        <button className="btn btn-danger" onClick={onConfirm} disabled={busy}>{busy ? 'Aguarde…' : confirmLabel}</button></div>
    </div>
  </dialog>;
}
