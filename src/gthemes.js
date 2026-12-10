// Ready-made gallery looks. Each sets the cover style, typography, colours and grid.
// The colour, font, cover and grid codes match the .cg.t-* / .cg.f-* / .cg.c-* / .cg.g-* classes in styles.css,
// and the lists of allowed codes in supabase/functions/studio-public/index.ts (keep them in step).
export const GCOLORS = [['light', 'Light'], ['dark', 'Dark'], ['cream', 'Sand'], ['rose', 'Rose'], ['olive', 'Olive'], ['sea', 'Sea'],
  ['gold', 'Black & gold'], ['plum', 'jOsei plum'], ['kente', 'Kente'], ['blush', 'Blush'], ['sage', 'Sage'], ['night', 'Midnight blue'], ['mono', 'Black & white'], ['film', 'Vintage film'],
  ['warm', 'Warm white'], ['ivory', 'Ivory & bronze'], ['charcoal', 'Charcoal']];
export const GFONTS = [['sans', 'Sans (Poppins)'], ['serif', 'Serif (Cormorant)'], ['modern', 'Modern (Montserrat)'], ['classic', 'Classic (Playfair)'],
  ['script', 'Wedding script (Great Vibes)'], ['elegant', 'Elegant capitals (Cinzel)'], ['bold', 'Bold poster (Bebas Neue)'],
  ['syne', 'Bold capitals (Syne)'], ['tenor', 'Clean and calm (Tenor Sans)'], ['airy', 'Light serif (Cormorant Light)'], ['raleway', 'Spaced capitals (Raleway)'], ['futura', 'Geometric capitals (Jost + Roboto Slab)']];
export const GCOVERS = [['center', 'Centre'], ['left', 'Left'], ['split', 'Novel (photo right)'], ['divider', 'Divider'], ['journal', 'Journal'], ['frame', 'Frame'], ['stripe', 'Stripe'],
  ['outline', 'Outline (thin frame on the photo)'], ['bottom', 'Bottom (title at the foot, white border)'], ['stack', 'Stacked (photo, then a card)'], ['minimal', 'Minimal (no photo)']];
export const GGRIDS = [['justified', 'Mixed rows (like Pixo)'], ['masonry', 'Mixed columns'], ['mosaic', 'Mosaic (random big and small)'], ['story', 'Story (one big, then pairs and threes)'], ['large', 'Large (3 across)'], ['square', 'Uniform squares'], ['uniform', 'Uniform frames (whole photo)']];
/** Mosaic: which tiles are big, wide or tall. Picked from the photo's shape plus a steady "random" from its id, so it looks the same on every visit. */
export function mosaicCls(id, r) {
  let h = 0; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  if (r >= 1.3) return h % 4 === 0 ? 'mzb' : 'mzw';
  if (r <= 0.85) return h % 9 === 0 ? 'mzb' : h % 3 === 0 ? '' : 'mzt';
  return h % 7 === 0 ? 'mzb' : '';
}
export const FONT_CSS = { sans: '', serif: 'Cormorant+Garamond:wght@400;600', modern: 'Montserrat:wght@300;500', classic: 'Playfair+Display:wght@400;600',
  script: 'Great+Vibes&family=Cormorant+Garamond:wght@400;600', elegant: 'Cinzel:wght@400;600&family=Montserrat:wght@300;500', bold: 'Bebas+Neue&family=Montserrat:wght@300;500',
  syne: 'Syne:wght@500;700', tenor: 'Tenor+Sans', airy: 'Cormorant+Garamond:wght@300;400', raleway: 'Raleway:wght@400;700', futura: 'Jost:wght@400;500&family=Roboto+Slab:wght@400' };
// How each font looks in the small previews in the app.
export const FONT_FACE = { sans: 'Poppins,sans-serif', serif: "'Cormorant Garamond',serif", modern: 'Montserrat,sans-serif', classic: "'Playfair Display',serif", script: "'Great Vibes',cursive",
  elegant: 'Cinzel,serif', bold: "'Bebas Neue',sans-serif", syne: 'Syne,sans-serif', tenor: "'Tenor Sans',sans-serif", airy: "'Cormorant Garamond',serif", raleway: 'Raleway,sans-serif', futura: 'Jost,sans-serif' };
