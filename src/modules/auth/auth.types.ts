export interface AuthLoginRequest {
  password: string;
  totpCode: string;
}

export interface AuthTokenPayload {
  sub: 'admin';
  exp: number;
}

export interface AuthenticatedRequest {
  headers: {
    authorization?: string;
  };
  auth?: AuthTokenPayload;
}
