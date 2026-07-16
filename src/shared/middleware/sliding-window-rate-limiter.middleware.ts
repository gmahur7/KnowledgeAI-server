import type { Request, Response, NextFunction } from 'express';
import type { SlidingWindowRateLimiter } from '../rate-limiter/sliding-window.rate-limiter.js';
import { TooManyRequestsError } from '../errors/http-errors.js';

interface RateLimitOptions {
  maxRequests: number;
  windowMs: number;
  keyGenerator: (req: Request) => string;
}

export function SlidingWindowRateLimiterMiddleware(
  limiter: SlidingWindowRateLimiter,
  options: RateLimitOptions
) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const key = options.keyGenerator(req);
    const result = await limiter.check(key, options.maxRequests, options.windowMs);

    res.setHeader('X-RateLimit-Limit', options.maxRequests);
    res.setHeader('X-RateLimit-Remaining', result.remaining);

    if (!result.allowed) {
      res.setHeader('Retry-After', Math.ceil(result.retryAfterMs / 1000));
      next(new TooManyRequestsError('Too many attempts, please try again later'));
      return;
    }
    next();
  };
}
