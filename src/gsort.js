// Ways to order the photos in a gallery set (like Pixieset's "Sort by").
// Each photo is { id, n (file name), u (uploaded, ISO), t (date taken, ISO) }; older photos may have no u or t.
export const SORTS = [
  ['up-new', 'Uploaded: New → Old'], ['up-old', 'Uploaded: Old → New'],
  ['taken-new', 'Date taken: New → Old'], ['taken-old', 'Date taken: Old → New'],
  ['name-az', 'Name: A–Z'], ['name-za', 'Name: Z–A'], ['random', 'Random'],
];
export const sortName = k => (SORTS.find(s => s[0] === k) || SORTS[4])[1];
/** Sorts that need upload or taken dates. */
export const needsDates = k => /^(up|taken)-/.test(k || '');

const byName = (a, b) => String(a.n || '').localeCompare(String(b.n || ''), undefined, { numeric: true, sensitivity: 'base' });

/** Drive's "2026:05:01 14:22:33" (camera time) → "2026-05-01T14:22:33"; ISO stays ISO; anything else → ''. */
export function takenISO(s) {
  const m = /^(\d{4})[:-](\d\d)[:-](\d\d)[ T](\d\d):(\d\d)(?::(\d\d))?/.exec(String(s || '').trim());
  if (!m || m[1] === '0000') return '';
  return `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6] || '00'}`;
}

/**
 * A new array in the chosen order. Photos without a date go after the dated ones and keep
 * their file-name order among themselves; equal dates fall back to the file name.
 * rnd: a random number source (for tests).
 */
export function sortFiles(files = [], how = 'name-az', rnd = Math.random) {
  const list = [...files];
  if (how === 'random') {
    for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    return list;
  }
  if (how === 'name-za') return list.sort((a, b) => byName(b, a));
  if (!needsDates(how)) return list.sort(byName);
  const key = how.startsWith('up') ? 'u' : 't', dir = how.endsWith('new') ? -1 : 1;
  const when = f => String(f[key] || (key === 't' ? f.u : '') || '');
  return list.sort((a, b) => {
    const x = when(a), y = when(b);
    if (!x || !y) return (!x - !y) || byName(a, b);
    return (x < y ? -1 : x > y ? 1 : 0) * dir || byName(a, b);
  });
}

/** Put new photos into a set that keeps its order: sorted sets re-sort, random sets add them at the end. */
export function addSorted(files = [], adding = [], how = 'name-az') {
  return how === 'random' ? [...files, ...adding] : sortFiles([...files, ...adding], how);
}
