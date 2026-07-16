import { pino, type Logger, type LoggerOptions } from 'pino';
import { env } from '../../config/env.js';
import { getLogContext } from './logger-context.js';

const isProduction = env.NODE_ENV === 'production';

const options: LoggerOptions = {
  level: env.LOG_LEVEL ?? (isProduction ? 'info' : 'debug'),
  base: { service: 'os-server' },

  redact: {
    paths: [
      'password',
      '*.password',
      'passwordHash',
      '*.passwordHash',
      'tokenHash',
      '*.tokenHash',
      'accessToken',
      'refreshToken',
      '*.accessToken',
      '*.refreshToken',
      'req.headers.authorization',
      'req.headers.cookie',
    ],
    censor: '[REDACTED]',
  },

  mixin() {
    const context = getLogContext();
    return context?.correlationId ? { correlationId: context.correlationId } : {};
  },
};

export const logger: Logger = isProduction
  ? pino(options)
  : pino({
      ...options,
      transport: {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'SYS:HH:MM:ss.l',
          ignore: 'pid,hostname,service',
        },
      },
    });

export function createLogger(bindings: Record<string, unknown>): Logger {
  return logger.child(bindings);
}
