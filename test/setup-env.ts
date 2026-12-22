import 'dotenv/config';
import { tmpdir } from 'os';
import { join } from 'path';

const DEFAULT_TEST_DATABASE_URL =
  'postgres://postgres:postgres@localhost:5432/echotrack_test';

const url = process.env.TEST_DATABASE_URL || DEFAULT_TEST_DATABASE_URL;

// Les tests e2e vident la base : refuser tout ce qui n'est pas une base de test.
if (!new URL(url).pathname.endsWith('_test')) {
  throw new Error(
    'TEST_DATABASE_URL must point to a database whose name ends with "_test"',
  );
}

process.env.DATABASE_URL = url;
process.env.DATABASE_SSL = 'false';
process.env.JWT_SECRET = 'e2e-only-secret';
process.env.JWT_EXPIRATION = '1h';
process.env.FRONTEND_URL = 'http://localhost:4000';
process.env.UPLOAD_PATH = join(tmpdir(), 'echotrack-e2e-uploads');
