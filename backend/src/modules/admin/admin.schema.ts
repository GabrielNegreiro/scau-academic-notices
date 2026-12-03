import { z } from 'zod';
import { emailSchema, personNameSchema, temporaryPasswordSchema } from '../auth/account.schema.js';

export const uuidSchema = z.uuid('Identificador inválido');
export const pageSchema = z.strictObject({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
});
export const sectorListSchema = pageSchema.extend({
  ativo: z.enum(['true', 'false']).optional(),
});
export const sectorInputSchema = z.strictObject({
  nome: z.string().trim().min(3).max(150),
  sigla: z.string().trim().toUpperCase().min(2).max(20).regex(/^[A-Z0-9-]+$/, 'Use letras, números ou hífen'),
});
export const sectorPatchSchema = sectorInputSchema.partial().refine(
  (value) => Object.keys(value).length > 0, 'Informe ao menos um campo');
export const statusSchema = z.strictObject({ ativo: z.boolean() });
export const responsibleInputSchema = z.strictObject({
  nome: personNameSchema,
  email: emailSchema,
  senhaTemporaria: temporaryPasswordSchema,
  setorId: uuidSchema,
});
export const resetPasswordSchema = z.strictObject({ senhaTemporaria: temporaryPasswordSchema });
export const userListSchema = pageSchema.extend({
  q: z.string().trim().max(150).optional(),
  perfil: z.enum(['ALUNO', 'SETOR', 'ADMIN']).optional(),
  ativo: z.enum(['true', 'false']).optional(),
});
