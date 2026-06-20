import type { APIRoute } from 'astro';
import { createClient } from '../../../lib/supabase';

const MOQ = 20;

export const POST: APIRoute = async ({ request, cookies }) => {
  const json = (body: object, status: number) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });

  const supabase = createClient(request, cookies);
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return json({ error: '認証が必要です' }, 401);

  // Verify profile is still approved (defense in depth)
  const { data: profile } = await supabase
    .from('profiles')
    .select('status')
    .eq('id', user.id)
    .single();

  if (profile?.status !== 'approved') {
    return json({ error: 'アカウントが承認されていません' }, 403);
  }

  let body: { items: Array<{ id: string; name: string; price: number; quantity: number }>; totalAmount: number };
  try {
    body = await request.json();
  } catch {
    return json({ error: 'リクエストが不正です' }, 400);
  }

  const { items, totalAmount } = body;

  if (!Array.isArray(items) || items.length === 0) {
    return json({ error: 'カートが空です' }, 400);
  }

  const totalQty = items.reduce((s, i) => s + (Number(i.quantity) || 0), 0);
  if (totalQty < MOQ) {
    return json({ error: `最小注文数量（MOQ）は ${MOQ} 匹からです（現在: ${totalQty} 匹）` }, 400);
  }

  if (typeof totalAmount !== 'number' || totalAmount <= 0) {
    return json({ error: '金額が不正です' }, 400);
  }

  const { error } = await supabase.from('orders').insert({
    user_id: user.id,
    items_json: items,
    total_amount: totalAmount,
    status: 'pending',
  });

  if (error) {
    return json({ error: '発注の保存に失敗しました。もう一度お試しください' }, 500);
  }

  return json({ success: true }, 200);
};
