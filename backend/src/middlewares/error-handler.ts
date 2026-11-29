import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { env } from '../config/env.js';
import { Prisma } from '../generated/prisma/client.js';
import { AppError } from '../shared/errors/app-error.js';

interface ErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  if (error instanceof AppError) {
    const body: ErrorBody = {
      error: {
        code: error.code,
        message: error.message,
        ...(error.details === undefined ? {} : { details: error.details }),
      },
    };

    response.status(error.statusCode).json(body);
    return;
  }

  if (error instanceof ZodError) {
    response.status(422).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Os dados enviados são inválidos',
        details: error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      },
    } satisfies ErrorBody);
    return;
  }

  if (error instanceof SyntaxError && 'status' in error && error.status === 400) {
    response.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'JSON da requisição inválido',
      },
    } satisfies ErrorBody);
    return;
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    response.status(409).json({
      error: {
        code: 'DATABASE_CONFLICT',
        message: 'A operação não pôde ser concluída por um conflito de dados',
      },
    } satisfies ErrorBody);
    return;
  }

  console.error('Erro inesperado:', error);

  response.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Ocorreu um erro interno inesperado',
      ...(env.NODE_ENV === 'development' && error instanceof Error
        ? { details: { type: error.name } }
        : {}),
    },
  } satisfies ErrorBody);
};

