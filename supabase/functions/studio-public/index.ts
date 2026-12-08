// Public side of jOsei Studio (no sign-in): the portfolio, online booking and client reviews.
// It only ever hands out what is meant to be public: business name/intro/contacts, shown albums,
// shown reviews, and (for a review link) the client's first name and the service.
// Deploy without JWT checks:  supabase functions deploy studio-public --no-verify-jwt
import { createClient } from 'npm:@supabase/supabase-js@2';
import { CAT26, SLOT_START } from './catalog.js';
import { bookingMoney } from './logic.js';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, apikey, content-type, x-client-info', 'access-control-allow-methods': 'POST, OPTIONS' };
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'content-type': 'application/json' } });
const today = () => new Date(Date.now() + 0).toISOString().slice(0, 10); // Ghana is UTC
const clean = (v: unknown, n = 300) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
const phoneKey = (p: string) => { const d = String(p || '').replace(/\D/g, ''); return d.length >= 9 ? d.slice(-9) : ''; };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Row = { id: string; kind: string; data: Record<string, any>; deleted: boolean; updated_at: string };
async function rows(kind: string): Promise<Row[]> {
  const { data, error } = await db.from('studio_rows').select('id,kind,data,deleted,updated_at').eq('kind', kind).eq('deleted', false).limit(10000);
  if (error) throw error;
  return data as Row[];
}
function nextCode(list: Row[], prefix: string, width = 4) {
  let max = 0;
  for (const r of list) { const m = String(r.data.code || '').match(/(\d+)$/); if (m && String(r.data.code).startsWith(prefix)) max = Math.max(max, +m[1]); }
  return prefix + String(max + 1).padStart(width, '0');
}
async function insert(kind: string, data: Record<string, unknown>) {
  const { data: r, error } = await db.from('studio_rows').insert({ id: crypto.randomUUID(), kind, data, deleted: false }).select('id').single();
  if (error) throw error;
  return r.id as string;
}
async function settings() {
  const { data } = await db.from('studio_settings').select('data').eq('id', 1).maybeSingle();
  return (data?.data ?? {}) as Record<string, any>;
}
const monYear = (d: string) => (/^\d{4}-\d\d/.test(d || '') ? new Date(d.slice(0, 7) + '-15').toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }) : '');

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return reply(405, { error: 'POST only' });
  let b: Record<string, any>;
  try { b = await req.json(); } catch { return reply(400, { error: 'Bad request' }); }

  try {
    /* ----- portfolio ----- */
    if (b.a === 'portfolio') {
      const s = await settings(), biz = s.business || {};
      const [albums, reviews, jobs, bookings, clients] = await Promise.all([rows('album'), rows('review'), rows('job'), rows('booking'), rows('client')]);
      const shown = reviews.filter(r => r.data.show !== 'No' && +r.data.rating >= 1);
      const bookingClient = new Map(bookings.map(x => [x.id, x.data.client]));
      const projects = (cid: string) => jobs.filter(j => bookingClient.get(j.data.booking) === cid && j.data.status !== 'Cancelled').length;
      const cmap = new Map(clients.map(c => [c.id, c.data]));
      // Newest first (reviews copied from Pixo keep Pixo's order in `seq`), one card per client like Pixo,
      // preferring their newest review that has words. The average counts every review, hidden ones too.
      const newest = (x: Row, y: Row) => String(y.data.date || y.updated_at).localeCompare(String(x.data.date || x.updated_at)) || (+y.data.seq || 0) - (+x.data.seq || 0);
      const who = (r: Row) => r.data.client || String(r.data.name || '').trim().toLowerCase();
      const cards = new Map<string, Row>();
      for (const r of shown.sort(newest)) { const k = who(r), had = cards.get(k); if (!had || (!had.data.text && r.data.text)) cards.set(k, r); }
      const out = [...cards.values()].sort(newest).slice(0, 60).map(r => ({
        name: clean(r.data.name, 80), rating: Math.min(5, Math.max(1, +r.data.rating || 5)), text: clean(r.data.text, 600),
        tags: String(r.data.tags || '').split(',').map(t => t.trim()).filter(Boolean).slice(0, 8),
        projects: r.data.client ? projects(r.data.client) : Math.max(0, +r.data.projects || 0),
        since: r.data.client ? monYear(cmap.get(r.data.client)?.added || '') : clean(r.data.since, 20),
      }));
      const rated = reviews.filter(r => +r.data.rating >= 1);
      const avg = rated.length ? rated.reduce((s2, r) => s2 + Math.min(5, +r.data.rating), 0) / rated.length : 0;
      return reply(200, {
        biz: { name: biz.name, intro: biz.intro, whatsapp: biz.whatsapp, email: biz.email, phones: biz.phones, address: biz.address, momo: biz.momo, momoName: biz.momoName },
        albums: albums.filter(a => a.data.show !== 'No').sort((x, y) => (+x.data.order || 0) - (+y.data.order || 0)).map(a => ({ title: clean(a.data.title, 80), cover: clean(a.data.cover, 500), link: clean(a.data.link, 500), desc: clean(a.data.desc, 300) })),
        reviews: out, avg, count: rated.length, projects: jobs.filter(j => ['Delivered', 'Closed'].includes(j.data.status)).length,
      });
    }

    /* ----- review link: who is this for? ----- */
    if (b.a === 'job' || b.a === 'review') {
      const id = clean(b.j, 40);
      if (!UUID.test(id)) return reply(404, { error: 'This review link is not valid. Please ask us for a new one.' });
      const { data: job } = await db.from('studio_rows').select('id,data').eq('id', id).eq('kind', 'job').eq('deleted', false).maybeSingle();
      if (!job) return reply(404, { error: 'This review link is not valid. Please ask us for a new one.' });
      const { data: bk } = await db.from('studio_rows').select('id,data').eq('id', job.data.booking).maybeSingle();
      const cid = bk?.data?.client;
      const { data: cl } = cid ? await db.from('studio_rows').select('id,data').eq('id', cid).maybeSingle() : { data: null };
      const { data: prev } = await db.from('studio_rows').select('id,data').eq('kind', 'review').eq('deleted', false).eq('data->>job', id).maybeSingle();
      const first = String(cl?.data?.nick || cl?.data?.name || '').trim().split(/\s+/)[0] || '';
      if (b.a === 'job') return reply(200, { first, name: cl?.data?.name || '', service: bk?.data?.service || '', done: !!prev });

      const rating = Math.round(+b.rating);
      if (!(rating >= 1 && rating <= 5)) return reply(400, { error: 'Please choose 1 to 5 stars.' });
      const data = {
        client: cid || '', job: id, name: clean(b.name, 80) || cl?.data?.name || 'Client', rating: String(rating), date: today(),
        tags: (Array.isArray(b.tags) ? b.tags : []).map((t: unknown) => clean(t, 40)).filter(Boolean).slice(0, 10).join(', '),
        text: clean(b.text, 1000), show: rating >= 4 ? 'Yes' : 'No', source: 'Review link',
      };
      if (prev) {
        await db.from('studio_rows').update({ data: { ...prev.data, ...data, code: prev.data.code } }).eq('id', prev.id);
      } else {
        await insert('review', { ...data, code: nextCode(await rows('review'), 'RV-') });
      }
      return reply(200, { ok: true });
    }

    /* ----- client gallery: #g/<slug> ----- */
    if (['gallery', 'fav', 'grate', 'gdl'].includes(b.a)) {
      const GONE = 'This gallery link is not valid. Please ask us for a new one.';
      const slug = clean(b.s, 24);
      if (!/^[a-z0-9]{6,24}$/.test(slug)) return reply(404, { error: GONE });
      const { data: gr } = await db.from('studio_rows').select('id,data').eq('kind', 'gallery').eq('deleted', false).eq('data->>slug', slug).limit(1).maybeSingle();
      if (!gr) return reply(404, { error: GONE });
      const g = gr.data as Record<string, any>, s = await settings(), biz = s.business || {};
      const head = { title: clean(g.title, 120), date: clean(g.date, 10), biz: { name: biz.name || 'jOsei Media Hub', whatsapp: biz.whatsapp || '', momo: biz.momo || '', momoName: biz.momoName || '' } };
      if (g.expire && g.expire < today()) return reply(410, { error: 'This gallery has ended. Please WhatsApp us if you need your photos again.', ...head });
      if (g.pin && clean(b.pin, 40) !== String(g.pin).trim()) return reply(200, { ...head, need: 'pin', wrong: !!b.pin });
      // Locked until the booking is fully paid?
      if (g.lock === 'Yes' && g.job) {
        const { data: job } = await db.from('studio_rows').select('data').eq('id', g.job).maybeSingle();
        const { data: bk } = job ? await db.from('studio_rows').select('id,data').eq('id', job.data.booking).maybeSingle() : { data: null };
        if (bk) {
          const pays = (await rows('payment')).filter(p => p.data.booking === bk.id).map(p => p.data);
          const rates = (await rows('rate')).map(r => r.data);
          const m = bookingMoney({ ...bk.data, id: bk.id }, { rates, payments: pays, S: s.system || {} });
          if (m.balance > 0) return reply(200, { ...head, cover: clean(g.cover, 80), locked: true, balance: m.balance });
        }
      }
      const files = (g.sets || []).flatMap((x: any) => x.files || []);
      const has = new Set(files.map((f: any) => f.id));
      const stId = 'gs-' + gr.id;
      const { data: sr } = await db.from('studio_rows').select('data').eq('id', stId).maybeSingle();
      const st = (sr?.data || { views: 0, fav: {} }) as Record<string, any>;
      st.fav = st.fav || {};
      const saveSt = async () => { const { error } = await db.from('studio_rows').upsert({ id: stId, kind: 'gstat', data: st, deleted: false }); if (error) throw error; };
      const vid = /^[a-z0-9-]{8,40}$/i.test(String(b.v || '')) ? String(b.v) : '';
      const reviewed = async () => {
        const q = db.from('studio_rows').select('id,data').eq('kind', 'review').eq('deleted', false);
        const { data } = await (g.job ? q.eq('data->>job', g.job) : q.eq('data->>gallery', gr.id)).limit(1).maybeSingle();
        return data as Row | null;
      };

      if (b.a === 'gallery') {
        if (b.count) { st.views = (+st.views || 0) + 1; st.last = new Date().toISOString(); await saveSt(); }
        const dl = g.dl !== 'No';
        return reply(200, {
          ...head, cover: clean(g.cover, 80), folder: dl && !g.dpin ? clean(g.folder, 80) : '',
          sets: (g.sets || []).map((x: any) => ({ name: clean(x.name, 60), files: (x.files || []).map((f: any) => ({ id: clean(f.id, 80), n: clean(f.n, 120), w: +f.w || 0, h: +f.h || 0 })) })).filter((x: any) => x.files.length),
          dl, dpin: dl && !!g.dpin, favs: g.favs !== 'No', ask: g.ask !== 'No' && !(await reviewed()), job: g.ask !== 'No' ? clean(g.job, 40) : '',
          mine: vid && st.fav[vid] ? st.fav[vid].ids || [] : [], name: vid && st.fav[vid] ? st.fav[vid].name || '' : '',
        });
      }
      if (b.a === 'fav') {
        if (g.favs === 'No' || !vid) return reply(400, { error: 'Favourites are off for this gallery.' });
        if (!st.fav[vid] && Object.keys(st.fav).length >= 300) return reply(429, { error: 'Too many people have saved favourites here.' });
        const ids = [...new Set((Array.isArray(b.ids) ? b.ids : []).map((x: unknown) => String(x)).filter((x: string) => has.has(x)))].slice(0, 3000);
        st.fav[vid] = { name: clean(b.name, 60) || st.fav[vid]?.name || 'Client', ids, at: new Date().toISOString() };
        await saveSt();
        return reply(200, { ok: true });
      }
      if (b.a === 'gdl') {
        if (g.dl === 'No') return reply(403, { error: 'Downloads are off for this gallery.' });
        if (g.dpin && clean(b.dpin, 20) !== String(g.dpin).trim()) return reply(403, { error: 'That download PIN is not right.' });
        st.dls = (+st.dls || 0) + (b.all ? 0 : 1); await saveSt();
        return reply(200, { ok: true, folder: clean(g.folder, 80) });
      }
      // grate: a star rating (and maybe words) from inside the gallery
      const rating = Math.round(+b.rating);
      if (!(rating >= 1 && rating <= 5)) return reply(400, { error: 'Please choose 1 to 5 stars.' });
      let cid = clean(g.client, 40), cname = '';
      if (cid) { const { data: cl } = await db.from('studio_rows').select('data').eq('id', cid).maybeSingle(); cname = cl?.data?.name || ''; }
      const prev = await reviewed();
      const data: Record<string, unknown> = { client: cid, job: clean(g.job, 40), gallery: gr.id, name: clean(b.name, 80) || prev?.data?.name || cname || 'Client', rating: String(rating), date: today(), show: rating >= 4 ? 'Yes' : 'No', source: 'Gallery' };
      const text = clean(b.text, 1000); if (text) data.text = text;
      if (prev) await db.from('studio_rows').update({ data: { ...prev.data, ...data, code: prev.data.code } }).eq('id', prev.id);
      else await insert('review', { ...data, code: nextCode(await rows('review'), 'RV-') });
      return reply(200, { ok: true });
    }

    /* ----- online booking ----- */
    if (b.a === 'enquiry') {
      const cat = CAT26.find((c: any) => c.key === b.cat);
      const pk = cat && cat.pk[+b.pk];
      const name = clean(b.name, 80), phone = clean(b.phone, 30), key = phoneKey(phone);
      if (!cat || !pk) return reply(400, { error: 'Please choose a package.' });
      if (!name || !key) return reply(400, { error: 'Please add your name and a phone number.' });
      const date = /^\d{4}-\d\d-\d\d$/.test(b.date) ? b.date : '';
      if (!date) return reply(400, { error: 'Please choose a date.' });

      // Gentle limits against spam: 3 requests per phone per day, 40 per hour overall.
      const since = new Date(Date.now() - 3600e3).toISOString();
      const { count: hour } = await db.from('studio_rows').select('id', { count: 'exact', head: true }).eq('kind', 'booking').eq('data->>source', 'Online booking').gte('updated_at', since);
      if ((hour ?? 0) >= 40) return reply(429, { error: 'We are getting a lot of requests right now. Please WhatsApp us instead.' });

      const [clients, bookings] = await Promise.all([rows('client'), rows('booking')]);
      let client = clients.find(c => phoneKey(c.data.phone) === key || phoneKey(c.data.wa) === key);
      if (client && bookings.filter(x => x.data.client === client!.id && x.data.source === 'Online booking' && x.data.edate === today()).length >= 3)
        return reply(429, { error: 'We already have your requests for today. We will be in touch soon!' });
      const s = await settings();
      let clientId = client?.id;
      if (!clientId) {
        clientId = await insert('client', { code: nextCode(clients, 'CL-'), name, phone, email: clean(b.email, 120), ctype: 'Individual', source: 'Online booking', pref: 'WhatsApp', active: 'Active', added: today() });
      }
      const adds = (Array.isArray(b.add) ? b.add : []).map((i: number) => cat.add?.[+i]).filter(Boolean);
      const extras = adds.reduce((t: number, a: any) => t + (+a[1] || 0), 0);
      const answers = (Array.isArray(b.answers) ? b.answers : []).map((x: any) => `${clean(x?.[0], 120)}: ${clean(x?.[1], 300)}`).filter((x: string) => !/:\s*$/.test(x));
      const notes = [b.slot ? 'Time: ' + clean(b.slot, 60) : '', adds.length ? 'Add-ons: ' + adds.map((a: any) => a[0]).join(', ') : '', ...answers, clean(b.notes, 1000)].filter(Boolean).join('\n');
      const code = nextCode(bookings, 'BK-');
      const bid = await insert('booking', {
        code, edate: today(), client: clientId, service: cat.service, etype: cat.etype, package: pk[0], qty: 1, sdate: date, stime: SLOT_START[b.slot] || '',
        loc: clean(b.loc, 200), express: ['48h', '24h'].includes(b.express) ? b.express : '', source: 'Online booking', pprice: pk[1], extras: extras || '', depp: cat.dep,
        status: 'New Enquiry', notes, by: 'Online form',
      });
      const fus = await rows('followup');
      await insert('followup', { code: nextCode(fus, 'FU-'), created: today(), client: clientId, related: code, reason: 'Quote follow-up', due: today(), status: 'Open', outcome: 'New online booking request. Reply on WhatsApp.' });
      return reply(200, { ok: true, code, id: bid, whatsapp: s.business?.whatsapp || '' });
    }
    return reply(400, { error: 'Unknown request' });
  } catch (e) {
    console.error(e);
    return reply(500, { error: 'Something went wrong. Please try again or WhatsApp us.' });
  }
});
