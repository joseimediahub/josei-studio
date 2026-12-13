// The jOsei rate cards (Weddings 2026/27, Life's First Blessings, events & corporate, funerals & live streaming,
// family photography, frames), as one catalogue. Each item has a stable key, so the prices George edits under
// Settings → Rates (rate rows with that key) win over the printed ones here.
// cardText() writes a rate card ready for WhatsApp; bestRates() picks the best packages for a job.

export const CARDS = {
  wed: { title: 'Josei Weddings · Rate Card 2026/27', short: 'Weddings', emoji: '💍', dep: 0.8, extraHour: 250,
    intro: 'Christian wedding photography & videography for your engagement, white wedding and thanksgiving.',
    terms: ['80% advance (or full payment) secures your date', '20% balance before final delivery (you see a preview first)', 'Extra hour: GH₵ 250 per crew member', 'Transport & feeding outside Bolgatanga covered by the client', 'No refund after booking; the date can move once with 30 days’ notice'] },
  nikah: { title: 'Josei Weddings · Islamic Wedding Rates', short: 'Islamic weddings (Nikah & Walima)', emoji: '🕌', dep: 0.8,
    intro: 'Photography, videography and reels for your Nikah, Walima and every moment in between, captured with respect for your faith and your family. Up to 8 hours a day.',
    terms: ['80% non-refundable booking fee secures your date', '20% balance on the event day or before delivery; no media released until full payment', 'Tell us about female-only sessions, purdah areas or restricted zones; salah times are built into the schedule', 'Move your date with at least 14 days’ notice, subject to availability', 'Transport & feeding covered by the client outside Bolgatanga'] },
  court: { title: 'Josei Blessings · marriage blessing & court wedding', short: 'Marriage blessing & court wedding', emoji: '💒', dep: 0.8,
    intro: 'Short ceremony packages for a marriage ceremony, Catholic blessing or court wedding: Mercy (photos), Favour (video: trailer & reels) or Jubilee (photos + video), for up to 3 hours or 3 to 5 hours.',
    terms: ['Full payment or an 80% advance secures your date; the balance on delivery', 'Photos and video ready in 2–3 weeks; rush delivery in 48 hours available', 'Every package comes with a download link and a flash drive', 'No full-length film in these packages (it comes with our full-day wedding packages)', 'Transport and feeding extra for out-of-town events'] },
  rent: { title: 'JOsei Media Rentals', short: 'Equipment rental', emoji: '🎥', dep: 0.7,
    intro: 'Camera, lens, audio, live-streaming and support gear for rent by the day: the same kit our crew uses. Same-day setup; on-site operator available.',
    terms: ['70% deposit confirms the booking; 30% balance before pickup', 'Valid Ghana Card, signed rental agreement, and booking at least 48 hours ahead', 'Rental day = up to 12 hours; overtime 50% of the daily rate', 'Multi-day bookings get 10–15% off', 'Renter is liable for loss or damage at replacement cost', 'Delivery within Bolgatanga GH₵ 50; outside Bolgatanga fuel + transport billed'] },
  bless: { title: 'Life’s First Blessings', short: 'Baptism, naming & outdooring', emoji: '👶', dep: 0.7, extraHour: 400,
    intro: 'Baptism · Christening · Naming Ceremony · Suuna · Aqiqah · Outdooring',
    terms: ['70% deposit confirms your booking', '30% balance before final delivery', 'Extra hour: GH₵ 400 · Extra reception coverage: GH₵ 400', 'Photos within 4 working days', 'Travel outside Bolgatanga may attract extra charges'] },
  event: { title: 'Events, NGOs, corporate & church', short: 'Events & corporate', emoji: '🏢', dep: 0.7,
    intro: 'Photography, videography, reels, drone and live streaming for conferences, workshops, launches, church and NGO events.',
    terms: ['70% deposit confirms your booking', 'Photos in 5–10 working days · video in 1–2 weeks', 'Express 48-hour delivery and extra hours available', 'Travel outside Bolgatanga billed separately'] },
  funeral: { title: 'Funeral coverage & live streaming', short: 'Funerals', emoji: '🕊️', dep: 0.7,
    intro: 'Photography, videography, drone and live streaming for wake-keeping, burial and thanksgiving.',
    terms: ['70% deposit confirms your booking', '30% balance before the event for live streaming, before final delivery for photo & video', 'Booked less than 7 days before: full payment at booking (rush +15% where applicable)', 'Client covers transport, accommodation & feeding outside Bolgatanga', 'Client provides stable power at the venue for live streaming', 'Final images & film in 2–6 working weeks; express available'] },
  short: { title: 'Short event hourly rates', short: 'Short events (hourly)', emoji: '⏱️', dep: 0.7,
    intro: 'For short events: minimum booking 2 hours. Photography: about 40–60 edited photos per hour in an online gallery. Videography: a 2–3 minute highlight video. Ready in 4 working days.',
    terms: ['70% deposit confirms the booking; balance on the event day', 'Overtime in 30-minute blocks at the same hourly rate', 'Events longer than 4 hours move to the standard event packages', 'Travel outside Bolgatanga billed separately'] },
  party: { title: 'Party & events rates', short: 'Parties & celebrations', emoji: '🎉', dep: 0.7,
    intro: 'Birthdays, baby showers, parties, engagements, receptions and anniversaries. Photos in 5–7 working days, video in 1–2 weeks.',
    terms: ['70% deposit secures your booking', 'Extra hours: GH₵ 500/hr photo · GH₵ 700/hr video', 'Travel & accommodation charged for events outside Bolgatanga'] },
  drone: { title: 'Drone service rates 2026', short: 'Drone', emoji: '🚁', dep: 0.5,
    intro: 'Professional aerial content for events, land inspections, real estate, documentaries and commercial productions.',
    terms: ['50% deposit confirms the booking', 'Final delivery within 3–7 working days', 'Rates exclude transport & accommodation where applicable', 'Custom packages for weddings, corporate events, real estate & construction'] },
  print: { title: 'Printing & large format', short: 'Printing', emoji: '🖨️', dep: 0.7,
    intro: 'Banners, stickers, pull-up banners and display prints. Banner and sticker prices are per square foot.',
    terms: ['Design, hanging & delivery are separate', 'Express printing (same day / 24 hrs): +30% of print cost', 'Rates are negotiable for bulk orders', 'Custom sizes available on request'] },
  design: { title: 'Graphic design · Rate card 2026', short: 'Graphic design', emoji: '🎨', dep: 0.7,
    intro: 'Flyers, event designs and complete bundles. Pick a single flyer or a complete bundle and send us your details.',
    terms: ['70% deposit to start work', '30% balance before final delivery', 'Up to 2 rounds of minor revisions', 'Express delivery (within 24 hours): +30%'] },
  train: { title: 'Training & courses', short: 'Training (courses)', emoji: '🎓',
    intro: 'Hands-on, industry-focused training at the GNA Building, Tanzui, Bolgatanga. Each course runs 2 months: 1 month intensive training + 1 month practical attachment, with equipment use and mentorship.',
    terms: ['Daytime, evening and weekend classes', 'Learn from working industry professionals and build a portfolio-ready body of work', 'Train with professional tools and gear', 'Career guidance: internships, gigs and job opportunities'] },
  family: { title: 'Family photography packages', short: 'Family', emoji: '👨‍👩‍👧', dep: 0.7, intro: 'Beautiful photos of the people who matter most: family portraits at the studio, at home or outdoors.',
    terms: ['70% deposit secures your date', '30% balance due before final delivery', 'Delivery within 5 to 10 working days', 'Colour correction and retouching included in every package', 'Prints and photobooks on request, at an extra cost'] },
  studio: { title: 'Portraits, birthdays & maternity', short: 'Portraits, birthdays & maternity', emoji: '📸', dep: 0.5,
    intro: 'Portrait, birthday and maternity photo sessions at the studio, at home or outdoors.',
    terms: ['50% booking deposit confirms your session', 'Packages are based on the number of professionally retouched images, not outfit changes', 'Standard delivery: 3–5 working days after you choose your images, through a secure online gallery', 'Extra person, makeup, gown styling, prints and frames: priced on request', 'Outside Bolgatanga: transport charge applies'] },
  frames: { title: 'Frame price list', short: 'Frames', emoji: '🖼️', dep: 1,
    intro: 'Premium photo frames: high quality, neat finishing, durable.',
    terms: ['Prices include standard framing', 'Custom sizes on request', 'Certificates, canvas, artwork, mirrors, jerseys and repairs: ask for a quote'] },
  books: { title: 'Photobooks & prints', short: 'Photobooks', emoji: '📖', dep: 1,
    intro: 'Printed photobooks, photo prints and canvas from your photos. Send us your photos and we design the book for you.',
    terms: ['Full payment confirms the order', 'Design of the book is included', 'Ready in about 2 weeks', 'Other sizes and covers: ask for a quote'] },
};

