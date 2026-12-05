import { Controller, Get, Req } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Module } from '@nestjs/common';
import { Request } from 'express';
import request from 'supertest';
import { applyTrustProxy } from './trust-proxy';

@Controller()
class IpController {
  @Get('ip')
  ip(@Req() req: Request) {
    return { ip: req.ip };
  }
}

@Module({ controllers: [IpController] })
class IpModule {}

const ipSeenBehindProxy = async (hops: number) => {
  const app = await NestFactory.create<NestExpressApplication>(IpModule, {
    logger: false,
  });
  applyTrustProxy(app, hops);
  await app.init();
  const res = await request(app.getHttpServer())
    .get('/ip')
    .set('X-Forwarded-For', '203.0.113.7');
  await app.close();
  return (res.body as { ip: string }).ip;
};

describe('applyTrustProxy', () => {
  it('uses the forwarded client address with one hop', async () => {
    expect(await ipSeenBehindProxy(1)).toBe('203.0.113.7');
  });

  it('ignores X-Forwarded-For with zero hops', async () => {
    expect(await ipSeenBehindProxy(0)).not.toBe('203.0.113.7');
  });
});
