import { ok, withErrorHandling } from '@/lib/errors';
import { requireObjectId } from '@/lib/validate';
import { getThreat, publicThreat } from '@/lib/threats';

export const GET = withErrorHandling(async (_request, context) => {
  const { id } = await context.params;
  requireObjectId(id, 'threat id');
  return ok({ threat: publicThreat(await getThreat(id)) });
});
