import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router';
import { AppShell } from '../components/AppShell';
import { ErrorState, LoadingState } from '../components/Feedback';
import { useAuth } from '../hooks/useAuth';
import { noticesApi, noticeKeys } from '../features/avisos/api';
import { NoticeForm } from '../features/avisos/NoticeForm';
import { ApiError } from '../lib/http';
import type { AvisoInput } from '../types/api';

export function EditNoticePage() {
  const { id = '' } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const detail = useQuery({ queryKey: noticeKeys.detail(id), queryFn: ({ signal }) => noticesApi.detail(id, signal) });
  const categories = useQuery({ queryKey: noticeKeys.categories, queryFn: ({ signal }) => noticesApi.categories(signal) });
  const update = useMutation({ mutationFn: (body: Partial<AvisoInput>) => noticesApi.edit(id, body), onSuccess: async () => {
    await queryClient.invalidateQueries({ queryKey: noticeKeys.all });
    navigate('/gerenciamento', { state: { message: 'Aviso atualizado com sucesso.' } });
  } });
  const unavailable = <div className="feedback-card"><strong>Aviso indisponível ou não gerenciável.</strong><p>Este comunicado não pertence ao seu setor ou não está mais ativo.</p><Link className="text-action mt-4" to="/gerenciamento">Voltar ao gerenciamento</Link></div>;
  const notice = detail.data;
  const initial = notice ? { titulo: notice.titulo, conteudo: notice.conteudo, categoriaId: notice.categoria.id } : undefined;
  return <AppShell title="Editar aviso" eyebrow="ATUALIZAR COMUNICADO">
    <p className="editor-intro">Atualize as informações do comunicado do seu setor.</p>
    {detail.isLoading || categories.isLoading ? <LoadingState label="Carregando aviso…" />
      : detail.isError ? detail.error instanceof ApiError && detail.error.status === 404 ? unavailable
        : <ErrorState error={detail.error} retry={() => void detail.refetch()} />
      : categories.isError ? <ErrorState error={categories.error} retry={() => void categories.refetch()} />
      : notice && notice.setor.id !== user?.setorId ? unavailable
      : notice && initial ? <NoticeForm key={id} mode="edit" initial={initial} categories={categories.data?.data || []} sectorName={notice.setor.nome}
          onSave={async (input) => {
            const changes: Partial<AvisoInput> = {};
            for (const key of ['titulo', 'conteudo', 'categoriaId'] as const) {
              if (input[key] !== initial[key]) changes[key] = input[key];
            }
            if (!Object.keys(changes).length) throw new ApiError(400, 'NO_CHANGES', 'Nenhuma alteração foi feita.');
            await update.mutateAsync(changes);
          }} /> : unavailable}
  </AppShell>;
}
