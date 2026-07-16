import type { RefreshToken as PrismaRefreshToken } from "../../generated/prisma/client.js";

export type RefreshToken = PrismaRefreshToken;

export interface CreateRefreshTokenData {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
}

export interface RefreshTokenIdentity {
  userId: string;
  tokenId: string;
}
