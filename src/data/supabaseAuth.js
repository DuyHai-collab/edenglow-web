import { isSupabaseConfigured, supabase } from './supabaseClient.js';

const asAccount = (profile) => ({
  id: profile.id,
  role: profile.role,
  name: profile.name || '',
  email: profile.email || '',
  phone: profile.phone || '',
  branch: profile.branch || '',
  avatar: profile.avatar_url || '',
  status: profile.status,
});

async function readProfile(userId) {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single();
  if (error) throw error;
  return asAccount(data);
}

export async function restoreSupabaseAccount() {
  if (!isSupabaseConfigured) return null;
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error) throw error;
  if (!session?.user) return null;
  const profile = await readProfile(session.user.id);
  if (profile.status !== 'active') {
    await supabase.auth.signOut();
    return null;
  }
  return profile;
}

export async function authenticateSupabaseAccount({ mode, role, identifier, password, profile }) {
  if (!isSupabaseConfigured) throw new Error('Supabase chưa được cấu hình. Tạo tệp .env.local theo hướng dẫn trong README.');
  const phone = /^\d{10}$/.test(identifier) ? identifier : '';
  const email = phone ? '' : identifier.toLowerCase();

  if (mode === 'register') {
    if (role === 'admin') throw new Error('Không thể tự tạo tài khoản quản trị. Hãy tạo tài khoản trước rồi cấp quyền quản trị trong Supabase SQL Editor.');
    const metadata = { role, name: profile.name, phone: profile.phone, branch: profile.branch };
    const credentials = phone ? { phone, password, options: { data: metadata } } : { email, password, options: { data: metadata } };
    const { data, error } = await supabase.auth.signUp(credentials);
    if (error) throw error;
    if (!data.session || !data.user) {
      return { confirmationRequired: true, role };
    }
    const account = await readProfile(data.user.id);
    return { account, confirmationRequired: false };
  }

  const credentials = phone ? { phone, password } : { email, password };
  const { data, error } = await supabase.auth.signInWithPassword(credentials);
  if (error) throw error;
  if (!data.user) throw new Error('Supabase không trả về tài khoản đã xác thực.');
  const account = await readProfile(data.user.id);
  if (account.role !== role) {
    await supabase.auth.signOut();
    throw new Error('Tài khoản này không thuộc cổng đã chọn.');
  }
  if (account.status === 'pending') {
    await supabase.auth.signOut();
    throw new Error('Hồ sơ chuyên viên đang chờ quản trị viên phê duyệt.');
  }
  if (account.status !== 'active') {
    await supabase.auth.signOut();
    throw new Error('Tài khoản chưa được kích hoạt. Vui lòng liên hệ quản trị viên.');
  }
  return { account, confirmationRequired: false };
}

export async function signOutSupabaseAccount() {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}
