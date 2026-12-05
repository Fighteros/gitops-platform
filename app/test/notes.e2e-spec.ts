import { INestApplication, VersioningType } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';

describe('Notes (e2e)', () => {
  let app: INestApplication<App>;
  const apiKey = process.env.APP_API_KEY as string;
  let noteId: string;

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

  it('POST /v1/notes without a key returns 401', async () => {
    await request(app.getHttpServer())
      .post('/v1/notes')
      .send({ title: 'first' })
      .expect(401);
  });

  it('POST /v1/notes with the key returns 201 and a uuid', async () => {
    const res = await request(app.getHttpServer())
      .post('/v1/notes')
      .set('x-api-key', apiKey)
      .send({ title: 'first', body: 'hello' })
      .expect(201);

    const body = res.body as { response: { id: string } };
    expect(body.response.id).toMatch(/^[0-9a-f-]{36}$/);
    noteId = body.response.id;
  });

  it('GET /v1/notes lists the note', async () => {
    const res = await request(app.getHttpServer()).get('/v1/notes').expect(200);

    const body = res.body as { response: { id: string }[] };
    expect(body.response.map((note) => note.id)).toContain(noteId);
  });

  it('GET /v1/notes/:id returns the note', async () => {
    const res = await request(app.getHttpServer())
      .get(`/v1/notes/${noteId}`)
      .expect(200);

    const body = res.body as { response: { title: string } };
    expect(body.response.title).toBe('first');
  });

  it('GET /v1/notes/not-a-uuid returns 400', async () => {
    await request(app.getHttpServer()).get('/v1/notes/not-a-uuid').expect(400);
  });

  it('GET /v1/notes/<random uuid> returns 404', async () => {
    await request(app.getHttpServer())
      .get(`/v1/notes/${randomUUID()}`)
      .expect(404);
  });

  it('POST /v1/notes with an empty title returns 400', async () => {
    await request(app.getHttpServer())
      .post('/v1/notes')
      .set('x-api-key', apiKey)
      .send({ title: '' })
      .expect(400);
  });

  it('DELETE /v1/notes/:id without a key returns 401', async () => {
    await request(app.getHttpServer())
      .delete(`/v1/notes/${noteId}`)
      .expect(401);
  });

  it('DELETE /v1/notes/:id with the key returns 204, then 404', async () => {
    await request(app.getHttpServer())
      .delete(`/v1/notes/${noteId}`)
      .set('x-api-key', apiKey)
      .expect(204);

    await request(app.getHttpServer())
      .delete(`/v1/notes/${noteId}`)
      .set('x-api-key', apiKey)
      .expect(404);
  });
});
