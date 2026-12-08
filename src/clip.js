// Smart photo search (Playbook-style): a free AI model (CLIP) runs in the browser, no key and no cost.
// Each gallery photo gets a 512-number "meaning" fingerprint, saved in studio_clip. Words typed in the
// search box get the same kind of fingerprint, and the closest photos come back first.
// The model downloads once (about 90 MB for photos, 65 MB for words) and the browser keeps it.
const ID = 'Xenova/clip-vit-base-patch32';
let T = null, vis = null, txt = null;
const lib = async () => (T ||= await import('@huggingface/transformers'));
async function vision() {
  if (vis) return vis;
  const t = await lib();
  const [proc, model] = await Promise.all([t.AutoProcessor.from_pretrained(ID), t.CLIPVisionModelWithProjection.from_pretrained(ID, { dtype: 'q8' })]);
  return (vis = { t, proc, model });
}
async function words() {
  if (txt) return txt;
  const t = await lib();
  const [tok, model] = await Promise.all([t.AutoTokenizer.from_pretrained(ID), t.CLIPTextModelWithProjection.from_pretrained(ID, { dtype: 'q8' })]);
  return (txt = { tok, model });
}
const unit = a => { let s = 0; for (const x of a) s += x * x; s = Math.sqrt(s) || 1; return Array.from(a, x => Math.round(x / s * 1e5) / 1e5); };

/** Fingerprint of one photo (a small copy is enough). */
export async function photoVec(src) {
  const { t, proc, model } = await vision();
  const img = typeof src === 'string' ? await t.RawImage.fromURL(src) : await t.RawImage.fromBlob(src);
  const { image_embeds } = await model(await proc(img));
  return unit(image_embeds.data);
}
/** Fingerprint of the words typed in the search box. */
export async function wordsVec(q) {
  const { tok, model } = await words();
  const { text_embeds } = await model(tok([`a photo of ${q}`], { padding: true, truncation: true }));
  return unit(text_embeds.data);
}
