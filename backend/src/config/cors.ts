import type { CorsOptions } from 'cors';
import { env } from './env.js';

export function getCorsOptions(): CorsOptions {
  if (env.CORS_ORIGIN === '*') {
    return { origin: '*' };
  }

  const allowedOrigins = env.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  return {
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error('Origem não permitida pelo CORS'));
    },
  };
}

