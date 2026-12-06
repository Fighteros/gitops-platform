import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { RequestContextService } from 'src/core/context/request-context.service';

@Injectable()
export class HeaderValidatorInterceptor implements NestInterceptor {
  private readonly logger = new Logger(HeaderValidatorInterceptor.name);

  constructor(private readonly requestContext: RequestContextService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest<Request>();
    let language = request.headers['accept-language'] as string | undefined;
    let timeZone = request.headers['time-zone'] as string | undefined;

    if (!language) {
      language = 'en';
      this.logger.debug(
        'Fallback: No language found in request headers, setting default language to en',
      );
    }

    this.logger.debug(`Language found in request headers: ${language}`);
    this.requestContext.set('lang', language);
    this.logger.debug(`Language set in language storage: ${language}`);

    if (!timeZone) {
      timeZone = 'Africa/Cairo';
      this.logger.debug(
        'Fallback: No time zone found in request headers, setting default time zone to Africa/Cairo',
      );
    }

    request.headers['time-zone'] = timeZone;
    this.logger.debug(`Time zone applied to request headers: ${timeZone}`);

    return next.handle();
  }
}