export const FONT_CAPS = ['bold', 'elegant', 'syne', 'raleway', 'futura'];
// [id, name, cover style, font, colour, grid, colours for the little preview: background, text]
export const GTHEMES = [
  ['classic', 'Classic white', 'center', 'serif', 'light', 'justified', '#ffffff', '#1d1a22'],
  ['wedding', 'Wedding script', 'frame', 'script', 'blush', 'justified', '#fbf3f1', '#6b3f45'],
  ['royal', 'Royal gold', 'center', 'elegant', 'gold', 'masonry', '#0f0d0a', '#d8b45a'],
  ['josei', 'jOsei plum', 'split', 'modern', 'plum', 'justified', '#2a0730', '#f1d98a'],
  ['midnight', 'Midnight', 'minimal', 'modern', 'night', 'square', '#0f1a2e', '#e6ecf5'],
  ['kente', 'Kente celebration', 'stripe', 'bold', 'kente', 'justified', '#fff6e3', '#7a1f12'],
  ['film', 'Vintage film', 'journal', 'classic', 'film', 'masonry', '#efe6d6', '#4a3b2a'],
  ['garden', 'Garden', 'divider', 'serif', 'sage', 'masonry', '#eef2ea', '#34452f'],
  ['mono', 'Monochrome', 'left', 'bold', 'mono', 'square', '#000000', '#ffffff'],
  ['sea', 'Sea breeze', 'center', 'sans', 'sea', 'justified', '#eef4f6', '#1f3540'],
  ['sand', 'Sand dune', 'split', 'serif', 'cream', 'masonry', '#f7f1e6', '#3b3226'],
  ['rose', 'Rose petal', 'frame', 'classic', 'rose', 'justified', '#fbf0ef', '#8c3f4a'],
  // Looks taken from Pixieset and OurPixo sample galleries (December 2026)
  ['px-portrait', 'Bold portrait', 'center', 'syne', 'warm', 'masonry', '#fbf8f7', '#1e1e1e'],
  ['px-frame', 'White frame', 'bottom', 'tenor', 'light', 'masonry', '#ffffff', '#1e1e1e'],
  ['px-caps', 'Classic capitals', 'bottom', 'raleway', 'light', 'masonry', '#ffffff', '#1e1e1e'],
  ['px-fineart', 'Fine art', 'center', 'airy', 'light', 'large', '#ffffff', '#1e1e1e'],
  ['px-outline', 'Outline', 'outline', 'tenor', 'warm', 'masonry', '#fbf8f7', '#1e1e1e'],
  ['px-novel', 'Stacked card', 'stack', 'airy', 'ivory', 'masonry', '#fffefa', '#1e1e1e'],
  ['px-forest', 'Charcoal capitals', 'center', 'raleway', 'charcoal', 'masonry', '#1e1e1e', '#ffffff'],
  ['op-dark', 'Dark geometric', 'center', 'futura', 'charcoal', 'masonry', '#1e1e1e', '#ffffff'],
  ['op-light', 'Light geometric', 'center', 'futura', 'light', 'masonry', '#ffffff', '#1e1e1e'],
];

/**
 * Starter presets: a whole gallery set-up (look + who can view + downloads + favourites) for a kind of shoot,
 * modelled on the Pixieset and OurPixo sample galleries George compared. Shown with his own saved presets.
 * `from` says which sample it was taken from; `about` is shown under the name.
 */
