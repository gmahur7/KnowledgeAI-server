import { createHash, randomUUID, timingSafeEqual } from "node:crypto";

import { UnauthorizedError } from "../../shared/errors/index.js";
import type { JwtTokenService } from "../../shared/token/jwt-token.service.js";
import type { RefreshTokenRepository } from "./refreshToken.repository.js";
import type { RefreshTokenIdentity } from "./refreshToken.types.js";

export class RefreshTokenService {
  constructor(
    private readonly refreshTokenRepository: RefreshTokenRepository,
    private readonly tokenService: JwtTokenService
  ) {}

  private hashToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
  }

  private hashesEqual(a: string, b: string): boolean {
    const bufA = Buffer.from(a, "hex");
    const bufB = Buffer.from(b, "hex");

    if (bufA.length !== bufB.length) {
      return false;
    }

    return timingSafeEqual(bufA, bufB);
  }

  newTokenId(): string {
    return randomUUID();
  }

  async persist(params: {
    tokenId: string;
    userId: string;
    token: string;
  }): Promise<void> {
    const { exp } = await this.tokenService.verifyRefreshToken(params.token);

    await this.refreshTokenRepository.create({
      id: params.tokenId,
      userId: params.userId,
      tokenHash: this.hashToken(params.token),
      expiresAt: new Date(exp * 1000),
    });
  }

  async validate(token: string): Promise<RefreshTokenIdentity> {
    let payload;
    try {
      payload = await this.tokenService.verifyRefreshToken(token);
    } catch {
      throw new UnauthorizedError("Invalid or expired refresh token");
    }

    const record = await this.refreshTokenRepository.findById(payload.tokenId);

    if (!record || record.expiresAt.getTime() <= Date.now()) {
      throw new UnauthorizedError("Refresh token is no longer valid");
    }

    if (record.revokedAt) {
      await this.refreshTokenRepository.revokeAllForUser(record.userId);
      throw new UnauthorizedError("Refresh token has been revoked");
    }

    if (!this.hashesEqual(record.tokenHash, this.hashToken(token))) {
      throw new UnauthorizedError("Refresh token mismatch");
    }

    return { userId: payload.userId, tokenId: payload.tokenId };
  }

  async revoke(tokenId: string): Promise<void> {
    await this.refreshTokenRepository.revokeById(tokenId);
  }

  async revokeAllForUser(userId: string): Promise<void> {
    await this.refreshTokenRepository.revokeAllForUser(userId);
  }
}
