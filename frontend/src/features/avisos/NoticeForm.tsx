import { useState } from 'react';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { ArrowLeft, Save } from 'lucide-react';
import { Link } from 'react-router';
import { ApiError, errorMessage } from '../../lib/http';
import type { AvisoInput, Categoria } from '../../types/api';

const schema = z.object({
  titulo: z.string().trim().min(5, 'O título deve ter pelo menos 5 caracteres').max(200, 'O título deve ter no máximo 200 caracteres'),
  conteudo: z.string().trim().min(10, 'O conteúdo deve ter pelo menos 10 caracteres').max(10000, 'O conteúdo deve ter no máximo 10000 caracteres'),
  categoriaId: z.uuid('Selecione uma categoria válida'),
});

interface Props {
  categories: Categoria[];
  initial?: AvisoInput;
  mode: 'create' | 'edit';
  sectorName?: string;
  onSave(input: AvisoInput): Promise<void>;
}

export function NoticeForm({ categories, initial, mode, sectorName, onSave }: Props) {
  const [apiError, setApiError] = useState('');
  const { register, handleSubmit, control, setError, formState: { errors, isSubmitting, isDirty } } = useForm<AvisoInput>({
    resolver: zodResolver(schema), defaultValues: initial || { titulo: '', conteudo: '', categoriaId: '' },
  });
  const titleLength = useWatch({ control, name: 'titulo' })?.length || 0;
  const contentLength = useWatch({ control, name: 'conteudo' })?.length || 0;
  const submit = async (input: AvisoInput) => {
    setApiError('');
    try { await onSave(input); }
    catch (error) {
      if (error instanceof ApiError) {
        for (const issue of error.fieldIssues()) {
          if (issue.field === 'titulo' || issue.field === 'conteudo' || issue.field === 'categoriaId') {
            setError(issue.field, { message: issue.message });
          }
        }
      }
      setApiError(errorMessage(error));
    }
  };

  return <form className="editor-grid" onSubmit={handleSubmit(submit)} noValidate>
    <section className="editor-panel">
      <div className="section-header"><span className="section-index">01</span><div><h2>Informações do aviso</h2><p>Escreva um comunicado claro para a comunidade universitária.</p></div></div>
      {apiError && <div className="notice notice-error" role="alert">{apiError}</div>}
      <div className="field"><label htmlFor="notice-title">Título <span aria-hidden="true">*</span></label>
        <input id="notice-title" placeholder="Ex.: Inscrições abertas para monitoria" maxLength={200} aria-invalid={!!errors.titulo} aria-describedby={errors.titulo ? 'notice-title-error' : 'notice-title-hint'} {...register('titulo')} />
        <div className="field-hint"><span id="notice-title-hint">Entre 5 e 200 caracteres</span><span>{titleLength}/200</span></div>
        {errors.titulo && <span className="field-error" id="notice-title-error">{errors.titulo.message}</span>}
      </div>
      <div className="field"><label htmlFor="notice-category">Categoria <span aria-hidden="true">*</span></label>
        <select id="notice-category" aria-invalid={!!errors.categoriaId} aria-describedby={errors.categoriaId ? 'notice-category-error' : undefined} {...register('categoriaId')}>
          <option value="">Selecione uma categoria</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.nome}</option>)}
        </select>{errors.categoriaId && <span className="field-error" id="notice-category-error">{errors.categoriaId.message}</span>}
      </div>
      <div className="field"><label htmlFor="notice-content">Conteúdo <span aria-hidden="true">*</span></label>
        <textarea id="notice-content" rows={12} maxLength={10000} placeholder="Descreva o comunicado com as informações importantes…" aria-invalid={!!errors.conteudo} aria-describedby={errors.conteudo ? 'notice-content-error' : 'notice-content-hint'} {...register('conteudo')} />
        <div className="field-hint"><span id="notice-content-hint">Entre 10 e 10.000 caracteres. Quebras de linha serão preservadas.</span><span>{contentLength}/10000</span></div>
        {errors.conteudo && <span className="field-error" id="notice-content-error">{errors.conteudo.message}</span>}
      </div>
      <div className="editor-actions"><Link className="btn btn-ghost" to="/gerenciamento"><ArrowLeft size={17} /> Cancelar</Link>
        <button className="btn btn-primary" type="submit" disabled={isSubmitting || (mode === 'edit' && !isDirty)}><Save size={17} /> {isSubmitting ? 'Salvando…' : mode === 'create' ? 'Publicar aviso' : 'Salvar alterações'}</button></div>
    </section>
    <aside className="editor-aside"><div className="editor-tip"><span className="eyebrow">ANTES DE PUBLICAR</span><h3>Um aviso bem escrito faz a diferença.</h3><p>Use um título objetivo e inclua no texto prazos, local e orientações necessárias.</p></div>
      <div className="editor-sector"><span>SETOR RESPONSÁVEL</span><strong>{sectorName || 'Seu setor institucional'}</strong><small>Definido automaticamente pela sua conta.</small></div>
      <p className="editor-disclaimer">O aviso ficará visível para usuários autenticados após a publicação.</p></aside>
  </form>;
}
