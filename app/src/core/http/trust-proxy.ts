import { NestExpressApplication } from '@nestjs/platform-express';

export function applyTrustProxy(
  app: NestExpressApplication,
  hops: number,
): void {
  if (hops > 0) app.set('trust proxy', hops);
}
