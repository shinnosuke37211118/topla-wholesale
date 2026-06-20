import { defineMiddleware } from 'astro:middleware';
import { createClient } from './lib/supabase';

const PROTECTED_ROUTES = ['/dashboard', '/cart'];
const AUTH_ROUTES = ['/login', '/register'];

function getAdminEmails(): string[] {
  return (import.meta.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((e: string) => e.trim())
    .filter(Boolean);
}

export const onRequest = defineMiddleware(async ({ request, cookies, redirect, url }, next) => {
  if (url.pathname.startsWith('/api/')) return next();

  const supabase = createClient(request, cookies);
  const { data: { user } } = await supabase.auth.getUser();

  // Admin route protection
  if (url.pathname.startsWith('/admin')) {
    if (!user) return redirect('/login');
    if (!getAdminEmails().includes(user.email ?? '')) return redirect('/dashboard');
    return next();
  }

  // Protected routes: must be authenticated + approved
  if (PROTECTED_ROUTES.some(r => url.pathname.startsWith(r))) {
    if (!user) return redirect('/login');

    const { data: profile } = await supabase
      .from('profiles')
      .select('status')
      .eq('id', user.id)
      .single();

    if (!profile || profile.status !== 'approved') {
      return redirect('/pending');
    }
  }

  // Auth routes: redirect already-logged-in users
  if (AUTH_ROUTES.includes(url.pathname) && user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('status')
      .eq('id', user.id)
      .single();

    if (profile?.status === 'approved') return redirect('/dashboard');
    return redirect('/pending');
  }

  return next();
});