/* ---------- the catalogue ---------- */
const LV = ['Essential', 'Classic', 'Royal'], COV = [['P', 'Photo only (Grace)', { photo: 1 }], ['V', 'Video only (Glory)', { video: 1 }], ['PV', 'Photo + Video (Covenant)', { photo: 1, video: 1 }], ['R', 'Reels only (Moments)', { reels: 1 }]];
const hrs = h => (h === 1.5 ? '1½ hrs' : `${h} hr${h === 1 ? '' : 's'}`);
// [key, name, events, hours per level, prices per coverage per level, what you receive per level { p, v, r }]
export const WED = [
  ['eng', 'Engagement', ['eng'], [1, 2, 3], { P: [1000, 1500, 2200], V: [1200, 1900, 2800], PV: [2000, 3100, 4600], R: [650, 1100, 1500] }, [
    { p: '80+ edited photos · 5 retouched portraits · ready in 4 weeks', v: '1 min trailer · 15–20 min film · ready in 8 weeks', r: '2 reels (60–90 s) · ready in 7 days' },
    { p: '150+ edited photos · 10 retouched · all proofs · online gallery · 10 in 72 hrs · 10 prints (4R) · ready in 3 weeks', v: '1 min trailer · 30–40 min film · 5 min highlight · ready in 6 weeks', r: '4 reels (60–90 s) · ready in 5 days' },
    { p: '220+ edited photos · 20 retouched · all proofs · online gallery · 20 in 48 hrs · framed 16×20 · 20 prints · ready in 2 weeks', v: '2 min cinematic trailer · 45–60 min film · 8 min highlight · interviews · drone · ready in 4 weeks', r: '6 reels (60–90 s) · first reel in 48 hrs' }]],
  ['white', 'White Wedding', ['white'], [5, 7, 8], { P: [2000, 3000, 4900], V: [2400, 3600, 5200], PV: [3900, 5900, 9200], R: [950, 1450, 2100] }, [
    { p: '200+ edited photos · 10 retouched portraits · ready in 4 weeks', v: '1 min trailer · 45–60 min wedding film · ready in 8 weeks', r: '3 reels (60–90 s) · ready in 7 days' },
    { p: '350+ edited photos · 20 retouched · all proofs · online gallery · 15 in 72 hrs · framed 16×20 · 20 prints · ready in 3 weeks', v: '1–2 min trailer · 60–90 min wedding film · 8 min highlight · ready in 6 weeks', r: '5 reels (60–90 s) · ready in 5 days' },
    { p: '500+ edited photos · 40 retouched · all proofs · online gallery · 30 in 48 hrs · A4 photobook · 2 framed 16×20 · 40 prints · drone photos · ready in 2 weeks', v: '2 min cinematic trailer · 90–120 min cinematic film · 12 min highlight · interviews · drone · ready in 4 weeks', r: '8 reels (60–90 s) · 30 s teaser in 24 hrs' }]],
  ['thanks', 'Thanksgiving', ['thanks'], [1, 1.5, 2], { P: [650, 950, 1400], V: [800, 1100, 1650], PV: [1300, 1900, 2750], R: [550, 750, 950] }, [
    { p: '50+ edited photos · ready in 3 weeks', v: '1 min trailer · 20 min service film · ready in 6 weeks', r: '2 reels (60–90 s) · ready in 7 days' },
    { p: '80+ edited photos · 5 retouched · online gallery · ready in 2 weeks', v: '1 min trailer · 30–40 min service film · 3 min highlight · ready in 4 weeks', r: '3 reels (60–90 s) · ready in 5 days' },
    { p: '120+ edited photos · 10 retouched · all proofs · online gallery · 10 in 48 hrs · framed 16×20 · 10 prints · ready in 1 week', v: '1 min trailer · full service film (up to 60 min) · 5 min highlight · ready in 3 weeks', r: '4 reels (60–90 s) · first reel in 48 hrs' }]],
  ['two', 'Two Hearts · same day (Engagement + White Wedding)', ['eng', 'white'], null, { P: [2700, 4050, 6400], V: [3250, 4950, 7200], PV: [5300, 8100, 12400], R: [1450, 2300, 3250] }, [
    { p: '280+ edited photos · 15 retouched', v: '2 trailers · 2 full films', r: '5 reels across your events' },
    { p: '500+ edited photos · 30 retouched · framed 16×20 · 30 prints', v: '2 trailers · 2 full films · 2 highlight films', r: '9 reels across your events' },
    { p: '720+ edited photos · 60 retouched · 3 framed 16×20 · 60 prints · A4 photobook', v: '2 trailers · 2 full films · 2 highlight films', r: '14 reels across your events' }]],
  ['two2', 'Two Hearts · different days (Engagement + White Wedding)', ['eng', 'white'], null, { P: [2850, 4300, 6750], V: [3400, 5200, 7600], PV: [5600, 8550, 13100], R: [1500, 2400, 3400] }, null],
  ['blessed', 'Blessed Union (White Wedding + Thanksgiving)', ['white', 'thanks'], null, { P: [2450, 3650, 5850], V: [3000, 4350, 6350], PV: [4850, 7250, 11100], R: [1400, 2050, 2850] }, [
    { p: '250+ edited photos · 10 retouched', v: '2 trailers · 2 full films', r: '5 reels across your events' },
    { p: '430+ edited photos · 25 retouched · framed 16×20 · 20 prints', v: '2 trailers · 2 full films · 2 highlight films', r: '8 reels across your events' },
    { p: '620+ edited photos · 50 retouched · 3 framed 16×20 · 50 prints · A4 photobook', v: '2 trailers · 2 full films · 2 highlight films', r: '12 reels across your events' }]],
  ['journey', 'Complete Journey (Engagement + White Wedding + Thanksgiving)', ['eng', 'white', 'thanks'], null, { P: [3200, 4800, 7500], V: [3850, 5800, 8500], PV: [6350, 9600, 14550], R: [1900, 2900, 4000] }, [
    { p: '330+ edited photos · 15 retouched', v: '3 trailers · 3 full films', r: '7 reels across your events' },
    { p: '580+ edited photos · 35 retouched · framed 16×20 · 30 prints', v: '3 trailers · 3 full films · 3 highlight films', r: '12 reels across your events' },
    { p: '840+ edited photos · 70 retouched · 4 framed 16×20 · 70 prints · A4 photobook', v: '3 trailers · 3 full films · 3 highlight films', r: '18 reels across your events' }]],
];
const WED_HOURS = { eng: [1, 2, 3], white: [5, 7, 8], thanks: [1, 1.5, 2] };

