import { AppError } from '../../shared/errors/app-error.js';
import type { HealthRepository } from './health.repository.js';

export interface ServiceHealth {
  status: 'ok';
  service: 'scau-api';
}

export class HealthService {
  constructor(private readonly repository: HealthRepository) {}

  getServiceHealth(): ServiceHealth {
    return { status: 'ok', service: 'scau-api' };
  }

  async getDatabaseHealth(): Promise<{ status: 'ok'; database: 'connected' }> {
    const connected = await this.repository.canConnect();

    if (!connected) {
      throw new AppError(
        503,
        'DATABASE_UNAVAILABLE',
        'O banco de dados não está disponível',
      );
    }

    return { status: 'ok', database: 'connected' };
  }
}

