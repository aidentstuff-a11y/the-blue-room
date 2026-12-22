// Album covers. Each record's sleeve is looked up in Deezer's public catalog (Apple's as a second try) when its row scrolls into view,
// and the answer is remembered on this device. The pictures are linked, never copied. No confident match = the spine colour stays.
// Open the page with ?covers to check every record at once.
{
const KEY = 'blue-room-covers-1', norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/[’'.]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
let mem = {}; try { mem = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
let saver; const save = () => { clearTimeout(saver); saver = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} }, 800); };
const FIX = window.COVER_FIX || {}; // "artist|title" -> search words, or 0 for none
const bare = s => { const t = s.replace(/\((?!taylor)[^)]*\)|\[[^\]]*\]/gi, ' ').replace(/\s+/g, ' ').trim(); return norm(t).length > 1 ? t : s; };
const STOP = new Set('the and of a an his her with trio quartet quintet sextet orchestra band featuring feat symphony various artists original'.split(' '));
const words = s => norm(s).split(' ').filter(Boolean), nums = s => words(s).filter(w => /^(\d+|i|ii|iii|iv)$/.test(w)).map(w => ({ i: '1', ii: '2', iii: '3', iv: '4' })[w] || w).sort().join();
function score(r, title, artist) {
  const want = words(bare(r.t)), got = words(bare(title)), full = new Set([...words(title), ...words(artist)]), hit = want.filter(w => full.has(w)).length / want.length;
  const names = words(r.a).filter(w => !STOP.has(w)), have = new Set([...words(artist), ...words(title)]), who = names.length ? names.filter(w => have.has(w)).length / names.length : -1;
  if (hit < .75 || (who >= 0 && who < .3) || (who < 0 && hit < 1)) return 0;
  const known = new Set([...want, ...words(r.a), ...STOP]), extra = got.filter(w => !known.has(w)).length;
  return hit - Math.min(.4, extra * .06) - (nums(bare(r.t)) === nums(bare(title)) ? 0 : .3) + Math.max(0, who) * .1 - (/karaoke|tribute|made famous|originally performed/i.test(title + artist) ? 1 : 0);
}
let n = 0; const jsonp = (url, cb) => new Promise((ok, no) => { const f = '_cv' + n++, s = document.createElement('script'), end = () => { delete window[f]; s.remove(); clearTimeout(t); }, t = setTimeout(() => { window[f] = () => {}; s.remove(); no(); }, 12000); window[f] = d => { end(); ok(d); }; s.onerror = () => { end(); no(); }; s.src = url + '&' + cb + '=' + f; document.head.append(s); });
const wait = ms => new Promise(r => setTimeout(r, ms));
const gate = gap => { let at = 0; return async () => { const t = Math.max(Date.now(), at); at = t + gap; await wait(t - Date.now()); }; }, dz = gate(120), it = gate(3200);
async function deezer(q, tries = 0) { await dz(); const d = await jsonp('https://api.deezer.com/search/album?output=jsonp&limit=12&q=' + encodeURIComponent(q), 'callback'); if (d.error && tries < 4) { await wait(5000); return deezer(q, tries + 1); } return (d.data || []).filter(x => x.md5_image).map(x => ({ t: x.title, a: x.artist.name, p: 'd' + x.md5_image })); }
async function apple(q) { await it(); const d = await jsonp('https://itunes.apple.com/search?entity=album&country=US&limit=12&term=' + encodeURIComponent(q), 'callback'); return (d.results || []).filter(x => x.artworkUrl100).map(x => ({ t: x.collectionName, a: x.artistName, p: x.artworkUrl100.replace(/\/[^/]*$/, '/') })); }
async function look(r) { // -> [picture, matched title, matched artist] or 0
  const fix = FIX[r.a + '|' + r.t]; if (fix === 0 || (/visible/.test(r.t) && !fix)) return 0;
  const a = /^various/i.test(r.a) ? '' : r.a.split(/[;,]| & | with | and (?=the |his )| featuring | plus /i)[0].trim(), t = bare(r.t).split(' / ')[0];
  const best = L => L.map(x => [fix ? 2 : score(r, x.t, x.a), x]).filter(x => x[0] >= .8).sort((p, q) => q[0] - p[0])[0];
  let w; for (const [f, q] of fix ? [[deezer, fix], [apple, fix]] : [[deezer, (a + ' ' + t).trim()], ...(a ? [[deezer, 'artist:"' + a + '" album:"' + t + '"']] : []), [apple, (a + ' ' + t).trim()]]) { const b = best(await f(q)); if (b && (!w || b[0] > w[0])) w = b; if (w && w[0] >= .95) break; }
  return w ? [w[1].p, w[1].t, w[1].a] : 0;
}
const src = (p, s) => p[0] === 'd' ? 'https://cdn-images.dzcdn.net/images/cover/' + p.slice(1) + '/' + s + 'x' + s + '-000000-80-0-0.jpg' : p + s + 'x' + s + 'bb.jpg';
const id = r => r.a + '|' + r.t, busy = {};
const find = r => { const k = id(r); if (mem[k] !== undefined) return Promise.resolve(mem[k]); return busy[k] || (busy[k] = look(r).then(v => { mem[k] = v; save(); return v; }).finally(() => delete busy[k])); };
let off = 0, live = 0; const line = [];
function pump() { while (live < 6 && line.length) { const [box, r] = line.pop(); if (!box.isConnected || Date.now() < off) continue; live++; find(r).then(v => paint(box, v), () => { off = Date.now() + 60000; }).finally(() => { live--; pump(); }); } }
function paint(box, v) { if (!v || box.firstChild) return; const m = new Image(); m.alt = ''; m.decoding = 'async'; m.onload = () => m.className = 'in'; m.onerror = () => m.remove(); m.src = src(v[0], 120); box.append(m); }
const eye = new IntersectionObserver(L => { for (const e of L) if (e.isIntersecting) { eye.unobserve(e.target); line.push([e.target, e.target.rec]); } pump(); }, { rootMargin: '300px' });
window.COVER = (box, r) => { box.rec = r; eye.observe(box); };
if (location.search === '?covers') addEventListener('load', async () => { // checking page
  const R = window.RECORDS, p = document.createElement('pre'); document.body.replaceChildren(p); document.body.style.cssText = 'display:block;overflow:auto;padding:12px;font:13px monospace'; const seen = new Set(), L = R.filter(r => !seen.has(id(r)) && seen.add(id(r))), miss = [], odd = []; let i = 0, ok = 0;
  await Promise.all(Array.from({ length: 6 }, async () => { while (i < L.length) { const k = i++, r = L[k]; try { const v = await find(r); if (!v) miss.push(id(r)); else { ok++; if (norm(bare(v[1])) !== norm(bare(r.t))) odd.push(id(r) + '  >>  ' + v[2] + '|' + v[1]); } } catch (e) { miss.push('ERR ' + id(r)); } if (k % 20 === 0) p.textContent = k + ' of ' + L.length; } }));
  p.textContent = 'DONE ' + ok + ' found, ' + miss.length + ' missing\n\nMISSING\n' + miss.sort().join('\n') + '\n\nTITLE DIFFERS\n' + odd.sort().join('\n');
});
}
