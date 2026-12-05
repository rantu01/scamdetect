import { z } from 'zod';
import { errors } from './errors';

// Reject unknown keys so client-supplied objects cannot smuggle query operators.
export function strictObject(shape) {
  return z.object(shape).strict();
}

export function parseOrThrow(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) {
    const first = result.error.issues[0];
    throw errors.badRequest(first?.message || 'Invalid request');
  }
  return result.data;
}

export async function parseJson(request, schema) {
  let body;
  try {
    body = await request.json();
  } catch {
    throw errors.badRequest('Request body must be valid JSON');
  }
  return parseOrThrow(schema, body);
}

export function cleanText(value, maxLength = 20000) {
  return String(value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\r\n?/g, '\n')
    .trim()
    .slice(0, maxLength);
}

export function isObjectId(value) {
  return typeof value === 'string' && /^[a-f0-9]{24}$/i.test(value);
}

export function requireObjectId(value, name = 'id') {
  if (!isObjectId(value)) throw errors.badRequest(`Invalid ${name}`);
  return value;
}

export function positiveInt(value, fallback, max = 100) {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return Math.min(parsed, max);
}

export function pagination(searchParams) {
  return {
    page: positiveInt(searchParams.get('page'), 1, 100000),
    limit: positiveInt(searchParams.get('limit'), 20, 100),
  };
}
