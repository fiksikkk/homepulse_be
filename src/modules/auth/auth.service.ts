import { Injectable, UnauthorizedException } from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'node:crypto';

import { AppConfigService } from '../../common/config/app-config.service';
import { AuthLoginRequest, AuthTokenPayload } from './auth.types';
import { verifyTotpCode } from './totp.util';

@Injectable()
export class AuthService {
  private readonly authConfig;

  constructor(private readonly configService: AppConfigService) {
    this.authConfig = this.configService.getEnv().auth;
  }

  login(request: AuthLoginRequest): { accessToken: string; expiresAt: string } {
    this.assertValidCredentials(request);

    const payload: AuthTokenPayload = {
      sub: 'admin',
      exp: Math.floor(Date.now() / 1000) + this.authConfig.sessionTtlSec,
    };

    return {
      accessToken: this.signToken(payload),
      expiresAt: new Date(payload.exp * 1000).toISOString(),
    };
  }

  verifyAccessToken(token: string): AuthTokenPayload {
    const [encodedPayload, signature] = token.split('.');
    if (!encodedPayload || !signature) {
      throw new UnauthorizedException('Invalid access token');
    }

    const expectedSignature = this.sign(encodedPayload);
    if (!safeEqual(signature, expectedSignature)) {
      throw new UnauthorizedException('Invalid access token');
    }

    const payload = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf-8'),
    ) as AuthTokenPayload;

    if (payload.sub !== 'admin' || !payload.exp || payload.exp <= Math.floor(Date.now() / 1000)) {
      throw new UnauthorizedException('Access token expired');
    }

    return payload;
  }

  private assertValidCredentials(request: AuthLoginRequest): void {
    const password = request.password?.trim() ?? '';
    const totpCode = request.totpCode?.trim() ?? '';

    if (!safeEqual(password, this.authConfig.adminPassword)) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (!verifyTotpCode(this.authConfig.totpSecret, totpCode)) {
      throw new UnauthorizedException('Invalid credentials');
    }
  }

  private signToken(payload: AuthTokenPayload): string {
    const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf-8').toString(
      'base64url',
    );
    return `${encodedPayload}.${this.sign(encodedPayload)}`;
  }

  private sign(value: string): string {
    return createHmac('sha256', this.authConfig.tokenSecret)
      .update(value)
      .digest('base64url');
  }
}

function safeEqual(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left, 'utf-8');
  const rightBuffer = Buffer.from(right, 'utf-8');

  if (leftBuffer.length !== rightBuffer.length) {
    return false;
  }

  return timingSafeEqual(leftBuffer, rightBuffer);
}
