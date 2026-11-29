import { Router } from 'express';
import { HealthController } from './health.controller.js';
import { PrismaHealthRepository } from './health.repository.js';
import { HealthService } from './health.service.js';

const repository = new PrismaHealthRepository();
const service = new HealthService(repository);
const controller = new HealthController(service);

export const healthRouter = Router();

healthRouter.get('/', controller.check);
healthRouter.get('/db', controller.checkDatabase);

