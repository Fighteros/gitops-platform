import { CallHandler, ExecutionContext, Logger } from '@nestjs/common';
import { of } from 'rxjs';
import { RequestContextService } from 'src/core/context/request-context.service';
import { HeaderValidatorInterceptor } from './header-validator.interceptor';

describe('HeaderValidatorInterceptor', () => {
  const originalEnv = process.env.NODE_ENV;

  beforeAll(() => {
    Logger.overrideLogger(false);
  });

  beforeEach(() => {
    process.env.NODE_ENV = 'production';
  });

  afterEach(() => {
    process.env.NODE_ENV = originalEnv;
  });

  it('falls back to default language and time zone when the headers are missing', () => {
    const request = { headers: {} as Record<string, string> };
    const context = {
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;
    const next = { handle: jest.fn().mockReturnValue(of('ok')) };
    const requestContext = { set: jest.fn() };
    const interceptor = new HeaderValidatorInterceptor(
      requestContext as unknown as RequestContextService,
    );

    interceptor.intercept(context, next as CallHandler);

    expect(next.handle).toHaveBeenCalled();
    expect(requestContext.set).toHaveBeenCalledWith('lang', 'en');
    expect(request.headers['time-zone']).toBe('Africa/Cairo');
  });
});
