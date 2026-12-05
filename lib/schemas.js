import { z } from 'zod';
import { strictObject } from './validate';

export const registerSchema = strictObject({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.email('A valid email is required').max(254).transform((value) => value.toLowerCase()),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

export const loginSchema = strictObject({
  email: z.email('A valid email is required').max(254).transform((value) => value.toLowerCase()),
  password: z.string().min(1, 'Password is required').max(128),
});
