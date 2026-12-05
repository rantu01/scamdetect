import { ok, withErrorHandling } from '@/lib/errors';
import { errors } from '@/lib/errors';
import { safetyArticles } from '@/data/safety-articles';

export const GET = withErrorHandling(async (_request, context) => {
  const { slug } = await context.params;
  const article = safetyArticles.find((entry) => entry.slug === slug);
  if (!article) throw errors.notFound();
  return ok({ article });
});
