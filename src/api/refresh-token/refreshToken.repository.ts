import { prisma } from "../../infra/database/prisma.js";
import type {
  CreateRefreshTokenData,
  RefreshToken,
} from "./refreshToken.types.js";

export class RefreshTokenRepository {
  async create(data: CreateRefreshTokenData): Promise<RefreshToken> {
    return await prisma.refreshToken.create({ data });
  }

  async findById(id: string): Promise<RefreshToken | null> {
    return await prisma.refreshToken.findUnique({ where: { id } });
  }


  async revokeById(id: string): Promise<void> {
    await prisma.refreshToken.updateMany({
      where: { id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }


  async revokeAllForUser(userId: string): Promise<void> {
    await prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async deleteExpired(now: Date = new Date()): Promise<number> {
    const { count } = await prisma.refreshToken.deleteMany({
      where: { expiresAt: { lte: now } },
    });

    return count;
  }
}
