// Google Drive for jOsei Studio galleries. George connects his Drive once; after that any team member
// who may edit galleries gets a short-lived Drive token (scope drive.file: only files this app made),
// so every upload lands in George's Drive under "jOsei Studio Galleries".
// Actions (POST JSON, signed in):
//   status                      → { configured, connected, email, root, clientId }
//   config  { clientId, secret }  admin only: save the Google OAuth client (secret stays on the server)
//   connect { code }              admin only: finish "Connect Google Drive" (popup code flow)
//   token                       → { token, expires, root }  for uploads
//   disconnect                    admin only
//   sms { key, sender, test }     admin only: save the Arkesel SMS key for gallery phone codes (key stays on the server)
import { createClient } from 'npm:@supabase/supabase-js@2';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, apikey, content-type, x-client-info', 'access-control-allow-methods': 'POST, OPTIONS' };
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'content-type': 'application/json' } });
const ROOT_NAME = 'jOsei Studio Galleries';

async function getPrivate(key: string) { const { data } = await db.from('studio_private').select('value').eq('key', key).maybeSingle(); return (data?.value ?? null) as Record<string, any> | null; }
async function setPrivate(key: string, value: unknown) { const { error } = await db.from('studio_private').upsert({ key, value, updated_at: new Date().toISOString() }); if (error) throw error; }
async function settings() { const { data } = await db.from('studio_settings').select('data').eq('id', 1).maybeSingle(); return (data?.data ?? {}) as Record<string, any>; }
async function saveDriveSettings(patch: Record<string, unknown>) {
  const s = await settings();
  await db.from('studio_settings').upsert({ id: 1, data: { ...s, drive: { ...(s.drive || {}), ...patch } } });
}

