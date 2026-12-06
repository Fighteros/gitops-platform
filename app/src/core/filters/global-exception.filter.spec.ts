import {
  ArgumentsHost,
  BadRequestException,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import { GlobalExceptionFilter } from './global-exception.filter';

const run = (exception: unknown) => {
  const json = jest.fn<void, [Record<string, unknown>]>();
  const status = jest.fn<unknown, [number]>().mockReturnValue({ json });
  const host = {
    switchToHttp: () => ({
      getResponse: () => ({ status }),
      getRequest: () => ({ method: 'GET', url: '/v1/notes' }),
    }),
  } as unknown as ArgumentsHost;

  new GlobalExceptionFilter().catch(exception, host);

  return {
    status: status.mock.calls[0][0],
    body: json.mock.calls[0][0],
  };
};

const dbDown = () =>
  new ServiceUnavailableException({
    status: 'error',
    details: {
      database: {
        status: 'down',
        message: 'connect ECONNREFUSED 10.0.0.5:5432',
      },
    },
  });

const duplicate = () =>
  new QueryFailedError('INSERT', [], {
    code: '23505',
    detail: 'Key (title)=(x) already exists',
  } as unknown as Error);

describe('GlobalExceptionFilter', () => {
  const originalEnv = process.env.NODE_ENV;

  beforeAll(() => {
    Logger.overrideLogger(false);
  });

  afterEach(() => {
    process.env.NODE_ENV = originalEnv;
  });

  describe('in production', () => {
    beforeEach(() => {
      process.env.NODE_ENV = 'production';
    });

    it('hides the message of a plain Error', () => {
      const { status, body } = run(
        new Error('connect ECONNREFUSED 10.0.0.5:5432'),
      );

      expect(status).toBe(500);
      expect(body.message).toBe('Internal server error');
      expect(body.details).toBeUndefined();
      expect(JSON.stringify(body)).not.toContain('10.0.0.5');
    });

    it('hides the detail of a duplicate key error', () => {
      const { status, body } = run(duplicate());

      expect(status).toBe(409);
      expect(body.message).toBe('Duplicate entry violates unique constraint');
      expect(body.details).toBeUndefined();
    });

    it('hides the details of a 5xx HttpException', () => {
      const { status, body } = run(dbDown());

      expect(status).toBe(503);
      expect(body.details).toBeUndefined();
      expect(JSON.stringify(body)).not.toContain('10.0.0.5');
    });

    it('keeps the details of a 4xx HttpException', () => {
      const { body } = run(
        new BadRequestException({ message: 'Invalid', details: 'title' }),
      );

      expect(body.details).toBe('title');
    });

    it('keeps the message of an HttpException', () => {
      const { status, body } = run(new NotFoundException('Note not found'));

      expect(status).toBe(404);
      expect(body.message).toBe('Note not found');
    });
  });

  describe('in development', () => {
    beforeEach(() => {
      process.env.NODE_ENV = 'development';
    });

    it('returns the duplicate key detail', () => {
      expect(run(duplicate()).body.details).toBe(
        'Key (title)=(x) already exists',
      );
    });

    it('returns the details of a 5xx HttpException', () => {
      expect(JSON.stringify(run(dbDown()).body)).toContain('10.0.0.5');
    });

    it('returns the stack of a plain Error', () => {
      const { body } = run(new Error('boom'));

      expect(body.details).toContain('Error: boom');
    });
  });
});
