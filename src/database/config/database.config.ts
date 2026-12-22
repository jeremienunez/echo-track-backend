import { registerAs } from '@nestjs/config';
import { join } from 'path';
import { DataSourceOptions } from 'typeorm';
import { migrations } from '../migrations';

/**
 * Options TypeORM, communes à l'application (app.module.ts) et à la CLI
 * (data-source.ts).
 *
 * Le schéma est construit uniquement par les migrations, en développement
 * comme en production : `synchronize` reste désactivé pour que les deux
 * environnements aient exactement les mêmes tables.
 */
export const getDatabaseOptions = (): DataSourceOptions => {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('Missing required environment variable: DATABASE_URL');
  }

  // Heroku Postgres impose le SSL avec un certificat auto-signé.
  const ssl = process.env.DATABASE_SSL
    ? process.env.DATABASE_SSL === 'true'
    : process.env.NODE_ENV === 'production';

  return {
    type: 'postgres',
    url,
    entities: [join(__dirname, '..', '..', '**', '*.entity.{ts,js}')],
    migrations,
    migrationsRun: true,
    synchronize: false,
    // Pas de log des requêtes : leurs paramètres contiennent les emails et les
    // empreintes de mots de passe.
    logging: ['error', 'warn', 'migration'],
    ssl: ssl ? { rejectUnauthorized: false } : false,
  };
};

export default registerAs('database', getDatabaseOptions);
