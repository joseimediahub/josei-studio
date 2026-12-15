// Cover designs for the photobook maker: a wrap-around cover (back + front) in 26 looks. Everything is drawn with
// HTML and CSS sized in container units (cqw), so a design looks the same in the editor, a thumbnail and the print file.
// P: { title, sub (the date line), cs (main photo), cx: [second, third photo], cd: design id, cc: cover colour }.
import { esc } from './ui.js';

export const COVER_DESIGNS = {
  plain: 'Plain', window: 'Window', circle: 'Circle', bignum: 'The big letter', diagonal: 'Diagonal', signature: 'Signature',
  lines: 'Between the lines', neon: 'Neon sign', candy: 'Candy stripes', either: 'Either side', mono: 'Monogram', two: 'Two photos',
  initials: 'Two initials', headline: 'Headline', stripes: 'Stripes', column: 'Column', inname: 'Photo in the name', wave: 'Wave',
  gallery: 'Gallery', travel: 'Travel poster', full: 'Full photo', wrap: 'Wrap-around', fine: 'Fine frame', arch: 'Arch', titlelines: 'Title between lines', band: 'Trio band',
};
export const COVER_COLOURS = ['#c9d3dc', '#f3efe8', '#b9b2a8', '#24303f', '#1b1b1d', '#4a0154', '#6b1420'];
const DARK = c => { const m = /^#?([0-9a-f]{6})$/i.exec(c || ''); if (!m) return false; const n = parseInt(m[1], 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 < 140; };
const okCol = c => (/^#[0-9a-f]{6}$/i.test(c || '') ? c : COVER_COLOURS[0]);

/** The photos a cover uses: the chosen ones, then (for the preview only) the first photos in the book. */
export function coverSlots(P) {
  const out = [P.cs || null, ...((P.cx || []).slice(0, 2))];
  while (out.length < 3) out.push(null);
  const inBook = (P.pages || []).flatMap(p => p.s || []).filter(Boolean);
  let i = 0;
  return out.map((s, j) => s || (j > 0 && inBook[i] ? { ...inBook[i++], auto: true } : s));
}

/** [back, front] page HTML for a photo cover. opts.edit marks photo boxes so they can be chosen and cropped. */
export function coverPages(P, album, src, opts = {}) {
  const d = COVER_DESIGNS[P.cd] ? P.cd : 'full', col = okCol(P.cc), dark = DARK(col), ink = dark ? '#f6f1e8' : '#1d2430';
  const S = coverSlots(P), title = esc(P.title || ''), date = esc(P.sub || ''), init = esc((P.title || 'A').trim()[0] || 'A').toUpperCase();
  const ph = (j, style = '', cls = '') => {
    const s = S[j], u = s && src(s.k);
    return `<div class="pbs cvp ${cls}${s ? '' : ' em'}${s && s.auto ? ' au' : ''}${opts.sel === j ? ' on' : ''}" data-pg="c" data-j="${j}"${opts.edit && s && !s.auto ? ' draggable="true"' : ''} style="${style}">${u ? `<img src="${esc(u)}" alt="" draggable="false" style="object-position:${s.x ?? 50}% ${s.y ?? 50}%;transform-origin:${s.x ?? 50}% ${s.y ?? 50}%;transform:scale(${s.z || 1})">` : opts.edit ? '<span>+</span>' : ''}</div>`;
  };
  const bgOf = j => { const s = S[j], u = s && src(s.k); return u ? `background-image:url('${esc(u)}');background-size:cover;background-position:${s.x ?? 50}% ${s.y ?? 50}%` : `background:${dark ? '#ffffff22' : '#00000018'}`; };
  const T = (cls, extra = '') => `<div class="cvt ${cls}" style="color:${ink};${extra}">${title}${date ? `<small>${date}</small>` : ''}</div>`;
  const small = (extra = '') => `<div class="cvt cv-sm" style="color:${ink};${extra}">${title}${date ? `<small>${date}</small>` : ''}</div>`;
  const page = (inner, side, bg = col) => `<div class="pbp pbcov cvd cv-${d} ${side}" style="aspect-ratio:${album.w}/${album.h};background:${bg};--ink:${ink};--col:${col}">${inner}</div>`;
  let back = '', front = '';
  switch (d) {
    case 'plain': back = small(); front = T('cv-serif cv-mid'); break;
    case 'window': back = ph(1, 'left:38%;top:34%;width:24%;height:24%', 'cv-mat') + small('top:62%'); front = ph(0, 'left:22%;top:12%;width:56%;height:52%', 'cv-mat') + T('cv-caps', 'top:70%'); break;
    case 'circle': back = ph(1, 'left:40%;top:36%;width:20%;aspect-ratio:1;height:auto;border-radius:50%') + small('top:62%'); front = ph(0, 'left:30%;top:12%;width:40%;aspect-ratio:1;height:auto;border-radius:50%') + T('cv-serif', 'top:66%'); break;
    case 'bignum': back = `<div class="cvbig sm" style="color:${ink}">${init}</div>` + small('top:62%;font-size:2.2cqw'); front = `<div class="cvbig" style="${bgOf(0)}">${init}</div>` + T('cv-script', 'top:64%'); break;
    case 'diagonal': back = `<div class="cvfill" style="${bgOf(1)}"></div><div class="cvdiag l" style="background:${col}"></div>` + small('top:76%'); front = `<div class="cvfill" style="${bgOf(0)}"></div><div class="cvdiag" style="background:${col}"></div>` + T('cv-caps', 'top:74%'); break;
    case 'signature': back = `<div class="cvbig sm cv-scr" style="color:${ink}">${init}</div>`; front = ph(0, 'left:34%;top:0;width:66%;height:100%') + T('cv-script cv-over', 'top:66%;left:4%;right:4%'); break;
    case 'lines': back = small(); front = `<div class="cvrule" style="top:40%;background:${ink}"></div><div class="cvrule" style="top:62%;background:${ink}"></div>` + T('cv-caps cv-mid'); break;
    case 'neon': back = small('font-family:\'Great Vibes\',cursive;font-size:3cqw'); front = ph(0, 'left:41%;top:16%;width:18%;aspect-ratio:1;height:auto;border-radius:50%') + T('cv-script cv-glow', 'top:50%'); break;
    case 'candy': back = small(); front = `<div class="cvfill cv-candy"></div>` + ph(0, 'left:28%;top:14%;width:44%;height:46%', 'cv-mat') + T('cv-card', 'top:66%'); break;
    case 'either': back = ph(1, 'left:22%;top:24%;width:56%;height:52%'); front = ph(0, 'left:22%;top:24%;width:56%;height:52%') + T('cv-caps', 'top:80%'); break;
    case 'mono': back = small(); front = `<div class="cvmono" style="border-color:${ink};color:${ink}">${init}</div>` + T('cv-caps', 'top:62%'); break;
    case 'two': back = ph(1, 'left:0;top:0;width:100%;height:100%'); front = ph(0, 'left:0;top:0;width:100%;height:100%') + T('cv-band', 'top:72%'); break;
    case 'initials': back = `<div class="cvbig sm" style="color:${ink}">${init}</div>` + small('top:60%'); front = `<div class="cvbig md" style="${bgOf(0)}">${init}</div>` + T('cv-spaced', 'top:70%'); break;
    case 'headline': back = small(); front = T('cv-head', 'top:8%') + ph(0, 'left:8%;top:34%;width:84%;height:58%'); break;
    case 'stripes': back = `<div class="cvstripe" style="background:${ink}"></div>`; front = ph(0, 'left:0;top:0;width:100%;height:58%') + `<div class="cvstripe" style="background:${ink}"></div>` + T('cv-caps', 'top:72%'); break;
    case 'column': back = ph(1, 'left:40%;top:16%;width:20%;height:68%'); front = ph(0, 'left:36%;top:0;width:28%;height:100%') + `<div class="cvvert" style="color:${ink}">${title}</div>`; break;
    case 'inname': back = small(); front = `<div class="cvname" style="${bgOf(0)}">${title || 'YOUR NAME'}</div>` + (date ? `<div class="cvt cv-sm" style="color:${ink};top:72%"><small>${date}</small></div>` : ''); break;
    case 'wave': back = ph(1, 'left:0;top:0;width:100%;height:56%', 'cv-wavy') + small('top:70%'); front = ph(0, 'left:0;top:0;width:100%;height:62%', 'cv-wavy') + T('cv-script', 'top:72%'); break;
    case 'gallery': back = ph(2, 'left:38%;top:34%;width:24%;height:24%'); front = ph(0, 'left:8%;top:18%;width:27%;height:38%') + ph(1, 'left:36.5%;top:18%;width:27%;height:38%') + ph(2, 'left:65%;top:18%;width:27%;height:38%') + T('cv-caps', 'top:66%'); break;
    case 'travel': back = small(); front = ph(0, 'left:6%;top:6%;width:88%;height:88%') + T('cv-poster', 'top:10%'); break;
    case 'full': back = small(); front = ph(0, 'left:0;top:0;width:100%;height:100%') + T('cv-serif cv-white', 'top:70%'); break;
    case 'wrap': back = `<div class="cvfill" style="${bgOf(0)};background-size:200% 100%;background-position:0 ${S[0] ? S[0].y ?? 50 : 50}%"></div>`; front = ph(0, 'left:-100%;top:0;width:200%;height:100%') + T('cv-serif cv-white', 'top:70%'); break;
    case 'fine': back = small(); front = ph(0, 'left:20%;top:14%;width:60%;height:52%', 'cv-fine') + T('cv-serif', 'top:74%'); break;
    case 'arch': back = small(); front = ph(0, 'left:28%;top:10%;width:44%;height:56%', 'cv-arch') + T('cv-serif', 'top:72%'); break;
    case 'titlelines': back = small(); front = ph(0, 'left:36%;top:16%;width:28%;height:30%', 'cv-mat') + `<div class="cvrule" style="top:56%;background:${ink}"></div><div class="cvrule" style="top:72%;background:${ink}"></div>` + T('cv-caps', 'top:59%'); break;
    case 'band': { // a colour band with an accent line, three rounded photos sitting on it, the names in tall letters below
      const ac = '#c8742c', dk = '#1d2430', R = 'border-radius:1.6cqw;overflow:hidden';
      const top = `<div class="cvfill" style="height:56%;background:${col}"></div><div class="cvfill" style="top:56%;height:1.3cqw;background:${ac}"></div>`;
      back = top + `<div class="cvt cv-sm" style="color:${dk};top:70%">${title}${date ? `<small>${date}</small>` : ''}</div>`;
      front = top + ph(0, `left:9%;top:14%;width:26.5%;height:50%;${R}`) + ph(1, `left:36.75%;top:14%;width:26.5%;height:50%;${R}`) + ph(2, `left:64.5%;top:14%;width:26.5%;height:50%;${R}`)
        + `<div class="cvt cv-deco" style="color:${dk};top:69%">${title}${date ? `<small>${date}</small>` : ''}</div><div class="cvrule" style="top:89%;left:30%;right:30%;background:${ac};opacity:1"></div>`;
      return [page(back, 'back', '#f1f0ed'), page(front, 'front', '#f1f0ed')];
    }
    default: back = small(); front = ph(0, 'left:0;top:0;width:100%;height:100%') + T('cv-band', 'top:72%');
  }
  return [page(back, 'back'), page(front, 'front')];
}
