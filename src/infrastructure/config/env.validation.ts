import * as Joi from 'joi';

export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'test', 'production').default('development'),
  PORT: Joi.number().default(3000),

  DATABASE_URL: Joi.string().required(),

  JWT_SECRET: Joi.string().min(16).required(),
  JWT_REFRESH_SECRET: Joi.string().min(16).required(),
  JWT_ACCESS_EXPIRES_IN: Joi.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: Joi.string().default('7d'),

  BCRYPT_SALT_ROUNDS: Joi.number().integer().min(4).max(15).default(12),

  CLOUDINARY_CLOUD_NAME: Joi.string().required(),
  CLOUDINARY_API_KEY: Joi.string().required(),
  CLOUDINARY_API_SECRET: Joi.string().required(),

  GEMINI_API_KEY: Joi.string().allow('').optional(),

  ALLOWED_ORIGINS: Joi.string().allow('').optional(),
  TRUST_PROXY: Joi.string().allow('').optional(),

  THROTTLE_TTL_MS: Joi.number().default(60_000),
  THROTTLE_LIMIT: Joi.number().default(100),

  SENTRY_DSN: Joi.string().allow('').optional(),

  /** false = customer accounts can sign in without confirming their e-mail first. */
  EMAIL_VERIFICATION_REQUIRED: Joi.boolean().default(true),

  SMTP_HOST: Joi.string().allow('').optional(),
  SMTP_PORT: Joi.number().optional(),
  SMTP_USER: Joi.string().allow('').optional(),
  SMTP_PASS: Joi.string().allow('').optional(),
  SMTP_FROM: Joi.string().allow('').optional(),
  FRONTEND_URL: Joi.string().allow('').optional(),
  CLIENT_URL: Joi.string().allow('').optional(),
  SESSION_SECRET: Joi.string().allow('').optional(),

  // 👇 NOVAS VARIÁVEIS ADICIONADAS AQUI 👇

  /** Se preenchido (ex: redis://localhost:6379), ativa o cache no Redis. Se vazio, usa memória RAM. */
  REDIS_URL: Joi.string().uri().allow('').optional(),

  /** Configurações para buscar segredos na AWS em produção (opcionais para dev/CI). */
  AWS_REGION: Joi.string().allow('').optional(),
  AWS_SECRET_ID: Joi.string().allow('').optional(),
});