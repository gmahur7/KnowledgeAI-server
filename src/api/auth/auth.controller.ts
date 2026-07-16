import type { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";

import { sendSuccess } from "../../shared/http/api-response.js";
import {
  clearRefreshTokenCookie,
  readRefreshTokenCookie,
  setRefreshTokenCookie,
} from "../../shared/http/auth-cookies.js";
import type { UserWithoutPassword } from "../user/user.types.js";
import type { AuthService } from "./auth.service.js";
import type { LoginInput, RegisterInput } from "./auth.types.js";
import type { JwtTokenService } from "../../shared/token/jwt-token.service.js";
import type { TokenRevocationService } from "../../shared/token/token-revocation.service.js";
import type { RefreshTokenService } from "../refresh-token/refreshToken.service.js";
import type { TokenPair } from "../../shared/token/token.types.js";

export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly tokenService: JwtTokenService,
    private readonly tokenRevocationService: TokenRevocationService,
    private readonly refreshTokenService: RefreshTokenService
  ) {}

  private async issueSession(
    res: Response,
    user: UserWithoutPassword
  ): Promise<TokenPair> {
    const tokenId = this.refreshTokenService.newTokenId();

    const tokens = await this.tokenService.generateTokenPair({
      accessTokenPayload: {
        userId: user.id,
        email: user.email,
      },
      refreshTokenPayload: {
        userId: user.id,
        tokenId,
      },
    });

    await this.refreshTokenService.persist({
      tokenId,
      userId: user.id,
      token: tokens.refreshToken,
    });

    setRefreshTokenCookie(res, tokens.refreshToken);

    return tokens;
  }

  login = async (req: Request, res: Response): Promise<Response> => {
    const { email, password } = req.body as LoginInput;

    const user = await this.authService.login({ email, password });
    const tokens = await this.issueSession(res, user);

    return sendSuccess(res, { user, tokens }, StatusCodes.OK);
  };

  register = async (req: Request, res: Response): Promise<Response> => {
    const { firstName, lastName, email, password } = req.body as RegisterInput;

    const user = await this.authService.register({
      firstName,
      lastName,
      email,
      password,
    });
    const tokens = await this.issueSession(res, user);

    return sendSuccess(res, { user, tokens }, StatusCodes.CREATED);
  };

  logout = async (req: Request, res: Response): Promise<Response> => {
    const refreshToken = readRefreshTokenCookie(req);

    if (refreshToken) {
      try {
        const payload = await this.tokenService.verifyRefreshToken(refreshToken);
        const ttlSeconds = payload.exp - Math.floor(Date.now() / 1000);

        await Promise.all([
          this.refreshTokenService.revoke(payload.tokenId),
          this.tokenRevocationService.revoke(payload.tokenId, ttlSeconds),
        ]);
      } catch {
        // Token is invalid or already expired — nothing to revoke. We still
        // clear the cookie below so the client ends up logged out.
      }
    }

    clearRefreshTokenCookie(res);

    return sendSuccess(res, { message: "Logged out" }, StatusCodes.OK);
  };
}