// photos of the rental gear (public/rent/<key>.jpg)
const RENT_IMG = new Set(['sony4k', 'sonyhd', 'eosrp', 't7i', '6d', '50mm', '2470', '70200', '28300', 'mic', 'intercom', 'walkie', 'walkie6', 'atem', 'monitor', 'hdmi50', 'hdmi10', 'vmount', 'tripodHD', 'operator', 'setup']);
/** The kinds of studio session on the portraits, birthdays & maternity card. */
export const SESSIONS = [['kids', 'Kids birthday photos'], ['adult', 'Birthday photos'], ['portrait', 'Portrait / professional photos'], ['maternity', 'Maternity photos']];
export const COURSES = [['photo', 'Photography'], ['video', 'Videography'], ['drone', 'Drone piloting'], ['design', 'Graphic design'], ['motion', 'Motion graphics'], ['framing', 'Photo framing'], ['social', 'Social media management & content creation']];
function build() {
  const out = [], add = (card, key, cat, name, price, o = {}) => out.push({ card, key, cat, name, price, unit: o.unit || 'per event', hours: o.hours || '', incl: o.incl || '', parts: o.parts || {}, group: o.group || cat, was: o.was || 0, sqft: o.sqft || 0, img: o.img || '' });
  for (const [ek, en, evs, hs, P, inc] of WED) {
    const incl0 = inc || WED.find(w => w[0] === 'two')[5];
    LV.forEach((lv, i) => COV.forEach(([ck, cn, parts]) => {
      const t = incl0[i], incl = ck === 'P' ? t.p : ck === 'V' ? t.v : ck === 'R' ? t.r : `${t.p}\n${t.v}`;
      const h = hs ? hs[i] : evs.map(e => WED_HOURS[e][i]);
      add('wed', `wed.${ek}.${i}.${ck}`, `Weddings · ${en}`, `${en} · ${lv} · ${cn}`, P[ck][i], { hours: h, incl: (hs ? `${hrs(hs[i])} coverage · ` : '') + incl, parts, group: en });
    }));
  }
  [['xhour', 'Extra hour of coverage (per crew member)', 250, 'per hour'], ['drone', 'Drone aerial coverage (venue, weather & permissions apply)', 1500, 'per event'], ['photog2', 'Second photographer', 800, 'per event'], ['video2', 'Second videographer / extra camera', 1000, 'per event'],
    ['live', 'Live streaming, 1 camera (Facebook / YouTube)', 2500, 'per event'], ['sameday', 'Same-day highlight edit, shown at reception', 1200, 'each'], ['reel', 'Extra reel (60–90 s)', 300, 'each'], ['prewed', 'Pre-wedding shoot (2–3 hrs)', 1500, 'each'],
    ['pbA4', 'A4 photobook, 20 pages', 1500, 'each'], ['pbA3', 'A3 hardcover photobook, 30 pages', 2400, 'each'], ['frame1620', 'Framed portrait 16×20', 400, 'each'], ['canvas2030', 'Canvas print 20×30', 600, 'each'], ['print', 'Printed pictures (min. 20)', 15, 'each'], ['rush', 'Rush delivery, 48 hrs (selected photos + 1 reel)', 600, 'each']]
    .forEach(([k, n, p, u]) => add('wed', `wed.add.${k}`, 'Weddings · add-ons', n, p, { unit: u, group: 'Add-ons & upgrades' }));

  const B = 'Baptism & naming', BT = [['The Blessing', 1], ['The Joyful Day', 2], ['The Legacy', 3]];
  const BI = [
    { p: '60+ edited photos · 10 retouched baby & family portraits · ready in 4 working days', v: '1 min trailer · 3 min highlight film · ready in 1 week', r: '2 reels (30–90 s) · ready in 3 days' },
    { p: '120+ edited photos · 20 retouched portraits · online gallery · 10 photos in 48 hrs · ready in 4 working days', v: '1 min trailer · 3–5 min highlight film · full ceremony video (20–30 min) · ready in 2 weeks', r: '4 reels (30–90 s) · ready in 3 days' },
    { p: '200+ edited photos · 40 retouched portraits · baby portrait session · online gallery · 20 photos in 24 hrs · 2 premium framed portraits (A3)', v: '2 min cinematic trailer · 5–8 min cinematic highlight film · full ceremony film (45–60 min) · family messages', r: '6 reels (30–90 s) · first reel in 24 hrs' }];
  const BP = { p: [650, 1250, 1850], v: [1000, 1800, 2800], pv: [1500, 2750, 4200], r: [600, 1000, 1500], all: [1850, 3350, 5100] };
  const BN = { p: ['The Blessing', 'The Joyful Day', 'The Legacy'], v: ['The Moment', 'The Story', 'The Legacy Film'], r: ['The Quick Reel', 'The Celebration', 'The Full Experience'], all: ['The Complete Blessing', 'The Complete Story', 'The Signature Legacy'] };
  [['p', 'photography', 'Photography', { photo: 1 }], ['v', 'videography', 'Videography', { video: 1 }], ['pv', 'photo + video', 'Photo + Video', { photo: 1, video: 1 }], ['r', 'reels', 'Social media reels', { reels: 1 }], ['all', 'photo + video + reels', 'Complete packages', { photo: 1, video: 1, reels: 1 }]]
    .forEach(([k, what, g, parts]) => BT.forEach(([tn, h], i) => {
      const t = BI[i], incl = k === 'p' ? t.p : k === 'v' ? t.v : k === 'r' ? t.r : k === 'pv' ? `${t.p}\n${t.v}` : `${t.p}\n${t.v}\n${t.r}${i === 1 ? '\nBonus: 1 framed A4 portrait' : i === 2 ? '\nBonus: 1 extra framed A2 portrait' : ''}`;
      add('bless', `bless.${k}${i}`, B, `${k === 'pv' ? tn : BN[k][i]} (${what})`, BP[k][i], { hours: h, incl: `Up to ${hrs(h)} · ${incl}`, parts, group: g });
    }));
  add('bless', 'bless.xhour', `${B} · add-ons`, 'Additional hour of coverage', 400, { unit: 'per hour', group: 'Add-ons' });
  add('bless', 'bless.reception', `${B} · add-ons`, 'Additional reception coverage', 400, { group: 'Add-ons' });
  add('bless', 'bless.reel', `${B} · add-ons`, 'Extra reel (30–90 s)', 300, { unit: 'each', group: 'Add-ons' });

  const E = 'Events & corporate';
  [['photo.0', 'Event photography · Basic', 2500, 3, 'Edited photos', { photo: 1 }, 'Photography'], ['photo.1', 'Event photography · Standard', 3500, 7, 'Full gallery', { photo: 1 }, 'Photography'], ['photo.2', 'Event photography · Premium full day', 4500, 9, 'Conferences & donor events (6–9+ hrs)', { photo: 1 }, 'Photography'],
    ['video.0', 'Event videography · Basic', 3000, 3, 'Edited video', { video: 1 }, 'Videography'], ['video.1', 'Event videography · Standard', 4500, 7, 'Highlight + full video', { video: 1 }, 'Videography'],
    ['reels.0', 'Event reels · Basic', 1500, 3, '3–5 short reels', { reels: 1 }, 'Reels'], ['reels.1', 'Event reels · Standard', 2500, 7, 'Reels + promo trailer', { reels: 1 }, 'Reels'],
    ['live.0', 'Live streaming · Short', 1500, 1, 'Up to 1 hour', { live: 1 }, 'Live streaming'], ['live.1', 'Live streaming · Mid', 2500, 2, '1–2 hours', { live: 1 }, 'Live streaming'], ['live.2', 'Live streaming · Long', 4000, 5, '2–5 hours', { live: 1 }, 'Live streaming'], ['live.3', 'Live streaming · Full', 7000, 9, '6–9 hours', { live: 1 }, 'Live streaming'],
    ['drone.0', 'Drone · hourly', 700, 1, 'Per hour', { drone: 1 }, 'Drone'], ['drone.1', 'Drone · half day', 1300, 4, 'Up to 4 hours', { drone: 1 }, 'Drone'], ['drone.2', 'Drone · full day', 2500, 8, 'Up to 8 hours', { drone: 1 }, 'Drone'],
  ].forEach(([k, n, p, h, incl, parts, g]) => add('event', `event.${k}`, E, n, p, { hours: h, incl: `Up to ${hrs(h)} · ${incl}`, parts, group: g, unit: k === 'drone.0' ? 'per hour' : 'per event' }));
  [['b0', 'Essential bundle (photo standard + video basic + reels basic)', 7200, 8000, 7, { photo: 1, video: 1, reels: 1 }],
    ['b1', 'Professional bundle (photo + video + live streaming + reels, all standard)', 12500, 14500, 7, { photo: 1, video: 1, live: 1, reels: 1 }],
    ['b2', 'Premium Conference bundle (photo full day + video + live streaming premium + reels + drone)', 17500, 20300, 9, { photo: 1, video: 1, live: 1, reels: 1, drone: 1 }],
  ].forEach(([k, n, p, was, h, parts]) => add('event', `event.${k}`, E, n, p, { hours: h, was, incl: `Book together & save GH₵ ${(was - p).toLocaleString('en-GB')} (was GH₵ ${was.toLocaleString('en-GB')})`, parts, group: 'Complete event bundles' }));

  const F = 'Funerals', FP = [['d1', 'Serene Remembrance (1 day: burial service)', [1800, 2500, 4300], 1200, 6000, 'Memorial service · candid moments · family & friends'],
    ['d2', 'Whispers of Time (2 days: wake keeping + burial)', [3500, 4800, 8300], 2200, 10500, 'Wake keeping · memorial service · candid moments · family & friends'],
    ['d3', 'Eternal Embrace (3 days: wake keeping + burial + thanksgiving)', [6000, 7500, 13500], 3500, 10500, 'Wake keeping · memorial service · thanksgiving · reception · family & friends']];
  FP.forEach(([k, n, [p, v, pv], dr, lv, incl]) => {
    const short = n.split(' (')[0];
    add('funeral', `funeral.${k}.P`, F, `${short} · Photography`, p, { incl, parts: { photo: 1 }, group: n });
    add('funeral', `funeral.${k}.V`, F, `${short} · Videography`, v, { incl, parts: { video: 1 }, group: n });
    add('funeral', `funeral.${k}.PV`, F, `${short} · Photo + Video`, pv, { incl, parts: { photo: 1, video: 1 }, group: n });
    add('funeral', `funeral.${k}.drone`, F, `${short} · Drone add-on`, dr, { incl: 'Aerial footage of the procession & venue', parts: { drone: 1 }, group: n });
    add('funeral', `funeral.${k}.live`, F, `${short} · Live stream add-on`, lv, { incl: k === 'd1' ? 'Legacy stream · burial service (3–5 hrs, 3–4 cameras)' : 'Tribute stream (wake keeping) + Legacy stream (burial)', parts: { live: 1 }, group: n });
  });
  add('funeral', 'funeral.tribute', F, 'Tribute live stream (wake keeping)', 4500, { hours: 2, incl: 'Up to 2 hrs · 2 cameras · Facebook or YouTube · name captions · tribute slideshow · recording on drive', parts: { live: 1 }, group: 'Live streaming on its own' });
  add('funeral', 'funeral.legacy', F, 'Legacy live stream (funeral & burial)', 6000, { hours: 5, incl: '3–5 hrs · 3–4 cameras + drone where necessary · Facebook and YouTube · tribute slides & captions · donation QR on screen · edited video on drive · memorial reel', parts: { live: 1 }, group: 'Live streaming on its own' });
  [['xhour', 'Live stream extra hour', 800, 'per hour'], ['droneHalf', 'Drone · half day', 1200, 'each'], ['droneFull', 'Drone · full day', 2000, 'each'], ['photo', 'Photography coverage (with live stream)', 2000, 'from'], ['sameday', 'Same-day highlight reel', 1500, 'each'], ['pbA4', 'A4 photobook · 120 photos', 1800, 'each'], ['pbA3', 'A3 photobook · 200 photos', 2600, 'each']]
    .forEach(([k, n, p, u]) => add('funeral', `funeral.add.${k}`, `${F} · add-ons`, n, p, { unit: u, group: 'Add-ons' }));

  // Islamic weddings: 1, 2 or 3 days
  const NI = [
    { ev: 'Nikah or Walima', p: '200+ edited photos · 20 retouched portraits · couple, family & elders · online gallery · ready in 3 weeks', v: '1 min trailer · 5 min highlight · 45–60 min cinematic film · ready in 6 weeks', r: '3 reels (60–90 s) · first in 48 hrs', roy: 'A4 photobook (20 pages) · 2 ring frames 16×20 · drone (1 day) · extended couple & family shoot · priority editing' },
    { ev: 'Nikah + Walima (or Amarya)', p: '400+ edited photos · 40 retouched · all unedited JPGs · online gallery · 15 in 72 hrs · ready in 3 weeks', v: '2 min trailer · 8 min highlight · 90 min cinematic film · ready in 6 weeks', r: '6 reels (60–90 s) · first in 48 hrs', roy: 'A4 photobook (20 pages) · 2 ring frames 16×20 · drone (1 day) · extended couple & family shoot · priority editing' },
    { ev: 'Henna night or pre-wedding + Nikah + Walima', p: '600+ edited photos · 60 retouched · all unedited JPGs · online gallery · 25 in 72 hrs · ready in 4 weeks', v: '3 min trailer · 12 min highlight · 120 min cinematic film · ready in 8 weeks', r: '9 reels (60–90 s) · first in 48 hrs', roy: 'A3 hardcover photobook (30 pages) · 4 ring frames 16×20 · drone (2 days) · extended couple & family shoot · priority editing' }];
  const NP = { P: [2200, 2800, 3500], V: [2800, 3600, 4800], PV: [4500, 5750, 7450], R: [1800, 2400, 3000], royale: [6500, 7800, 11500] };
  const NN = { P: 'Noor · photo', V: 'Baraka · video', PV: 'Sakinah · photo + video', R: 'Lahazat · reels', royale: 'Zawaj Royale · premium' };
  [1, 2, 3].forEach(d => Object.keys(NP).forEach(k => {
    const t = NI[d - 1], incl = k === 'P' ? t.p : k === 'V' ? t.v : k === 'R' ? t.r : k === 'PV' ? `${t.p}\n${t.v}` : `Everything in Sakinah · ${t.roy}`;
    add('nikah', `nikah.${d}.${k}`, 'Islamic weddings', `${NN[k]} · ${d} day${d > 1 ? 's' : ''}`, NP[k][d - 1], { incl: `${t.ev} · ${incl}`, parts: k === 'royale' ? { photo: 1, video: 1, drone: 1 } : k === 'PV' ? { photo: 1, video: 1 } : k === 'P' ? { photo: 1 } : k === 'V' ? { video: 1 } : { reels: 1 }, group: `${d} day${d > 1 ? 's' : ''}: ${t.ev}` });
  }));
  [['frame', 'Ring frame 16×20', 400, 'each'], ['pbA4', 'Extra A4 photobook (20 pages)', 1450, 'each'], ['pbA3', 'A3 hardcover photobook (30 pages)', 2400, 'each'], ['print', 'Printed pictures (min. 20)', 15, 'each'], ['drone', 'Drone aerial shots', 1200, 'per day'], ['reel', 'Extra reel (60–90 s)', 300, 'each'], ['photog2', 'Second photographer', 800, 'per day'], ['canvas', 'Canvas print 20×30', 600, 'each'], ['rush', 'Rush delivery, 48 hrs', 400, 'each']]
    .forEach(([k, n, p, u]) => add('nikah', `nikah.add.${k}`, 'Islamic weddings · add-ons', n, p, { unit: u, group: 'Add-ons & upgrades' }));
  // equipment rental, per day
  [['sony4k', 'Sony 4K camcorder', 350, 'Cameras'], ['sonyhd', 'Sony HD camcorder', 250, 'Cameras'], ['eosrp', 'Canon EOS RP (body)', 300, 'Cameras'], ['t7i', 'Canon T7i (body)', 180, 'Cameras'], ['6d', 'Canon 6D (body)', 180, 'Cameras'],
    ['50mm', 'Canon 50mm f/1.8 prime', 100, 'Lenses'], ['2470', 'Canon 24–70mm f/2.8', 250, 'Lenses'], ['70200', 'Canon 70–200mm f/2.8', 200, 'Lenses'], ['28300', 'Canon 28–300mm zoom', 150, 'Lenses'],
    ['mic', 'Holiland L2 wireless mic (single)', 150, 'Audio & comms'], ['intercom', 'Synco wireless intercom (5 headsets)', 350, 'Audio & comms'], ['walkie', 'Walkie-talkie (per unit)', 60, 'Audio & comms'], ['walkie6', 'Walkie-talkie set (6 units)', 150, 'Audio & comms'],
    ['atem', 'ATEM Mini Pro switcher', 300, 'Streaming & switching'], ['monitor', 'External monitor (2 batteries)', 150, 'Streaming & switching'], ['hdmi50', 'HDMI cable 50 m', 120, 'Streaming & switching'], ['hdmi10', 'HDMI cable 10 m', 50, 'Streaming & switching'],
    ['vmount', 'V-mount battery', 100, 'Power & support'], ['tripod', 'Standard tripod', 50, 'Power & support'], ['tripodHD', 'Heavy-duty tripod', 120, 'Power & support'],
    ['operator', 'On-site technical operator (full day)', 1000, 'Technical support'], ['setup', 'Setup & configuration only', 400, 'Technical support', 'per session'], ['remote', 'Remote technical advice (up to 1 hr)', 250, 'Technical support', 'per session'], ['callout', 'Emergency / after-hours callout', 500, 'Technical support', 'per callout'], ['delivery', 'Delivery within Bolgatanga', 50, 'Technical support', 'flat']]
    .forEach(([k, n, p, g, u]) => add('rent', `rent.${k}`, 'Equipment rental', n, p, { unit: u || 'per day', group: g, img: RENT_IMG.has(k) ? `./rent/${k}.jpg` : '' }));
  [['starter', 'Starter Pack', 450, 'Sony HD camcorder · standard tripod · HDMI 10 m · wireless mic · remote phone support'],
    ['live', 'Live Stream Bundle (operator included)', 900, 'Sony 4K camcorder · ATEM Mini Pro · monitor · V-mount · HDMI 50 m · wireless mic · on-site operator'],
    ['pro', 'Event Pro Pack (operator included)', 1200, 'Sony 4K + Canon T7i · ATEM Mini Pro · monitor · HDMI 50 m + 10 m · wireless mic · 2 heavy tripods · intercom · on-site operator'],
    ['livepro', 'Live Streaming Pro Bundle (operator included)', 1550, 'Sony 4K + Canon EOS RP · ATEM Mini Pro · monitor · 2 V-mounts · HDMI 50 m + 10 m · intercom · on-site operator']]
    .forEach(([k, n, p, incl]) => add('rent', `rent.pack.${k}`, 'Equipment rental', n, p, { unit: 'per day', incl, group: 'Rental packages', img: `./rent/${{ starter: 'starter', live: 'operator', pro: 'operator', livepro: 'setup' }[k]}.jpg` }));
  // training
  COURSES.forEach(([k, n]) => add('train', `train.${k}`, 'Training', `${n} course (2 months)`, 2000, { unit: 'per course', group: 'Courses', incl: '1 month intensive training + 1 month practical attachment' }));
  [['b1', '1 course · 2 months', 2000, 0], ['b2', '2 courses · 4 months', 3800, 4000], ['b3', '3 courses · 6 months', 5400, 6000]]
    .forEach(([k, n, p, was]) => add('train', `train.${k}`, 'Training', n, p, { was, group: 'Package options', unit: 'each', incl: was ? `Save GH₵ ${was - p}` : '' }));
  // short events, by the hour (minimum 2 hours)
  [['personal', 'Personal / church / community', [500, 650, 1000]], ['corporate', 'Corporate / NGO / institutional', [750, 900, 1500]]].forEach(([k, n, [p, v, pv]]) => {
    add('short', `short.${k}.P`, 'Short events (hourly)', `Hourly photography (1 photographer) · ${n}`, p, { unit: 'per hour', parts: { photo: 1 }, group: n, incl: 'About 40–60 edited photos per hour · online gallery' });
    add('short', `short.${k}.V`, 'Short events (hourly)', `Hourly videography (1 camera) · ${n}`, v, { unit: 'per hour', parts: { video: 1 }, group: n, incl: '2–3 minute highlight video' });
    add('short', `short.${k}.PV`, 'Short events (hourly)', `Hourly photo + video · ${n}`, pv, { unit: 'per hour', parts: { photo: 1, video: 1 }, group: n, incl: 'Photos + highlight video' });
  });
  [['op2', 'Extra camera operator or photographer', 400, 'per hour'], ['reel', 'Social media reel (60 s)', 500, 'each'], ['full', 'Full-length event edit', 500, 'each'], ['drone', 'Drone (pilot + drone)', 700, 'per hour'], ['x48', 'Express editing, 48 hrs', 150, 'each'], ['x24', 'Express editing, 24 hrs', 300, 'each']]
    .forEach(([k, n, p, u]) => add('short', `short.add.${k}`, 'Short events (hourly) · add-ons', n, p, { unit: u, group: 'Add-ons' }));
  // parties
  [['p0', 'Party photography · 2 hrs (basic)', 1000, 2, 'Birthdays, baby showers, small gatherings', { photo: 1 }, 'Photography'], ['p1', 'Party photography · 2–4 hrs (standard)', 2000, 4, 'Parties, engagements, christenings', { photo: 1 }, 'Photography'], ['p2', 'Party photography · 4–7 hrs (full day)', 4000, 7, 'Weddings, receptions, anniversaries, large events', { photo: 1 }, 'Photography'],
    ['v0', 'Party videography · 2 hrs (1–2 cameras + audio)', 1700, 2, 'Birthdays, small events', { video: 1 }, 'Videography'], ['v1', 'Party videography · 2–4 hrs (2 cameras + full audio)', 2600, 4, 'Engagements, parties, medium events', { video: 1 }, 'Videography'], ['v2', 'Party videography · 4–7 hrs (multi-camera + highlights)', 4500, 7, 'Weddings, receptions, large events', { video: 1 }, 'Videography'],
    ['r0', 'Reels Starter · 0–2 hrs', 900, 2, '1–2 edited vertical videos (15–45 s)', { reels: 1 }, 'Reels'], ['r1', 'Reels Standard · 2–5 hrs', 1300, 5, '3–5 reels with music, captions & clean transitions', { reels: 1 }, 'Reels'], ['r2', 'Reels Premium · 5–8 hrs', 2200, 8, '5–8 high-energy reels with creative edits', { reels: 1 }, 'Reels'],
  ].forEach(([k, n, p, h, incl, parts, g]) => add('party', `party.${k}`, 'Parties', n, p, { hours: h, incl, parts, group: g, unit: k[0] === 'r' ? 'from' : 'per event' }));
  add('party', 'party.drone', 'Parties · add-ons', 'Drone · event (aerial footage & photos)', 1500, { parts: { drone: 1 }, group: 'Add-ons' });
  add('party', 'party.xphoto', 'Parties · add-ons', 'Extra hour · photography', 500, { unit: 'per hour', group: 'Add-ons' });
  add('party', 'party.xvideo', 'Parties · add-ons', 'Extra hour · videography', 700, { unit: 'per hour', group: 'Add-ons' });
  // drone 2026
  [['basic', 'Drone · Basic package', 800, '10 edited aerial photos · 30–60 s highlight video · basic colour correction · online delivery. Small events, land inspections, social media'],
    ['standard', 'Drone · Standard package', 1500, '25 edited aerial photos · 1–2 min cinematic video · professional colour grading · multiple angles & establishing shots. Weddings, corporate events, real estate'],
    ['premium', 'Drone · Premium package', 2500, '50 edited aerial photos · 2–3 min cinematic film · advanced grading · storytelling edit · priority delivery. Large events, documentaries, commercials']]
    .forEach(([k, n, p, incl]) => add('drone', `drone.${k}`, 'Drone', n, p, { incl, parts: { drone: 1 }, group: 'Packages' }));
  [['photos', 'Additional edited photos (10)', 200], ['raw', 'Raw footage delivery', 500], ['express', 'Express delivery (24–48 hrs)', 400], ['reel', 'Social media reel (30–60 s)', 300]]
    .forEach(([k, n, p]) => add('drone', `drone.add.${k}`, 'Drone · add-ons', n, p, { unit: 'each', group: 'Optional add-ons' }));
  // printing & large format
  [['flex', 'Standard flex banner (events, programmes, promotions)', 4.5, 'Banner printing'], ['flexP', 'Premium flex banner (high colour & durable)', 5, 'Banner printing'], ['backdrop', 'Event backdrop banner (stage, launch, church & corporate)', 5.5, 'Banner printing'], ['fabric', 'Roll-up banner fabric', 6, 'Banner printing'],
    ['sav', 'SAV sticker, matte/gloss (branding, vehicles, shops)', 8, 'Sticker printing'], ['clear', 'Transparent sticker (glass, windows, products)', 12, 'Sticker printing'], ['cut', 'Print & cut sticker (labels, logos, shapes)', 12, 'Sticker printing'], ['oneway', 'One-way vision sticker (windows, offices, vehicles)', 15, 'Sticker printing'], ['lam', 'Laminated vinyl sticker (extra durable & weatherproof)', 18, 'Sticker printing']]
    .forEach(([k, n, p, g]) => add('print', `print.${k}`, 'Printing', n, p, { unit: 'per sq ft', group: g, sqft: 1 }));
  [['pull', 'Pull-up banner, print only (33″ × 80″)', 250, 'Pull-up banners'], ['pullS', 'Pull-up banner with stand (complete)', 850, 'Pull-up banners'], ['pullP', 'Premium pull-up banner (thicker material & stand)', 1100, 'Pull-up banners'],
    ['xstand', 'X-stand banner (complete set)', 600, 'Other display prints'], ['feather', 'Feather flag with stand (single sided)', 1200, 'Other display prints'], ['teardrop', 'Teardrop flag with stand', 1300, 'Other display prints'],
    ['design', 'Graphic design (per artwork)', 120, 'Additional services'], ['hang', 'Banner hanging / installation', 150, 'Additional services'], ['install', 'Large banner installation (high / complex setup)', 350, 'Additional services'], ['delivery', 'Delivery within Bolgatanga', 50, 'Additional services']]
    .forEach(([k, n, p, g]) => add('print', `print.${k}`, 'Printing', n, p, { unit: g === 'Additional services' ? 'from' : 'each', group: g }));
  // graphic design 2026: [key, kind of event, single flyer, complete bundle, bundle includes]
  [['funeral', 'Funeral & obituary', 100, 400, 'Main funeral flyer · programme booklet (8–12 pages) · banner / backdrop · memorial / thank-you card · social media announcement'],
    ['church', 'Church & religious events', 80, 350, 'Main event flyer · countdown series (3) · hype / teaser flyer (2) · programme booklet (12 pages) · banner / backdrop'],
    ['wedding', 'Wedding & engagement', 100, 500, 'Invitation / flyer · programme booklet (16–20 pages) · countdown series (3) · hype flyer (2) · banner / backdrop · thank-you card'],
    ['birthday', 'Birthday & celebration', 80, 300, 'Birthday flyer · countdown (2–3) · hype flyer (1–2) · banner · thank-you / appreciation card'],
    ['concert', 'Concerts & entertainment', 100, 400, 'Main event flyer · countdown series (3–5) · hype flyer (2) · banner / backdrop · event-day reminder'],
    ['corporate', 'Corporate & NGO events', 100, 400, 'Event flyer · programme / agenda (8–16 pages) · banner / backdrop · presentation cover (PPT) · social media announcement'],
    ['business', 'Business & product promotion', 80, 350, 'Product promo flyer · hype flyers (2–3) · banner / display · social media set (3 sizes) · optional product label'],
    ['political', 'Political & campaign', 100, 400, 'Campaign flyer · meet-the-people flyer · rally / event flyer · banner / backdrop · social media announcement'],
    ['graduation', 'Graduation & school', 80, 300, 'Graduation flyer · valedictory flyer · programme booklet (8–12 pages) · banner / backdrop · social media announcement'],
    ['invite', 'Digital invitation & announcements', 80, 250, 'E-invitation (WhatsApp / email) · save the date · event announcement · thank-you card · social media set (3 sizes)'],
  ].forEach(([k, n, f, b, incl]) => {
    add('design', `design.${k}.flyer`, 'Graphic design', `${n} · single flyer`, f, { unit: 'each', group: n });
    add('design', `design.${k}.bundle`, 'Graphic design', `${n} · complete bundle`, b, { unit: 'each', group: n, incl });
  });
  [['countdown', 'Countdown design', 30, 'each'], ['hype', 'Hype / teaser flyer', 40, 'each'], ['banner', 'Banner / backdrop design', 80, 'each'], ['booklet', 'Programme booklet', 15, 'per page'], ['thanks', 'Thank-you card', 30, 'each'], ['resize', 'Social media resize', 20, 'per size']]
    .forEach(([k, n, p, u]) => add('design', `design.add.${k}`, 'Graphic design · add-ons', n, p, { unit: u, group: 'Add-on designs' }));

  // keys kept from the first family card, so saved prices and old bookings still line up
  [['classic', 'Essential family session', 500, 'Up to 45 minutes · up to 5 family members · guided posing and natural candid moments · 10 professionally edited photos · private online gallery'],
    ['extended', 'Signature family session', 1000, '1 hour session · immediate family · variety of poses and setups · 20 professionally edited photos · private online gallery'],
    ['premium', 'Premium family experience', 1500, '1 to 2 hours · group, individual and couple portraits · lifestyle and candid photography · 30+ professionally edited photos · private online gallery'],
    ['deluxe', 'Legacy family story', 2500, 'Up to 3 hours · extended family portraits included · lifestyle and storytelling photography · 50+ professionally edited photos · private online gallery']]
    .forEach(([k, n, p, incl]) => add('family', `family.${k}`, 'Family photography', `Family photography · ${n}`, p, { unit: 'per session', incl, parts: { photo: 1 }, group: 'Family photography' }));

  [['A4', '8 × 12 (A4)', 200], ['A3', '12 × 16 (A3)', 300], ['A2', '16 × 20 (A2)', 420], ['2024', '20 × 24', 500], ['2030', '20 × 30', 600], ['2436', '24 × 36', 820], ['3648', '36 × 48', 1200]]
    .forEach(([k, n, p]) => add('frames', `frame.${k}`, 'Frames', `Frame ${n}`, p, { unit: 'each', parts: { frames: 1 }, group: 'Sizes & prices' }));
  [['home', 'Home shoot (we bring the studio setup)', 300, 'each'], ['xhour', 'Additional hour of coverage', 400, 'per hour'], ['reel', 'Extra reel (30–90 s)', 300, 'each'],
    ['out', 'Outdoor location', 150, 'each'], ['slide', 'Highlight slideshow video', 250, 'each']]
    .forEach(([k, n, p, u]) => add('family', `family.add.${k}`, 'Family photography · add-ons', n, p, { unit: u, group: 'Add-ons' }));

  // portraits, birthdays & maternity (the packages on the booking page)
  const SL = ['Essential', 'Signature', 'Executive', 'Prestige', 'Luxe Experience'];
  [['kids', 'Kids birthday', [400, 750, 1100, 1550, 2050], ['30 mins · 1 to 2 outfits · 7 edited photos', '1 hour · themed portraits · 3 outfits · 12 edited photos', '1½ hours · 5 outfits · 18 edited photos · 30-sec video reel', '2 hours · 5 outfits · 22 edited photos · 60-sec highlight reel', '3 hours · unlimited outfits · 30 edited photos · cinematic video · behind-the-scenes']],
    ['adult', 'Birthday', [350, 700, 1050, 1500, 2000], ['30 mins · 2 outfits · 7 edited photos', '1 hour · 3 outfits · 12 edited photos', '1½ hours · 5 outfits · 18 edited photos · 30-sec video reel', '2 hours · 6 outfits · 22 edited photos · 60-sec highlight reel', '3 hours · unlimited outfits · 30 edited photos · cinematic video · behind-the-scenes']],
    ['portrait', 'Portrait', [350, 700, 1050, 1500, 2000], ['30 mins · 2 outfits · 5 edited photos', '1 hour · 3 outfits · 10 edited photos', '1½ hours · 5 outfits · 18 edited photos · 30-sec video reel', '2 hours · 6 outfits · 25 edited photos · 60-sec highlight reel', '3 hours · unlimited outfits · 35 edited photos · cinematic video · behind-the-scenes']],
    ['maternity', 'Maternity', [500, 800, 1200, 1600, 2200], ['45 mins · 2 outfits · 10 edited photos', '1 hour · 3 outfits · 18 edited photos', '1½ hours · 4 outfits · with partner/family · 25 edited photos · 30-sec reel', '2 hours · 5 outfits · couple and family · 35 edited photos · 60-sec reel', '3 hours · unlimited outfits · 50 edited photos · cinematic video · behind-the-scenes']],
  ].forEach(([k, n, ps, inc]) => SL.forEach((lv, i) => add('studio', `studio.${k}.${i}`, 'Portraits, birthdays & maternity', `${n} · ${lv}`, ps[i], { unit: 'per session', incl: inc[i], parts: { photo: 1 }, group: SESSIONS.find(x => x[0] === k)[1] })));
  [['bhome', 'Birthday session at home (Bolga)', 150], ['bout', 'Birthday session outdoors (Bolga)', 100], ['home', 'Home or office session', 250], ['out', 'Outdoor session', 200], ['photo', 'Extra edited photo', 70], ['reel', 'Extra video reel', 200],
    ['pri24', 'Priority delivery within 24 hours (portrait & maternity)', 30, 'per image'], ['pri48', 'Priority delivery within 48 hours (portrait & maternity)', 20, 'per image']]
    .forEach(([k, n, p, u]) => add('studio', `studio.add.${k}`, 'Portraits, birthdays & maternity · add-ons', n, p, { unit: u || 'each', group: 'Add-ons' }));

  // marriage blessing & court wedding (the short-ceremony packages on the booking page)
  [['P', 'Mercy · photo', { photo: 1 }, [1500, 2000], ['Photos only · up to 3 hours · 10 retouched photos + flash drive', 'Photos only · up to 5 hours · 20 retouched photos + flash drive']],
    ['V', 'Favour · video', { video: 1 }, [1700, 2200], ['Video only · up to 3 hours · 2 to 4 min trailer · 2 to 3 reels', 'Video only · up to 5 hours · 2 to 4 min trailer · 3 to 5 reels']],
    ['PV', 'Jubilee · photo + video', { photo: 1, video: 1 }, [2900, 3700], ['Photos + video · up to 3 hours', 'Photos + video · up to 5 hours · 16×20 wedding frame']],
  ].forEach(([k, n, parts, ps, inc]) => [3, 5].forEach((h, i) => add('court', `court.${k}.${i}`, 'Marriage blessing & court wedding', `${n} · ${i ? '3 to 5 hrs' : 'up to 3 hrs'}`, ps[i], { hours: h, incl: inc[i], parts, group: 'Packages' })));
  [['x1', 'Extra hour (photos or video)', 300, 'per hour'], ['x2', 'Extra hour (photos + video)', 500, 'per hour'], ['rush', 'Delivery within 48 hours', 600, 'each']]
    .forEach(([k, n, p, u]) => add('court', `court.add.${k}`, 'Marriage blessing & court wedding · add-ons', n, p, { unit: u, group: 'Add-ons' }));

  // photobooks & prints (prices as on the wedding, blessings and Islamic wedding cards)
  [['A4', 'A4 photobook · 20 pages', 1500, 'Photobooks'], ['A3', 'A3 hardcover photobook · 30 pages', 2400, 'Photobooks'],
    ['print', 'Printed photos, 4R (min. 20)', 15, 'Prints & canvas'], ['canvas', 'Canvas print 20×30', 600, 'Prints & canvas'], ['frame', 'Framed portrait 16×20', 400, 'Prints & canvas']]
    .forEach(([k, n, p, g]) => add('books', `book.${k}`, 'Photobooks', n, p, { unit: 'each', group: g }));
  return out;
}
export const ITEMS = build();
export const itemByKey = Object.fromEntries(ITEMS.map(i => [i.key, i]));

