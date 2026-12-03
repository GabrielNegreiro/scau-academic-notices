import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../hooks/useAuth';
import { errorMessage, http } from '../lib/http';

const schema = z.object({ senhaAtual: z.string().min(1, 'Informe a senha atual'),
  novaSenha: z.string().min(8, 'Use pelo menos 8 caracteres')
    .refine((value) => new TextEncoder().encode(value).length <= 72, 'Use no máximo 72 bytes em UTF-8'),
  confirmacao: z.string().min(1, 'Confirme a nova senha') })
  .refine((value) => value.novaSenha === value.confirmacao,
    { path: ['confirmacao'], message: 'As senhas não coincidem' });
type Input = z.infer<typeof schema>;

export function ChangePasswordPage() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [apiError, setApiError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Input>({ resolver: zodResolver(schema) });
  const submit = async ({ senhaAtual, novaSenha }: Input) => {
    setApiError('');
    try {
      await http<void>('/auth/change-password', { method: 'POST', body: { senhaAtual, novaSenha } });
      sessionStorage.setItem('scau_password_changed', '1');
      logout();
      navigate('/login', { replace: true });
    } catch (error) { setApiError(errorMessage(error)); }
  };
  return <AppShell title="Alterar senha" eyebrow="SEGURANÇA DA CONTA">
    <div className="admin-form-card"><p>Altere sua senha temporária antes de acessar o sistema. Depois, entre novamente com a nova senha.</p>
      {apiError && <div className="notice notice-error" role="alert">{apiError}</div>}
      <form className="admin-form" onSubmit={handleSubmit(submit)} noValidate>
        <div className="field"><label htmlFor="current-password">Senha atual</label><input id="current-password" type="password" autoComplete="current-password" {...register('senhaAtual')} />{errors.senhaAtual && <span className="field-error">{errors.senhaAtual.message}</span>}</div>
        <div className="field"><label htmlFor="new-password">Nova senha</label><input id="new-password" type="password" autoComplete="new-password" {...register('novaSenha')} />{errors.novaSenha && <span className="field-error">{errors.novaSenha.message}</span>}</div>
        <div className="field"><label htmlFor="confirm-new-password">Confirme a nova senha</label><input id="confirm-new-password" type="password" autoComplete="new-password" {...register('confirmacao')} />{errors.confirmacao && <span className="field-error">{errors.confirmacao.message}</span>}</div>
        <button className="btn btn-primary" disabled={isSubmitting}>{isSubmitting ? 'Alterando…' : 'Alterar senha'}</button>
      </form></div>
  </AppShell>;
}
