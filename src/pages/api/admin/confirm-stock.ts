import type { APIRoute } from 'astro';
import { createClient, createAdminClient } from '../../../lib/supabase';

function getAdminEmails(): string[] {
  return (import.meta.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((e: string) => e.trim())
    .filter(Boolean);
}

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  // Verify admin identity
  const supabase = createClient(request, cookies);
  const { data: { user } } = await supabase.auth.getUser();

  if (!user || !getAdminEmails().includes(user.email ?? '')) {
    return redirect('/login');
  }

  const formData = await request.formData();
  const orderId = (formData.get('orderId') as string)?.trim();

  if (!orderId) {
    return redirect('/admin?error=' + encodeURIComponent('注文IDが指定されていません'));
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from('orders')
    .update({ status: 'stock_confirmed' })
    .eq('id', orderId)
    .eq('status', 'pending');

  if (error) {
    return redirect('/admin?error=' + encodeURIComponent('更新に失敗しました: ' + error.message));
  }

  return redirect('/admin?success=stock_confirmed');
};
