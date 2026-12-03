export type Perfil = 'ALUNO' | 'SETOR' | 'ADMIN';

export interface Usuario {
  id: string;
  nome: string;
  email: string;
  perfil: Perfil;
  setorId: string | null;
  deveAlterarSenha?: boolean;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
  usuario: Usuario;
}

export interface Setor {
  id: string;
  nome: string;
  sigla: string;
}

export interface Categoria {
  id: string;
  nome: string;
  descricao: string | null;
}

export interface AvisoResumo {
  id: string;
  titulo: string;
  resumo: string;
  status: 'PUBLICADO';
  dataPublicacao: string | null;
  setor: Setor;
  categoria: Pick<Categoria, 'id' | 'nome'>;
}

export interface AvisoDetalhe extends Omit<AvisoResumo, 'resumo'> {
  conteudo: string;
  criadoEm: string;
  atualizadoEm: string;
  autor: { id: string; nome: string };
}

export interface Page<T> {
  data: T[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
}

export interface ListFilters {
  q?: string;
  setorId?: string;
  categoriaId?: string;
  dataInicio?: string;
  dataFim?: string;
  page?: number;
  pageSize?: number;
}

export interface AvisoInput {
  titulo: string;
  conteudo: string;
  categoriaId: string;
}
