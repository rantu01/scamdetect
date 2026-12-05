import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { cookieName, getSessionContext, publicUser } from './auth';

// Data Access Layer: all user-facing reads resolve the session here and return
// a minimal DTO. Route handlers use requireAuth() directly.
export const getCurrentUser = cache(async () => {
  const store = await cookies();
  const context = await getSessionContext(store.get(cookieName())?.value);
  return context ? publicUser(context.user) : null;
});
