import type { AccessTokenPayload, RefreshTokenPayload, TokenPair } from './token.types.js';
import jwt from 'jsonwebtoken';

import { env } from '../../config/env.js';

if (!env.JWT_ACCESS_SECRET) {
  throw new Error('');
}
if (!env.JWT_ACCESS_TTL) {
  throw new Error('');
}
if (!env.JWT_REFRESH_SECRET) {
  throw new Error('');
}
if (!env.JWT_REFRESH_TTL) {
  throw new Error('');
}

const accessTokenExpiry = env.JWT_ACCESS_TTL;
const accessTokenSecret = env.JWT_ACCESS_SECRET;
const refreshTokenSecret = env.JWT_REFRESH_SECRET;
const refreshTokenExpiry = env.JWT_REFRESH_TTL;

export const generateAccessToken = (payload: AccessTokenPayload): Promise<string> => {
  const options: jwt.SignOptions = {
    expiresIn: accessTokenExpiry as jwt.SignOptions['expiresIn'],
  };

  return Promise.resolve(jwt.sign(payload, accessTokenSecret, options));
};

export const generateRefreshToken = (payload: RefreshTokenPayload): Promise<string> => {
  const options: jwt.SignOptions = {
    expiresIn: refreshTokenExpiry as jwt.SignOptions['expiresIn'],
  };

  return Promise.resolve(jwt.sign(payload, refreshTokenSecret, options));
};

export const generateTokenPair = async (params: {
  accessTokenPayload: AccessTokenPayload;
  refreshTokenPayload: RefreshTokenPayload;
}): Promise<TokenPair> => {
  const accessToken = await generateAccessToken(params.accessTokenPayload);

  const refreshToken = await generateRefreshToken(params.refreshTokenPayload);

  return {
    accessToken,
    refreshToken,
  };
};

export const verifyAccessToken = (token: string): Promise<AccessTokenPayload> => {
  return Promise.resolve(jwt.verify(token, accessTokenSecret) as AccessTokenPayload);
};

export const verifyRefreshToken = (token: string): Promise<RefreshTokenPayload> => {
  return Promise.resolve(jwt.verify(token, refreshTokenSecret) as RefreshTokenPayload);
};
