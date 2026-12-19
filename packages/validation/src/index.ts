import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
});

export const registerDoctorSchema = z.object({
  email: z.string().email(),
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
  phone: z.string().min(6).max(30).optional().or(z.literal('')),
  bmdcNumber: z.string().min(2).max(40).optional().or(z.literal('')),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(20),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterDoctorInput = z.infer<typeof registerDoctorSchema>;
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;
