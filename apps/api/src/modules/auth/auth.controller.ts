import { Body, Controller, Get, Ip, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { RegisterDoctorDto } from './dto/register-doctor.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshDto } from './dto/refresh.dto';
import {
  ChangePasswordDto,
  OtpLoginDto,
  OtpRequestDto,
  PhoneChangeConfirmDto,
  PhoneChangeRequestDto,
  TwoFactorDto,
  ResetPasswordDto,
  VerifyEmailDto,
} from './dto/password.dto';
import { Throttle } from '@nestjs/throttler';
import { CaptchaGuard } from '../../common/guards/captcha.guard';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../common/decorators/current-user.decorator';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register/doctor')
  @Throttle({ default: { limit: 5, ttl: 60 * 60 * 1000 } })
  @UseGuards(CaptchaGuard)
  @ApiOperation({ summary: 'Register a doctor (creates user, tenant, doctor)' })
  registerDoctor(@Body() dto: RegisterDoctorDto, @Ip() ip: string) {
    return this.authService.registerDoctor(dto, ip);
  }

  @Post('login')
  @Throttle({ default: { limit: 10, ttl: 15 * 60 * 1000 } })
  @ApiOperation({ summary: 'Login with email and password' })
  login(@Body() dto: LoginDto, @Ip() ip: string) {
    return this.authService.login(dto, ip);
  }

  @Post('refresh')
  @ApiOperation({ summary: 'Refresh access token' })
  refresh(@Body() dto: RefreshDto) {
    return this.authService.refresh(dto.refreshToken);
  }

  @Post('logout')
  @ApiOperation({ summary: 'Logout and revoke refresh token' })
  logout(@Body() dto: RefreshDto) {
    return this.authService.logout(dto.refreshToken);
  }

  @Post('otp/request')
  @Throttle({ default: { limit: 8, ttl: 15 * 60 * 1000 } })
  @UseGuards(CaptchaGuard)
  @ApiOperation({ summary: 'Send a 4-digit code by SMS or email' })
  requestOtp(@Body() dto: OtpRequestDto) {
    return this.authService.requestOtp(dto);
  }

  @Post('otp/login')
  @Throttle({ default: { limit: 10, ttl: 15 * 60 * 1000 } })
  @ApiOperation({ summary: 'Sign in with a 4-digit code' })
  loginWithOtp(@Body() dto: OtpLoginDto, @Ip() ip: string) {
    return this.authService.loginWithOtp(dto, ip);
  }

  @Post('reset-password')
  @Throttle({ default: { limit: 10, ttl: 60 * 60 * 1000 } })
  @ApiOperation({ summary: 'Set a new password with a 4-digit code' })
  resetPassword(@Body() dto: ResetPasswordDto, @Ip() ip: string) {
    return this.authService.resetPassword(dto, ip);
  }

  @Post('verify-email')
  @Throttle({ default: { limit: 20, ttl: 60 * 60 * 1000 } })
  @ApiOperation({ summary: 'Confirm an email address' })
  verifyEmail(@Body() dto: VerifyEmailDto) {
    return this.authService.verifyEmail(dto.token);
  }

  @Post('resend-verification')
  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 3, ttl: 60 * 60 * 1000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Send the verification email again' })
  resendVerification(@CurrentUser() user: AuthUser) {
    return this.authService.resendVerification(user);
  }

  @Post('change-password')
  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 5, ttl: 15 * 60 * 1000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Change password while signed in' })
  changePassword(
    @CurrentUser() user: AuthUser,
    @Body() dto: ChangePasswordDto,
    @Ip() ip: string,
  ) {
    return this.authService.changePassword(user, dto, ip);
  }

  @Post('two-factor')
  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 5, ttl: 15 * 60 * 1000 } })
  @ApiBearerAuth()
  setTwoFactor(@CurrentUser() user: AuthUser, @Body() dto: TwoFactorDto) {
    return this.authService.setTwoFactor(user, dto.enabled, dto.password);
  }

  @Post('sign-out-all')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  signOutAll(@CurrentUser() user: AuthUser) {
    return this.authService.signOutEverywhere(user);
  }

  @Post('phone/request')
  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 5, ttl: 15 * 60 * 1000 } })
  @ApiBearerAuth()
  requestPhone(@Body() dto: PhoneChangeRequestDto) {
    return this.authService.requestPhoneChange(dto.phone);
  }

  @Post('phone/confirm')
  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 10, ttl: 15 * 60 * 1000 } })
  @ApiBearerAuth()
  confirmPhone(@CurrentUser() user: AuthUser, @Body() dto: PhoneChangeConfirmDto) {
    return this.authService.confirmPhoneChange(user, dto.phone, dto.code, dto.password);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Current authenticated user' })
  me(@CurrentUser() user: AuthUser) {
    return this.authService.me(user);
  }
}
