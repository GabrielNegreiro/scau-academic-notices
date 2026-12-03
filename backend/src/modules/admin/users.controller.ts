import type { RequestHandler } from 'express';
import { parse } from './admin.validation.js';
import { resetPasswordSchema, responsibleInputSchema, statusSchema, userListSchema, uuidSchema } from './admin.schema.js';
import type { AdminUsersService } from './users.service.js';

export class AdminUsersController {
  constructor(private readonly service: AdminUsersService) {}
  list: RequestHandler = async (request, response) => {
    response.json(await this.service.list(parse(userListSchema, request.query)));
  };
  get: RequestHandler = async (request, response) => {
    response.json(await this.service.get(parse(uuidSchema, request.params.id)));
  };
  createResponsible: RequestHandler = async (request, response) => {
    const user = await this.service.createResponsible(parse(responsibleInputSchema, request.body));
    response.status(201).location(`/api/admin/usuarios/${user.id}`).json(user);
  };
  status: RequestHandler = async (request, response) => {
    response.json(await this.service.status(parse(uuidSchema, request.params.id),
      parse(statusSchema, request.body).ativo, request.authUser!.id));
  };
  resetPassword: RequestHandler = async (request, response) => {
    await this.service.resetPassword(parse(uuidSchema, request.params.id),
      parse(resetPasswordSchema, request.body).senhaTemporaria);
    response.status(204).send();
  };
}
