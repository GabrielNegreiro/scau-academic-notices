import type { RequestHandler } from 'express';
import { AppError } from '../../shared/errors/app-error.js';
import type { PublicUser } from '../../shared/auth/user-identity.js';
import { avisoIdSchema, createAvisoSchema, updateAvisoSchema } from './avisos.schema.js';
import type { AvisosManagementService } from './avisos.management.service.js';

function actor(user: PublicUser | undefined): PublicUser {
  if (!user) throw new AppError(401, 'AUTHENTICATION_REQUIRED', 'Autenticação necessária');
  return user;
}

function idFromRoute(value: unknown): string {
  const result = avisoIdSchema.safeParse(value);
  if (!result.success) throw new AppError(400, 'VALIDATION_ERROR', 'ID do aviso inválido');
  return result.data;
}

function bodyFromSchema<T>(result: { success: true; data: T } | { success: false; error: { issues: { path: PropertyKey[]; message: string }[] } }): T {
  if (!result.success) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Dados do aviso inválidos',
      result.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'body',
        message: issue.message,
      })));
  }
  return result.data;
}

export class AvisosManagementController {
  constructor(private readonly service: AvisosManagementService) {}

  categories: RequestHandler = async (_request, response) => {
    response.status(200).json({ data: await this.service.listCategories() });
  };

  publish: RequestHandler = async (request, response) => {
    const input = bodyFromSchema(createAvisoSchema.safeParse(request.body));
    const created = await this.service.publish(actor(request.authUser), input);
    response.location(`/api/avisos/${created.id}`).status(201).json(created);
  };

  edit: RequestHandler = async (request, response) => {
    const id = idFromRoute(request.params.id);
    const input = bodyFromSchema(updateAvisoSchema.safeParse(request.body));
    response.status(200).json(await this.service.edit(actor(request.authUser), id, input));
  };

  archive: RequestHandler = async (request, response) => {
    const id = idFromRoute(request.params.id);
    await this.service.archive(actor(request.authUser), id);
    response.status(204).end();
  };
}