let cache: { token: string; exp: number } | null = null;
async function accessToken(): Promise<string> {
  if (cache && Date.now() < cache.exp - 120_000) return cache.token;
  const cfg = await getPrivate('google'), conn = await getPrivate('drive');
  if (!cfg?.clientId || !cfg?.secret) throw new Error('Google Drive is not set up yet. Ask George to add it under Settings.');
  if (!conn?.refresh) throw new Error('Google Drive is not connected yet. Ask George to connect it under Settings.');
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: cfg.clientId, client_secret: cfg.secret, refresh_token: conn.refresh, grant_type: 'refresh_token' }) });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error === 'invalid_grant' ? 'Google Drive access ended. Ask George to connect Drive again under Settings.' : 'Google said: ' + (j.error_description || j.error));
  cache = { token: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 };
  return cache.token;
}
async function ensureRoot(token: string): Promise<string> {
  const s = await settings();
  const known = s.drive?.root;
  if (known) {
    const r = await fetch(`https://www.googleapis.com/drive/v3/files/${known}?fields=id,trashed`, { headers: { authorization: 'Bearer ' + token } });
    if (r.ok && !(await r.json()).trashed) return known;
  }
  const q = encodeURIComponent(`name='${ROOT_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false`);
  const f = await (await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id)`, { headers: { authorization: 'Bearer ' + token } })).json();
  let id = f.files?.[0]?.id;
  if (!id) {
    const c = await fetch('https://www.googleapis.com/drive/v3/files?fields=id', { method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
      body: JSON.stringify({ name: ROOT_NAME, mimeType: 'application/vnd.google-apps.folder', description: 'Client galleries uploaded from jOsei Studio' }) });
    id = (await c.json()).id;
  }
  await saveDriveSettings({ root: id });
  return id;
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return reply(405, { error: 'POST only' });
  const jwt = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data: who } = await db.auth.getUser(jwt);
  if (!who?.user) return reply(401, { error: 'Please sign in again.' });
  const { data: me } = await db.from('studio_staff').select('access,active').eq('user_id', who.user.id).maybeSingle();
  if (!me?.active) return reply(403, { error: 'You are not on the team.' });
  const admin = me.access === 'admin';
  let b: Record<string, any>;
  try { b = await req.json(); } catch { return reply(400, { error: 'Bad request' }); }

  try {
    if (b.action === 'status') {
      const cfg = await getPrivate('google'), conn = await getPrivate('drive'), s = await settings(), sms = await getPrivate('sms'), pk = await getPrivate('paystack');
      return reply(200, { pay: { on: !!pk?.secret, live: !!pk?.live, name: pk?.name || '' }, sms: { on: !!(sms?.key && sms?.sender), sender: sms?.sender || '' }, configured: !!(cfg?.clientId && cfg?.secret), connected: !!conn?.refresh, email: conn?.email || '', root: s.drive?.root || '', clientId: cfg?.clientId || '', calendar: !!s.drive?.calendar });
    }
    if (b.action === 'token') {
      const token = await accessToken();
      const root = await ensureRoot(token);
      return reply(200, { token, expires: cache!.exp, root });
    }
    // Group promo by SMS. The server only sends to clients who said Yes to offers, once per campaign.
    if (b.action === 'promo') {
      if (!admin) return reply(403, { error: 'Only George can send promos.' });
      const sms = await getPrivate('sms'); if (!sms?.key || !sms?.sender) return reply(400, { error: 'Set up SMS (Arkesel) in Settings first.' });
      const text = String(b.text || '').trim().slice(0, 459), camp = String(b.camp || '');
      if (text.length < 10) return reply(400, { error: 'Please write the message.' });
      if (!/^[a-z0-9]{6,24}$/.test(camp)) return reply(400, { error: 'Bad request' });
      const s = await settings(), studio = s.business?.name || 'jOsei Media Hub';
      const callName = (c: any) => String(c.nick || '').trim() || String(c.name || '').trim().split(' ')[0] || 'there';
      const intl = (p: string) => { let d = String(p || '').replace(/\D/g, ''); if (d.length === 10 && d[0] === '0') d = '233' + d.slice(1); if (d.length === 9) d = '233' + d; return d; };
      const send = async (to: string, message: string) => {
        const r = await fetch('https://sms.arkesel.com/api/v2/sms/send', { method: 'POST', headers: { 'api-key': sms.key, 'content-type': 'application/json' }, body: JSON.stringify({ sender: sms.sender, message, recipients: [to] }) });
        const j = await r.json().catch(() => ({})); if (!r.ok || j.status !== 'success') throw new Error(j.message || 'SMS failed');
      };
      const msg = (c: any) => text.replace(/\{name\}/g, callName(c)).replace(/\{studio\}/g, studio);
      if (b.test) { await send(intl(String(b.test)), msg({ nick: 'George' })); return reply(200, { ok: true, test: true }); }
      const ids = (Array.isArray(b.ids) ? b.ids : []).map(String).slice(0, 200);
      const { data: cs } = await db.from('studio_rows').select('id,data').eq('kind', 'client').eq('deleted', false).in('id', ids);
      let sent = 0, failed = 0, skipped = 0; const seen = new Set<string>();
      for (const r of cs || []) {
        const c = r.data as any, to = intl(c.wa || c.phone);
        if (c.updates !== 'Yes' || c.active === 'Inactive' || to.length < 12 || seen.has(to)) { skipped++; continue; }
        seen.add(to);
        const { error } = await db.from('studio_rows').insert({ id: `rl:promo:${camp}:${r.id}`, kind: 'remlog', data: { key: `promo:${camp}:${r.id}`, to, text: msg(c), what: `Promo · ${callName(c)}`, at: new Date().toISOString() }, deleted: false });
        if (error) { skipped++; continue; }
        try { await send(to, msg(c)); sent++; } catch (e) { failed++; await db.from('studio_rows').update({ data: { key: `promo:${camp}:${r.id}`, to, text: msg(c), what: `Promo · ${callName(c)}`, at: new Date().toISOString(), error: (e as Error).message } }).eq('id', `rl:promo:${camp}:${r.id}`); }
      }
      return reply(200, { ok: true, sent, failed, skipped });
    }
    if (!admin) return reply(403, { error: 'Only an admin can change the Google Drive connection.' });

    if (b.action === 'config') {
      const clientId = String(b.clientId || '').trim(), secret = String(b.secret || '').trim();
      if (!/^[\w-]+\.apps\.googleusercontent\.com$/.test(clientId)) return reply(400, { error: 'That Client ID does not look right. It ends in .apps.googleusercontent.com' });
      const old = await getPrivate('google');
      if (!secret && !old?.secret) return reply(400, { error: 'Paste the Client secret too.' });
      await setPrivate('google', { clientId, secret: secret || old?.secret });
      await saveDriveSettings({ clientId });
      cache = null;
      return reply(200, { ok: true });
    }
    if (b.action === 'connect') {
      const cfg = await getPrivate('google');
      if (!cfg?.clientId) return reply(400, { error: 'Save the Google Client ID and secret first.' });
      const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ code: String(b.code || ''), client_id: cfg.clientId, client_secret: cfg.secret, redirect_uri: 'postmessage', grant_type: 'authorization_code' }) });
      const j = await r.json();
      if (!r.ok) return reply(400, { error: 'Google said: ' + (j.error_description || j.error) });
      const old = await getPrivate('drive');
      const refresh = j.refresh_token || old?.refresh;
      if (!refresh) return reply(400, { error: 'Google did not give long-term access. Open myaccount.google.com/permissions, remove "jOsei Studio", then connect again.' });
      let email = '';
      try { const u = await (await fetch('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)', { headers: { authorization: 'Bearer ' + j.access_token } })).json(); email = u.user?.emailAddress || ''; } catch { /* optional */ }
      await setPrivate('drive', { refresh, email });
      await saveDriveSettings({ calendar: String(j.scope || '').includes('calendar') });
      cache = { token: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 };
      const root = await ensureRoot(j.access_token);
      await saveDriveSettings({ connected: true, email });
      return reply(200, { ok: true, email, root });
    }
    if (b.action === 'sms') {
      const old = await getPrivate('sms'), key = String(b.key || '').trim() || old?.key || '', sender = String(b.sender || '').trim();
      if (!/^[A-Za-z0-9 ]{3,11}$/.test(sender)) return reply(400, { error: 'The sender name must be 3 to 11 letters or numbers, e.g. JOseiMedia.' });
      if (!key) return reply(400, { error: 'Paste your Arkesel API key.' });
      if (b.test) {
        let d = String(b.test).replace(/\D/g, ''); if (d.length === 10 && d[0] === '0') d = '233' + d.slice(1);
        const r = await fetch('https://sms.arkesel.com/api/v2/sms/send', { method: 'POST', headers: { 'api-key': key, 'content-type': 'application/json' }, body: JSON.stringify({ sender, message: 'jOsei Studio: SMS codes for galleries are working.', recipients: [d] }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || j.status !== 'success') return reply(400, { error: 'Arkesel said: ' + (j.message || r.status) });
      }
      await setPrivate('sms', { provider: 'arkesel', key, sender });
      return reply(200, { ok: true });
    }
    // Google Calendar: one event per booking, id taken from the booking id so it is updated, never doubled.
    if (b.action === 'cal') {
      const k = b.b || {}, s = await settings();
      if (!s.drive?.calendar) return reply(200, { ok: false, off: true });
      const bid = String(k.id || '').replace(/[^0-9a-f]/gi, '').toLowerCase();
      if (bid.length < 16) return reply(400, { error: 'Bad booking' });
      const eid = 'jos' + bid, token = await accessToken();
      const url = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';
      const H = { authorization: 'Bearer ' + token, 'content-type': 'application/json' };
      if (!['Awaiting Deposit', 'Confirmed', 'Rescheduled', 'Completed'].includes(k.status) || !/^\d{4}-\d\d-\d\d$/.test(k.sdate || '')) {
        await fetch(`${url}/${eid}`, { method: 'DELETE', headers: H });
        return reply(200, { ok: true, removed: true });
      }
      const tz = 'Africa/Accra', t1 = /^\d\d:\d\d/.test(k.stime || '') ? k.stime.slice(0, 5) : '', t2 = /^\d\d:\d\d/.test(k.etime || '') ? k.etime.slice(0, 5) : '';
      const plus = (t: string, h: number) => { const [a, m] = t.split(':').map(Number); const x = Math.min(23 * 60 + 59, a * 60 + m + h * 60); return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
      const nextDay = (d: string) => new Date(Date.parse(d + 'T12:00:00Z') + 864e5).toISOString().slice(0, 10);
      const ev = {
        summary: `📷 ${String(k.client || '').slice(0, 60)} · ${String(k.service || 'Booking').slice(0, 60)}`.trim(),
        location: String(k.loc || '').slice(0, 200),
        description: [`${k.code || ''} · ${k.status || ''}`, k.package ? 'Package: ' + k.package : '', k.staff ? 'Staff: ' + k.staff : '', k.phone ? 'Phone: ' + k.phone : '', k.link ? k.link : ''].filter(Boolean).join('\n').slice(0, 2000),
        start: t1 ? { dateTime: `${k.sdate}T${t1}:00`, timeZone: tz } : { date: k.sdate },
        end: t1 ? { dateTime: `${k.sdate}T${t2 && t2 > t1 ? t2 : plus(t1, 3)}:00`, timeZone: tz } : { date: nextDay(k.sdate) },
        colorId: k.status === 'Confirmed' || k.status === 'Rescheduled' ? '3' : k.status === 'Completed' ? '8' : '5',
      };
      let r = await fetch(`${url}/${eid}`, { method: 'PUT', headers: H, body: JSON.stringify(ev) });
      if (r.status === 404) r = await fetch(url, { method: 'POST', headers: H, body: JSON.stringify({ ...ev, id: eid }) });
      if (r.status === 403) return reply(400, { error: 'Google Calendar needs permission. Under Settings → Google Drive press “Connect” again and tick Calendar.' });
      if (!r.ok) { const j = await r.json().catch(() => ({})); return reply(400, { error: 'Google Calendar said: ' + (j.error?.message || r.status) }); }
      return reply(200, { ok: true });
    }
    if (b.action === 'off-sms') { await setPrivate('sms', {}); return reply(200, { ok: true }); }
    // Paystack (online MoMo / card payments): admin pastes the secret key; it is checked with Paystack and kept here.
    if (b.action === 'paystack' || b.action === 'off-paystack') {
      if (!admin) return reply(403, { error: 'Only the admin can change payments.' });
      if (b.action === 'off-paystack') { await setPrivate('paystack', {}); await db.from('studio_settings').upsert({ id: 1, data: { ...(await settings()), pay: { on: false } } }); return reply(200, { ok: true }); }
      const secret = String(b.secret || '').trim();
      if (!/^sk_(live|test)_[A-Za-z0-9]{20,}$/.test(secret)) return reply(400, { error: 'That does not look like a Paystack secret key (it starts with sk_live_ or sk_test_).' });
      const r = await fetch('https://api.paystack.co/balance', { headers: { authorization: 'Bearer ' + secret } });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.status) return reply(400, { error: 'Paystack did not accept that key: ' + (j.message || r.status) });
      await setPrivate('paystack', { secret, live: secret.startsWith('sk_live_') });
      await db.from('studio_settings').upsert({ id: 1, data: { ...(await settings()), pay: { on: true, live: secret.startsWith('sk_live_') } } });
      return reply(200, { ok: true, live: secret.startsWith('sk_live_') });
    }
    if (b.action === 'disconnect') {
      const conn = await getPrivate('drive');
      if (conn?.refresh) await fetch('https://oauth2.googleapis.com/revoke?token=' + encodeURIComponent(conn.refresh), { method: 'POST' }).catch(() => {});
      await setPrivate('drive', {});
      await saveDriveSettings({ connected: false, email: '' });
      cache = null;
      return reply(200, { ok: true });
    }
    return reply(400, { error: 'Unknown action' });
  } catch (e) {
    return reply(500, { error: (e as Error).message || 'Something went wrong' });
  }
});