/** A rate row for everyone (no client type), or for this job's kind of client (Corporate, NGO, Church…). */
const forClient = (r, ctype) => !r.ctype || (!!ctype && r.ctype === ctype);
/**
 * The live item: George's rate row (same key) wins, else the printed price. Rows switched off fall back too.
 * ctype: the job's client type. A row marked for that client type wins over the row for everyone;
 * rows marked for other client types are left out (so the public price pages only ever show the prices for everyone).
 */
export function liveItems(rates = [], ctype = '') {
  const rows = new Map();
  for (const r of rates) {
    if (!r.key || r.active === 'No' || !forClient(r, ctype)) continue;
    const cur = rows.get(r.key);
    if (!cur || !cur.ctype || r.ctype) rows.set(r.key, r);
  }
  return ITEMS.map(i => { const r = rows.get(i.key); return r ? { ...i, name: r.name || i.name, price: +r.price || 0, incl: r.incl ?? i.incl, img: r.photo || i.img, row: r.id, ...(r.ctype ? { ctype: r.ctype } : {}) } : i; });
}
/** George's own prices: rate rows that are not on the jOsei rate cards (no key, or a key the cards don't know). Key: rt.<row id> */
export function ownItems(rates = [], ctype = '') {
  return rates.filter(r => r.id && r.name && r.active !== 'No' && (!r.key || !itemByKey[r.key]) && forClient(r, ctype)).map(r => ({
    card: 'own', key: 'rt.' + r.id, cat: r.cat || 'Your prices', name: r.name, price: +r.price || 0, unit: r.unit || '', hours: '', incl: r.incl || '', parts: {},
    group: r.cat || 'Your prices', was: 0, sqft: /sq\.? ?f(ee)?t|square f/i.test(r.unit || '') ? 1 : 0, img: r.photo || '', row: r.id, ...(r.ctype ? { ctype: r.ctype } : {}) }));
}
/** Everything that has a price: the rate cards (with George's prices) and his own extra prices. */
export const allItems = (rates = [], ctype = '') => [...liveItems(rates, ctype), ...ownItems(rates, ctype)];
const lookup = (rates, ctype) => { const m = Object.fromEntries(allItems(rates, ctype).map(i => [i.key, i])); return k => m[k]; };
export const money = n => { const v = Math.round((+n || 0) * 100) / 100; return (v < 0 ? '−' : '') + 'GH₵' + Math.abs(v).toLocaleString('en-GB', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }); };

