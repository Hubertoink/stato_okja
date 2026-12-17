import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsAscii, IsBoolean, IsEmail, IsIn, IsOptional, IsString, IsUUID, Length, MaxLength, MinLength } from 'class-validator';
import { SUPPORTED_LOCALES, SUPPORTED_THEME_MODES, SUPPORTED_NAVIGATION_LAYOUTS, type NavigationLayout, SUPPORTED_VIEW_DENSITIES, type SupportedLocale, type ThemeMode, type ViewDensity } from '../../users/entities/user.entity';

export class LoginDto {
  @IsAscii()
  @IsEmail()
  @MaxLength(200)
  email!: string;

  @IsString()
  @MinLength(1)
  password!: string;
}

export class InitialSetupDto {
  @IsString()
  @Length(32, 256)
  setupToken!: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(200)
  email?: string;

  @IsString()
  @MinLength(1)
  password!: string;
}

export class VerifyTwoFactorDto {
  @IsString()
  @MinLength(1)
  challengeToken!: string;

  @IsString()
  @Length(6, 20)
  code!: string;
}

export class ResendTwoFactorDto {
  @IsString()
  @MinLength(1)
  challengeToken!: string;
}

export class InvitationMessageDto {
  @ApiPropertyOptional({ maxLength: 1000, description: 'Persönliche Nachricht in der Einladungs-E-Mail' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  message?: string;
}

export class InviteUserDto extends InvitationMessageDto {
  @IsAscii()
  @IsEmail()
  @MaxLength(200)
  email!: string;

  @IsOptional()
  @IsString()
  @Length(1, 200)
  name?: string;

  @IsOptional()
  @IsIn(['superadmin', 'org_admin', 'editor', 'user'])
  role?: 'superadmin' | 'org_admin' | 'editor' | 'user';

  @IsOptional()
  @IsUUID()
  orgId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  orgName?: string;
}

export class CreateLocalUserDto {
  @IsAscii()
  @IsEmail()
  @MaxLength(200)
  email!: string;

  @IsOptional()
  @IsString()
  @Length(1, 200)
  name?: string;

  @IsOptional()
  @IsIn(['superadmin', 'org_admin', 'editor', 'user'])
  role?: 'superadmin' | 'org_admin' | 'editor' | 'user';

  @IsUUID()
  orgId!: string;

  @IsString()
  @MinLength(1)
  temporaryPassword!: string;
}

export class AcceptInviteDto {
  @IsString()
  @MinLength(1)
  token!: string;

  @IsString()
  @MinLength(1)
  password!: string;

  @IsBoolean({ message: 'Bitte lade die Einladungsseite neu und bestätige die Nutzungsbedingungen. Falls das Kästchen fehlt, öffne den aktuellen Einladungslink in einem privaten Browserfenster.' })
  termsAccepted!: boolean;
}

export class RequestPasswordResetDto {
  @IsAscii()
  @IsEmail()
  @MaxLength(200)
  email!: string;
}

export class ResetPasswordDto {
  @IsString()
  @MinLength(1)
  token!: string;

  @IsString()
  @MinLength(1)
  password!: string;
}

export class ValidateResetTokenDto {
  @IsString()
  @MinLength(1)
  token!: string;
}

export class AdminResetPasswordDto {
  @IsUUID()
  userId!: string;

  @IsOptional()
  @IsIn(['email', 'temporary_password'])
  mode?: 'email' | 'temporary_password';

  @IsOptional()
  @IsString()
  temporaryPassword?: string;
}

export class ChangePasswordDto {
  @IsString()
  @MinLength(1)
  currentPassword!: string;

  @IsString()
  @MinLength(1)
  newPassword!: string;
}

export class UpdateMeDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  avatarUrl?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  theme?: string;

  @IsOptional()
  @IsIn(SUPPORTED_THEME_MODES)
  themeMode?: ThemeMode;

  @IsOptional()
  @IsIn(SUPPORTED_VIEW_DENSITIES)
  viewDensity?: ViewDensity;

  @IsOptional()
  @IsIn(SUPPORTED_NAVIGATION_LAYOUTS)
  navigationLayout?: NavigationLayout;

  @IsOptional()
  @IsBoolean()
  sidebarColoredIcons?: boolean;

  @IsOptional()
  @IsIn(SUPPORTED_LOCALES)
  locale?: SupportedLocale;
}
