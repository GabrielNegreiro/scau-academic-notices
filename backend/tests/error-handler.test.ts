import express from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { errorHandler } from '../src/middlewares/error-handler.js';

describe('middleware de erros', () => {
  it('oculta detalhes internos de erros inesperados', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const app = express();

    app.get('/controlled-error', () => {
      throw new Error('senha-interna-nao-pode-vazar');
    });
    app.use(errorHandler);

    const response = await request(app).get('/controlled-error');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Ocorreu um erro interno inesperado',
      },
    });
    expect(response.text).not.toContain('senha-interna-nao-pode-vazar');
    expect(response.text).not.toContain('stack');

    log.mockRestore();
  });
});
