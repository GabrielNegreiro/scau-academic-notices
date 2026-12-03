import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useLocation, useSearchParams } from 'react-router';
import { AppShell } from '../components/AppShell';
import { EmptyState, ErrorState, LoadingState, Notice } from '../components/Feedback';
import { Pagination } from '../components/Pagination';
import { AdminConfirmDialog } from '../features/admin/AdminConfirmDialog';
import { adminApi, adminKeys } from '../features/admin/api';
import type { AdminUser, UserFilters } from '../features/admin/api';
import { errorMessage } from '../lib/http';
import { useAuth } from '../hooks/useAuth';

function ResetPasswordDialog({ user, busy, error, onCancel, onConfirm }: {
  user: AdminUser; busy: boolean; error: string; onCancel(): void; onConfirm(password: string): void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [password, setPassword] = useState('');
  useEffect(() => { const prior = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const dialog = ref.current; dialog?.showModal(); return () => { dialog?.close(); prior?.focus(); }; }, []);
  return <dialog ref={ref} className="confirm-dialog" aria-labelledby="reset-title"
    onCancel={(event) => { event.preventDefault(); if (!busy) onCancel(); }}>
    <div className="confirm-inner"><h2 id="reset-title">Redefinir senha temporária</h2><p>{user.nome} deverá alterar a nova senha no próximo acesso. As sessões anteriores serão invalidadas.</p>
      {error && <div className="notice notice-error" role="alert">{error}</div>}
      <form className="admin-form" onSubmit={(event) => { event.preventDefault(); onConfirm(password); }}>
        <div className="field"><label htmlFor="reset-password">Nova senha temporária</label><input id="reset-password" type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></div>
        <p className="field-hint">12 a 72 bytes; maiúscula, minúscula, número e símbolo.</p>
        <div className="confirm-actions"><button type="button" className="btn btn-secondary" onClick={onCancel} disabled={busy}>Cancelar</button>
          <button className="btn btn-danger" disabled={busy || !password}>{busy ? 'Redefinindo…' : 'Redefinir senha'}</button></div>
      </form></div>
  </dialog>;
}

export function AdminUsersPage() {
  const { user: current } = useAuth();
  const location = useLocation();
  const client = useQueryClient();
  const [params, setParams] = useSearchParams();
  const filters: UserFilters = { page: Math.max(1, Number(params.get('page')) || 1), q: params.get('q') || '',
    perfil: (params.get('perfil') || '') as UserFilters['perfil'], ativo: (params.get('ativo') || '') as UserFilters['ativo'] };
  const [search, setSearch] = useState(filters.q || '');
  const [selected, setSelected] = useState<AdminUser | null>(null);
  const [resetTarget, setResetTarget] = useState<AdminUser | null>(null);
  const [details, setDetails] = useState('');
  const [success, setSuccess] = useState(typeof location.state === 'object' && location.state && 'message' in location.state && typeof location.state.message === 'string' ? location.state.message : '');
  const [failure, setFailure] = useState('');
  const query = useQuery({ queryKey: adminKeys.users(filters), queryFn: ({ signal }) => adminApi.users(filters, signal) });
  const status = useMutation({ mutationFn: ({ id, ativo }: { id: string; ativo: boolean }) => adminApi.userStatus(id, ativo),
    onSuccess: async () => { setSelected(null); setFailure(''); setSuccess('Estado da conta atualizado.'); await client.invalidateQueries({ queryKey: adminKeys.all }); },
    onError: (error) => setFailure(errorMessage(error)) });
  const reset = useMutation({ mutationFn: ({ id, password }: { id: string; password: string }) => adminApi.resetPassword(id, password),
    onSuccess: async () => { setResetTarget(null); setFailure(''); setSuccess('Senha temporária redefinida. Entregue-a por um canal seguro.'); await client.invalidateQueries({ queryKey: adminKeys.all }); },
    onError: (error) => setFailure(errorMessage(error)) });
  const update = (changes: Record<string, string | number>) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([key, value]) => { if (value === '' || value === 1) next.delete(key); else next.set(key, String(value)); });
    setParams(next);
  };
  return <AppShell title="Gerenciar usuários" eyebrow="ADMINISTRAÇÃO INSTITUCIONAL">
    <div className="admin-toolbar"><p>Consulte contas e controle o acesso à plataforma.</p><Link className="btn btn-primary" to="/admin/responsaveis/novo">Cadastrar responsável</Link></div>
    {success && <Notice>{success}</Notice>}{failure && !selected && !resetTarget && <Notice tone="error">{failure}</Notice>}
    <form className="admin-user-filters" onSubmit={(event) => { event.preventDefault(); update({ q: search.trim(), page: 1 }); }}>
      <div className="field"><label htmlFor="user-search">Buscar por nome ou e-mail</label><input id="user-search" value={search} onChange={(event) => setSearch(event.target.value)} /></div>
      <div className="field"><label htmlFor="user-profile">Perfil</label><select id="user-profile" value={filters.perfil} onChange={(event) => update({ perfil: event.target.value, page: 1 })}><option value="">Todos</option><option value="ALUNO">Aluno</option><option value="SETOR">Setor</option><option value="ADMIN">Admin</option></select></div>
      <div className="field"><label htmlFor="user-status">Estado</label><select id="user-status" value={filters.ativo} onChange={(event) => update({ ativo: event.target.value, page: 1 })}><option value="">Todos</option><option value="true">Ativos</option><option value="false">Inativos</option></select></div>
      <button className="btn btn-primary" type="submit">Buscar</button>
    </form>
    {query.isLoading ? <LoadingState label="Carregando usuários…" /> : query.isError ? <ErrorState error={query.error} retry={() => void query.refetch()} />
      : query.data?.data.length ? <div className="admin-list">{query.data.data.map((user) => <article className="admin-list-row" key={user.id}>
        <div><strong>{user.nome}</strong><small>{user.email} · {user.perfil}{user.setor ? ` · ${user.setor.nome}` : ''}</small>
          {details === user.id && <small>Cadastro: {new Date(user.criadoEm).toLocaleDateString('pt-BR')} · {user.deveAlterarSenha ? 'Alteração de senha pendente' : 'Senha regular'}</small>}</div>
        <span className={`status-pill ${user.ativo ? 'status-active' : 'status-inactive'}`}>{user.ativo ? 'Ativo' : 'Inativo'}</span>
        <div className="admin-row-actions"><button className="btn btn-secondary" onClick={() => setDetails(details === user.id ? '' : user.id)}>Detalhes</button>
          {user.perfil !== 'ADMIN' && user.id !== current?.id && <button className="btn btn-secondary" onClick={() => { setFailure(''); setSelected(user); }}>{user.ativo ? 'Desativar' : 'Reativar'}</button>}
          {user.perfil === 'SETOR' && <button className="btn btn-secondary" onClick={() => { setFailure(''); setResetTarget(user); }}>Redefinir senha</button>}</div>
      </article>)}</div> : <EmptyState title="Nenhum usuário encontrado">Ajuste a busca ou os filtros.</EmptyState>}
    {query.data && <Pagination page={query.data.pagination.page} totalPages={query.data.pagination.totalPages} total={query.data.pagination.total} onPage={(page) => update({ page })} />}
    {selected && <AdminConfirmDialog title={selected.ativo ? 'Desativar conta?' : 'Reativar conta?'}
      description={selected.ativo ? `${selected.nome} não poderá acessar o sistema enquanto a conta estiver desativada.` : `Reativar a conta de ${selected.nome}?`}
      confirmLabel={selected.ativo ? 'Confirmar desativação' : 'Confirmar reativação'} busy={status.isPending} error={failure}
      onCancel={() => setSelected(null)} onConfirm={() => status.mutate({ id: selected.id, ativo: !selected.ativo })} />}
    {resetTarget && <ResetPasswordDialog user={resetTarget} busy={reset.isPending} error={failure}
      onCancel={() => setResetTarget(null)} onConfirm={(password) => reset.mutate({ id: resetTarget.id, password })} />}
  </AppShell>;
}
