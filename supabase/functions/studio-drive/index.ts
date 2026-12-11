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
//   ig { token } / off-ig         admin only: save the Instagram access token (Instagram API with Instagram Login)
//   igsync                      → { username, followers, media: [...] } the latest posts with their numbers
//   yt { key, handle } / off-yt   admin only: YouTube Data API key + channel handle;  ytsync → channel and video numbers
//   tt { clientKey, secret }      admin only: TikTok developer app;  ttconnect { code, redirect } finishes the login;  off-tt
//   ttsync                      → TikTok followers and video numbers
//   fb { token } / off-fb         admin only: a Facebook user token (EAA…) → keeps the jOsei Page's own token;  fbsync → Page followers and post numbers
//   ytconnect { code } / off-ytpost  admin only: Google "upload to YouTube" access, for posting videos
//   post { to: fb|tt|yt, size, mime, caption, title, reel, privacy }  admin only → { up, next: [start, end] }
//   chunk (binary body; ?action=chunk&up=…&start=…)  admin only: one piece of the video → { next } or { done: { id, link } }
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


/* ---------- Instagram (Instagram API with Instagram Login): the token stays here, the app gets only numbers ---------- */
const IG = 'https://graph.instagram.com/v22.0', FB = 'https://graph.facebook.com/v22.0';
async function igGet(path: string, token: string, base = IG) {
  const r = await fetch(`${path.startsWith('http') ? path : base + path}${path.includes('?') ? '&' : '?'}access_token=${encodeURIComponent(token)}`);
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(j.error?.message || `Instagram answered ${r.status}`);
  return j;
}
async function igToken() {
  const s = await getPrivate('ig'); if (!s?.token) throw new Error('Instagram is not connected yet.');
  // a long-lived token lasts 60 days; refresh it once a week so it never runs out (the Facebook route uses a Page token that does not expire)
  if (s.via !== 'fb' && Date.now() - (+s.refreshed || 0) > 7 * 864e5) {
    try { const j = await igGet('https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token', s.token); if (j.access_token) { s.token = j.access_token; s.expires = Date.now() + (+j.expires_in || 0) * 1000; } s.refreshed = Date.now(); await setPrivate('ig', s); } catch { /* too new to refresh, or expired: keep */ }
  }
  return s;
}
async function igInsights(id: string, token: string, base = IG) {
  for (const m of ['reach,saved,shares,views,follows', 'reach,saved,shares,views', 'reach,saved,shares', 'reach,saved', 'reach']) {
    try { const j = await igGet(`/${id}/insights?metric=${m}`, token, base); const o: Record<string, number> = {}; for (const x of j.data || []) o[x.name] = +(x.values?.[0]?.value ?? x.total_value?.value ?? 0) || 0; return o; } catch { /* try fewer metrics */ }
  }
  return {};
}

