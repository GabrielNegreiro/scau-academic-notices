import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router';
import { AppShell } from '../components/AppShell';
import { ErrorState, LoadingState } from '../components/Feedback';
import { adminApi, adminKeys } from '../features/admin/api';
import { errorMessage } from '../lib/http';

const strong = z.string().min(12, 'Use pelo menos 12 caracteres')
  .refine((value) => new TextEncoder().encode(value).length <= 72, 'Use no máximo 72 bytes em UTF-8')
  .refine((value) => /[a-z]/.test(value) && /[A-Z]/.test(value) && /\d/.test(value) && /[^a-zA-Z\d]/.test(value),
    'Use maiúscula, minúscula, número e símbolo');
const schema = z.object({ nome: z.string().trim().min(3).max(120), email: z.string().trim().toLowerCase().pipe(z.email('Informe um e-mail válido')),
  setorId: z.uuid('Selecione um setor ativo'), senhaTemporaria: strong, confirmacao: z.string().min(1, 'Confirme a senha') })
  .refine((value) => value.senhaTemporaria === value.confirmacao, { path: ['confirmacao'], message: 'As senhas não coincidem' });
type Input = z.infer<typeof schema>;

export function AdminResponsiblePage() {
  const client = useQueryClient();
  const navigate = useNavigate();
  const [failure, setFailure] = useState('');
  const options = useQuery({ queryKey: ['admin', 'sector-options'], queryFn: ({ signal }) => adminApi.sectorOptions(signal) });
  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm<Input>({
    resolver: zodResolver(schema), defaultValues: { nome: '', email: '', setorId: '', senhaTemporaria: '', confirmacao: '' },
  });
  const submit = async ({ nome, email, setorId, senhaTemporaria }: Input) => {
    setFailure('');
    try {
      await adminApi.createResponsible({ nome, email, setorId, senhaTemporaria });
      setValue('senhaTemporaria', ''); setValue('confirmacao', '');
      await client.invalidateQueries({ queryKey: adminKeys.all });
      navigate(`/admin/usuarios?q=${encodeURIComponent(email)}`, { state: { message: 'Responsável cadastrado. Entregue a senha temporária por um canal seguro.' } });
    } catch (error) {
      setValue('senhaTemporaria', ''); setValue('confirmacao', '');
      setFailure(errorMessage(error));
    }
  };
  return <AppShell title="Cadastrar responsável" eyebrow="ADMINISTRAÇÃO INSTITUCIONAL">
    {options.isLoading ? <LoadingState label="Carregando setores ativos…" /> : options.isError ? <ErrorState error={options.error} retry={() => void options.refetch()} />
      : !options.data?.length ? <div className="admin-form-card"><p>Cadastre um setor ativo antes de incluir responsáveis.</p><Link className="btn btn-primary" to="/admin/setores/novo">Cadastrar setor</Link></div>
      : <div className="admin-form-card"><p>O responsável deverá alterar a senha temporária no primeiro acesso.</p>
        {failure && <div className="notice notice-error" role="alert">{failure}</div>}
        <form className="admin-form" onSubmit={handleSubmit(submit)} noValidate>
          <div className="field"><label htmlFor="responsible-name">Nome completo</label><input id="responsible-name" {...register('nome')} />{errors.nome && <span className="field-error">{errors.nome.message}</span>}</div>
          <div className="field"><label htmlFor="responsible-email">E-mail</label><input id="responsible-email" type="email" {...register('email')} />{errors.email && <span className="field-error">{errors.email.message}</span>}</div>
          <div className="field"><label htmlFor="responsible-sector">Setor institucional</label><select id="responsible-sector" {...register('setorId')}><option value="">Selecione um setor ativo</option>
            {options.data.map((sector) => <option key={sector.id} value={sector.id}>{sector.nome} ({sector.sigla})</option>)}</select>{errors.setorId && <span className="field-error">{errors.setorId.message}</span>}</div>
          <div className="field"><label htmlFor="responsible-password">Senha temporária</label><input id="responsible-password" type="password" autoComplete="new-password" {...register('senhaTemporaria')} />{errors.senhaTemporaria && <span className="field-error">{errors.senhaTemporaria.message}</span>}</div>
          <p className="field-hint">Pelo menos 12 caracteres, incluindo maiúscula, minúscula, número e símbolo; máximo 72 bytes.</p>
          <div className="field"><label htmlFor="responsible-confirm">Confirme a senha temporária</label><input id="responsible-confirm" type="password" autoComplete="new-password" {...register('confirmacao')} />{errors.confirmacao && <span className="field-error">{errors.confirmacao.message}</span>}</div>
          <div className="admin-form-actions"><Link className="btn btn-secondary" to="/admin/usuarios">Cancelar</Link><button className="btn btn-primary" disabled={isSubmitting}>{isSubmitting ? 'Cadastrando…' : 'Cadastrar responsável'}</button></div>
        </form></div>}
  </AppShell>;
}
