import type { APIRoute } from 'astro';
import { createClient } from '../../../lib/supabase';

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  const formData = await request.formData();
  const email = (formData.get('email') as string).trim();
  const password = formData.get('password') as string;

  if (!email || !password) {
    return redirect('/login?error=' + encodeURIComponent('メールアドレスとパスワードを入力してください'));
  }

  const supabase = createClient(request, cookies);
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return redirect('/login?error=' + encodeURIComponent('メールアドレスまたはパスワードが正しくありません'));
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return redirect('/login?error=' + encodeURIComponent('ログインに失敗しました'));
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('status')
    .eq('id', user.id)
    .single();

  if (profile?.status === 'approved') return redirect('/dashboard');
  return redirect('/pending');
};
