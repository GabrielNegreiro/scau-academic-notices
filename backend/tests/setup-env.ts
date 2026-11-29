process.env.NODE_ENV = 'test';
process.env.PORT = '3333';
process.env.DATABASE_URL = 'postgresql://scau:local@localhost:5432/scau_test?schema=public';
process.env.CORS_ORIGIN = 'http://localhost:5173';
process.env.JWT_SECRET = '0123456789abcdef'.repeat(4);
process.env.JWT_EXPIRES_IN = '1h';