/* ---------- rate card text for WhatsApp ---------- */
/** biz: { name, momo, momoName, bank, acctName, acctNo, whatsapp, phones }. detail: include what's included. */
export function payText(biz = {}) {
  const L = [];
  if (biz.momo) L.push(`📱 *Mobile Money:* ${biz.momo}${biz.momoName ? ` (${biz.momoName})` : ''}`);
  if (biz.acctNo) L.push(`🏦 *${biz.bank || 'Bank'}:* ${biz.acctName || biz.name || 'JOSEI MEDIA HUB'} · ${biz.acctNo}`);
  return L.length ? `💳 *Payment details*\n${L.join('\n')}` : '';
}
export function cardText(cardId, rates = [], biz = {}, { detail = false, groups = null } = {}) {
  const C = CARDS[cardId]; if (!C) return '';
  const items = liveItems(rates).filter(i => i.card === cardId && (!groups || groups.includes(i.group)));
  const out = [`${C.emoji} *${(biz.name || 'JOSEI MEDIA HUB').toUpperCase()}*`, `*${C.title.toUpperCase()}*`, C.intro, '—'];
  if (cardId === 'wed') {
    for (const [ek, en, , hs] of WED) {
      const its = items.filter(i => i.key.startsWith(`wed.${ek}.`)); if (!its.length) continue;
      out.push(`*${en}*${hs ? ` (${hrs(hs[0])}–${hrs(hs[2])})` : ''}`);
      LV.forEach((lv, li) => {
        const p = ck => { const x = its.find(i => i.key === `wed.${ek}.${li}.${ck}`); return x ? money(x.price) : '–'; };
        out.push(`🔹 ${lv}${hs ? ` (${hrs(hs[li])})` : ''}: Photo ${p('P')} · Video ${p('V')} · Photo + Video *${p('PV')}* · Reels ${p('R')}`);
        if (detail) { const x = its.find(i => i.key === `wed.${ek}.${li}.PV`); if (x) out.push(`   _${x.incl.replace(/\n/g, ' · ')}_`); }
      });
      out.push('');
    }
    const add = items.filter(i => i.group === 'Add-ons & upgrades');
    if (add.length) out.push('*Add-ons*', ...add.map(i => `▫️ ${i.name} – ${money(i.price)}${i.unit && i.unit !== 'each' && i.unit !== 'per event' ? ' ' + i.unit : ''}`));
  } else {
    const gs = [...new Set(items.map(i => i.group))];
    for (const g of gs) {
      if (gs.length > 1) out.push(`*${g}*`);
      for (const i of items.filter(x => x.group === g)) {
        out.push(`🔹 *${i.name}* – ${i.unit === 'from' ? 'from ' : ''}${money(i.price)}${['per hour', 'per sq ft', 'per page', 'per size', 'per image'].includes(i.unit) ? ' ' + i.unit : ''}${i.was ? ` ~${money(i.was)}~` : ''}`);
        if (detail && i.incl) out.push(`   _${i.incl.replace(/\n/g, ' · ')}_`);
      }
      out.push('');
    }
  }
  while (out[out.length - 1] === '') out.pop();
  out.push('—', '📌 *Good to know*', ...C.terms.map(t => `• ${t}`));
  const pay = payText(biz); if (pay) out.push('—', pay);
  out.push('—', biz.phones ? `📞 Call / WhatsApp: ${biz.phones}` : `📞 Book on WhatsApp: ${biz.whatsapp || ''}`.trim(), `*${biz.name || 'JOsei Media Hub'}*`, '_Your Precious Memories: Our Priority_');
  return out.filter(x => x !== undefined).join('\n').replace(/\n{3,}/g, '\n\n');
}

