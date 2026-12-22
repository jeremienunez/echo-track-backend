import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { getDatabaseOptions } from '../src/database/config/database.config';
import { configureApp } from '../src/app.setup';
import { AppModule } from '../src/app.module';

/**
 * Démarre l'API comme main.ts, sur une base de test entièrement vide.
 */
export async function createTestApp(): Promise<INestApplication> {
  const dataSource = await new DataSource({
    ...getDatabaseOptions(),
    migrationsRun: false,
  }).initialize();
  await dataSource.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
  await dataSource.destroy();

  const moduleFixture = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = moduleFixture.createNestApplication();
  configureApp(app);
  await app.init();

  return app;
}
