import { z } from 'zod';

/** Bangladesh mobile: 01XXXXXXXXX, with or without +880 / 880. */
export const bdMobileSchema = z
  .string()
  .trim()
  .refine(
    (v) => /^1[3-9]\d{8}$/.test(v.replace(/\D/g, '').replace(/^(00)?880/, '').replace(/^0/, '')),
    'Enter a valid Bangladesh mobile number (01XXXXXXXXX)',
  );

export const otpCodeSchema = z.string().regex(/^\d{4}$/, 'Enter the 4-digit code');

/** Password sign-in with a mobile number or an email address. */
export const loginSchema = z.object({
  identifier: z.string().trim().min(3, 'Enter your mobile number or email'),
  password: z.string().min(8).max(128),
});

export const registerDoctorSchema = z.object({
  email: z.string().email().optional().or(z.literal('')),
  password: z
    .string()
    .min(8)
    .max(128)
    .regex(/[A-Z]/, 'Must include an uppercase letter')
    .regex(/[a-z]/, 'Must include a lowercase letter')
    .regex(/[0-9]/, 'Must include a number'),
  fullName: z.string().min(2).max(120),
  clinicName: z.string().min(2).max(160),
  specialtyId: z.string().uuid(),
  professionalTitle: z.string().min(2).max(120).optional().or(z.literal('')),
  phone: bdMobileSchema,
  bmdcNumber: z.string().min(2).max(40).optional().or(z.literal('')),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(20),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterDoctorInput = z.infer<typeof registerDoctorSchema>;
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;