/* ---------- the best rates for a job ---------- */
/**
 * req: { card: 'wed'|'bless'|'event'|'funeral'|'family'|'frames'|…|'own', parts: { photo, video, reels, drone, live }, hours,
 *        events: ['eng','white','thanks'] (weddings), sameDay (weddings: engagement + wedding on one day), days: 1–3 (funerals),
 *        rush (funerals: booked less than 7 days before), frames: [{ size: 'A4'…, qty }], budget,
 *        session: 'kids'|'adult'|'portrait'|'maternity' (studio sessions),
 *        ctype (the client type: rows marked for it win), extras: [{ key, qty, w, h }] (any priced item, added to every option) }
 * → { options: [{ title, tag, lines: [{ key, name, price, qty }], total, was, note }], notes: [] }  best first
 */
const SL_ = [0, 1, 2, 3, 4];
const NN_ = c => ({ P: 'Noor (photo)', V: 'Baraka (video)', PV: 'Sakinah (photo + video)', R: 'Lahazat (reels)' })[c];
export function bestRates(req = {}, rates = []) {
  const get = lookup(rates, req.ctype), P = req.parts || {}, h = Math.max(0, +req.hours || 0), notes = [], options = [];
  const line = (key, qty = 1, name) => { const i = get(key); return i ? { key, name: name || i.name, price: i.price, qty } : null; };
  let ex = []; // extras: added to every option
  const opt = (title, lines, o = {}) => { const ls = [...lines.filter(Boolean), ...ex.map(l => ({ ...l }))]; options.push({ title, lines: ls, total: ls.reduce((s, l) => s + l.price * l.qty, 0), tag: o.tag || '', was: o.was ? o.was + ex.reduce((s, l) => s + l.price * l.qty, 0) : 0, note: o.note || '', level: o.level }); };
  const wantsAny = P.photo || P.video || P.reels || P.drone || P.live;
  // shared add-ons for non-wedding cards: drone and live streaming by hours
  const droneLine = hh => { const H = Math.max(1, hh || 1), cand = [['event.drone.0', Math.ceil(H)], H <= 4 && ['event.drone.1', 1], ['event.drone.2', H > 8 ? 2 : 1]].filter(Boolean).map(([k, q]) => line(k, q)).filter(Boolean); return cand.sort((a, b) => a.price * a.qty - b.price * b.qty)[0]; };
  const liveLine = hh => line(hh <= 1 ? 'event.live.0' : hh <= 2 ? 'event.live.1' : hh <= 5 ? 'event.live.2' : 'event.live.3');
  // things sold by quantity or by size: [{ key, qty, w, h }] (w × h in feet for per-sq-ft prints)
  const qtyLines = (list = []) => list.map(x => {
    const i = get(x.key), q = Math.max(0, +x.qty || 0); if (!i || !q) return null;
    if (!i.sqft) return line(x.key, q);
    const w = +x.w || 0, hh = +x.h || 0; if (!(w > 0 && hh > 0)) return null;
    return { key: x.key, name: `${i.name}, ${w} × ${hh} ft`, price: Math.round(i.price * w * hh * 100) / 100, qty: q };
  }).filter(Boolean);
  ex = qtyLines(req.extras);
  // short events by the hour (2 hours minimum, then half-hour blocks)
  const hourly = (corp, HH) => {
    const H = Math.max(2, Math.ceil((HH || 2) * 2) / 2), cov = P.photo && P.video ? 'PV' : P.photo ? 'P' : P.video ? 'V' : '';
    if (!cov) return null;
    const who = corp ? 'corporate' : 'personal';
    return [[line(`short.${who}.${cov}`, H, `${get(`short.${who}.${cov}`).name} × ${H} hrs`), P.reels && line('short.add.reel'), P.drone && line('short.add.drone', Math.ceil(H))], H];
  };

  if (req.card === 'wed') {
    const ev = new Set(req.events && req.events.length ? req.events : ['white']);
    const pk = ev.has('eng') && ev.has('white') && ev.has('thanks') ? ['journey'] : ev.has('eng') && ev.has('white') ? [req.sameDay ? 'two' : 'two2'] : ev.has('white') && ev.has('thanks') ? ['blessed'] : [...ev];
    const cov = P.photo && P.video ? 'PV' : P.photo ? 'P' : P.video ? 'V' : '';
    if (!cov && !P.reels) { notes.push('Tick photo, video or reels.'); return { options, notes }; }
    const main = ev.has('white') ? 'white' : ev.has('eng') ? 'eng' : 'thanks', crew = (P.photo ? 1 : 0) + (P.video ? 1 : 0) || 1;
    LV.forEach((lv, i) => {
      const lines = [];
      for (const k of pk) { if (cov) lines.push(line(`wed.${k}.${i}.${cov}`)); if (P.reels) lines.push(line(`wed.${k}.${i}.R`)); }
      const base = WED_HOURS[main][i];
      if (h > base) lines.push(line('wed.add.xhour', Math.ceil(h - base) * crew, `Extra hour per crew member (${Math.ceil(h - base)} hr${Math.ceil(h - base) > 1 ? 's' : ''}, ${crew} crew)`));
      const droneIn = i === 2 && P.video && (ev.has('white') || ev.has('eng'));
      if (P.drone && !droneIn) lines.push(line('wed.add.drone'));
      if (P.live) lines.push(line('wed.add.live'));
      // what booking each event on its own would cost (to show the saving)
      let was = 0;
      if (pk.length === 1 && WED.find(w => w[0] === pk[0])[3] === null) for (const e of ev) { if (cov) was += get(`wed.${e}.${i}.${cov}`).price; if (P.reels) was += get(`wed.${e}.${i}.R`).price; }
      const name = pk.map(k => WED.find(w => w[0] === k)[1].split(' (')[0]).join(' + ');
      opt(`${name} · ${lv}`, lines, { tag: i === 1 ? 'Most popular' : i === 0 ? 'Lowest price' : 'Premium', level: i, was: was ? was + lines.filter(l => !l.key.startsWith(`wed.${pk[0]}.`)).reduce((s, l) => s + l.price * l.qty, 0) : 0,
        note: `${base === 1.5 ? '1½' : base} hrs at the ${main === 'white' ? 'white wedding' : main === 'eng' ? 'engagement' : 'thanksgiving'}${droneIn && P.drone ? ' · drone included' : ''}` });
    });
    if (ev.has('eng') && ev.has('white') && !req.sameDay) notes.push('Engagement and wedding on the same day? Two Hearts same-day costs less.');
  } else if (req.card === 'bless') {
    const want = ['photo', 'video', 'reels'].filter(k => P[k]);
    if (!want.length) { notes.push('Tick photo, video or reels.'); return { options, notes }; }
    const H = h || 1, t = H <= 1 ? 0 : H <= 2 ? 1 : 2, xh = H > 3 ? [line('bless.xhour', Math.ceil(H - 3), `Additional hours (${Math.ceil(H - 3)})`)] : [];
    const addOns = [P.drone && droneLine(H), P.live && liveLine(H)], sep = want.map(k => line(`bless.${k[0]}${t}`)), sepTot = sep.reduce((a, l) => a + l.price, 0);
    opt(want.length > 1 ? 'Booked separately' : get(`bless.${want[0][0]}${t}`).name, [...sep, ...xh, ...addOns], { note: `Up to ${hrs(Math.min(H, 3))}` });
    if (P.photo && P.video) opt(`${get(`bless.pv${t}`).name}${P.reels ? ' + reels' : ''}`, [line(`bless.pv${t}`), P.reels && line(`bless.r${t}`), ...xh, ...addOns], { was: sepTot, note: `Up to ${hrs(Math.min(H, 3))}` });
    if (want.length > 1) opt(get(`bless.all${t}`).name + ' (complete package)', [line(`bless.all${t}`), ...xh, ...addOns], { was: get(`bless.p${t}`).price + get(`bless.v${t}`).price + get(`bless.r${t}`).price, note: `Photo + video + reels, up to ${hrs(Math.min(H, 3))}${want.length < 3 ? ` · also includes ${['photo', 'video', 'reels'].filter(p => !want.includes(p)).join(' and ')}` : ''}` });
  } else if (req.card === 'event') {
    const H = h || 3, want = ['photo', 'video', 'reels', 'live', 'drone'].filter(k => P[k]);
    if (!want.length) { notes.push('Tick what the client needs.'); return { options, notes }; }
    const sep = [P.photo && line(`event.photo.${H <= 3 ? 0 : H <= 7 ? 1 : 2}`), P.video && line(`event.video.${H <= 3 ? 0 : 1}`), P.reels && line(`event.reels.${H <= 3 ? 0 : 1}`), P.live && liveLine(H), P.drone && droneLine(H)];
    opt('Separate services', sep, { note: H > 7 && P.video ? 'Video over 7 hours: agree extra time with the client.' : '' });
    [['b0', 7, ['photo', 'video', 'reels']], ['b1', 7, ['photo', 'video', 'live', 'reels']], ['b2', 9, ['photo', 'video', 'live', 'reels', 'drone']]].forEach(([k, hh, parts]) => {
      if (want.length < 2 || !want.every(w => parts.includes(w)) || H > hh) return;
      const it = get(`event.${k}`), more = parts.filter(p => !want.includes(p));
      opt(it.name, [line(`event.${k}`)], { was: it.was, note: [k === 'b0' && H > 3 ? 'Video and reels cover up to 3 hours' : '', more.length ? `Also includes ${more.join(', ')}` : ''].filter(Boolean).join(' · ') });
    });
    if (H <= 4 && (P.photo || P.video) && !P.live) { const r = hourly(true, H); opt('Hourly rate (short event)', r[0], { note: `${r[1]} hrs at the corporate hourly rate` }); }
  } else if (req.card === 'funeral') {
    const d = Math.min(3, Math.max(1, +req.days || 1)), cov = P.photo && P.video ? 'PV' : P.photo ? 'P' : P.video ? 'V' : '';
    const pack = dd => { const l = [cov && line(`funeral.d${dd}.${cov}`), P.drone && line(`funeral.d${dd}.drone`), P.live && line(`funeral.d${dd}.live`)]; return l; };
    if (cov) {
      opt(get(`funeral.d${d}.PV`).name.split(' · ')[0] + ` (${d} day${d > 1 ? 's' : ''})`, pack(d), { tag: 'Matches the days', note: get(`funeral.d${d}.PV`).incl });
      if (d < 3) opt(get(`funeral.d${d + 1}.PV`).name.split(' · ')[0] + ` (${d + 1} days)`, pack(d + 1), { tag: 'More coverage', note: get(`funeral.d${d + 1}.PV`).incl });
    } else if (P.live) {
      opt('Live streaming only', d === 1 ? [line('funeral.legacy')] : [line('funeral.tribute'), line('funeral.legacy')], { note: d === 1 ? 'Burial service' : 'Wake keeping + burial' });
    } else { notes.push('Tick photo, video or live streaming.'); return { options, notes }; }
    if (req.rush) options.forEach(o => { const r = Math.round(o.total * 0.15); o.lines.push({ key: 'rush', name: 'Rush booking (+15%)', price: r, qty: 1 }); o.total += r; });
    notes.push('Booked less than 7 days before the event: full payment at booking.');
  } else if (req.card === 'short') {
    const r = hourly(req.corp, h);
    if (!r) { notes.push('Tick photo and/or video.'); return { options, notes }; }
    opt(`Hourly rate · ${req.corp ? 'corporate / NGO' : 'personal / church'}`, r[0], { note: `${r[1]} hrs (minimum 2)` });
    if (r[1] > 4) notes.push('Longer than 4 hours: the standard event or party packages are usually the better deal.');
  } else if (req.card === 'party') {
    const H = h || 2, t = H <= 2 ? 0 : H <= 4 ? 1 : 2, rt = H <= 2 ? 0 : H <= 5 ? 1 : 2, over = Math.ceil(Math.max(0, H - 7));
    const want = ['photo', 'video', 'reels', 'drone', 'live'].filter(k => P[k]);
    if (!want.length) { notes.push('Tick what the client needs.'); return { options, notes }; }
    opt('Party packages', [P.photo && line(`party.p${t}`), P.photo && over && line('party.xphoto', over, `Extra hours · photography (${over})`), P.video && line(`party.v${t}`), P.video && over && line('party.xvideo', over, `Extra hours · videography (${over})`),
      P.reels && line(`party.r${rt}`), P.drone && line('party.drone'), P.live && liveLine(H)], { note: `${H} hrs` });
    if (H <= 4 && (P.photo || P.video) && !P.live) { const r = hourly(false, H); opt('Hourly rate (short event)', r[0], { note: `${r[1]} hrs at the hourly rate` }); }
  } else if (req.card === 'drone') {
    ['basic', 'standard', 'premium'].forEach((k, i) => opt(get(`drone.${k}`).name, [line(`drone.${k}`), ...qtyLines(req.items)], { level: i, tag: i === 1 ? 'Weddings & corporate' : '', note: get(`drone.${k}`).incl.split('. ')[1] || '' }));
  } else if (req.card === 'print') {
    const ls = qtyLines(req.items);
    if (!ls.length) { notes.push('Add what to print, with the size in feet for banners and stickers.'); return { options, notes }; }
    if (req.rush) { const x = Math.round(ls.filter(l => !/^print\.(design|hang|install|delivery)$/.test(l.key)).reduce((a, l) => a + l.price * l.qty, 0) * 0.3 * 100) / 100; ls.push({ key: 'rush', name: 'Express printing (+30%)', price: x, qty: 1 }); }
    opt('Printing', ls);
  } else if (req.card === 'design') {
    const k = req.dcat || 'wedding', add = qtyLines(req.items);
    const rush = o => { if (req.rush) { const x = Math.round(o.reduce((a, l) => a + l.price * l.qty, 0) * 0.3); o.push({ key: 'rush', name: 'Express delivery, 24 hrs (+30%)', price: x, qty: 1 }); } return o; };
    // a basket of designs (the price page): just the items, no kind of event
    if (!req.dcat && (req.items || []).some(i => /^design\.(?!add\.)/.test(i.key))) { opt('Graphic design', rush(add)); return { options, notes }; }
    if (!get(`design.${k}.flyer`)) { notes.push('Pick the kind of event.'); return { options, notes }; }
    opt(get(`design.${k}.flyer`).name, rush([line(`design.${k}.flyer`), ...add]), { tag: 'Lowest price' });
    opt(get(`design.${k}.bundle`).name, rush([line(`design.${k}.bundle`), ...add]), { tag: 'Complete bundle', note: get(`design.${k}.bundle`).incl });
  } else if (req.card === 'nikah') {
    const d = Math.min(3, Math.max(1, +req.days || 1)), cov = P.photo && P.video ? 'PV' : P.photo ? 'P' : P.video ? 'V' : '';
    if (!cov && !P.reels) { notes.push('Tick photo, video or reels.'); return { options, notes }; }
    const extras = droneIn => [P.drone && !droneIn && line('nikah.add.drone', d > 1 && !droneIn ? d : 1), P.live && liveLine(8)];
    opt(`${d} day${d > 1 ? 's' : ''}: ${cov ? NN_(cov) : 'Lahazat'}${cov && P.reels ? ' + reels' : ''}`, [cov && line(`nikah.${d}.${cov}`), P.reels && line(`nikah.${d}.R`), ...extras(false)], { tag: 'Matches the days', note: get(`nikah.${d}.PV`).incl.split(' · ')[0] });
    if (cov === 'PV') {
      const r = get(`nikah.${d}.royale`), worth = get(`nikah.${d}.PV`).price + get(d === 3 ? 'nikah.add.pbA3' : 'nikah.add.pbA4').price + get('nikah.add.frame').price * (d === 3 ? 4 : 2) + get('nikah.add.drone').price * (d === 3 ? 2 : 1) + get('nikah.add.rush').price;
      opt(r.name, [line(`nikah.${d}.royale`), P.reels && line(`nikah.${d}.R`), ...extras(true)], { tag: 'Premium', was: worth, note: 'Adds photobook, ring frames, drone and priority delivery' });
    }
    if (d < 3 && cov) opt(`${d + 1} days: ${NN_(cov)}`, [line(`nikah.${d + 1}.${cov}`), P.reels && line(`nikah.${d + 1}.R`), ...extras(false)], { tag: 'More coverage', note: get(`nikah.${d + 1}.PV`).incl.split(' · ')[0] });
  } else if (req.card === 'rent') {
    const d = Math.max(1, Math.round(+req.days || 1)), ls = qtyLines((req.items || []).map(x => ({ ...x, qty: (+x.qty || 0) * (/^rent\.(setup|remote|callout|delivery)$/.test(x.key) ? 1 : d) })));
    if (!ls.length) { notes.push('Add the equipment or a package.'); return { options, notes }; }
    const sub = ls.filter(l => !/^rent\.(setup|remote|callout|delivery)$/.test(l.key)).reduce((a, l) => a + l.price * l.qty, 0);
    if (d > 1) { const off = Math.round(sub * (d >= 5 ? 0.15 : 0.1)); ls.push({ key: 'disc', name: `Multi-day discount (${d >= 5 ? 15 : 10}%)`, price: -off, qty: 1 }); }
    opt(`Rental for ${d} day${d > 1 ? 's' : ''}`, ls, { note: 'Rental day = up to 12 hours on site' });
  } else if (req.card === 'train') {
    const cs = (req.courses || []).filter(c => get(`train.${c}`)), n = cs.length;
    if (!n) { notes.push('Tick the courses the student wants.'); return { options, notes }; }
    const names = cs.map(c => get(`train.${c}`).name.replace(' course (2 months)', '')).join(', ');
    const threes = Math.floor(n / 3), rest = n % 3;
    const ls = [threes && line('train.b3', threes), rest && line(`train.b${rest}`)];
    opt(`${n} course${n > 1 ? 's' : ''} · ${n * 2} months`, ls, { was: n * get('train.b1').price, note: names });
    if (n > 3) notes.push('More than 3 courses: priced as a 3-course package plus the rest.');
  } else if (req.card === 'family') {
    ['classic', 'extended', 'premium', 'deluxe'].forEach((k, i) => opt(get(`family.${k}`).name, [line(`family.${k}`)], { level: i, tag: i === 2 ? 'Most popular' : '' }));
  } else if (req.card === 'studio') {
    const k = (SESSIONS.find(x => x[0] === req.session) || [])[0];
    if (!k) { notes.push('Choose the kind of session: kids birthday, birthday, portrait or maternity.'); return { options, notes }; }
    SL_.forEach((_, i) => opt(get(`studio.${k}.${i}`).name, [line(`studio.${k}.${i}`)], { level: i, tag: i === 2 ? 'Most booked' : '' }));
  } else if (req.card === 'court') {
    // up to 3 hours or 3 to 5 hours; past 5 hours, extra hours
    const H = h || 3, band = H <= 3 ? 0 : 1, more = Math.max(0, Math.ceil(H - 5));
    const covs = P.photo && P.video ? ['PV'] : P.photo ? ['P'] : P.video ? ['V'] : ['P', 'V', 'PV'];
    covs.forEach(c => opt(get(`court.${c}.${band}`).name, [line(`court.${c}.${band}`), more ? line(c === 'PV' ? 'court.add.x2' : 'court.add.x1', more) : null]));
  } else if (req.card === 'frames') {
    const fr = [...(req.frames || []).map(f => ({ key: `frame.${f.size}`, qty: f.qty })), ...(req.items || [])];
    const ls = qtyLines(fr);
    if (!ls.length) { notes.push('Pick a frame size and how many.'); return { options, notes }; }
    opt('Frames', ls);
  } else if (req.card === 'books') {
    const ls = qtyLines(req.items);
    if (!ls.length) { notes.push('Pick a photobook or prints and how many.'); return { options, notes }; }
    opt('Photobooks & prints', ls);
  } else if (req.card === 'own') {
    if (!ex.length) { notes.push('Add one of your prices.'); return { options, notes }; }
    opt('Your prices', []);
  } else if (!wantsAny) notes.push('Choose the kind of job.');

  // best first: the budget (highest total that fits), else by price; label the cheapest
  const budget = +req.budget || 0;
  if (budget) {
    const fit = options.filter(o => o.total <= budget).sort((a, b) => b.total - a.total)[0];
    if (fit) fit.tag = 'Best for the budget'; else if (options.length) notes.push(`Nothing fits ${money(budget)}: the lowest is ${money(Math.min(...options.map(o => o.total)))}.`);
    options.sort((a, b) => (b === fit) - (a === fit) || a.total - b.total);
  } else if (!['wed', 'family', 'studio', 'funeral', 'drone', 'design', 'nikah', 'rent', 'train'].includes(req.card)) {
    options.sort((a, b) => a.total - b.total); if (options.length > 1 && !options[0].tag) options[0].tag = 'Best price';
  }
  return { options, notes };
}

