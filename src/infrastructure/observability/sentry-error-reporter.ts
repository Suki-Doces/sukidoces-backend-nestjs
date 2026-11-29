import { Injectable } from '@nestjs/common';
import * as Sentry from '@sentry/node';
import { ErrorReporter } from '@application/ports';

@Injectable()
export class SentryErrorReporter extends ErrorReporter {
  capture(error: unknown): void {
    // O Sentry já estará inicializado globalmente, aqui só capturamos o erro.
    Sentry.captureException(error);
  }
}