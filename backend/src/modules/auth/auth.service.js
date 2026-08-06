import { randomUUID } from 'node:crypto';

import { env } from '../../config/env.js';
import { HttpError } from '../../utils/http-error.js';
import { verifyPassword } from './passwords.js';
import {
  createRefreshToken,
  hashRefreshToken,
  signAccessToken,
  verifyAccessToken,
} from './tokens.js';

const publicUser = (user) => ({
  id: user.id,
  branchId: user.branchId,
  role: user.role,
  name: user.name,
  email: user.email,
  phone: user.phone,
  status: user.status,
});

const addDays = (date, days) => {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
};

export function createAuthService({ repository, authConfig = env.auth }) {
  const issueTokens = async (user) => {
    const accessToken = signAccessToken(
      {
        sub: user.id,
        role: user.role,
        branchId: user.branchId,
        jti: randomUUID(),
      },
      {
        secret: authConfig.jwtAccessSecret,
        expiresInSeconds: authConfig.jwtAccessExpiresInSeconds,
      },
    );
    const refreshToken = createRefreshToken();
    const expiresAt = addDays(new Date(), authConfig.refreshTokenExpiresInDays);

    await repository.createRefreshToken({
      userId: user.id,
      tokenHash: hashRefreshToken(refreshToken),
      expiresAt,
    });

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: authConfig.jwtAccessExpiresInSeconds,
    };
  };

  return {
    async login({ email, password }) {
      if (!email || !password) {
        throw new HttpError(400, 'Email and password are required');
      }

      const user = await repository.findUserByEmail(email.toLowerCase());
      if (!user || user.status !== 'active') {
        throw new HttpError(401, 'Invalid email or password');
      }

      const passwordMatches = await verifyPassword(password, user.passwordHash);
      if (!passwordMatches) {
        throw new HttpError(401, 'Invalid email or password');
      }

      await repository.updateLastLogin(user.id);
      const tokens = await issueTokens(user);

      return {
        ...tokens,
        user: publicUser(user),
      };
    },

    async refresh(refreshToken) {
      if (!refreshToken) {
        throw new HttpError(400, 'Refresh token is required');
      }

      const tokenHash = hashRefreshToken(refreshToken);
      const storedToken = await repository.findRefreshTokenByHash(tokenHash);
      if (!storedToken || storedToken.revokedAt || new Date(storedToken.expiresAt) <= new Date()) {
        throw new HttpError(401, 'Invalid refresh token');
      }

      const user = await repository.findUserById(storedToken.userId);
      if (!user || user.status !== 'active') {
        throw new HttpError(401, 'Invalid refresh token');
      }

      await repository.revokeRefreshToken(tokenHash);
      const tokens = await issueTokens(user);

      return {
        ...tokens,
        user: publicUser(user),
      };
    },

    async logout(refreshToken) {
      if (!refreshToken) {
        return;
      }

      await repository.revokeRefreshToken(hashRefreshToken(refreshToken));
    },

    async authenticate(accessToken) {
      if (!accessToken) {
        throw new HttpError(401, 'Authentication required');
      }

      let claims;
      try {
        claims = verifyAccessToken(accessToken, { secret: authConfig.jwtAccessSecret });
      } catch {
        throw new HttpError(401, 'Invalid access token');
      }

      const user = await repository.findUserById(claims.sub);
      if (!user || user.status !== 'active') {
        throw new HttpError(401, 'Invalid access token');
      }

      return publicUser(user);
    },
  };
}
