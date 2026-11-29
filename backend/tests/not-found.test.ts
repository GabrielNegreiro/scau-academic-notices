import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';

describe('rota inexistente', () => {
  it('retorna um erro 404 padronizado', async () => {
    const response = await request(createApp()).get('/api/rota-inexistente');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: {
        code: 'ROUTE_NOT_FOUND',
        message: 'Rota GET /api/rota-inexistente não encontrada',
      },
    });
  });
});

