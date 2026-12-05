import { z } from 'zod';
import { strictObject } from '@/lib/validate';
import { MAX_TEXT_LENGTH } from './text';

const language = z.enum(['en', 'bn']).optional().default('en');
const detail = z.enum(['simple', 'technical']).optional().default('simple');

export const textAnalysisSchema = strictObject({
  text: z.string().min(1, 'Enter text to analyze').max(MAX_TEXT_LENGTH, 'Text is too long'),
  language,
  detail,
  inputType: z.enum(['text', 'sms', 'email', 'job_offer']).optional().default('text'),
});

export const urlAnalysisSchema = strictObject({
  url: z.string().min(1, 'Enter a URL').max(2048, 'URL is too long'),
  language,
  detail,
});
