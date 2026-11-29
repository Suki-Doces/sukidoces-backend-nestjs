import * as Sentry from '@sentry/node';
import * as dotenv from 'dotenv';

// Carrega o .env para que o SENTRY_DSN esteja disponível
dotenv.config();

const dsn = process.env.SENTRY_DSN;

if (dsn) {
  Sentry.init({
    dsn,
    environment: process.env.NODE_ENV || 'development',
    tracesSampleRate: 0.1,
    // Integrações automáticas para Express e Banco de Dados
    integrations: [
      Sentry.httpIntegration(),
      Sentry.expressIntegration(),
    ],
  });
  console.log('Sentry APM initialized globally.');
} else {
  console.log('SENTRY_DSN not set: error reporting to Sentry is disabled.');
}