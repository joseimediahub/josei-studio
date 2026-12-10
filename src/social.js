// Social media: work out what is working from the posts the studio logs, and what to change.
// Pure functions (no page, no network) so they can be tested.

export const PLATFORMS = ['Instagram', 'TikTok', 'Facebook', 'YouTube', 'LinkedIn', 'WhatsApp'];
export const POST_TYPES = ['Reel', 'Carousel', 'Photo', 'Story', 'Video', 'Status', 'Live'];
export const TOPICS = ['Wedding', 'Birthday', 'Family / baby', 'Portrait', 'Event / corporate', 'Behind the scenes', 'Offer / promo', 'Client review', 'Tip / education', 'Other'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const n = v => Math.max(0, +v || 0);

/** Engagement of one post: likes + comments + shares + saves. Rate is per view (reach) when known. */
export function engage(p) {
  const e = n(p.likes) + n(p.comments) + n(p.shares) + n(p.saves);
  return { e, rate: n(p.views) ? e / n(p.views) : 0 };
}

/** Score used to rank posts: engagement, with enquiries and new followers weighted most. */
export const score = p => engage(p).e + n(p.shares) * 2 + n(p.saves) * 2 + n(p.follows) * 5 + n(p.leads) * 25;

function groupBy(posts, key) {
  const m = new Map();
  for (const p of posts) { const k = key(p); if (k === '' || k == null) continue; const g = m.get(k) || { k, posts: 0, views: 0, e: 0, leads: 0, follows: 0, score: 0 }; const x = engage(p); g.posts++; g.views += n(p.views); g.e += x.e; g.leads += n(p.leads); g.follows += n(p.follows); g.score += score(p); m.set(k, g); }
  return [...m.values()].map(g => ({ ...g, avg: g.score / g.posts, rate: g.views ? g.e / g.views : 0 })).sort((a, b) => b.avg - a.avg);
}

/**
 * Everything the dashboard shows.
 * posts: logged posts { date 'YYYY-MM-DD', time 'HH:MM', platform, type, topic, status, views, likes, comments, shares, saves, follows, leads }
 * bookings: { edate, source, status } ; money(b) -> { total, paid }
 * accounts: { Instagram: { handle, log: [{ date, n }] }, … }
 */
export function socialStats({ posts = [], bookings = [], money = () => ({ paid: 0 }), accounts = {}, today = new Date().toISOString().slice(0, 10), goal = 4 }) {
  const done = posts.filter(p => p.status === 'Posted' && p.date && p.date <= today);
  const since = d => { const x = new Date(today); x.setDate(x.getDate() - d); return x.toISOString().slice(0, 10); };
  const last30 = done.filter(p => p.date > since(30)), prev30 = done.filter(p => p.date > since(60) && p.date <= since(30));
  const sum = (arr, f) => arr.reduce((s, p) => s + f(p), 0);
  const tot = arr => ({ posts: arr.length, views: sum(arr, p => n(p.views)), e: sum(arr, p => engage(p).e), leads: sum(arr, p => n(p.leads)), follows: sum(arr, p => n(p.follows)) });
  const now = tot(last30), before = tot(prev30);
  now.rate = now.views ? now.e / now.views : 0; before.rate = before.views ? before.e / before.views : 0;
  // weeks: how many of the last 4 weeks met the posting goal
  const weeks = [0, 1, 2, 3].map(w => done.filter(p => p.date > since(7 * (w + 1)) && p.date <= since(7 * w)).length);
  // followers per platform from the log
  const followers = PLATFORMS.map(pl => {
    const log = ((accounts[pl] || {}).log || []).filter(x => x && x.date && +x.n >= 0).sort((a, b) => a.date.localeCompare(b.date));
    const last = log[log.length - 1], old = [...log].reverse().find(x => x.date <= since(30)) || log[0];
    return { platform: pl, handle: (accounts[pl] || {}).handle || '', n: last ? +last.n : null, change: last && old && old !== last ? +last.n - +old.n : null, log };
  }).filter(f => f.handle || f.n != null);
  // social enquiries and money (bookings whose source is a social platform)
  const social = new Set(PLATFORMS);
  const sb = bookings.filter(b => social.has(b.source));
  const bySource = PLATFORMS.map(pl => { const bs = sb.filter(b => b.source === pl); return { platform: pl, enquiries: bs.length, won: bs.filter(b => !/lost|cancel|enquiry/i.test(b.status || '')).length, paid: bs.reduce((s, b) => s + n(money(b).paid), 0) }; }).filter(x => x.enquiries);
  const recentEnq = sb.filter(b => String(b.edate || '') > since(30)).length;
  // what works
  const byType = groupBy(done, p => p.type), byTopic = groupBy(done, p => p.topic), byPlatform = groupBy(done, p => p.platform);
  const byDay = groupBy(done, p => DAYS[new Date(p.date + 'T12:00').getDay()]);
  const byHour = groupBy(done.filter(p => /^\d\d:/.test(p.time || '')), p => { const h = +p.time.slice(0, 2); return h < 6 ? 'Night (0–6)' : h < 10 ? 'Morning (6–10)' : h < 14 ? 'Midday (10–14)' : h < 18 ? 'Afternoon (14–18)' : h < 22 ? 'Evening (18–22)' : 'Late (22–24)'; });
  const top = [...done].sort((a, b) => score(b) - score(a)).slice(0, 5);
  const planned = posts.filter(p => p.status !== 'Posted' && p.date >= today).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
  const ideas = posts.filter(p => p.status === 'Idea');
  return { now, before, weeks, goal, followers, bySource, recentEnq, byType, byTopic, byPlatform, byDay, byHour, top, planned, ideas, count: done.length };
}

/** Plain advice from the numbers and the profile check. Each item: [priority 1-3, text]. */
export function advice(st, profile = {}) {
  const out = [], add = (p, t) => out.push([p, t]);
  if (st.count < 5) add(1, 'Log at least 10 posts with their numbers (views, likes, saves, enquiries). The advice gets sharper with every post you log.');
  const avgWeek = st.weeks.reduce((s, x) => s + x, 0) / 4;
  if (avgWeek < st.goal) add(1, `You posted about ${avgWeek.toFixed(1)} times a week over the last month. Aim for ${st.goal}: use the planner to fill the week ahead every Sunday.`);
  const reel = st.byType.find(x => x.k === 'Reel'), best = st.byType[0];
  if (!reel && st.count >= 3) add(1, 'You have not logged any reels. Reels reach people who do not follow you yet: make 2 a week in the Content studio from your galleries.');
  if (best && st.byType.length > 1 && best.posts >= 2) add(2, `${best.k} posts do best for you (score ${best.avg.toFixed(0)} per post). Make more of them.`);
  const t = st.byTopic[0]; if (t && st.byTopic.length > 1 && t.posts >= 2) add(2, `“${t.k}” posts get the most response. Plan one every week.`);
  const d = st.byDay[0]; if (d && st.byDay.length > 2 && d.posts >= 2) add(3, `${d.k} is your best day so far. Put your strongest post of the week there.`);
  const h = st.byHour[0]; if (h && st.byHour.length > 1 && h.posts >= 2) add(3, `Posts in the ${h.k.toLowerCase()} do best. Schedule for then.`);
  if (st.now.posts && st.before.posts && st.now.rate < st.before.rate * 0.8) add(2, 'Engagement per view dropped this month. Ask a question in captions, reply to every comment in the first hour, and tag the clients (with their OK).');
  if (st.count >= 5 && !st.now.leads) add(1, 'No enquiries logged from posts in 30 days. End every caption with one clear step: “WhatsApp us on … to book” and put your booking link in the bio.');
  if (!st.bySource.length) add(2, 'Set “Enquiry source” on every booking (Instagram, TikTok, Facebook…). Then this page shows which platform brings paying clients.');
  else { const b = [...st.bySource].sort((a, c) => c.paid - a.paid)[0]; if (b.paid) add(2, `${b.platform} has brought the most money so far (GH₵ ${Math.round(b.paid).toLocaleString()}). Give it most of your time.`); }
  const missing = PROFILE_CHECKS.filter(([k]) => !profile[k]);
  if (missing.length) add(missing.length > 4 ? 1 : 2, `Profile set-up: ${missing.length} of ${PROFILE_CHECKS.length} things still to do (see the profile check).`);
  return out.sort((a, b) => a[0] - b[0]);
}

/** The profile check: how to set up (restructure) each account so visitors become clients. */
export const PROFILE_CHECKS = [
  ['name', 'Name field says what you do and where: “jOsei Media Hub | Photographer Bolgatanga”', 'People search for “photographer Bolgatanga”. The name field is searchable; the @handle alone is not enough.'],
  ['bio', 'Bio in 3 lines: who you shoot, where, and one step to book', 'Example: “Weddings · Portraits · Events in Upper East 📍 Your Precious Memories: Our Priority ✨ Book 👇 WhatsApp 0XX XXX XXXX”'],
  ['link', 'Booking link in the bio (your Links page from this app)', 'Use the “Links & QR” page: one link with booking, packages, gallery and WhatsApp.'],
  ['pro', 'Professional / business account with category “Photographer”', 'Unlocks insights (views, reach, saves) and the contact buttons.'],
  ['contact', 'Contact buttons on: WhatsApp, call, email', 'Most Ghanaian clients prefer WhatsApp; make it one tap.'],
  ['photo', 'Same clear logo as the profile photo on every platform', 'People should recognise you instantly in comments and stories.'],
  ['handle', 'The same @handle on Instagram, TikTok and Facebook', 'Easier to find and tag; print it on cards and the end of every reel.'],
  ['highlights', 'Story highlights: Weddings · Portraits · Events · Prices · Reviews · How to book', 'Highlights are your shop window: answer the common questions before people ask.'],
  ['pinned', '3 pinned posts: best reel, a client review, and “how to book / prices”', 'New visitors see the pinned posts first.'],
  ['grid', 'A steady look on the grid (same colours, cover style for reels)', 'Use the jOsei looks in the Content studio for covers and posts.'],
  ['reviews', 'Reviews shared as posts and in a highlight', 'Turn reviews into images from the Reviews page.'],
  ['tagging', 'Ask happy clients to tag you and share their reel', 'Each tag shows your work to their friends: the best free advertising.'],
  ['reply', 'Reply to comments and DMs within a few hours', 'Fast replies win bookings and push your posts higher.'],
  ['location', 'Location on posts (Bolgatanga, Upper East, the venue)', 'Helps local people find you.'],
];

/* ---------- automatic numbers: turn what Instagram / YouTube / TikTok send into post rows ---------- */
const TOPIC_WORDS = [['Wedding', /wedding|bride|groom|marriage|engag|proposal|traditional|💍/i], ['Birthday', /birthday|bday|🎂/i], ['Family / baby', /family|baby|newborn|naming|outdooring|maternity|kids?\b/i],
  ['Portrait', /portrait|headshot|profile|model|fashion|photoshoot/i], ['Event / corporate', /conference|workshop|ngo|corporate|event|summit|launch|graduation|dinner|award/i],
  ['Behind the scenes', /behind the scenes|\bbts\b/i], ['Offer / promo', /offer|discount|promo|book now|mini session|bookings? open|slots?/i], ['Client review', /review|testimonial|client love/i], ['Tip / education', /\btips?\b|how to|guide/i]];
export const guessTopic = text => (TOPIC_WORDS.find(([, re]) => re.test(text || '')) || ['Other'])[0];
const TYPE = { REELS: 'Reel', CAROUSEL_ALBUM: 'Carousel', IMAGE: 'Photo', VIDEO: 'Video', STORY: 'Story', SHORT: 'Reel' };
/**
 * platform: 'Instagram' | 'YouTube' | 'TikTok'; media: items from the server; posts: existing spost rows.
 * Returns [{ id (existing row id or null), d (fields to save) }]. Numbers are overwritten; the studio's own title, topic and enquiries are kept.
 * A planned post on the same day and platform (not yet linked) is matched and marked Posted.
 */
export function mergeMedia(platform, posts, media) {
  const out = [], key = p => p.ext, byExt = new Map(posts.filter(key).map(p => [p.ext, p])), used = new Set();
  for (const m of media) {
    const ext = `${platform}:${m.id}`, dt = new Date(m.ts), date = isNaN(dt) ? '' : dt.toISOString().slice(0, 10), time = isNaN(dt) ? '' : dt.toISOString().slice(11, 16);
    let row = byExt.get(ext);
    if (!row) row = posts.find(p => !p.ext && !used.has(p.id) && p.platform === platform && p.date === date && p.status !== 'Posted');
    if (row) used.add(row.id);
    const cap = String(m.caption || ''), first = cap.split('\n').map(s => s.trim()).find(Boolean) || '';
    const type = platform === 'TikTok' ? 'Video' : TYPE[m.product === 'REELS' ? 'REELS' : m.product === 'STORY' ? 'STORY' : m.type] || 'Photo';
    const num = v => (v === null || v === undefined ? '' : Math.max(0, +v || 0));
    const d = { ext, platform, status: 'Posted', date, time, type, link: m.link || '', thumb: m.thumb || '', caption: cap.slice(0, 2200),
      views: num(m.views ?? m.reach), likes: num(m.likes), comments: num(m.comments), shares: num(m.shares), saves: num(m.saves), follows: num(m.follows), synced: new Date().toISOString().slice(0, 10) };
    if (!row || !row.title) d.title = (first.length > 70 ? first.slice(0, 67) + '…' : first) || `${platform} ${type.toLowerCase()}`;
    if (!row || !row.topic) d.topic = guessTopic(cap);
    if (row && row.views !== undefined && row.views !== '' && d.views === '' ) delete d.views;
    out.push({ id: row ? row.id : null, d });
  }
  return out;
}
/** Add today's follower count to a platform's log (one entry per day, at most two years). */
export function logFollowers(acc = {}, n, today, handle) {
  const a = { ...acc }; if (handle) a.handle = String(handle).replace(/^@/, '');
  if (n !== null && n !== undefined && +n >= 0) a.log = [...(a.log || []).filter(x => x.date !== today), { date: today, n: +n }].slice(-730);
  return a;
}
