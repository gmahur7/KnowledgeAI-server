export interface AccessTokenPayload {
  userId: string;
  email: string;
}

export interface RefreshTokenPayload {
  userId: string;
  tokenId: string;
}

/** A refresh payload as returned by `jwt.verify`, with standard claims. */
export interface VerifiedRefreshToken extends RefreshTokenPayload {
  iat: number;
  exp: number;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}