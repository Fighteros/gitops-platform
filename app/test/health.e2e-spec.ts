import { INestApplication, VersioningType } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';

describe('Health (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /health/live returns 200', async () => {
    await request(app.getHttpServer()).get('/health/live').expect(200);
  });

  it('GET /health/ready returns 200 with the database up', async () => {
    const res = await request(app.getHttpServer())
      .get('/health/ready')
      .expect(200);

    const body = res.body as {
      response: { info: { database: { status: string } } };
    };

    expect(body.response.info.database.status).toBe('up');
  });

  it('does not throttle /health/live', async () => {
    const statuses = await Promise.all(
      Array.from({ length: 150 }, () =>
        request(app.getHttpServer())
          .get('/health/live')
          .then((res) => res.status),
      ),
    );

    expect(statuses.every((status) => status === 200)).toBe(true);
  });
});
