import { NextResponse } from 'next/server';
import { ZodError } from 'zod';

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const errors = {
  badRequest: (message = 'Invalid request') => new ApiError(400, 'VALIDATION_ERROR', message),
  unauthorized: () => new ApiError(401, 'UNAUTHORIZED', 'Authentication required'),
  forbidden: () => new ApiError(403, 'FORBIDDEN', 'You do not have permission for this action'),
  notFound: () => new ApiError(404, 'NOT_FOUND', 'Resource not found'),
  conflict: (message = 'Resource already exists') => new ApiError(409, 'CONFLICT', message),
  tooMany: () => new ApiError(429, 'RATE_LIMITED', 'Too many requests. Please slow down.'),
  unavailable: (message = 'Service temporarily unavailable') => new ApiError(503, 'DB_UNAVAILABLE', message),
};

// Baseline security headers applied to every JSON API response.
// next.config.mjs additionally sets document-level headers (CSP, HSTS, …)
// for HTML pages; route handlers get them here so API responses are covered
// even when next.config headers do not merge into Route Handler responses.
export const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

export function withSecurityHeaders(response) {
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    response.headers.set(key, value);
  }
  return response;
}

export function ok(data, status = 200) {
  const response = NextResponse.json({ success: true, data }, { status });
  return withSecurityHeaders(response);
}

export function fail(status, code, message) {
  const response = NextResponse.json({ success: false, error: { code, message } }, { status });
  return withSecurityHeaders(response);
}

// Wrap a route handler so validation/auth errors and unexpected failures produce
// consistent, non-leaking responses. Stack traces stay on the server.
export function withErrorHandling(handler) {
  return async (request, context) => {
    try {
      return await handler(request, context);
    } catch (error) {
      // Next.js signals a prerender bailout with a special error. It must be
      // rethrown so the framework can mark the route dynamic.
      const digest = String(error?.digest || '');
      if (/bail out of prerendering/i.test(error?.message || '') || digest.includes('PRERENDER')) {
        throw error;
      }
      if (error instanceof ApiError) {
        return fail(error.status, error.code, error.message);
      }
      if (error instanceof ZodError) {
        const first = error.issues[0];
        return fail(400, 'VALIDATION_ERROR', first?.message || 'Invalid request');
      }
      console.error('Unhandled API error:', error?.message || 'unknown');
      return fail(500, 'INTERNAL_ERROR', 'An internal error occurred');
    }
  };
}
