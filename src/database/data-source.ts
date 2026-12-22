import 'dotenv/config';
import { DataSource } from 'typeorm';
import { getDatabaseOptions } from './config/database.config';

/**
 * Source de données utilisée par la CLI TypeORM (`npm run typeorm:*`).
 */
export default new DataSource(getDatabaseOptions());
