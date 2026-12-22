import { validateEnv } from './env.validation';

describe('validateEnv', () => {
  const required = {
    DATABASE_URL: 'postgres://localhost/echotrack',
    JWT_SECRET: 'secret',
  };

  it('should name every missing variable', () => {
    expect(() => validateEnv({ DATABASE_URL: '' })).toThrow(
      'Missing required environment variables: DATABASE_URL, JWT_SECRET',
    );
  });

  it('should fill in the settings needed to sign a token', () => {
    expect(validateEnv(required)).toEqual({
      ...required,
      JWT_EXPIRATION: '1h',
      FRONTEND_URL: 'http://localhost:4000',
    });
  });

  it('should keep the values that are set', () => {
    const config = {
      ...required,
      JWT_EXPIRATION: '15m',
      FRONTEND_URL: 'https://example.com',
    };

    expect(validateEnv(config)).toEqual(config);
  });
});
