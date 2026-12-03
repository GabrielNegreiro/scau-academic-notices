import type { RequestHandler } from 'express';
import type { SetoresService } from './avisos.setores.service.js';

export class SetoresController {
  constructor(private readonly service: SetoresService) {}

  list: RequestHandler = async (_request, response) => {
    response.status(200).json({ data: await this.service.list() });
  };
}
