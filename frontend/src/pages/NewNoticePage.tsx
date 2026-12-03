import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { AppShell } from '../components/AppShell';
import { ErrorState, LoadingState } from '../components/Feedback';
import { useAuth } from '../hooks/useAuth';
import { noticesApi, noticeKeys } from '../features/avisos/api';
import { NoticeForm } from '../features/avisos/NoticeForm';

export function NewNoticePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const categories = useQuery({ queryKey: noticeKeys.categories, queryFn: ({ signal }) => noticesApi.categories(signal) });
  const sectors = useQuery({ queryKey: noticeKeys.sectors, queryFn: ({ signal }) => noticesApi.sectors(signal) });
  const create = useMutation({ mutationFn: noticesApi.create, onSuccess: async () => {
    await queryClient.invalidateQueries({ queryKey: noticeKeys.all });
    navigate('/gerenciamento', { state: { message: 'Aviso publicado com sucesso.' } });
  } });
  return <AppShell title="Publicar novo aviso" eyebrow="NOVO COMUNICADO">
    <p className="editor-intro">Compartilhe informações importantes com a comunidade universitária.</p>
    {categories.isLoading ? <LoadingState label="Carregando categorias…" /> : categories.isError ? <ErrorState error={categories.error} retry={() => void categories.refetch()} />
      : <NoticeForm mode="create" categories={categories.data?.data || []}
        sectorName={sectors.data?.data.find((item) => item.id === user?.setorId)?.nome}
        onSave={async (input) => { await create.mutateAsync(input); }} />}
  </AppShell>;
}
