// Admin-only: give a team member a login. The caller must be signed in and be an active admin.
// Body: { action: 'create', staffId, email, password }
import { createClient } from 'npm:@supabase/supabase-js@2';

const URL = Deno.env.get('SUPABASE_URL')!;
const admin = createClient(URL, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, apikey, content-type, x-client-info', 'access-control-allow-methods': 'POST, OPTIONS' };
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'content-type': 'application/json' } });

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return reply(405, { error: 'POST only' });
  const jwt = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data: who } = await admin.auth.getUser(jwt);
  if (!who?.user) return reply(401, { error: 'Please sign in again.' });
  const { data: me } = await admin.from('studio_staff').select('access,active').eq('user_id', who.user.id).maybeSingle();
  if (!me || !me.active || me.access !== 'admin') return reply(403, { error: 'Only an admin can create logins.' });

  let b: Record<string, any>;
  try { b = await req.json(); } catch { return reply(400, { error: 'Bad request' }); }
  if (b.action !== 'create') return reply(400, { error: 'Unknown action' });
  const email = String(b.email || '').trim().toLowerCase(), password = String(b.password || '');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return reply(400, { error: 'That email does not look right.' });
  if (password.length < 8) return reply(400, { error: 'Use a password of 8 or more characters.' });
  const { data: st } = await admin.from('studio_staff').select('id,user_id,name').eq('id', b.staffId).maybeSingle();
  if (!st) return reply(404, { error: 'Team member not found.' });
  if (st.user_id) return reply(400, { error: `${st.name} already has a login.` });

  let uid: string | undefined;
  const made = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { name: st.name } });
  if (made.error) {
    // Already has an account (e.g. uses the money app): link that one instead, without changing its password.
    if (!/already|registered|exists/i.test(made.error.message)) return reply(400, { error: made.error.message });
    for (let page = 1; page <= 20 && !uid; page++) {
      const { data } = await admin.auth.admin.listUsers({ page, perPage: 200 });
      const u = data?.users.find(x => (x.email || '').toLowerCase() === email);
      if (u) uid = u.id;
      if (!data || data.users.length < 200) break;
    }
    if (!uid) return reply(400, { error: made.error.message });
  } else uid = made.data.user?.id;

  const { error } = await admin.from('studio_staff').update({ user_id: uid, email }).eq('id', st.id);
  if (error) return reply(500, { error: error.message });
  return reply(200, { ok: true, linkedExisting: !!made.error });
});
