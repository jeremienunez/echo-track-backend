import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { Role } from '../src/database/common/enums/role.enum';
import { MonthlyStats } from '../src/modules/admin/admin-stats.service';
import { User } from '../src/modules/users/entities/user.entity';
import { createTestApp } from './create-test-app';

const PASSWORD = 'Passw0rd!x';
const TERMS = { version: 'v1', content: '...', effectiveDate: '2026-01-01' };
const NEW_USER = {
  username: 'created',
  email: 'created@example.test',
  password: PASSWORD,
};

describe('Access control (e2e)', () => {
  let app: INestApplication;
  let alice: { id: string; token: string };
  let bob: { id: string; token: string };
  let admin: { id: string; token: string };

  const call = (
    method: 'get' | 'post' | 'put' | 'delete',
    path: string,
    token?: string,
  ) => {
    const pending = request(app.getHttpServer())[method](`/api${path}`);
    return token ? pending.set('Authorization', `Bearer ${token}`) : pending;
  };

  const login = (email: string, password = PASSWORD) =>
    call('post', '/auth/login').send({ email, password });

  const register = async (username: string) => {
    const email = `${username}@example.test`;
    const { body } = await call('post', '/auth/register')
      .send({ username, email, password: PASSWORD })
      .expect(201);
    const { body: session } = await login(email).expect(200);
    return { id: body.data.id, token: session.accessToken };
  };

  beforeAll(async () => {
    app = await createTestApp();
    alice = await register('alice');
    bob = await register('bob');
    admin = await register('admin');
    await app
      .get(DataSource)
      .getRepository(User)
      .update(admin.id, { role: Role.ADMIN });
  });

  afterAll(async () => {
    await app?.close();
  });

  describe('registration', () => {
    it.each([
      { role: Role.ADMIN },
      { role: Role.BUSINESS_ADMIN },
      { isEmailConfirmed: true },
      { provider: 'GOOGLE' },
    ])('should refuse %p', async (extra) => {
      await call('post', '/auth/register')
        .send({ ...NEW_USER, ...extra })
        .expect(400);
    });
  });

  describe('routes reserved to administrators', () => {
    it.each([
      ['get', '/admin/users'],
      ['get', '/admin/stats'],
      ['post', '/admin/users'],
      ['put', '/admin/users/:bob'],
      ['delete', '/admin/users/:bob'],
      ['get', '/business/users'],
      ['post', '/business/create-user'],
      ['put', '/business/update-user/:bob'],
      ['delete', '/business/delete-user/:bob'],
      ['post', '/app/users'],
      ['put', '/app/users/:bob'],
      ['post', '/app/terms-conditions'],
      ['post', '/terms-conditions'],
      ['get', '/roles'],
      ['put', '/roles/users/:bob'],
      ['delete', '/roles/users/:bob'],
    ] as const)('%s %s', async (method, path) => {
      const url = path.replace(':bob', bob.id);

      await call(method, url).expect(401);
      await call(method, url, alice.token).expect(403);
    });
  });

  describe("another user's data", () => {
    it.each([
      ['get', '/app/users/:bob'],
      ['delete', '/app/users/:bob'],
      ['get', '/app/terms-conditions/acceptances/:bob'],
      ['get', '/terms-conditions/acceptances/:bob'],
      ['post', '/terms-conditions/v1/accept/:bob'],
    ] as const)('%s %s should be refused', async (method, path) => {
      await call(method, path.replace(':bob', bob.id), alice.token).expect(403);
    });

    it('should stay readable by their owner', async () => {
      const { body } = await call(
        'get',
        `/app/users/${alice.id}`,
        alice.token,
      ).expect(200);

      expect(body.email).toBe('alice@example.test');
      expect(JSON.stringify(body)).not.toMatch(/password/i);
    });
  });

  describe('own profile', () => {
    it.each([{ role: Role.ADMIN }, { id: 'other' }, { isActive: false }])(
      'should refuse to change %p',
      async (change) => {
        await call('put', '/users/profile', alice.token)
          .send(change)
          .expect(400);
      },
    );

    it('should store a new password as a hash and accept it at login', async () => {
      const password = '$2b$Changed1!';
      await call('put', '/users/profile', alice.token)
        .send({ password, firstName: 'Alice' })
        .expect(200);

      const stored = await app
        .get(DataSource)
        .getRepository(User)
        .findOneByOrFail({ id: alice.id });
      expect(stored.password).toMatch(/^\$2b\$10\$.{53}$/);
      expect(stored.firstName).toBe('Alice');
      await login('alice@example.test').expect(401);
      await login('alice@example.test', password).expect(200);
    });

    it('should answer 409 for a username that is taken', async () => {
      await call('put', '/users/profile', alice.token)
        .send({ username: 'bob' })
        .expect(409);
    });
  });

  describe('administrator', () => {
    it('should create, list, update and delete a real account', async () => {
      const created = await call('post', '/admin/users', admin.token)
        .send(NEW_USER)
        .expect(201);
      const { id } = created.body;

      const list = await call('get', '/admin/users', admin.token).expect(200);
      expect(list.body.total).toBe(4);
      expect(JSON.stringify(list.body)).not.toMatch(/password/i);

      const updated = await call('put', `/admin/users/${id}`, admin.token)
        .send({ firstName: 'Zoé' })
        .expect(200);
      expect(updated.body.firstName).toBe('Zoé');

      await call('delete', `/admin/users/${id}`, admin.token).expect(200);
      await call('delete', `/admin/users/${id}`, admin.token).expect(404);
    });

    it('should read figures that match the stored journeys', async () => {
      const now = new Date();
      const inMonth = (offset: number) =>
        new Date(now.getFullYear(), now.getMonth() - offset, 1, 12);
      const travel = (token: string, startTime: Date, emissionsCo2: number) =>
        call('post', '/journeys', token)
          .send({
            startTime: startTime.toISOString(),
            endTime: startTime.toISOString(),
            distance: 10.5,
            duration: 20,
            emissionsCo2,
            startLocation: 'Nice',
            endLocation: 'Antibes',
            locationPoints: [],
          })
          .expect(201);
      const empty = await call('get', '/admin/stats', admin.token).expect(200);
      expect(empty.body).toMatchObject({
        journeys: { total: 0, distance: 0, emissionsCo2: 0 },
        topUsers: [],
      });

      await travel(alice.token, inMonth(0), 1.5);
      await travel(bob.token, inMonth(0), 4);
      await travel(bob.token, inMonth(2), 2.25);
      await travel(bob.token, inMonth(7), 3);
      await call('post', '/vehicles', alice.token)
        .send({ brand: 'Renault', model: 'Zoe', year: 2021 })
        .expect(201);

      const { body } = await call('get', '/admin/stats', admin.token).expect(
        200,
      );
      const total = await app.get(DataSource).getRepository(User).count();
      expect(body.users).toEqual({ total, active: total });
      expect(body.vehicles).toBe(1);
      expect(body.journeys).toEqual({
        total: 4,
        distance: 42,
        emissionsCo2: 10.75,
      });
      const monthly = body.monthly as MonthlyStats[];
      expect(
        monthly.map(({ journeys, emissionsCo2 }) => [journeys, emissionsCo2]),
      ).toEqual([
        [0, 0],
        [0, 0],
        [0, 0],
        [1, 2.25],
        [0, 0],
        [2, 5.5],
      ]);
      expect(monthly[5].month).toBe(
        `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`,
      );
      expect(body.topUsers).toMatchObject([
        { id: bob.id, journeys: 3, emissionsCo2: 9.25 },
        { id: alice.id, journeys: 1, emissionsCo2: 1.5 },
      ]);
      expect(JSON.stringify(body)).not.toMatch(/password|example\.test/i);
    });

    it('should publish terms that anyone can read and a user can accept', async () => {
      await call('post', '/terms-conditions', admin.token)
        .send({ version: 'v1' })
        .expect(400);
      await call('post', '/terms-conditions', admin.token)
        .send(TERMS)
        .expect(201);
      await call('get', '/terms-conditions/v1').expect(200);
      await call(
        'post',
        `/terms-conditions/v1/accept/${alice.id}`,
        alice.token,
      ).expect(201);

      const { body } = await call(
        'get',
        `/terms-conditions/acceptances/${alice.id}`,
        alice.token,
      ).expect(200);
      expect(body).toHaveLength(1);
    });

    it('should give and take back a role, effective at once', async () => {
      const path = `/roles/users/${bob.id}`;

      await call('put', path, admin.token).send({ role: 'BOSS' }).expect(400);
      await call('put', path, admin.token)
        .send({ role: Role.ADMIN })
        .expect(200);
      const { body } = await call('get', '/roles', bob.token).expect(200);
      expect(body).toContainEqual({ role: Role.ADMIN, users: 2 });

      await call('delete', path, admin.token).expect(200);
      await call('get', '/roles', bob.token).expect(403);
    });

    it('should not remove the last administrator', async () => {
      await call('delete', `/roles/users/${admin.id}`, admin.token).expect(409);
      await call('delete', `/admin/users/${admin.id}`, admin.token).expect(409);
      await call('get', '/roles', admin.token).expect(200);
    });
  });

  it('should lock out a disabled or deleted account', async () => {
    const users = app.get(DataSource).getRepository(User);

    await users.update(bob.id, { isActive: false });
    await call('get', '/users/profile', bob.token).expect(401);
    await login('bob@example.test').expect(401);

    await users.delete(bob.id);
    await call('get', '/users/profile', bob.token).expect(401);
  });
});
