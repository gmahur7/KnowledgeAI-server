import type { Redis } from 'ioredis';

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterMs: number;
}

export class SlidingWindowRateLimiter {
  constructor(private readonly redis: Redis) {}

  async check(key: string, maxRequests: number, windowMs: number): Promise<RateLimitResult> {
    const now = Date.now();
    const windowStart = now - windowMs;

    const luaScript = `
        redis.call('ZREMRANGEBYSCORE',KEYS[1],0,ARGV[1])
        local count = redis.call('ZCARD',KEYS[1])
        if count < tonumber(ARGV[2]) then
            redis.call('ZADD',KEYS[1],ARGV[3],ARGV[3])
            redis.call('PEXPIRE',KEYS[1],ARGV[4])
            return count + 1
        else
            return -1
        end
    `;

    const result =await  this.redis.eval(
      luaScript,
      1,
      key,
      windowStart.toString(),
      maxRequests.toString(),
      now.toString(),
      windowMs.toString()
    );

    if (result === -1) {
      const oldest = await this.redis.zrange(key, 0, 0, 'WITHSCORES');
      const oldestTimestamp = oldest[1] ? Number(oldest[1]) : now;
      const retryAfterMs = Math.max(0, windowMs - (now - oldestTimestamp));
      return { allowed: false, remaining: 0, retryAfterMs };
    }
    return { allowed: true, remaining: maxRequests - Number(result), retryAfterMs: 0 };
  }
}
