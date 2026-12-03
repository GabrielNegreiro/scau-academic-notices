import { z } from 'zod';

const positiveInteger = z.string()
  .regex(/^[1-9]\d*$/, 'Informe um inteiro positivo')
  .transform(Number)
  .pipe(z.number().int().positive().safe());

export const listQuerySchema = z.strictObject({
  page: positiveInteger.optional(),
  pageSize: positiveInteger.pipe(z.number().max(100)).optional(),
});

export const avisoIdSchema = z.uuid();

const tituloSchema = z.string().trim()
  .min(5, 'O título deve ter pelo menos 5 caracteres')
  .max(200, 'O título deve ter no máximo 200 caracteres');

const conteudoSchema = z.string().trim()
  .min(10, 'O conteúdo deve ter pelo menos 10 caracteres')
  .max(10000, 'O conteúdo deve ter no máximo 10000 caracteres');

export const createAvisoSchema = z.strictObject({
  titulo: tituloSchema,
  conteudo: conteudoSchema,
  categoriaId: z.uuid('Informe uma categoria válida'),
});

export const updateAvisoSchema = createAvisoSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  'Informe ao menos um campo editável',
);

export type CreateAvisoInput = z.infer<typeof createAvisoSchema>;
export type UpdateAvisoInput = z.infer<typeof updateAvisoSchema>;
