// Ready-made gallery looks. Each sets the cover style, typography, colours and grid.
// The colour and font codes match the .cg.t-* / .cg.f-* classes in styles.css.
export const GCOLORS = [['light', 'Light'], ['dark', 'Dark'], ['cream', 'Sand'], ['rose', 'Rose'], ['olive', 'Olive'], ['sea', 'Sea'],
  ['gold', 'Black & gold'], ['plum', 'jOsei plum'], ['kente', 'Kente'], ['blush', 'Blush'], ['sage', 'Sage'], ['night', 'Midnight blue'], ['mono', 'Black & white'], ['film', 'Vintage film']];
export const GFONTS = [['sans', 'Sans (Poppins)'], ['serif', 'Serif (Cormorant)'], ['modern', 'Modern (Montserrat)'], ['classic', 'Classic (Playfair)'],
  ['script', 'Wedding script (Great Vibes)'], ['elegant', 'Elegant capitals (Cinzel)'], ['bold', 'Bold poster (Bebas Neue)']];
export const FONT_CSS = { sans: '', serif: 'Cormorant+Garamond:wght@400;600', modern: 'Montserrat:wght@300;500', classic: 'Playfair+Display:wght@400;600',
  script: 'Great+Vibes&family=Cormorant+Garamond:wght@400;600', elegant: 'Cinzel:wght@400;600&family=Montserrat:wght@300;500', bold: 'Bebas+Neue&family=Montserrat:wght@300;500' };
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
];
