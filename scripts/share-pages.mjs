// Writes dist/g/<slug>/index.html for every gallery: a tiny page whose link preview (WhatsApp, Facebook,
// iMessage) shows that gallery's cover photo and title, then opens the gallery in the app.
// Also writes dist/404.html so a gallery shared before its page was built still opens.
// Needs SHARE_KEY (GitHub secret, same value as the studio-public function secret). Without it, does nothing.
import { mkdirSync, writeFileSync } from 'node:fs';

const site = process.env.SITE_URL || '', url = process.env.VITE_SUPABASE_URL, anon = process.env.VITE_SUPABASE_ANON_KEY, key = process.env.SHARE_KEY;
const esc = s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const nice = d => { const t = new Date(d + 'T12:00:00Z'); return isNaN(t) ? '' : t.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }); };

// Missing page (e.g. a gallery made a few minutes ago): /g/<slug>/ → the app's #g/<slug>
writeFileSync('dist/404.html', `<!doctype html><meta charset="utf-8"><title>jOsei Studio</title><script>
var p=location.pathname,m=p.match(/^(.*?)\\/g\\/([^\\/]+)\\/?$/);location.replace(m?m[1]+'/#g/'+m[2]:p.replace(/\\/[^\\/]*$/,'/'));
</script>`);

if (!url || !anon || !key) { console.log('share-pages: SHARE_KEY not set, skipping gallery share pages'); process.exit(0); }
const r = await fetch(`${url}/functions/v1/studio-public`, { method: 'POST', headers: { 'content-type': 'application/json', apikey: anon, authorization: 'Bearer ' + anon }, body: JSON.stringify({ a: 'shares', key }) });
if (!r.ok) { console.log('share-pages: could not read galleries (' + r.status + '), skipping'); process.exit(0); }
const { biz, list, spare = [] } = await r.json();
// Spare pages wait for galleries not made yet: the picture address asks the server for that gallery's cover when WhatsApp looks.
for (const g of [...list, ...spare.map(slug => ({ slug, title: 'Your photos are ready', live: true }))]) {
  if (!/^[a-z0-9-]{3,80}$/i.test(g.slug)) continue;
  const img = g.live ? `${url}/functions/v1/studio-public?gc=${g.slug}` : g.cover ? `https://lh3.googleusercontent.com/d/${g.cover}=w1200-h630-c` : '';
  const desc = [g.date && nice(g.date), `Your photos from ${biz.name}. Tap to view and download.`].filter(Boolean).join(' · ');
  const dir = `dist/g/${g.slug}`;
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/index.html`, `<!doctype html><html lang="en"><head><meta charset="utf-8">
<title>${esc(g.title || 'Your photos')} · ${esc(biz.name)}</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta property="og:type" content="website"><meta property="og:site_name" content="${esc(biz.name)}">
<meta property="og:title" content="${esc(g.title || 'Your photos')}"><meta property="og:description" content="${esc(desc)}">
${img ? `<meta property="og:image" content="${img}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${img}">` : site ? `<meta property="og:image" content="${site}icons/icon-512.png">` : ''}
<meta http-equiv="refresh" content="0;url=../../#g/${g.slug}"><script>location.replace('../../#g/${g.slug}')</script>
</head><body style="font-family:sans-serif;text-align:center;padding:40px"><a href="../../#g/${g.slug}">Open the gallery</a></body></html>`);
}
console.log(`share-pages: ${list.length} gallery pages and ${spare.length} spare pages written`);
