import type { StatusAviso } from '../../generated/prisma/client.js';

export interface AvisoListRecord {
  id: string;
  titulo: string;
  conteudo: string;
  status: StatusAviso;
  dataPublicacao: Date | null;
  setor: { id: string; nome: string; sigla: string };
  categoria: { id: string; nome: string };
}

export interface AvisoDetailRecord extends AvisoListRecord {
  criadoEm: Date;
  atualizadoEm: Date;
  autor: { id: string; nome: string };
}

export interface Pagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}
