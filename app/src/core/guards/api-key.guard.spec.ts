import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiKeyGuard } from './api-key.guard';

const key = 'a'.repeat(64);

const run = (header?: string) => {
  const config = { getOrThrow: () => key } as unknown as ConfigService;
  const context = {
    switchToHttp: () => ({
      getRequest: () => ({
        headers: header === undefined ? {} : { 'x-api-key': header },
      }),
    }),
  } as unknown as ExecutionContext;
  return new ApiKeyGuard(config).canActivate(context);
};

describe('ApiKeyGuard', () => {
  it('rejects a missing key', () => {
    expect(() => run()).toThrow(UnauthorizedException);
  });

  it('rejects a wrong key of the same length', () => {
    expect(() => run('b'.repeat(64))).toThrow(UnauthorizedException);
  });

  it('rejects a shorter wrong key without a RangeError', () => {
    expect(() => run('abc')).toThrow(UnauthorizedException);
  });

  it('accepts the correct key', () => {
    expect(run(key)).toBe(true);
  });
});
