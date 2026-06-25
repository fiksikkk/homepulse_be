import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';

import { AuthenticatedRequest, AuthLoginRequest } from './auth.types';
import { AuthGuard } from './auth.guard';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  login(@Body() body: AuthLoginRequest) {
    return this.authService.login(body);
  }

  @Get('me')
  @UseGuards(AuthGuard)
  me(@Req() request: AuthenticatedRequest) {
    return {
      user: request.auth?.sub ?? 'admin',
      expiresAt: request.auth ? new Date(request.auth.exp * 1000).toISOString() : null,
    };
  }
}
