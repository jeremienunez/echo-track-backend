import { getDatabaseOptions } from './database.config';

describe('getDatabaseOptions', () => {
  const initialEnv = process.env;

  beforeEach(() => {
    process.env = { ...initialEnv, DATABASE_URL: 'postgres://localhost/db' };
    delete process.env.DATABASE_SSL;
    delete process.env.NODE_ENV;
  });

  afterAll(() => {
    process.env = initialEnv;
  });

  it('should require DATABASE_URL', () => {
    delete process.env.DATABASE_URL;

    expect(() => getDatabaseOptions()).toThrow('DATABASE_URL');
  });

  it('should build the schema with the migrations only', () => {
    expect(getDatabaseOptions()).toMatchObject({
      migrationsRun: true,
      synchronize: false,
    });
  });

  it('should use SSL in production only, unless DATABASE_SSL says otherwise', () => {
    expect(getDatabaseOptions()).toMatchObject({ ssl: false });

    process.env.NODE_ENV = 'production';
    expect(getDatabaseOptions()).toMatchObject({
      ssl: { rejectUnauthorized: false },
    });

    process.env.DATABASE_SSL = 'false';
    expect(getDatabaseOptions()).toMatchObject({ ssl: false });
  });
});
