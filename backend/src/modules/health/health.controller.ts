import type { RequestHandler } from 'express';
import type { HealthService } from './health.service.js';

export class HealthController {
  constructor(private readonly service: HealthService) {}

  check: RequestHandler = (_request, response) => {
    response.status(200).json(this.service.getServiceHealth());
  };

  checkDatabase: RequestHandler = async (_request, response) => {
    response.status(200).json(await this.service.getDatabaseHealth());
  };
}

