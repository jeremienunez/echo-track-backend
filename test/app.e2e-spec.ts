import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { createTestApp } from './create-test-app';

describe('AppController (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('should create from scratch exactly the schema of the entities', async () => {
    const { upQueries } = await app
      .get(DataSource)
      .driver.createSchemaBuilder()
      .log();

    expect(upQueries.map(({ query }) => query)).toEqual([]);
  });

  it('/api/docs-json (GET) should document the real addresses', async () => {
    const { body } = await request(app.getHttpServer())
      .get('/api/docs-json')
      .expect(200);

    expect(Object.keys(body.paths)).toEqual(
      expect.arrayContaining(['/api/auth/register', '/api/auth/login']),
    );
  });

  it('should register a user, log in and read the profile', async () => {
    const server = app.getHttpServer();
    const user = { email: 'alice@example.test', password: 'Passw0rd!x' };

    const registered = await request(server)
      .post('/api/auth/register')
      .send({ ...user, username: 'alice', role: 'USER', provider: 'LOCAL' })
      .expect(201);
    expect(registered.body.data).toMatchObject({
      username: 'alice',
      role: 'USER',
    });
    expect(registered.body.data).not.toHaveProperty('password');

    const loggedIn = await request(server)
      .post('/api/auth/login')
      .send(user)
      .expect(200);

    const profile = await request(server)
      .get('/api/users/profile')
      .set('Authorization', `Bearer ${loggedIn.body.accessToken}`)
      .expect(200);
    expect(profile.body).toMatchObject({ email: user.email });
    expect(profile.body).not.toHaveProperty('password');
  });

  it('should refuse a request without a token', async () => {
    await request(app.getHttpServer()).get('/api/vehicles').expect(401);
  });
});
