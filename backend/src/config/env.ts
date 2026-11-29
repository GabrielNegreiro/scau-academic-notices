import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().max(65535).default(3333),
  DATABASE_URL: z
    .string({ error: 'DATABASE_URL é obrigatória' })
    .min(1, 'DATABASE_URL é obrigatória')
    .refine(
      (value) => value.startsWith('postgresql://') || value.startsWith('postgres://'),
      'DATABASE_URL deve ser uma URL do PostgreSQL',
    ),
  CORS_ORIGIN: z.string().min(1, 'CORS_ORIGIN é obrigatória'),
  JWT_SECRET: z
    .string({ error: 'JWT_SECRET é obrigatório' })
    .regex(/^[0-9a-fA-F]{64}$/, 'JWT_SECRET deve conter 64 caracteres hexadecimais gerados aleatoriamente (32 bytes)'),
  JWT_EXPIRES_IN: z
    .string({ error: 'JWT_EXPIRES_IN é obrigatório' })
    .regex(/^[1-9]\d*(s|m|h|d)$/, 'JWT_EXPIRES_IN deve usar um valor como 1h')
    .refine((value) => {
      const match = /^(\d+)(s|m|h|d)$/.exec(value);
      if (!match) return false;
      const seconds = Number(match[1]) * { s: 1, m: 60, h: 3600, d: 86400 }[match[2] as 's' | 'm' | 'h' | 'd'];
      return Number.isSafeInteger(seconds) && seconds >= 60 && seconds <= 86400;
    }, 'JWT_EXPIRES_IN deve durar entre 60 segundos e 24 horas'),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  const details = result.error.issues
    .map((issue) => `${issue.path.join('.') || 'ambiente'}: ${issue.message}`)
    .join('; ');

  throw new Error(`Configuração de ambiente inválida: ${details}`);
}

export const env = result.data;

