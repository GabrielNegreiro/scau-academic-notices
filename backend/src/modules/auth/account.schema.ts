import { z } from 'zod';

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email('Informe um e-mail válido').max(255));
export const personNameSchema = z.string().trim().min(3, 'Informe pelo menos 3 caracteres').max(120);
export const passwordSchema = z.string().min(8, 'A senha deve ter pelo menos 8 caracteres')
  .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'A senha deve ter no máximo 72 bytes em UTF-8');
export const temporaryPasswordSchema = z.string().min(12, 'Use pelo menos 12 caracteres')
  .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'A senha deve ter no máximo 72 bytes em UTF-8')
  .refine((value) => /[a-z]/.test(value) && /[A-Z]/.test(value) && /\d/.test(value) && /[^a-zA-Z\d]/.test(value),
    'Use letras maiúsculas e minúsculas, número e símbolo');

export const registerSchema = z.strictObject({
  nome: personNameSchema,
  email: emailSchema,
  senha: passwordSchema,
});

export const changePasswordSchema = z.strictObject({
  senhaAtual: z.string().min(1, 'Informe a senha atual'),
  novaSenha: passwordSchema,
});
