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
