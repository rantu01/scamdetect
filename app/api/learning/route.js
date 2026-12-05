import { ok, withErrorHandling } from '@/lib/errors';
import { checkRateLimit, clientKey } from '@/lib/rate-limit';
import { errors } from '@/lib/errors';
import { LEARNING_CATEGORIES, safetyArticles } from '@/data/safety-articles';

export const GET = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`learning:${clientKey(request)}`, { windowMs: 60_000, max: 60 });
  if (!limit.allowed) throw errors.tooMany();
  const params = request.nextUrl.searchParams;
  const category = params.get('category');
  const query = params.get('q')?.trim().toLowerCase().slice(0, 120) || '';

  const items = safetyArticles
    .filter((article) => !category || article.category === category)
    .filter((article) => !query
      || [article.title, article.titleBn, article.description, article.descriptionBn, article.category]
        .join(' ').toLowerCase().includes(query))
    .map(({ slug, title, titleBn, category: articleCategory, description, descriptionBn }) => ({
      slug, title, titleBn, category: articleCategory, description, descriptionBn,
    }));

  return ok({ items, categories: LEARNING_CATEGORIES, total: items.length });
});
