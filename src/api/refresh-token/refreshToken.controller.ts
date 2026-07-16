import type { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";

import { UnauthorizedError } from "../../shared/errors/index.js";
import { sendSuccess } from "../../shared/http/api-response.js";
import {
  clearRefreshTokenCookie,
  readRefreshTokenCookie,
  setRefreshTokenCookie,
} from "../../shared/http/auth-cookies.js";
import type { JwtTokenService } from "../../shared/token/jwt-token.service.js";
import type { UserRepository } from "../user/user.repository.js";
import type { RefreshTokenService } from "./refreshToken.service.js";

export class RefreshTokenController {
  constructor(
    private readonly refreshTokenService: RefreshTokenService,
    private readonly tokenService: JwtTokenService,
    private readonly userRepository: UserRepository
  ) {}


  refresh = async (req: Request, res: Response): Promise<Response> => {
    const presentedToken = readRefreshTokenCookie(req);

    if (!presentedToken) {
      throw new UnauthorizedError("Missing refresh token");
    }

    const { userId, tokenId } =
      await this.refreshTokenService.validate(presentedToken);

    const user = await this.userRepository.getUserById(userId);

    if (!user) {
      await this.refreshTokenService.revoke(tokenId);
      clearRefreshTokenCookie(res);
      throw new UnauthorizedError("User no longer exists");
    }

    await this.refreshTokenService.revoke(tokenId);

    const newTokenId = this.refreshTokenService.newTokenId();
    const tokens = await this.tokenService.generateTokenPair({
      accessTokenPayload: {
        userId: user.id,
        email: user.email,
      },
      refreshTokenPayload: {
        userId: user.id,
        tokenId: newTokenId,
      },
    });

    await this.refreshTokenService.persist({
      tokenId: newTokenId,
      userId: user.id,
      token: tokens.refreshToken,
    });

    setRefreshTokenCookie(res, tokens.refreshToken);

    return sendSuccess(res, { tokens }, StatusCodes.OK);
  };
}
