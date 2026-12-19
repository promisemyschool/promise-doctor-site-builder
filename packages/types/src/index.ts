export type RoleCode =
  | 'SUPER_ADMIN'
  | 'PLATFORM_ADMIN'
  | 'DOCTOR_OWNER'
  | 'DOCTOR_STAFF';

export type TenantStatus = 'ACTIVE' | 'SUSPENDED' | 'PENDING';

export type DoctorVerificationStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'SUSPENDED';

export type TenantMemberRole = 'OWNER' | 'STAFF';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  roles: RoleCode[];
  tenantIds: string[];
}

export interface ApiErrorBody {
  statusCode: number;
  message: string | string[];
  error?: string;
  path?: string;
  timestamp?: string;
}

export * from './website';
