import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate, useParams } from 'react-router';
import { AppShell } from '../components/AppShell';
import { ErrorState, LoadingState } from '../components/Feedback';
import { adminApi, adminKeys } from '../features/admin/api';
import { errorMessage } from '../lib/http';

const schema = z.object({ nome: z.string().trim().min(3, 'Informe o nome do setor').max(150),
  sigla: z.string().trim().toUpperCase().min(2, 'Informe a sigla').max(20).regex(/^[A-Z0-9-]+$/, 'Use letras, números ou hífen') });
type Input = z.infer<typeof schema>;

function SectorForm({ id, initial }: { id?: string; initial?: Input }) {
  const client = useQueryClient();
  const navigate = useNavigate();
  const [failure, setFailure] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Input>({
    resolver: zodResolver(schema), defaultValues: initial || { nome: '', sigla: '' },
  });
  const submit = async (data: Input) => {
    setFailure('');
    try {
      if (id) await adminApi.updateSector(id, data);
      else await adminApi.createSector(data);
      await client.invalidateQueries({ queryKey: adminKeys.all });
      navigate('/admin/setores', { state: { message: id ? 'Setor atualizado.' : 'Setor cadastrado.' } });
    } catch (error) { setFailure(errorMessage(error)); }
  };
  return <div className="admin-form-card"><p>Informe o nome institucional e uma sigla única.</p>
    {failure && <div className="notice notice-error" role="alert">{failure}</div>}
    <form className="admin-form" onSubmit={handleSubmit(submit)} noValidate>
      <div className="field"><label htmlFor="sector-name">Nome do setor</label><input id="sector-name" maxLength={150} {...register('nome')} />{errors.nome && <span className="field-error">{errors.nome.message}</span>}</div>
      <div className="field"><label htmlFor="sector-acronym">Sigla</label><input id="sector-acronym" maxLength={20} {...register('sigla')} />{errors.sigla && <span className="field-error">{errors.sigla.message}</span>}</div>
      <div className="admin-form-actions"><Link className="btn btn-secondary" to="/admin/setores">Cancelar</Link>
        <button className="btn btn-primary" disabled={isSubmitting}>{isSubmitting ? 'Salvando…' : id ? 'Salvar setor' : 'Cadastrar setor'}</button></div>
    </form></div>;
}

export function AdminSectorFormPage() {
  const { id } = useParams();
  const query = useQuery({ queryKey: adminKeys.sector(id || ''), queryFn: ({ signal }) => adminApi.sector(id!, signal), enabled: !!id });
  return <AppShell title={id ? 'Editar setor' : 'Cadastrar setor'} eyebrow="ADMINISTRAÇÃO INSTITUCIONAL">
    {id && query.isLoading ? <LoadingState label="Carregando setor…" /> : id && query.isError ? <ErrorState error={query.error} />
      : <SectorForm key={id || 'new'} id={id} initial={query.data ? { nome: query.data.nome, sigla: query.data.sigla } : undefined} />}
  </AppShell>;
}
