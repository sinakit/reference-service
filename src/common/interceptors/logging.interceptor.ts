import { Injectable, NestInterceptor, ExecutionContext, CallHandler, HttpException, HttpStatus } from '@nestjs/common';
import { Observable, throwError } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { LoggerService } from '@lib/logger/logger.service';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  constructor(private logger: LoggerService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const { method, url, ip, headers } = request;
    const userAgent = headers['user-agent'] ?? '-';
    const now = Date.now();

    this.logger.log(`→ ${method} ${url} [${ip}] ${userAgent}`, 'LoggingInterceptor');

    return next.handle().pipe(
      tap(() => {
        const response = context.switchToHttp().getResponse();
        const delay = Date.now() - now;
        this.logger.log(`← ${method} ${url} ${response.statusCode} +${delay}ms`, 'LoggingInterceptor');
      }),
      catchError(err => {
        const delay = Date.now() - now;
        const status = err instanceof HttpException ? err.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
        const logMethod = status >= 500 ? 'error' : 'warn';
        this.logger[logMethod](`← ${method} ${url} ${status} +${delay}ms`, 'LoggingInterceptor');
        return throwError(() => err);
      })
    );
  }
}