export const STARTER_PRESETS = [
  { id: 'px-wedding', name: 'Wedding (Pixieset white frame)', from: 'Pixieset · Chris & Ruth wedding sample', about: 'White border round the cover, calm title at the foot, vertical grid. Favourites with notes for the album.',
    values: { cstyle: 'bottom', font: 'tenor', theme: 'light', grid: 'masonry', focus: 'center', showdate: 'Yes', wm: 'No', reg: '', dl: 'Yes', sizes: 'both', favs: 'Yes', fnotes: 'Yes', ask: 'Yes', slide: 'Yes', social: 'Yes', shop: 'Yes' } },
  { id: 'px-wedding-caps', name: 'Wedding (Pixieset capitals)', from: 'Pixieset · Jose Villa wedding sample', about: 'Spaced capitals at the foot of a framed cover. Clean and classic.',
    values: { cstyle: 'bottom', font: 'raleway', theme: 'light', grid: 'masonry', showdate: 'Yes', wm: 'No', dl: 'Yes', sizes: 'both', favs: 'Yes', fnotes: 'Yes', ask: 'Yes', slide: 'Yes', social: 'Yes' } },
  { id: 'px-portrait', name: 'Portrait / graduation (Pixieset bold)', from: 'Pixieset · Michelle Moore portrait sample', about: 'Big bold capitals on the photo, warm white page, 4-across vertical grid.',
    values: { cstyle: 'center', font: 'syne', theme: 'warm', grid: 'masonry', focus: 'top', showdate: 'Yes', wm: 'No', dl: 'Yes', sizes: 'both', favs: 'Yes', fnotes: 'No', ask: 'Yes', slide: 'Yes', social: 'Yes', shop: 'Yes' } },
  { id: 'px-fineart', name: 'Fine art / maternity (Pixieset soft serif)', from: 'Pixieset · KT Merry portrait sample', about: 'Light serif title, big photos 3 across. For slow, styled shoots.',
    values: { cstyle: 'center', font: 'airy', theme: 'light', grid: 'large', focus: 'top', showdate: 'No', wm: 'No', dl: 'Yes', sizes: 'both', favs: 'Yes', fnotes: 'Yes', ask: 'Yes', slide: 'Yes', social: 'Yes' } },
  { id: 'px-family', name: 'Family / baby (Pixieset stacked)', from: 'Pixieset · Wasserman family sample', about: 'Photo on top, then an ivory card with the title and a bronze button. Prints on.',
    values: { cstyle: 'stack', font: 'airy', theme: 'ivory', grid: 'masonry', showdate: 'Yes', wm: 'No', dl: 'Yes', sizes: 'both', favs: 'Yes', fnotes: 'Yes', ask: 'Yes', slide: 'Yes', social: 'Yes', shop: 'Yes' } },
  { id: 'px-event', name: 'Event / concert (Pixieset outline)', from: 'Pixieset · Thunderous Fury concert sample', about: 'Thin frame on the cover photo. Guests sign in with name and phone and find themselves with a selfie.',
    values: { cstyle: 'outline', font: 'tenor', theme: 'warm', grid: 'masonry', showdate: 'Yes', wm: 'Yes', reg: 'name', faces: 'Yes', dl: 'Yes', sizes: 'web', favs: 'Yes', fnotes: 'No', ask: 'Yes', slide: 'Yes', social: 'Yes', shop: 'No' } },
  { id: 'px-outdoor', name: 'Outdoor wedding, dark (Pixieset)', from: 'Pixieset · Natasha y Froilan wedding sample', about: 'Charcoal page with white spaced capitals. Moody and rich.',
    values: { cstyle: 'center', font: 'raleway', theme: 'charcoal', grid: 'masonry', showdate: 'Yes', wm: 'No', dl: 'Yes', sizes: 'both', favs: 'Yes', fnotes: 'Yes', ask: 'Yes', slide: 'Yes', social: 'Yes' } },
  { id: 'op-wedding', name: 'Wedding, dark (OurPixo)', from: 'OurPixo · Claires Images wedding sample', about: 'Dark page, geometric capitals, sets as tabs on top. Add a song under Background music.',
    values: { cstyle: 'center', font: 'futura', theme: 'charcoal', grid: 'masonry', showdate: 'Yes', wm: 'No', dl: 'Yes', sizes: 'orig', favs: 'Yes', fnotes: 'No', ask: 'Yes', slide: 'Yes', social: 'Yes' } },
  { id: 'op-portrait', name: 'Portrait / birthday (OurPixo)', from: 'OurPixo · Malvin Photography portrait sample', about: 'Big capitals over the photo, outlined button, dark grid.',
    values: { cstyle: 'center', font: 'futura', theme: 'charcoal', grid: 'masonry', focus: 'top', showdate: 'Yes', wm: 'Yes', dl: 'Yes', sizes: 'orig', favs: 'Yes', fnotes: 'No', ask: 'Yes', slide: 'Yes', social: 'Yes' } },
  { id: 'op-light', name: 'Baby / family, light (OurPixo)', from: 'OurPixo · gallery layout on a light page', about: 'The OurPixo layout on a white page for softer shoots.',
    values: { cstyle: 'center', font: 'futura', theme: 'light', grid: 'masonry', showdate: 'Yes', wm: 'No', dl: 'Yes', sizes: 'orig', favs: 'Yes', fnotes: 'Yes', ask: 'Yes', slide: 'Yes', social: 'Yes', shop: 'Yes' } },
];
