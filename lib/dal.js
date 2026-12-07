import 'server-only';
import { cookies } from 'next/headers';
import { cookieName, getSessionContext, publicUser } from './auth';

// Data Access Layer: all user-facing reads resolve the session here and return
// a minimal DTO. Route handlers use requireAuth() directly.
export async function getCurrentUser() {
  const store = await cookies();
  const context = await getSessionContext(store.get(cookieName())?.value);
  return context ? publicUser(context.user) : null;
}
