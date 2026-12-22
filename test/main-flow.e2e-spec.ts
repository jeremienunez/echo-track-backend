import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { VehicleImage } from '../src/modules/vehicles/entities/vehicle.entity';
import { createTestApp } from './create-test-app';

const ZOE = { brand: 'Renault', model: 'Zoe', year: 2021 };
const COMMUTE = {
  startTime: '2026-12-22T08:00:00.000Z',
  endTime: '2026-12-22T08:30:00.000Z',
  distance: 12.5,
  duration: 30,
  emissionsCo2: 2.31,
  startLocation: 'Nice',
  endLocation: 'Antibes',
  locationPoints: [
    { latitude: 43.7, longitude: 7.26, timestamp: '2026-12-22T08:00:00.000Z' },
    { latitude: 43.58, longitude: 7.12, timestamp: '2026-12-22T08:30:00.000Z' },
  ],
};
// Image PNG valide d'un pixel
const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);
const UNKNOWN_ID = '3f2b8c1e-5d4a-4f6b-9c7d-8e9f0a1b2c3d';

describe('Main flow (e2e)', () => {
  let app: INestApplication;
  let alice: string;
  let bob: string;

  const call = (
    method: 'get' | 'post' | 'put' | 'delete',
    path: string,
    token: string,
  ) =>
    request(app.getHttpServer())
      [method](`/api${path}`)
      .set('Authorization', `Bearer ${token}`);

  // Inscription puis connexion, avec les champs exacts envoyés par le site
  const signUp = async (username: string) => {
    const server = app.getHttpServer();
    const credentials = {
      email: `${username}@example.test`,
      password: 'Passw0rd!x',
    };
    await request(server)
      .post('/api/auth/register')
      .send({ ...credentials, username, role: 'USER', provider: 'LOCAL' })
      .expect(201);
    const { body } = await request(server)
      .post('/api/auth/login')
      .send(credentials)
      .expect(200);
    expect(body.expiresIn).toBe(3600);
    return body.accessToken;
  };

  beforeAll(async () => {
    app = await createTestApp();
    alice = await signUp('alice');
    bob = await signUp('bob');
  });

  afterAll(async () => {
    await app?.close();
  });

  it('should only let the site call the API from a browser', async () => {
    const preflight = (origin: string) =>
      request(app.getHttpServer())
        .options('/api/auth/login')
        .set('Origin', origin)
        .set('Access-Control-Request-Method', 'POST');

    const site = await preflight('http://localhost:4000');
    const other = await preflight('https://other.example');

    expect(site.headers['access-control-allow-origin']).toBe(
      'http://localhost:4000',
    );
    expect(other.headers).not.toHaveProperty('access-control-allow-origin');
  });

  describe('vehicles', () => {
    let path: string;

    it('should add a vehicle, with its images', async () => {
      const imageUrls = ['https://example.com/zoe.jpg'];
      const { body } = await call('post', '/vehicles', alice)
        .send({ ...ZOE, vin: 'VF1AG000000000001', imageUrls })
        .expect(201);

      expect(body).toMatchObject({
        ...ZOE,
        images: [{ imageUrl: imageUrls[0] }],
      });
      expect(body).not.toHaveProperty('user');
      path = `/vehicles/${body.id}`;
    });

    it('should refuse an incomplete vehicle and a VIN already used', async () => {
      await call('post', '/vehicles', alice)
        .send({ brand: 'Renault' })
        .expect(400);
      await call('post', '/vehicles', alice)
        .send({ ...ZOE, vin: 'VF1AG000000000001' })
        .expect(409);
    });

    it('should update only the fields that are sent', async () => {
      const { body } = await call('put', path, alice)
        .send({ color: 'Bleu' })
        .expect(200);

      expect(body).toMatchObject({ ...ZOE, color: 'Bleu' });
      expect(body.images).toHaveLength(1);
    });

    it('should replace the images', async () => {
      const imageUrls = [
        'https://example.com/a.jpg',
        'https://example.com/b.jpg',
      ];
      await call('put', path, alice).send({ imageUrls }).expect(200);

      const { body } = await call('get', path, alice).expect(200);
      expect(body.images).toHaveLength(2);
      expect(body.images).toEqual(
        expect.arrayContaining(
          imageUrls.map((imageUrl) => expect.objectContaining({ imageUrl })),
        ),
      );
    });

    it('should stay invisible to another user', async () => {
      const { body } = await call('get', '/vehicles', bob).expect(200);

      expect(body).toEqual([]);
      await call('get', path, bob).expect(404);
      await call('put', path, bob).send({ color: 'Noir' }).expect(404);
      await call('delete', path, bob).expect(404);
    });

    it('should leave no image behind', async () => {
      const images = app.get(DataSource).getRepository(VehicleImage);
      expect(await images.count()).toBe(2);

      await call('delete', path, alice).expect(200);
      await call('get', path, alice).expect(404);
      await call('delete', path, alice).expect(404);
      expect(await images.count()).toBe(0);
    });
  });

  describe('journeys', () => {
    let path: string;

    it('should add a journey, with its location points in order of time', async () => {
      const locationPoints = [...COMMUTE.locationPoints].reverse();
      const { body } = await call('post', '/journeys', alice)
        .send({ ...COMMUTE, locationPoints })
        .expect(201);

      expect(body).toMatchObject(COMMUTE);
      path = `/journeys/${body.id}`;
    });

    it('should accept a journey without location points', async () => {
      const { body } = await call('post', '/journeys', alice)
        .send({
          ...COMMUTE,
          startTime: '2026-12-22T17:00:00.000Z',
          locationPoints: [],
        })
        .expect(201);

      const list = await call('get', '/journeys', alice).expect(200);
      expect(list.body).toHaveLength(2);
      expect(list.body[0].id).toBe(body.id);
    });

    it('should refuse an incomplete journey', async () => {
      await call('post', '/journeys', alice)
        .send({ distance: 12.5 })
        .expect(400);
    });

    it('should update the distance and the location points', async () => {
      const [firstPoint] = COMMUTE.locationPoints;
      const { body } = await call('put', path, alice)
        .send({ distance: 13, locationPoints: [firstPoint] })
        .expect(200);

      expect(body).toMatchObject({ distance: 13, startLocation: 'Nice' });
      expect(body.locationPoints).toHaveLength(1);
    });

    it('should stay invisible to another user', async () => {
      const { body } = await call('get', '/journeys', bob).expect(200);

      expect(body).toEqual([]);
      await call('get', path, bob).expect(404);
      await call('put', path, bob).send({ distance: 1 }).expect(404);
      await call('delete', path, bob).expect(404);
    });

    it('should delete the journey', async () => {
      await call('delete', path, alice).expect(200);
      await call('get', path, alice).expect(404);
      await call('get', `/journeys/${UNKNOWN_ID}`, alice).expect(404);
      await call('get', '/journeys/not-an-id', alice).expect(400);
    });
  });

  describe('profile image', () => {
    const upload = (content: Buffer) =>
      call('put', '/users/profile', alice).attach('profileImage', content, {
        filename: 'photo.png',
        contentType: 'image/png',
      });

    it('should accept an image', async () => {
      const { body } = await upload(PIXEL).expect(200);

      expect(body.profileImage).toMatch(/\.png$/);
    });

    it('should refuse a file that is not really an image', async () => {
      await upload(Buffer.from('<script>alert(1)</script>')).expect(400);
    });
  });
});