/** One option as a WhatsApp message for the client. */
export function quoteText(o, { first = '', what = '', biz = {}, card = '' } = {}) {
  const C = CARDS[card] || {}, L = [`Hello${first ? ' ' + first : ''} 👋🏾`, `Here is our best price${what ? ` for your ${what}` : ''}:`, '', `*${o.title}*${o.tag ? ` (${o.tag})` : ''}`];
  for (const l of o.lines) L.push(`▫️ ${l.name}${l.qty > 1 ? ` × ${l.qty}` : ''} – ${money(l.price * l.qty)}`);
  L.push(`*Total: ${money(o.total)}*${o.was > o.total ? ` (you save ${money(o.was - o.total)})` : ''}`);
  if (o.note) L.push(`_${o.note}_`);
  if (C.dep && C.dep < 1) L.push('', `To book: ${Math.round(C.dep * 100)}% deposit (${money(o.total * C.dep)}) secures your date.`);
  const pay = payText(biz); if (pay) L.push('', pay);
  L.push('', `*${biz.name || 'JOsei Media Hub'}*`, '_Your Precious Memories: Our Priority_');
  return L.join('\n');
}

/** A best guess of the rate card from a booking's event type and service. */
export function cardFor(b = {}) {
  const t = `${b.etype || ''} ${b.service || ''}`.toLowerCase(), pk = String(b.package || '');
  if (/^(short ceremony|josei blessings|(mercy|favour|jubilee)\b)/i.test(pk) || /court wedding|registry|marriage blessing|catholic blessing|josei blessings/.test(t)) return 'court';
  if (/^family\b/i.test(pk)) return 'family';
  if (/^(kids birthday|birthday|portrait|maternity):/i.test(pk) || /portrait|maternity|headshot|birthday (photo|shoot|session)|(kids|baby) (photo|shoot)/.test(t)) return 'studio';
  return /training|course|student|\bclass(es)?\b/.test(t) ? 'train' : /nikah|walima|islamic|muslim|amarya|henna/.test(t) ? 'nikah' : /rental|rent |hire/.test(t) ? 'rent' : /wedding|engagement|marriage/.test(t) ? 'wed' : /baptis|christen|naming|suuna|aqiqah|outdooring/.test(t) ? 'bless' : /funeral|memorial|burial|wake/.test(t) ? 'funeral'
    : /famil/.test(t) ? 'family' : /photo ?book|album/.test(t) ? 'books' : /fram/.test(t) ? 'frames' : /drone/.test(t) ? 'drone' : /print|banner|sticker/.test(t) ? 'print' : /design|flyer|graphic/.test(t) ? 'design'
    : /birthday|party|shower|anniversar|graduation|celebrat/.test(t) ? 'party' : 'event';
}
/** Hours between two "HH:MM" times (over midnight counts), or 0. */
export function hoursBetween(a, z) {
  const m = s => { const x = /^(\d\d?):(\d\d)/.exec(String(s || '')); return x ? +x[1] * 60 + +x[2] : null; }, s = m(a), e = m(z);
  if (s === null || e === null) return 0; return Math.round(((e - s + 1440) % 1440) / 30) / 2;
}
