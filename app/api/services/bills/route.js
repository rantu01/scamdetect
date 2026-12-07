import { withErrorHandling, ok, errors } from '@/lib/errors';
import { requireAuth } from '@/lib/auth';
import { checkRateLimit, clientKey } from '@/lib/rate-limit';
import { parseJson } from '@/lib/validate';
import { billSchema } from '@/lib/services/bills';
import {
  listBills, createBill, updateBill, deleteBill, markBillPaid, getBillsSummary,
} from '@/lib/services/bills';

export const GET = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`services:bills:${clientKey(request)}`, { windowMs: 60_000, max: 60 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request);
  const { searchParams } = new URL(request.url);
  const summary = searchParams.get('summary') === 'true';
  if (summary) {
    const data = await getBillsSummary(user.id);
    return ok(data);
  }
  const items = await listBills(user.id);
  return ok(items);
});

export const POST = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`services:bills:${clientKey(request)}`, { windowMs: 60_000, max: 30 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request);
  const data = await parseJson(request, billSchema);
  const bill = await createBill(user.id, data);
  return ok(bill, 201);
});

export const PUT = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`services:bills:${clientKey(request)}`, { windowMs: 60_000, max: 30 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request);
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  const action = searchParams.get('action');
  if (!id) throw errors.badRequest('Bill ID is required');

  if (action === 'pay') {
    const result = await markBillPaid(user.id, id);
    return ok(result);
  }

  const data = await parseJson(request, billSchema);
  const result = await updateBill(user.id, id, data);
  return ok(result);
});

export const DELETE = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`services:bills:${clientKey(request)}`, { windowMs: 60_000, max: 30 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request);
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) throw errors.badRequest('Bill ID is required');
  const result = await deleteBill(user.id, id);
  return ok(result);
});
