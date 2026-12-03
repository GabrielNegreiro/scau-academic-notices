import type { RequestHandler } from 'express';
import { parse } from './admin.validation.js';
import { sectorInputSchema, sectorListSchema, sectorPatchSchema, statusSchema, uuidSchema } from './admin.schema.js';
import type { AdminSectorsService } from './sectors.service.js';

export class AdminSectorsController {
  constructor(private readonly service: AdminSectorsService) {}
  options: RequestHandler = async (_request, response) => {
    response.json(await this.service.options());
  };
  list: RequestHandler = async (request, response) => {
    response.json(await this.service.list(parse(sectorListSchema, request.query)));
  };
  get: RequestHandler = async (request, response) => {
    response.json(await this.service.get(parse(uuidSchema, request.params.id)));
  };
  create: RequestHandler = async (request, response) => {
    const sector = await this.service.create(parse(sectorInputSchema, request.body));
    response.status(201).location(`/api/admin/setores/${sector.id}`).json(sector);
  };
  update: RequestHandler = async (request, response) => {
    response.json(await this.service.update(parse(uuidSchema, request.params.id), parse(sectorPatchSchema, request.body)));
  };
  status: RequestHandler = async (request, response) => {
    response.json(await this.service.status(parse(uuidSchema, request.params.id), parse(statusSchema, request.body).ativo));
  };
}