/* ---------- Facebook Page (Graph API with the Page's own token; no business portfolio needed) ---------- */
async function fbViews(id: string, token: string) {
  for (const m of ['post_media_view', 'post_impressions_unique', 'post_impressions']) {
    try { const j = await igGet(`/${id}/insights?metric=${m}`, token, FB); const v = j.data?.[0]?.values?.[0]?.value; if (v !== undefined && v !== null) return +v || 0; } catch { /* metric retired or no permission: try the next */ }
  }
  return null;
}
function fbType(p: Record<string, any>) {
  const t = String(p.attachments?.data?.[0]?.media_type || '').toLowerCase(), link = String(p.permalink_url || '');
  if (/\/reel\//.test(link)) return 'REELS';
  if (t === 'album') return 'CAROUSEL_ALBUM';
  if (t === 'video') return 'VIDEO';
  return 'IMAGE';
}

/* ---------- YouTube (Data API v3 with an API key: public numbers of the studio's channel) ---------- */
async function ytGet(path: string, key: string) {
  const r = await fetch(`https://www.googleapis.com/youtube/v3/${path}&key=${encodeURIComponent(key)}`); const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(j.error?.message || `YouTube answered ${r.status}`); return j;
}
async function ytChannel(key: string, handle: string) {
  const h = handle.trim().replace(/^https?:\/\/(www\.)?youtube\.com\//, '').replace(/^@/, '');
  const q = /^UC[\w-]{20,}$/.test(h) ? `id=${h}` : `forHandle=${encodeURIComponent('@' + h)}`;
  const j = await ytGet(`channels?part=snippet,statistics,contentDetails&${q}`, key);
  const c = j.items?.[0]; if (!c) throw new Error('No YouTube channel with that handle.'); return c;
}
/* ---------- TikTok (Login Kit + Display API: the studio's own account) ---------- */
const TT = 'https://open.tiktokapis.com/v2';
async function ttTokenCall(form: Record<string, string>) {
  const r = await fetch(`${TT}/oauth/token/`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', 'cache-control': 'no-cache' }, body: new URLSearchParams(form) });
  const j = await r.json().catch(() => ({})); if (!r.ok || j.error) throw new Error(j.error_description || j.error || `TikTok answered ${r.status}`); return j;
}
async function ttAccess() {
  const s = await getPrivate('tt'); if (!s?.refresh) throw new Error('TikTok is not connected yet.');
  if (!s.access || Date.now() > (+s.accessExp || 0) - 120000) {
    const j = await ttTokenCall({ client_key: s.clientKey, client_secret: s.secret, grant_type: 'refresh_token', refresh_token: s.refresh });
    s.access = j.access_token; s.accessExp = Date.now() + (+j.expires_in || 86400) * 1000; if (j.refresh_token) s.refresh = j.refresh_token; await setPrivate('tt', s);
  }
  return s;
}
async function ttApi(path: string, access: string, body?: unknown) {
  const r = await fetch(`${TT}${path}`, { method: body ? 'POST' : 'GET', headers: { authorization: `Bearer ${access}`, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({})); if (!r.ok || (j.error && j.error.code && j.error.code !== 'ok')) throw new Error(j.error?.message || `TikTok answered ${r.status}`); return j.data || {};
}
/* ---------- posting a finished video: the browser sends the file in pieces, this passes each piece on ---------- */
const FBV = 'https://graph-video.facebook.com/v22.0';
async function ytPostToken() {
  const cfg = await getPrivate('google'), s = await getPrivate('ytpost');
  if (!cfg?.clientId || !s?.refresh) throw new Error('YouTube posting is not connected yet (Social media → Profile check → YouTube → Allow posting).');
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: cfg.clientId, client_secret: cfg.secret, refresh_token: s.refresh, grant_type: 'refresh_token' }) });
  const j = await r.json(); if (!r.ok) throw new Error(j.error === 'invalid_grant' ? 'YouTube posting access ended. Press “Allow posting” under YouTube again.' : 'Google said: ' + (j.error_description || j.error));
  return j.access_token as string;
}
async function fbForm(url: string, form: Record<string, string> | FormData) {
  const r = await fetch(url, { method: 'POST', body: form instanceof FormData ? form : new URLSearchParams(form) }); const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error('Facebook said: ' + (j.error?.error_user_msg || j.error?.message || r.status)); return j;
}
/** The next piece the browser should send: Facebook videos say it themselves; otherwise fixed pieces, the last one takes the rest. */
function nextRange(u: Record<string, any>): [number, number] | null {
  if (u.mode === 'video') return u.at >= u.fbE ? null : [u.at, u.fbE];
  return u.at >= u.size ? null : [u.at, u.at + 2 * u.chunk > u.size ? u.size : u.at + u.chunk];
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
  let b: Record<string, any>, bin: Uint8Array | null = null;
  if ((req.headers.get('content-type') || '').startsWith('application/octet-stream')) { b = Object.fromEntries(new URL(req.url).searchParams); bin = new Uint8Array(await req.arrayBuffer()); }
  else try { b = await req.json(); } catch { return reply(400, { error: 'Bad request' }); }

  try {
    if (b.action === 'status') {
      const cfg = await getPrivate('google'), conn = await getPrivate('drive'), s = await settings(), sms = await getPrivate('sms'), pk = await getPrivate('paystack'), ig = await getPrivate('ig'), yt = await getPrivate('yt'), tt = await getPrivate('tt'), fb = await getPrivate('fb');
      const yp = await getPrivate('ytpost');
      return reply(200, { post: { fb: !!fb?.token, fbPosting: Array.isArray(fb?.scopes) ? fb.scopes.includes('pages_manage_posts') : null, tt: String(tt?.scope || '').includes('video.upload'), yt: !!yp?.refresh, ytTitle: yp?.title || '' },
        fb: { on: !!fb?.token, name: fb?.name || '', expires: fb?.expires || null }, yt: { on: !!yt?.key, title: yt?.title || '', handle: yt?.handle || '' }, tt: { set: !!tt?.clientKey, clientKey: tt?.clientKey || '', on: !!tt?.refresh, username: tt?.username || '' }, ig: { on: !!ig?.token, username: ig?.username || '', synced: ig?.synced || null, expires: ig?.expires || null, via: ig?.via || 'ig', page: ig?.page || '' }, pay: { on: !!pk?.secret, live: !!pk?.live, name: pk?.name || '' }, sms: { on: !!(sms?.key && sms?.sender), sender: sms?.sender || '' }, configured: !!(cfg?.clientId && cfg?.secret), connected: !!conn?.refresh, email: conn?.email || '', root: s.drive?.root || '', clientId: cfg?.clientId || '', calendar: !!s.drive?.calendar });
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
    // Instagram numbers: any team member who opens the Social media page may sync; only the admin connects.
    if (b.action === 'igsync') {
      const s = await igToken(), tok = s.token, fb = s.via === 'fb', base = fb ? FB : IG, who = fb ? '/' + s.user : '/me';
      const me = await igGet(fb ? `${who}?fields=username,followers_count,media_count` : '/me?fields=user_id,username,account_type,followers_count,media_count', tok, base);
      if (fb) me.account_type = 'BUSINESS';
      const media: Record<string, any>[] = []; let next = `${who}/media?fields=id,caption,media_type,media_product_type,timestamp,permalink,thumbnail_url,media_url,like_count,comments_count&limit=50`;
      const since = Date.now() - Math.min(365, Math.max(7, +b.days || 120)) * 864e5;
      while (next && media.length < 150) { const j = await igGet(next, tok, base); for (const m of j.data || []) { if (Date.parse(m.timestamp) < since) { next = ''; break; } media.push(m); } if (next) next = j.paging?.next || ''; }
      const out: Record<string, any>[] = [];
      for (let i = 0; i < media.length; i += 6) {
        const part = await Promise.all(media.slice(i, i + 6).map(async m => { const n = await igInsights(m.id, tok, base); return { id: m.id, ts: m.timestamp, type: m.media_type, product: m.media_product_type, caption: String(m.caption || '').slice(0, 2200), link: m.permalink, thumb: m.thumbnail_url || (m.media_type === 'IMAGE' || m.media_type === 'CAROUSEL_ALBUM' ? m.media_url : ''), likes: +m.like_count || 0, comments: +m.comments_count || 0, reach: n.reach ?? null, views: n.views ?? null, saves: n.saved ?? null, shares: n.shares ?? null, follows: n.follows ?? null }; }));
        out.push(...part);
      }
      s.synced = Date.now(); s.username = me.username; await setPrivate('ig', s);
      return reply(200, { username: me.username, type: me.account_type, followers: +me.followers_count || 0, count: +me.media_count || 0, media: out, expires: s.expires || null });
    }
    if (b.action === 'ytsync') {
      const s = await getPrivate('yt'); if (!s?.key) throw new Error('YouTube is not connected yet.');
      const c = await ytChannel(s.key, s.channel || s.handle), up = c.contentDetails?.relatedPlaylists?.uploads;
      const ids: string[] = []; let page = '';
      while (up && ids.length < 100) { const j = await ytGet(`playlistItems?part=contentDetails&maxResults=50&playlistId=${up}${page ? '&pageToken=' + page : ''}`, s.key); ids.push(...(j.items || []).map((x: any) => x.contentDetails.videoId)); page = j.nextPageToken || ''; if (!page) break; }
      const media: Record<string, any>[] = [];
      for (let i = 0; i < ids.length; i += 50) {
        const j = await ytGet(`videos?part=snippet,statistics,contentDetails&id=${ids.slice(i, i + 50).join(',')}`, s.key);
        for (const v of j.items || []) { const d = String(v.contentDetails?.duration || ''), sec = (+(/(\d+)H/.exec(d)?.[1] || 0)) * 3600 + (+(/(\d+)M/.exec(d)?.[1] || 0)) * 60 + (+(/(\d+)S/.exec(d)?.[1] || 0));
          media.push({ id: v.id, ts: v.snippet.publishedAt, type: sec && sec <= 180 ? 'SHORT' : 'VIDEO', caption: `${v.snippet.title}\n${String(v.snippet.description || '').slice(0, 1500)}`, link: `https://youtu.be/${v.id}`, thumb: v.snippet.thumbnails?.medium?.url || '', views: +v.statistics.viewCount || 0, likes: +v.statistics.likeCount || 0, comments: +v.statistics.commentCount || 0 }); }
      }
      return reply(200, { username: c.snippet.customUrl || c.snippet.title, followers: +c.statistics.subscriberCount || 0, count: +c.statistics.videoCount || 0, media });
    }
    if (b.action === 'ttsync') {
      const s = await ttAccess();
      const u = (await ttApi('/user/info/?fields=open_id,display_name,username,follower_count,likes_count,video_count', s.access)).user || {};
      const media: Record<string, any>[] = []; let cursor: number | undefined, more = true;
      while (more && media.length < 100) {
        const d = await ttApi('/video/list/?fields=id,create_time,title,video_description,share_url,cover_image_url,view_count,like_count,comment_count,share_count,duration', s.access, { max_count: 20, ...(cursor ? { cursor } : {}) });
        for (const v of d.videos || []) media.push({ id: v.id, ts: new Date((+v.create_time || 0) * 1000).toISOString(), type: 'VIDEO', caption: String(v.video_description || v.title || '').slice(0, 2200), link: v.share_url, thumb: v.cover_image_url || '', views: +v.view_count || 0, likes: +v.like_count || 0, comments: +v.comment_count || 0, shares: +v.share_count || 0 });
        more = !!d.has_more && (d.videos || []).length > 0; cursor = d.cursor;
      }
      return reply(200, { username: u.username || u.display_name || '', followers: +u.follower_count || 0, count: +u.video_count || 0, media });
    }
    if (b.action === 'fbsync') {
      const s = await getPrivate('fb'); if (!s?.token) throw new Error('Facebook is not connected yet.');
      const pg = await igGet(`/${s.page}?fields=name,followers_count,fan_count`, s.token, FB);
      const since = Date.now() - Math.min(365, Math.max(7, +b.days || 120)) * 864e5, posts: Record<string, any>[] = [];
      // Comments (and on some Pages reactions) need pages_read_user_content; fall back to what the token may read.
      const base = 'id,created_time,message,permalink_url,full_picture,attachments{media_type,target{id}},shares', R = ',reactions.summary(total_count).limit(0)', C = ',comments.summary(total_count).limit(0)';
      const tries = [['posts', base + R + C], ['posts', base + R], ['published_posts', base + R], ['posts', base], ['published_posts', base]];
      let first: Record<string, any> | null = null, next = '', lastErr: unknown = null, used = -1; const refused: string[] = [];
      for (let t = 0; t < tries.length; t++) {
        try { next = `/${s.page}/${tries[t][0]}?fields=${tries[t][1]}&limit=50`; first = await igGet(next, s.token, FB); used = t; break; } catch (e) { lastErr = e; refused.push((e as Error).message.slice(0, 160)); }
      }
      if (!first) throw lastErr;
      // Facebook often keeps likes and comments on the reel's video or the photo itself, not the post. If that is refused,
      // the post's reaction insights (read_insights) still give the likes.
      const fromVideo = async (p: Record<string, any>) => {
        const vid = p.attachments?.data?.[0]?.target?.id;
        if (vid) {
          try { const v = await igGet(`/${vid}?fields=likes.summary(true).limit(0),comments.summary(true).limit(0)`, s.token, FB); return { likes: +v.likes?.summary?.total_count || 0, comments: +v.comments?.summary?.total_count || 0 }; }
          catch (e) { if (refused.length < 8) refused.push('object: ' + (e as Error).message.slice(0, 160)); }
        }
        try {
          const j = await igGet(`/${p.id}/insights?metric=post_reactions_by_type_total`, s.token, FB), v = j.data?.[0]?.values?.[0]?.value || {};
          return { likes: Object.values(v as Record<string, number>).reduce((a, n) => a + (+n || 0), 0), comments: 0 };
        } catch (e) { if (refused.length < 8) refused.push('reactions: ' + (e as Error).message.slice(0, 160)); return null; }
      };
      while (next && posts.length < 150) { const j: Record<string, any> = first || await igGet(next, s.token, FB); first = null; for (const p of j.data || []) { if (Date.parse(p.created_time) < since) { next = ''; break; } posts.push(p); } if (next) next = j.paging?.next || ''; }
      const media: Record<string, any>[] = [];
      for (let i = 0; i < posts.length; i += 6) {
        media.push(...await Promise.all(posts.slice(i, i + 6).map(async p => {
          let likes = +p.reactions?.summary?.total_count || 0, comments = +p.comments?.summary?.total_count || 0;
          if (!likes && !comments) { const v = await fromVideo(p); if (v) { likes = v.likes; comments = v.comments; } }
          return { id: p.id, ts: p.created_time, type: fbType(p), product: fbType(p) === 'REELS' ? 'REELS' : '', caption: String(p.message || '').slice(0, 2200), link: p.permalink_url || '', thumb: p.full_picture || '', likes, comments, shares: +p.shares?.count || 0, views: await fbViews(p.id, s.token) };
        })));
      }
      s.synced = Date.now(); await setPrivate('fb', s);
      return reply(200, { username: pg.name || s.name, followers: +(pg.followers_count ?? pg.fan_count) || 0, count: posts.length, media, fields: used, refused });
    }
    if (!admin) return reply(403, { error: 'Only an admin can change the Google Drive connection.' });

    if (b.action === 'off-ytpost') { if (!admin) return reply(403, { error: 'Only an admin can do this.' }); await setPrivate('ytpost', {}); return reply(200, { ok: true }); }
    if (b.action === 'ytconnect') {
      if (!admin) return reply(403, { error: 'Only an admin can connect YouTube.' });
      const cfg = await getPrivate('google'); if (!cfg?.clientId) return reply(400, { error: 'Set up Google (Settings → Google Drive) first.' });
      const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ code: String(b.code || ''), client_id: cfg.clientId, client_secret: cfg.secret, redirect_uri: 'postmessage', grant_type: 'authorization_code' }) });
      const j = await r.json(); if (!r.ok) return reply(400, { error: 'Google said: ' + (j.error_description || j.error) });
      if (!String(j.scope || '').includes('youtube.upload')) return reply(400, { error: 'Please tick “Manage your YouTube videos” in the Google window, then try again.' });
      const refresh = j.refresh_token || (await getPrivate('ytpost'))?.refresh;
      if (!refresh) return reply(400, { error: 'Google did not give long-term access. Open myaccount.google.com/permissions, remove "jOsei Studio", then try again.' });
      let title = ''; try { const c = await (await fetch('https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true', { headers: { authorization: 'Bearer ' + j.access_token } })).json(); title = c.items?.[0]?.snippet?.title || ''; } catch { /* the upload scope may not read the channel */ }
      await setPrivate('ytpost', { refresh, title }); return reply(200, { ok: true, title });
    }
    if (b.action === 'post') {
      if (!admin) return reply(403, { error: 'Only an admin can post to the studio accounts.' });
      const to = String(b.to || ''), size = Math.round(+b.size), mime = /^video\/(mp4|quicktime|webm)$/.test(String(b.mime)) ? String(b.mime) : 'video/mp4';
      if (!(size > 0) || size > 4 * 1024 ** 3) return reply(400, { error: 'The video must be smaller than 4 GB.' });
      const caption = String(b.caption || '').slice(0, 2200), title = String(b.title || '').replace(/[<>]/g, '').trim().slice(0, 100);
      const u: Record<string, any> = { to, size, mime, at: 0, chunk: 5 * 1024 * 1024, caption, title, made: Date.now() };
      if (to === 'fb') {
        const s = await getPrivate('fb'); if (!s?.token) throw new Error('Facebook is not connected yet.');
        u.page = s.page;
        if (b.reel) { const j = await fbForm(`${FB}/${s.page}/video_reels`, { upload_phase: 'start', access_token: s.token }); u.mode = 'reel'; u.vid = j.video_id; }
        else { const j = await fbForm(`${FBV}/${s.page}/videos`, { upload_phase: 'start', file_size: String(size), access_token: s.token }); u.mode = 'video'; u.vid = j.video_id; u.sess = j.upload_session_id; u.at = +j.start_offset; u.fbE = +j.end_offset; }
      } else if (to === 'tt') {
        const s = await ttAccess();
        if (!String(s.scope || '').includes('video.upload')) throw new Error('TikTok posting is not allowed yet. Under Profile check → TikTok, press “Allow posting”.');
        const cs = size < 6_000_000 ? size : 6_000_000;
        const d = await ttApi('/post/publish/inbox/video/init/', s.access, { source_info: { source: 'FILE_UPLOAD', video_size: size, chunk_size: cs, total_chunk_count: Math.max(1, Math.floor(size / cs)) } });
        u.chunk = cs; u.url = d.upload_url; u.vid = d.publish_id;
      } else if (to === 'yt') {
        const tok = await ytPostToken(), privacy = ['public', 'unlisted', 'private'].includes(b.privacy) ? b.privacy : 'public';
        const r = await fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', { method: 'POST',
          headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json; charset=UTF-8', 'x-upload-content-length': String(size), 'x-upload-content-type': mime },
          body: JSON.stringify({ snippet: { title: title || caption.split('\n')[0].replace(/[<>]/g, '').slice(0, 100) || 'New video', description: caption.replace(/[<>]/g, ''), categoryId: '22' }, status: { privacyStatus: privacy, selfDeclaredMadeForKids: false } }) });
        if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error('YouTube said: ' + (j.error?.message || r.status)); }
        u.url = r.headers.get('location');
      } else return reply(400, { error: 'Unknown platform.' });
      const id = crypto.randomUUID(); await setPrivate('up:' + id, u);
      return reply(200, { up: id, next: nextRange(u) });
    }
    if (b.action === 'chunk') {
      if (!admin) return reply(403, { error: 'Only an admin can post to the studio accounts.' });
      const id = String(b.up || ''), u = /^[\w-]{36}$/.test(id) ? await getPrivate('up:' + id) : null;
      if (!u?.to || !bin) return reply(400, { error: 'This upload has ended. Please start again.' });
      const want = nextRange(u);
      if (!want || +b.start !== want[0] || bin.length !== want[1] - want[0]) return reply(409, { error: 'A piece of the video arrived out of order. Please start again.' });
      const [s0, s1] = want; let done: Record<string, any> | null = null;
      if (u.to === 'fb') {
        const f = await getPrivate('fb'); if (!f?.token) throw new Error('Facebook is not connected yet.');
        if (u.mode === 'reel') {
          const r = await fetch(`https://rupload.facebook.com/video-upload/v22.0/${u.vid}`, { method: 'POST', headers: { authorization: 'OAuth ' + f.token, offset: String(s0), file_size: String(u.size) }, body: bin });
          const j = await r.json().catch(() => ({})); if (!r.ok || j.error || j.success === false) throw new Error('Facebook said: ' + (j.error?.message || j.debug_info?.message || r.status));
          u.at = s1;
          if (u.at >= u.size) { await fbForm(`${FB}/${u.page}/video_reels`, { upload_phase: 'finish', video_id: u.vid, video_state: 'PUBLISHED', description: u.caption, access_token: f.token }); done = { id: u.vid, link: `https://www.facebook.com/reel/${u.vid}` }; }
        } else {
          const fd = new FormData(); fd.set('upload_phase', 'transfer'); fd.set('upload_session_id', u.sess); fd.set('start_offset', String(s0)); fd.set('access_token', f.token); fd.set('video_file_chunk', new Blob([bin], { type: u.mime }), 'chunk');
          const j = await fbForm(`${FBV}/${u.page}/videos`, fd); u.at = +j.start_offset; u.fbE = +j.end_offset;
          if (u.at >= u.fbE) { await fbForm(`${FBV}/${u.page}/videos`, { upload_phase: 'finish', upload_session_id: u.sess, description: u.caption, ...(u.title ? { title: u.title } : {}), access_token: f.token }); done = { id: u.vid, link: `https://www.facebook.com/${u.page}/videos/${u.vid}` }; }
        }
      } else if (u.to === 'tt') {
        const r = await fetch(u.url, { method: 'PUT', headers: { 'content-type': u.mime, 'content-range': `bytes ${s0}-${s1 - 1}/${u.size}` }, body: bin });
        if (!r.ok) throw new Error(`TikTok said: ${r.status} ${(await r.text()).slice(0, 200)}`);
        u.at = s1; if (u.at >= u.size) done = { id: u.vid, inbox: true };
      } else {
        const r = await fetch(u.url, { method: 'PUT', headers: { 'content-range': `bytes ${s0}-${s1 - 1}/${u.size}` }, body: bin });
        if (r.status === 308) { const m = /bytes=0-(\d+)/.exec(r.headers.get('range') || ''); u.at = m ? +m[1] + 1 : s1; }
        else if (r.ok) { const j = await r.json(); done = { id: j.id, link: `https://youtu.be/${j.id}`, privacy: j.status?.privacyStatus || '' }; }
        else throw new Error(`YouTube said: ${r.status} ${(await r.text()).slice(0, 200)}`);
      }
      if (done) { await db.from('studio_private').delete().eq('key', 'up:' + id); return reply(200, { done }); }
      await setPrivate('up:' + id, u); return reply(200, { next: nextRange(u) });
    }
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
    if (b.action === 'ig') {
      const token = String(b.token || '').trim().replace(/\s+/g, '');
      if (token.length < 40) return reply(400, { error: 'Paste the whole access token from the Meta app dashboard.' });
      if (/^EAA/.test(token)) {
        // Facebook login route (no business portfolio needed): a user token with pages_show_list, instagram_basic and
        // instagram_manage_insights. Find the Page that has an Instagram professional account and keep its Page token.
        let pages: Record<string, any>[] = [];
        try { pages = (await igGet('/me/accounts?fields=name,access_token,instagram_business_account{id,username,followers_count}&limit=100', token, FB)).data || []; }
        catch (e) { return reply(400, { error: 'Facebook did not accept that token: ' + (e as Error).message }); }
        const withIg = pages.filter(p => p.instagram_business_account?.id);
        if (!withIg.length) return reply(400, { error: pages.length ? `None of your ${pages.length} Facebook Pages has an Instagram account linked (or the token is missing instagram_basic). Link Instagram to the JOsei Media Hub Page first, then make a new token.` : 'The token sees no Facebook Pages. In Graph API Explorer, add pages_show_list and pick your JOsei Media Hub Page when Facebook asks.' });
        const want = String(b.handle || '').replace(/^@/, '').toLowerCase();
        const pg = withIg.find(p => want && String(p.instagram_business_account.username).toLowerCase() === want) || withIg.find(p => /josei/i.test(p.name)) || withIg[0], acc = pg.instagram_business_account;
        let expires: number | null = null;
        try { const d = (await igGet(`/debug_token?input_token=${encodeURIComponent(pg.access_token)}`, token, FB)).data || {}; expires = +d.expires_at ? +d.expires_at * 1000 : null; } catch { /* unknown */ }
        await setPrivate('ig', { via: 'fb', token: pg.access_token, user: acc.id, username: acc.username, page: pg.name, saved: Date.now(), expires });
        return reply(200, { ok: true, username: acc.username, type: 'BUSINESS', followers: +acc.followers_count || 0, page: pg.name, expires });
      }
      let me: Record<string, any>;
      try { me = await igGet('/me?fields=user_id,username,account_type,followers_count', token); } catch (e) { return reply(400, { error: 'Instagram did not accept that token: ' + (e as Error).message }); }
      const s: Record<string, any> = { token, username: me.username, user: me.user_id, saved: Date.now(), refreshed: 0 };
      try { const j = await igGet('https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token', token); if (j.access_token) { s.token = j.access_token; s.expires = Date.now() + (+j.expires_in || 0) * 1000; s.refreshed = Date.now(); } } catch { /* a brand-new token can only be refreshed after 24 hours */ }
      await setPrivate('ig', s);
      return reply(200, { ok: true, username: me.username, type: me.account_type, followers: +me.followers_count || 0 });
    }
    if (b.action === 'fb') {
      const token = String(b.token || '').trim().replace(/\s+/g, '');
      if (!/^EAA/.test(token) || token.length < 40) return reply(400, { error: 'Paste the whole Facebook access token (it starts with EAA).' });
      let pages: Record<string, any>[] = [];
      try { pages = (await igGet('/me/accounts?fields=id,name,access_token,followers_count,fan_count&limit=100', token, FB)).data || []; }
      catch (e) { return reply(400, { error: 'Facebook did not accept that token: ' + (e as Error).message }); }
      if (!pages.length) return reply(400, { error: 'The token sees no Facebook Pages. In Graph API Explorer, add pages_show_list and tick your JOsei Media Hub Page when Facebook asks.' });
      const want = String(b.page || '').trim().toLowerCase();
      const pg = pages.find(p => want && (String(p.name).toLowerCase() === want || p.id === want)) || pages.find(p => /josei/i.test(p.name)) || pages[0];
      let expires: number | null = null;
      let scopes: string[] = [];
      try { const d = (await igGet(`/debug_token?input_token=${encodeURIComponent(pg.access_token)}`, token, FB)).data || {}; expires = +d.expires_at ? +d.expires_at * 1000 : null; scopes = d.scopes || []; } catch { /* unknown */ }
      await setPrivate('fb', { token: pg.access_token, page: pg.id, name: pg.name, saved: Date.now(), expires, scopes });
      return reply(200, { ok: true, name: pg.name, followers: +(pg.followers_count ?? pg.fan_count) || 0, expires });
    }
    if (b.action === 'off-fb') { await setPrivate('fb', {}); return reply(200, { ok: true }); }
    if (b.action === 'off-ig') { await setPrivate('ig', {}); return reply(200, { ok: true }); }
    if (b.action === 'yt') {
      const key = String(b.key || '').trim() || (await getPrivate('yt'))?.key || '', handle = String(b.handle || '').trim();
      if (!key || !handle) return reply(400, { error: 'Paste the YouTube API key and your channel handle (e.g. @joseimediahub).' });
      let c: Record<string, any>; try { c = await ytChannel(key, handle); } catch (e) { return reply(400, { error: 'YouTube said: ' + (e as Error).message }); }
      await setPrivate('yt', { key, handle, channel: c.id, title: c.snippet.title });
      return reply(200, { ok: true, title: c.snippet.title, followers: +c.statistics.subscriberCount || 0 });
    }
    if (b.action === 'off-yt') { await setPrivate('yt', {}); return reply(200, { ok: true }); }
    if (b.action === 'tt') {
      const old = await getPrivate('tt') || {}, clientKey = String(b.clientKey || '').trim(), secret = String(b.secret || '').trim() || old.secret || '';
      if (!clientKey || !secret) return reply(400, { error: 'Paste the TikTok client key and client secret.' });
      await setPrivate('tt', { ...(old.clientKey === clientKey ? old : {}), clientKey, secret });
      return reply(200, { ok: true });
    }
    if (b.action === 'ttconnect') {
      const s = await getPrivate('tt'); if (!s?.clientKey) return reply(400, { error: 'Save the TikTok client key and secret first.' });
      let j: Record<string, any>; try { j = await ttTokenCall({ client_key: s.clientKey, client_secret: s.secret, code: String(b.code || ''), grant_type: 'authorization_code', redirect_uri: String(b.redirect || '') }); } catch (e) { return reply(400, { error: 'TikTok said: ' + (e as Error).message }); }
      const n = { ...s, access: j.access_token, accessExp: Date.now() + (+j.expires_in || 86400) * 1000, refresh: j.refresh_token, openId: j.open_id, scope: j.scope };
      await setPrivate('tt', n);
      let name = ''; try { name = ((await ttApi('/user/info/?fields=display_name,username', n.access)).user || {}).username || ''; } catch { /* scope may be missing */ }
      n.username = name; await setPrivate('tt', n);
      return reply(200, { ok: true, username: name, scope: j.scope });
    }
    if (b.action === 'off-tt') { await setPrivate('tt', {}); return reply(200, { ok: true }); }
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
