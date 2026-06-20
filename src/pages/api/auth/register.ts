import type { APIRoute } from 'astro';
import { createClient, createAdminClient } from '../../../lib/supabase';

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  const formData = await request.formData();
  const email        = (formData.get('email')        as string)?.trim();
  const password     = (formData.get('password')     as string);
  const shop_name    = (formData.get('shop_name')    as string)?.trim();
  const contact_name = (formData.get('contact_name') as string)?.trim();
  const phone        = (formData.get('phone')        as string)?.trim();
  const postal_code  = (formData.get('postal_code')  as string)?.trim();
  const address      = (formData.get('address')      as string)?.trim();
  const website_url  = (formData.get('website_url')  as string)?.trim() || null;

  if (!email || !password || !shop_name || !contact_name || !phone || !postal_code || !address) {
    return redirect('/register?error=' + encodeURIComponent('必須項目をすべて入力してください'));
  }

  if (password.length < 8) {
    return redirect('/register?error=' + encodeURIComponent('パスワードは8文字以上で設定してください'));
  }

  const supabase = createClient(request, cookies);
  const { data, error } = await supabase.auth.signUp({ email, password });

  if (error) {
    const msg = error.message.includes('already registered')
      ? 'このメールアドレスはすでに登録されています'
      : error.message;
    return redirect('/register?error=' + encodeURIComponent(msg));
  }

  if (!data.user) {
    return redirect('/register?error=' + encodeURIComponent('アカウントの作成に失敗しました'));
  }

  const admin = createAdminClient();
  const { error: profileError } = await admin.from('profiles').insert({
    id: data.user.id,
    email,
    shop_name,
    contact_name,
    phone,
    postal_code,
    address,
    website_url,
    status: 'pending',
  });

  if (profileError) {
    await admin.auth.admin.deleteUser(data.user.id);
    return redirect('/register?error=' + encodeURIComponent('プロフィールの作成に失敗しました。再度お試しください'));
  }

  return redirect('/pending');
};
