import type { RequestHandler } from 'express';
import { AppError } from '../../shared/errors/app-error.js';
import { avisoIdSchema, listQuerySchema } from './avisos.schema.js';
import type { AvisosService } from './avisos.service.js';

function validationError(issues: { path: PropertyKey[]; message: string }[]): AppError {
  return new AppError(400, 'VALIDATION_ERROR', 'Parâmetros inválidos', issues.map((issue) => ({
    field: issue.path.join('.'),
    message: issue.message,
  })));
}

export class AvisosController {
  constructor(private readonly service: AvisosService) {}

  list: RequestHandler = async (request, response) => {
    const parsed = listQuerySchema.safeParse(request.query);
    if (!parsed.success) throw validationError(parsed.error.issues);

    response.status(200).json(await this.service.list(
      parsed.data.page ?? 1,
      parsed.data.pageSize ?? 20,
    ));
  };

  listOwn: RequestHandler = async (request, response) => {
    const parsed = listQuerySchema.safeParse(request.query);
    if (!parsed.success) throw validationError(parsed.error.issues);
    const setorId = request.authUser?.setorId;
    if (!setorId) throw new AppError(403, 'FORBIDDEN', 'Vínculo institucional não disponível');

    response.status(200).json(await this.service.list(
      parsed.data.page ?? 1,
      parsed.data.pageSize ?? 20,
      setorId,
    ));
  };

  detail: RequestHandler = async (request, response) => {
    const parsed = avisoIdSchema.safeParse(request.params.id);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'ID do aviso inválido');
    }

    response.status(200).json(await this.service.findPublishedById(parsed.data));
  };
}
