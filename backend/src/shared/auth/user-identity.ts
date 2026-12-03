import type { PerfilUsuario } from '../../generated/prisma/client.js';

export interface PublicUser {
  id: string;
  nome: string;
  email: string;
  perfil: PerfilUsuario;
  setorId: string | null;
  deveAlterarSenha?: boolean;
}

declare global {
  namespace Express {
    interface Request {
      authUser?: PublicUser;
    }
  }
}
