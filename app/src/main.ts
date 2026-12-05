import { Logger, VersioningType } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import compression from 'compression';
import { AppModule } from './app.module';

import { ConfigService } from '@nestjs/config';
import { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { WINSTON_MODULE_NEST_PROVIDER } from 'nest-winston';
import { applyTrustProxy } from './core/http/trust-proxy';
import { DocsModule } from './docs/docs.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
  });

  app.useLogger(app.get(WINSTON_MODULE_NEST_PROVIDER));

  const config = app.get(ConfigService);

  app.enableVersioning({
    type: VersioningType.URI,
  });

  applyTrustProxy(app, config.get<number>('app.trustProxyHops') ?? 0);

  app.use(helmet());

  const safeCompression = compression();
  app.use(safeCompression);

  // Accept either a comma-separated list in CORS_ORIGINS or "*".
  const rawOrigins = (config.get<string>('app.cors') ?? '').trim();
  const allowAll = rawOrigins === '*' || rawOrigins.toLowerCase() === 'true';

  app.enableCors({
    origin: allowAll
      ? true
      : rawOrigins
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
    credentials: true,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Authorization', 'Content-Type', 'Accept', 'X-Request-Id'],
    exposedHeaders: ['X-Request-Id'],
    maxAge: 3600,
  });

  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });

  DocsModule.setup(app);

  // Needed so providers get SIGTERM/SIGINT for graceful shutdown
  app.enableShutdownHooks();
  const port = Number(config.get<number>('PORT') ?? 8000);
  await app.listen(port, '0.0.0.0');

  const logger = new Logger('Bootstrap', { timestamp: true });

  logger.log(
    `Server ready on http://localhost:${port}. NODE_ENV=${config.get(
      'app.env',
    )}`,
  );
}
bootstrap();
