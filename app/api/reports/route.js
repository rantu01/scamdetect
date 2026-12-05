import { ok, withErrorHandling } from '@/lib/errors';
import { NextResponse } from 'next/server';
import { assertSameOrigin, requireAuth } from '@/lib/auth';
import { parseJson } from '@/lib/validate';
import { checkRateLimit, clientKey } from '@/lib/rate-limit';
import { errors } from '@/lib/errors';
import { createReport, listReports, publicReport, reportSchema } from '@/lib/reports';
import { auditRequest } from '@/lib/audit';

export const POST = withErrorHandling(async (request) => {
  assertSameOrigin(request);
  const limit = checkRateLimit(`report-create:${clientKey(request)}`, { windowMs: 60_000, max: 10 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request);
  const data = await parseJson(request, reportSchema);

  const result = await createReport(user.id, data);
  if (result.duplicate) {
    return NextResponse.json({
      success: false,
      error: {
        code: 'CONFLICT',
        message: 'A very similar report already exists. Review it before submitting again.',
        details: { existingId: result.existingId, status: result.report.status },
      },
    }, { status: 409 });
  }

  await auditRequest(request, {
    actorId: user.id,
    action: 'report.submit',
    targetType: 'report',
    targetId: result.report.id,
    metadata: { category: data.category },
  });
  return ok({ report: publicReport(result.report) }, 201);
});

export const GET = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`report-list:${clientKey(request)}`, { windowMs: 60_000, max: 60 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request);
  const params = request.nextUrl.searchParams;
  const page = Math.max(1, Number.parseInt(params.get('page'), 10) || 1);
  const requested = Number.parseInt(params.get('limit'), 10) || 20;
  const perPage = Math.min(100, Math.max(1, requested));
  const filters = {};
  if (params.get('status')) filters.status = params.get('status');
  if (params.get('category')) filters.category = params.get('category');
  if (params.get('q')) filters.q = params.get('q');
  return ok(await listReports({ user, filters, page, limit: perPage }));
});
