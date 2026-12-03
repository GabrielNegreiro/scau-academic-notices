import { z } from 'zod';

const positiveInteger = z.string()
  .regex(/^[1-9]\d*$/, 'Informe um inteiro positivo')
  .transform(Number)
  .pipe(z.number().int().positive().safe());

export const listQuerySchema = z.strictObject({
  page: positiveInteger.optional(),
  pageSize: positiveInteger.pipe(z.number().max(100)).optional(),
});

const calendarDate = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Informe uma data no formato YYYY-MM-DD')
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return value.slice(0, 4) !== '0000' && !Number.isNaN(date.getTime())
      && date.toISOString().slice(0, 10) === value;
  }, 'Informe uma data existente');

export const searchQuerySchema = z.strictObject({
  ...listQuerySchema.shape,
  q: z.string().trim().max(150, 'A busca deve ter no máximo 150 caracteres')
    .transform((value) => value || undefined).optional(),
  setorId: z.uuid('Informe um setor válido').optional(),
  categoriaId: z.uuid('Informe uma categoria válida').optional(),
  dataInicio: calendarDate.optional(),
  dataFim: calendarDate.optional(),
}).refine(
  (value) => !value.dataInicio || !value.dataFim || value.dataInicio <= value.dataFim,
  { path: ['dataFim'], message: 'A data final deve ser igual ou posterior à data inicial' },
);

export type SearchQuery = z.infer<typeof searchQuerySchema>;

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
