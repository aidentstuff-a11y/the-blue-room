// Album covers. Each record's sleeve is looked up in Deezer's public catalog (Apple's as a second try) when its row scrolls into view,
// and the answer is remembered on this device. The pictures are linked, never copied. No confident match = the spine colour stays.
// Open the page with ?covers to check every record at once.
{
const KEY = 'blue-room-covers-1', norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/[’'.]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
let mem = {}; try { mem = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
let saver; const save = () => { clearTimeout(saver); saver = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} }, 800); };
const FIX = { // "artist|title": better search words, or 0 where the catalogs only have a wrong sleeve
 'Bee Gees and Various Artists|Saturday Night Fever (soundtrack)': 'Bee Gees Saturday Night Fever original movie soundtrack', 'Ahmad Jamal|Ahmad Jamal at the Pershing': 'Ahmad Jamal But Not For Me at the Pershing',
 'Chet Baker|Chet Baker (Barclay 84017)': 0, 'Chet Baker|Chet Baker Quartet (Barclay 84009)': 0, 'Frank Sinatra|Frank Sinatra Collection': 0, "Lightnin' Hopkins|Lightnin'": 0, 'Miles Davis|Jack Johnson': 'Miles Davis A Tribute to Jack Johnson', 'Helen Merrill|Helen Merrill': 0,
 'Respighi; Reiner, Chicago Symphony|Pines of Rome / Fountains of Rome': 'Fritz Reiner Respighi Pines of Rome', 'Richard Strauss; Reiner, Chicago Symphony|Also Sprach Zarathustra': 'Fritz Reiner Strauss Also Sprach Zarathustra', 'Rimsky-Korsakoff; Reiner, Chicago Symphony|Scheherazade': 'Fritz Reiner Scheherazade',
 'The Wailing Wailers|The Wailing Wailers': 'The Wailers The Wailing Wailers', 'Various Artists|The Sound of Jazz': 0, "Eagles|Their Greatest Hits: Volumes 1 & 2": 'Eagles Their Greatest Hits 1971-1975', 'Leroy Vinnegar Sextet|Leroy Walks!': 'Leroy Vinnegar Leroy Walks', 'Clifford Jordan Quartet|Glass Bead Games': 'Clifford Jordan Glass Bead Games',
 'Merle Haggard & Willie Nelson|Poncho & Lefty': 'Merle Haggard Willie Nelson Pancho & Lefty', 'Taj Mahal & Ry Cooder|Get on Board: The Songs of Sonny Terry & Brownie McGhee': 'Taj Mahal Ry Cooder Get On Board', 'The Rolling Stones|El Mocambo 1977': 'The Rolling Stones Live at the El Mocambo', 'The Rolling Stones|From the Vault: Live in Leeds 1982': 'The Rolling Stones Live In Leeds',
 'Billy Joel|Live at Yankee Stadium, June 22 & 23, 1990': 'Billy Joel Live at Yankee Stadium', 'Bill Evans Trio|Bill Evans at Town Hall, Volume One': 'Bill Evans At Town Hall', 'Thelonious Monk|Genius of Modern Music, Volume One': 'Thelonious Monk Genius Of Modern Music', 'Bud Powell|Time Waits: The Amazing Bud Powell': 'Bud Powell Time Waits', 'Nat King Cole|Nat King Cole Sings Songs from "St. Louis Blues"': 'Nat King Cole St. Louis Blues',
 'Miles Davis & John Coltrane|The Final Tour: Paris, March 21, 1960': 'Miles Davis John Coltrane The Final Tour', "Son House|Father of Folk Blues": 'Son House Father of the Delta Blues', "Louis Armstrong|Satch Plays Fats: A Tribute to the Immortal Fats Waller": 'Louis Armstrong Satch Plays Fats', 'Walt Disney Presents|The Enchanted Tiki Room': 0, 'J.J. Johnson|The Eminent Jay Jay Johnson, Vol. 1': 'J.J. Johnson The Eminent Jay Jay Johnson',
 'Art Blakey & the Jazz Messengers|Meet You at the Jazz Corner of the World, Vol. 1': 'Art Blakey Meet You At The Jazz Corner Of The World', 'Art Blakey & the Jazz Messengers|Meet You at the Jazz Corner of the World, Vol. 2': 'Art Blakey Meet You At The Jazz Corner Of The World', 'Ornette Coleman|Genesis of Genius: The Contemporary Albums (box set)': 'Ornette Coleman Genesis of Genius', 'Jackie McLean|Destination... Out!': 'Jackie McLean Destination Out'
};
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
let rest = 0; // set when Apple asks for a break
async function apple(q) { if (Date.now() < rest) throw 0; await it(); const d = await jsonp('https://itunes.apple.com/search?entity=album&country=US&limit=12&term=' + encodeURIComponent(q), 'callback'); return (d.results || []).filter(x => x.artworkUrl100).map(x => ({ t: x.collectionName, a: x.artistName, p: x.artworkUrl100.replace(/\/[^/]*$/, '/') })); }
async function look(r) { let shy = 0; // -> [picture, matched title, matched artist] or 0
  const fix = FIX[r.a + '|' + r.t]; if (fix === 0 || (/visible/.test(r.t) && !fix)) return 0;
  const a = /^various/i.test(r.a) ? '' : r.a.split(/[;,]| & | with | and (?=the |his )| featuring | plus /i)[0].trim(), t = bare(r.t).split(' / ')[0];
  const near = x => words(r.a).some(w => w.length > 2 && !STOP.has(w) && words(x.a + ' ' + x.t).includes(w)) ? 2 : 0;
  const best = L => L.map(x => [fix ? near(x) : score(r, x.t, x.a), x]).filter(x => x[0] >= .8).sort((p, q) => q[0] - p[0])[0];
  let w; for (const [f, q] of fix ? [[deezer, fix], [apple, fix]] : [[deezer, (a + ' ' + t).trim()], ...(a ? [[deezer, 'artist:"' + a + '" album:"' + t + '"']] : []), [apple, (a + ' ' + t).trim()]]) { let L; try { L = await f(q); } catch (e) { if (f === deezer) throw e; rest = Date.now() + 60000; shy = 1; continue; } const b = best(L); if (b && (!w || b[0] > w[0])) w = b; if (w && w[0] >= .95) break; }
  if (!w && shy) return null; return w ? [w[1].p, w[1].t, w[1].a] : 0; // null = ask again another time
}
const src = (p, s) => p[0] === 'd' ? 'https://cdn-images.dzcdn.net/images/cover/' + p.slice(1) + '/' + s + 'x' + s + '-000000-80-0-0.jpg' : p + s + 'x' + s + 'bb.jpg';
const id = r => r.a + '|' + r.t, memo = r => { const f = FIX[id(r)]; return id(r) + (f === undefined ? '' : '#' + f); }, busy = {};
const find = r => { const k = memo(r); if (mem[k] !== undefined) return Promise.resolve(mem[k]); return busy[k] || (busy[k] = look(r).then(v => { if (v !== null) { mem[k] = v; save(); } return v; }).finally(() => delete busy[k])); };
let off = 0, live = 0; const line = [];
function pump() { while (live < 6 && line.length) { const [box, r] = line.pop(); if (!box.isConnected || Date.now() < off) continue; live++; find(r).then(v => paint(box, v), () => { off = Date.now() + 60000; }).finally(() => { live--; pump(); }); } }
function paint(box, v) { if (!v || box.firstChild) return; const m = new Image(); m.alt = ''; m.decoding = 'async'; m.onload = () => m.className = 'in'; m.onerror = () => m.remove(); m.src = src(v[0], 120); box.append(m); }
const eye = new IntersectionObserver(L => { for (const e of L) if (e.isIntersecting) { eye.unobserve(e.target); line.push([e.target, e.target.rec]); } pump(); }, { rootMargin: '300px' });
window.COVER = (box, r) => { box.rec = r; eye.observe(box); };
if (location.search === '?covers') addEventListener('load', async () => { // checking page
  const R = window.RECORDS, p = document.createElement('pre'); document.body.replaceChildren(p); document.body.style.cssText = 'display:block;overflow:auto;padding:12px;font:13px monospace'; const seen = new Set(), L = R.filter(r => !seen.has(id(r)) && seen.add(id(r))), miss = [], odd = []; let i = 0, ok = 0;
  await Promise.all(Array.from({ length: 6 }, async () => { while (i < L.length) { const k = i++, r = L[k]; try { const v = await find(r); if (!v) miss.push((v === null ? 'LATER ' : '') + id(r)); else { ok++; if (FIX[id(r)] || norm(bare(v[1])) !== norm(bare(r.t))) odd.push(id(r) + '  >>  ' + v[2] + '|' + v[1]); } } catch (e) { miss.push('ERR ' + id(r)); } if (k % 20 === 0) p.textContent = k + ' of ' + L.length; } }));
  p.textContent = 'DONE ' + ok + ' found, ' + miss.length + ' missing\n\nMISSING\n' + miss.sort().join('\n') + '\n\nTITLE DIFFERS\n' + odd.sort().join('\n');
});
}
