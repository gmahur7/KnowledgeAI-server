import jwt from "jsonwebtoken";

import type {
  AccessTokenPayload,
  RefreshTokenPayload,
  TokenPair,
  VerifiedRefreshToken,
} from "./token.types.js";

export class JwtTokenService {
  constructor(
    private readonly accessTokenSecret: string,
    private readonly refreshTokenSecret: string,
    private readonly accessTokenExpiry: string,
    private readonly refreshTokenExpiry: string
  ) {}

  generateAccessToken(
    payload: AccessTokenPayload
  ): Promise<string> {
    const options: jwt.SignOptions = {
      expiresIn: this.accessTokenExpiry as jwt.SignOptions["expiresIn"],
    };

    return Promise.resolve(
      jwt.sign(payload, this.accessTokenSecret, options)
    );
  }

  generateRefreshToken(
    payload: RefreshTokenPayload
  ): Promise<string> {
    const options: jwt.SignOptions = {
      expiresIn: this.refreshTokenExpiry as jwt.SignOptions["expiresIn"],
    };

    return Promise.resolve(
      jwt.sign(payload, this.refreshTokenSecret, options)
    );
  }

  async generateTokenPair(params: {
    accessTokenPayload: AccessTokenPayload;
    refreshTokenPayload: RefreshTokenPayload;
  }): Promise<TokenPair> {
    const accessToken = await this.generateAccessToken(
      params.accessTokenPayload
    );

    const refreshToken = await this.generateRefreshToken(
      params.refreshTokenPayload
    );

    return {
      accessToken,
      refreshToken,
    };
  }

  verifyAccessToken(
    token: string
  ): Promise<AccessTokenPayload> {
    return Promise.resolve(
      jwt.verify(token, this.accessTokenSecret) as AccessTokenPayload
    );
  }

  verifyRefreshToken(
    token: string
  ): Promise<VerifiedRefreshToken> {
    return Promise.resolve(
      jwt.verify(token, this.refreshTokenSecret) as VerifiedRefreshToken
    );
  }
}