import type { Redis } from "ioredis";

export class TokenRevocationService {
  constructor(private readonly redis: Redis) {}

  private key(tokenId: string): string {
    return `auth:revoked-refresh:${tokenId}`;
  }

  async revoke(tokenId: string, ttlSeconds: number): Promise<void> {
    if (ttlSeconds <= 0) {
      return;
    }

    await this.redis.set(this.key(tokenId), "1", "EX", ttlSeconds);
  }

  async isRevoked(tokenId: string): Promise<boolean> {
    const exists = await this.redis.exists(this.key(tokenId));
    return exists === 1;
  }
}
