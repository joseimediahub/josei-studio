// Link in bio (#links/<source>): the buttons, shared by the team page and the public page.
// u is a page of this app (book, portfolio…), a social account (wa, ig, tt, fb, yt, email) or a full https:// link.
export const LINK_DEFAULTS = [
  { id: 'book', t: 'Book a session', u: 'book', ic: '📅' },
  { id: 'portfolio', t: 'See our work', u: 'portfolio', ic: '📸' },
  { id: 'wa', t: 'Chat on WhatsApp', u: 'wa', ic: '💬' },
  { id: 'photobook', t: 'Photobooks', u: 'photobook', ic: '📖' },
  { id: 'frames', t: 'Frames and prints', u: 'frames', ic: '🖼️' },
  { id: 'shirts', t: 'Custom T-shirts', u: 'shirts', ic: '👕' },
  { id: 'ig', t: 'Instagram', u: 'ig', ic: '📷' },
  { id: 'tt', t: 'TikTok', u: 'tt', ic: '🎵' },
  { id: 'fb', t: 'Facebook', u: 'fb', ic: '👍' },
  { id: 'yt', t: 'YouTube', u: 'yt', ic: '▶️' },
];
export const LINK_SOURCES = [['ig', 'Instagram bio'], ['tt', 'TikTok bio'], ['wa', 'WhatsApp status'], ['fb', 'Facebook'], ['qr', 'QR code / flyers']];
const PAGES = ['book', 'portfolio', 'photobook', 'frames', 'shirts'];
const social = (v, base) => { v = String(v || '').trim(); if (!v) return ''; if (/^https?:\/\//i.test(v)) return v; return base + v.replace(/^@/, ''); };
/** Where a button goes, or '' when it can't work (e.g. no Instagram set). */
export function linkHref(x, biz, here) {
  const u = String(x.u || '');
  if (PAGES.includes(u)) return here + '#' + u;
  if (u === 'wa') { let d = String(biz.whatsapp || '').replace(/\D/g, ''); if (d.length === 10 && d[0] === '0') d = '233' + d.slice(1); return d.length >= 11 ? `https://wa.me/${d}?text=${encodeURIComponent('Hello, I found you through your link page.')}` : ''; }
  if (u === 'ig') return social(biz.instagram, 'https://instagram.com/');
  if (u === 'tt') return social(biz.tiktok, 'https://tiktok.com/@');
  if (u === 'fb') return social(biz.facebook, 'https://facebook.com/');
  if (u === 'yt') return social(biz.youtube, 'https://youtube.com/@');
  if (u === 'email') return biz.email ? 'mailto:' + biz.email : '';
  return /^https:\/\/[^\s"'<>]+$/i.test(u) ? u : '';
}
