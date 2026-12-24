{
const $ = id => document.getElementById(id), T = window.THREE, PLACES = window.PLACES, RECS = window.RECORDS;
const place = Object.fromEntries(PLACES.map(p => [p.id, p])), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/[’'.]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const el = (t, s) => { const e = document.createElement(t); if (s !== undefined) e.textContent = s; return e; };

// ---------- data: give every record a slot in its row
let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
const base = {}, layout = p => { p.n = p.row.length; p.recs = []; p.row.forEach((e, k) => { if (e.r) { e.r.slot = k; e.r.s = p.id; e.r.f = p.n > 1 ? k / (p.n - 1) : 0; p.recs.push(e.r); } }); };
for (const p of PLACES) { // every spot is a row of slots; a slot without a record is one the videos didn't show clearly
  const rs = RECS.filter(r => r.s === p.id).sort((a, b) => a.f - b.f), n = Math.max(p.n, rs.length), row = Array.from({ length: n }, () => ({})); let last = -1;
  rs.forEach((r, i) => { r.oid = r.a + '|' + r.t + '|' + p.id; last = Math.min(n - (rs.length - i), Math.max(last + 1, Math.round(r.f * (n - 1)))); row[last].r = r; });
  p.kind = p.flat ? 'flat' : /^(pile|leaning)/.test(p.id) ? 'pile' : 'row'; p.t = p.w ? p.w / n : .004; base[p.id] = p.row = row;
}
// Changes made in the app are kept as a list of small steps, replayed on top of records.js. Each has an id that sorts by time, so every phone ends up the same.
// { i: id, d: device, r: record, to, at: 'first' | 'last' | 'after', x: neighbour } = move.  k: 'add' (plus v: details), 'edit' (v), 'del', 'play' (now on the stand and turntable), 'shelf' (put back), 'note' (n: the album's notes), or 'undo' (r = the step taken back).  s: 1 = already shared
const SAVE = 'blue-room-moves-1', store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); return true; } catch (e) { return false; } } };
let ops = [], kept = true, last = 0; const rand = n => Array.from({ length: n }, () => Math.floor(Math.random() * 36).toString(36)).join(''), dev = store.get('blue-room-device') || rand(6); store.set('blue-room-device', dev);
const stamp = () => { last = Math.max(Date.now(), last + 1); return last.toString(36).padStart(9, '0') + '-' + rand(5); }, IDS = /^[0-9a-z]{9}-[0-9a-z]{5}$/;
const text = (v, n) => String(v === undefined || v === null ? '' : v).slice(0, n).trim(), PICS = /^(d[0-9a-f]{32}|https:\/\/is\d-ssl\.mzstatic\.com\/[\w./%-]+)$/;
const tidy = v => { v = v || {}; const g = [].concat(v.g || []).filter(x => (window.GENRES || {})[x]), b = [].concat(v.b || []).filter(x => g.some(y => window.GENRES[y].includes(x))), o = { a: text(v.a, 160) || 'Unknown artist', t: text(v.t, 200) || 'Untitled', g, b }; if (PICS.test(v.p || '')) o.p = v.p; return o; };
const sound = o => { if (!o || !IDS.test(o.i) || typeof o.r !== 'string' || !(o.k === undefined || /^(add|edit|del|undo|play|shelf|note)$/.test(o.k)) || ((!o.k || o.k === 'add') && !place[o.to])) return null; const q = { i: o.i, d: text(o.d, 12), r: o.r.slice(0, 420) }; if (o.k) q.k = o.k; if (!o.k || o.k === 'add') { q.to = o.to; q.at = /^(first|after)$/.test(o.at) ? o.at : 'last'; if (o.x) q.x = text(o.x, 420); } if (/add|edit/.test(o.k)) q.v = tidy(o.v); if (o.k === 'note') q.n = String(o.n || '').slice(0, 2400); if (o.s) q.s = 1; return q; };
const order = () => { ops.sort((a, b) => a.i < b.i ? -1 : 1); if (ops.length) last = Math.max(last, parseInt(ops[ops.length - 1].i, 36) || 0); };
try { const v = JSON.parse(store.get(SAVE)); if (Array.isArray(v)) { v.forEach((o, n) => { if (o && !o.i) { o.i = (1e12 + n).toString(36).padStart(9, '0') + '-' + rand(5); o.d = dev; } }); ops = v.map(sound).filter(Boolean); order(); } } catch (e) {}
const keep = () => { kept = store.set(SAVE, JSON.stringify(ops)); };
const born = RECS.slice(), made = {}, SPINE = ['#f2ede2', '#2a2a2d', '#b8323a', '#35608f', '#d8c8a4', '#a7adb0', '#5d4c42', '#e9e2d3'];
born.forEach(r => { r.g = r.g || []; r.b = r.b || []; r.was = { a: r.a, t: r.t, g: r.g, b: r.b, u: r.u, p: undefined, n: '' }; });
const index = r => { const k = [r.a, r.t, r.g, r.b].join('|'); if (r.seen === k) return; r.seen = k; r.key = norm(r.a + ' ' + r.t); r.tags = new Set(norm([...r.g, ...r.b].join(' ')).split(' ')); r.sort = norm(r.a).replace(/^the /, '') + ' ' + norm(r.t); r.bits = [...new Set([...r.key.split(' '), ...r.tags])]; };
let on = null; // the record being played: { r, t: when it started }
function replay() {
  on = null;
  const off = new Set(ops.filter(o => o.k === 'undo').map(o => o.r)), live = new Map();
  for (const p of PLACES) { p.row = base[p.id].slice(); p.row.forEach(e => { if (e.r) { Object.assign(e.r, e.r.was); e.r.s = p.id; live.set(e.r.oid, e.r); } }); }
  const put = (o, e) => { const to = place[o.to].row, x = o.at === 'after' ? to.findIndex(q => q.r && q.r.oid === o.x) : -1; to.splice(o.at === 'first' ? 0 : x >= 0 ? x + 1 : to.length, 0, e); e.r.s = o.to; };
  const take = r => { const row = place[r.s].row; return row.splice(row.findIndex(e => e.r === r), 1)[0]; };
  for (const o of ops) {
    if (o.k === 'undo' || off.has(o.i)) continue; let r = live.get(o.r);
    if (o.k === 'add') { if (r || born.some(q => q.oid === o.r)) continue; r = made[o.r] = made[o.r] || { oid: o.r }; Object.assign(r, { u: 0, p: undefined, n: '' }, o.v); r.c = r.c || SPINE[[...o.r].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % SPINE.length]; r.e = r.e || { r, c: r.c }; put(o, r.e); live.set(o.r, r); continue; }
    if (!r) continue; if (o.k === 'note') { r.n = o.n; continue; } if (o.k === 'play') { on = { r, t: parseInt(o.i, 36) }; continue; } if (o.k === 'shelf') { if (on && on.r === r) on = null; continue; } if (o.k === 'del' && on && on.r === r) on = null; if (o.k === 'edit') Object.assign(r, { u: 0, p: undefined }, o.v); else if (o.k === 'del') { take(r); live.delete(o.r); } else put(o, take(r));
  }
  PLACES.forEach(layout); RECS.length = 0; for (const r of live.values()) { index(r); RECS.push(r); }
}
replay();
function commit(o) { ops.push(Object.assign({ i: stamp(), d: dev }, o)); keep(); replay(); share(); }
const latest = () => { const off = new Set(ops.filter(o => o.k === 'undo').map(o => o.r)), o = ops.filter(o => !/^(undo|play|shelf|note)$/.test(o.k) && !off.has(o.i)).pop(); return o && o.d === dev ? o : null; }; // the step that Undo would take back: only this phone's own
function takeBack(o) { if (HUB) commit({ k: 'undo', r: o.i }); else { ops = ops.filter(q => q !== o); keep(); replay(); } }

// ---------- sharing between phones: the same list of steps in a Firebase Realtime Database (address in config.js). Every phone connects by itself
const HUB = (window.SYNC || '').replace(/\/+$/, ''); let tap = null, busy = false, late = false, again = 0, slept = 0;
const room = q => HUB + '/catalog/ops.json' + (q || '');
const offline = v => { $('sync').hidden = !v; };
function hear(path, data) { // steps arriving from the database
  const all = path === '/', got = all ? data || {} : { [path.slice(1)]: data }, mine = new Map(ops.map(o => [o.i, o])); let fresh = 0;
  if (all) ops.forEach(o => { if (!got[o.i]) delete o.s; }); // never lose a step the database doesn't have
  for (const i in got) { if (mine.has(i)) { mine.get(i).s = 1; continue; } let o = null; try { o = sound(JSON.parse(got[i])); } catch (e) {} if (o && o.i === i) { o.s = 1; ops.push(o); fresh++; } }
  order(); keep(); if (fresh) { late = true; catchUp(true); } offline(false); share();
}
function listen() {
  if (!HUB) return; if (tap) tap.close(); clearTimeout(again); const t = tap = new EventSource(room());
  for (const k of ['put', 'patch']) t.addEventListener(k, e => { if (t !== tap) return; const m = JSON.parse(e.data); if (k === 'put') hear(m.path, m.data); else for (const i in m.data) hear('/' + i, m.data[i]); });
  const lost = () => { if (t !== tap) return; offline(true); clearTimeout(again); again = setTimeout(listen, 10000); }; t.onerror = lost; t.addEventListener('cancel', lost);
}
async function share() { // send steps the database doesn't have yet
  if (!HUB || busy) return; const L = ops.filter(o => !o.s).slice(0, 80); if (!L.length) return; busy = true; let ok = false;
  try { const r = await fetch(room('?print=silent'), { method: 'PATCH', body: JSON.stringify(Object.fromEntries(L.map(({ s, ...o }) => [o.i, JSON.stringify(o)]))) }); ok = r.ok; } catch (e) {} if (!ok) offline(true);
  busy = false; if (ok) { L.forEach(o => o.s = 1); keep(); share(); } else setTimeout(share, 15000);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) slept = Date.now(); else if (HUB && (Date.now() - slept > 20000 || !tap || tap.readyState !== 1)) listen(); }); addEventListener('online', listen);
function catchUp(show) { // show changes from other phones, but never in the middle of a move
  if (!late || mv) return; late = false; const r = sel && sel.rec, key = () => [r.s, r.slot, r.seen, !!on && on.r === r].join(), was = r && key(); replay(); PLACES.forEach(p => fill(p)); stage(); if (!show) return;
  if (r && !RECS.includes(r)) home(); else if (r && was !== key()) choose({ rec: r }); else { const y = $('list').scrollTop; draw(); $('list').scrollTop = y; if (r && !mv) glance(r); } fresher();
}

// on a phone the card sits between the room and the search box, so it never covers the row or an opening door
const slim = matchMedia('(max-width:860px)'), seat = () => (slim.matches ? document.querySelector('aside') : document.querySelector('main')).insertAdjacentElement(slim.matches ? 'afterbegin' : 'beforeend', $('card')); seat(); slim.addEventListener('change', seat);

// ---------- on a phone the panel is a sheet: half way up under the room, or pulled up with the room dimmed behind it
const sheet = (() => {
  const box = document.querySelector('aside'), list = $('list'), veil = $('veil'), root = document.documentElement, on = () => slim.matches, span = () => box.offsetHeight * 34 / 88; // how far down "half" sits; same numbers as in index.html
  let up = false, at = 0, timer = 0, fling = 0, moving = false;
  const show = (p, ms) => { at = p; const t = ms ? 'transform ' + ms + 'ms cubic-bezier(.2,.8,.2,1)' : 'none'; box.style.transition = t; box.style.transform = 'translate3d(0,' + p + 'px,0)'; veil.style.transition = ms ? 'opacity ' + ms + 'ms' : 'none'; veil.style.opacity = Math.max(0, 1 - p / span()); };
  const lift = () => { clearTimeout(timer); moving = true; const m = new DOMMatrix(getComputedStyle(box).transform); root.classList.remove('rest'); show(m.m42 || 0); return at; }; // take hold of it wherever it is
  const row = () => { const li = list.querySelector('[aria-current=true]'); if (!li) return; const room = list.clientHeight - (up || root.classList.contains('rest') ? 0 : span()), y = li.offsetTop - list.offsetTop; if (y < list.scrollTop || y + li.offsetHeight > list.scrollTop + room) list.scrollTo({ top: Math.max(0, y - 1), behavior: calm ? 'auto' : 'smooth' }); };
  function go(high, speed = 0) { // speed in px per ms
    if (!on()) return; if (!moving && high === up) return; const from = lift(), to = high ? 0 : span(); up = high; root.classList.toggle('up', up); $('grab').setAttribute('aria-expanded', up); box.offsetWidth;
    const ms = calm ? 0 : Math.round(Math.min(420, Math.max(200, Math.abs(speed) > .4 ? Math.abs(to - from) / Math.abs(speed) * 1.6 : 380))); show(to, ms); if (!up) row(); timer = setTimeout(() => { moving = false; box.style.transition = box.style.transform = veil.style.transition = veil.style.opacity = ''; root.classList.toggle('rest', !up); dirty = true; }, ms + 30);
  }
  function glideOn(v) { let t0 = performance.now(); const step = t => { const dt = Math.min(40, t - t0); t0 = t; list.scrollTop += v * dt; v *= Math.pow(.997, dt); fling = Math.abs(v) > .03 ? requestAnimationFrame(step) : 0; }; fling = requestAnimationFrame(step); }
  let g = null; // the finger: null, or { mode: undefined | 'no' | 'drag' }
  box.addEventListener('touchstart', e => { cancelAnimationFrame(fling); g = on() && e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, inList: list.contains(e.target), log: [] } : null; }, { passive: true });
  box.addEventListener('touchmove', e => {
    if (!g || g.mode === 'no') return; const t = e.touches[0], dx = t.clientX - g.x, dy = t.clientY - g.y;
    if (!g.mode) { if (!dx && !dy) return; const down = dy > 0; g.mode = Math.abs(dx) > Math.abs(dy) || !e.cancelable || (g.inList && (up ? !down || list.scrollTop > 0 : down && list.scrollTop > 0)) ? 'no' : 'drag'; if (g.mode === 'no') return; g.high = up; g.from = lift(); g.y = t.clientY; g.top = list.scrollTop; return e.preventDefault(); }
    e.preventDefault(); const D = span(); let p = g.from + dy; g.over = 0; if (p < 0) { if (g.inList) { g.over = -p; list.scrollTop = g.top - p; } p = 0; } if (p > D) p = D + (p - D) * .2; show(p); g.log.push([e.timeStamp, t.clientY]); if (g.log.length > 6) g.log.shift();
  }, { passive: false });
  const drop = e => {
    const f = g; g = null; if (!f || f.mode !== 'drag') return; const L = f.log.filter(q => e.timeStamp - q[0] < 110), a = L[0], b = L[L.length - 1], v = a && b[0] > a[0] ? (b[1] - a[1]) / (b[0] - a[0]) : 0, moved = at - f.from;
    if (f.over) { go(true); if (v < -.1) glideOn(-v); return; } go(Math.abs(v) > .25 ? v < 0 : f.high ? moved < 70 : moved < -45, v);
  };
  box.addEventListener('touchend', drop); box.addEventListener('touchcancel', drop);
  let quiet = 0; list.addEventListener('wheel', e => { if (!on() || moving || e.timeStamp < quiet) return; if (!up && e.deltaY > 0) go(true); else if (up && e.deltaY < -4 && list.scrollTop <= 0) go(false); else return; quiet = e.timeStamp + 700; }, { passive: true });
  $('grab').onclick = () => go(!up); veil.onclick = () => go(false); slim.addEventListener('change', () => { up = moving = false; clearTimeout(timer); box.style.cssText = veil.style.cssText = ''; root.classList.remove('up'); root.classList.add('rest'); });
  return { go, row, get calm() { return !on() || (!up && !moving); } };
})();

// ---------- scene
let scene, cam, ctl, ren, groups, pip, hero, mover, act = null, mv = null, meshes = {}, tween = null, sel = null, dirty = true, ghosts = new Set();
const PAL = ['#f2ede2', '#e9e2d3', '#f6f2ea', '#dcd5c6', '#2a2a2d', '#c9c3b6', '#efe8da', '#b8323a', '#3d3f45', '#a7adb0', '#d8c8a4', '#35608f', '#e6dfd0', '#5d4c42'];
const V = (x, y, z) => new T.Vector3(x, y, z);
function slotMatrix(p, k, out = 0) { // out = metres pulled toward the viewer
  const m = new T.Matrix4(), t = p.w ? Math.min(p.t, p.w / Math.max(1, p.n)) : .004; // a row closes up once it is full
  if (p.flat) { const ry = ((k * 37) % 11 - 5) * .025; return m.makeRotationY(ry).setPosition(p.p[0], p.p[1] - (p.id === 'speaker-l' ? 0 : 0) + (p.n - 1 - k) * .0045 + .002, p.p[2]); }
  const u = p.n > 1 ? k / (p.n - 1) : 0, lean = p.lean + ((p.lean2 === undefined ? p.lean : p.lean2) - p.lean) * u, yaw = (p.yaw || 0) * Math.PI / 180;
  const jit = ((k * 53) % 7 - 3) * .0012;
  const loc = new T.Matrix4().makeRotationZ(lean).setPosition((k + .5) * t, 0, -.1575 + jit + out); loc.multiply(new T.Matrix4().makeScale(t / p.t, p.size || 1, p.size || 1));
  return new T.Matrix4().makeRotationY(yaw).setPosition(...p.p).multiply(loc);
}
function fill(p, away) { // redraw a spot from its row; away = a record that is out of its slot
  if (!ren) return; const m = meshes[p.id], c = new T.Color(), none = new T.Matrix4().makeScale(0, 0, 0); m.count = Math.min(p.n, m.instanceMatrix.count);
  for (let k = 0; k < m.count; k++) { const e = p.row[k]; m.setMatrixAt(k, e.r && (e.r === away || (on && e.r === on.r)) ? none : slotMatrix(p, k)); m.setColorAt(k, c.set(e.c).convertSRGBToLinear()); }
  m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; (p.fronts || []).forEach(q => q.visible = !!p.row[0] && p.row[0].r === p.front && p.front !== away && !(on && on.r === p.front)); if (p.id === 'speaker-l') groups.stand.node.position.y = 1.02 + Math.max(0, p.n - 7) * .0045; ren.shadowMap.needsUpdate = true; dirty = true;
}
function build() {
  ren = new T.WebGLRenderer({ canvas: $('room'), antialias: true, alpha: true, preserveDrawingBuffer: !!window.TESTING }); ren.outputEncoding = T.sRGBEncoding; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; ren.shadowMap.autoUpdate = false;
  ren.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  scene = new T.Scene(); cam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 40);
  const sky = new T.HemisphereLight(0xfff3e0, 0x6a5a50, .62); scene.add(sky);
  const sun = new T.DirectionalLight(0xffe6c4, .85); sun.position.set(-2.4, 6, 6.4); sun.target.position.set(.2, .4, 2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -4.2, right: 4.2, top: 4.2, bottom: -4.2, near: 1, far: 14 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .012; scene.add(sun, sun.target);
  const lamp = new T.PointLight(0xffa040, .22, 1.4); lamp.position.set(2.55, .95, 1.4); scene.add(lamp);
  scene.userData.redraw = () => dirty = true; groups = window.buildRoom(scene, T); lamps(sky, sun, lamp);
  // records as instances
  for (const p of PLACES) {
    const t = p.flat ? .004 : p.t * .86, g = p.flat ? new T.BoxGeometry(.315, t, .315) : new T.BoxGeometry(t, .315, .315); if (!p.flat) g.translate(0, .1575, 0);
    const n = base[p.id].length, m = new T.InstancedMesh(g, new T.MeshStandardMaterial({ roughness: .6 }), n + 150), pal = p.flat ? ['#4a4d52', '#b8323a', '#8f8c86', '#2a2a2d', '#6b5a4e', '#7d8a92'] : PAL;
    base[p.id].forEach((e, k) => { e.c = (e.r && e.r.c) || (p.id === 'unit-top' ? (k / n < .5 ? ['#1d1d20', '#26262a', '#3a3b40', '#17171a', '#4a4b50'][k % 5] : PAL[Math.floor(rnd() * PAL.length)]) : pal[Math.floor(rnd() * pal.length)]); if (e.r) e.r.c = e.c; });
    m.setColorAt(0, new T.Color()); m.castShadow = m.receiveShadow = true; scene.add(m); meshes[p.id] = m; m.userData.p = p;
  }
  // plain colour-block sleeves on the outward-facing records
  const sleeve = (pl, k, blocks) => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'); for (const [f, x, y, w, h, round] of blocks) { c.fillStyle = f; if (round) { c.beginPath(); c.arc(x, y, w, 0, 7); c.fill(); } else c.fillRect(x, y, w, h); } const tx = new T.CanvasTexture(cv); tx.encoding = T.sRGBEncoding; const q = new T.Mesh(new T.PlaneGeometry(.31, .31), new T.MeshStandardMaterial({ map: tx, roughness: .5 })); q.rotation.y = -Math.PI / 2; const h = new T.Group(); h.add(q); q.position.set(-.004, .1575, 0); h.applyMatrix4(slotMatrix(place[pl], k)); scene.add(h); (place[pl].fronts = place[pl].fronts || []).push(q); place[pl].front = base[pl][0].r; };
  sleeve('pile-1', 0, [['#b5452a', 0, 0, 128, 128], ['#e08a4a', 34, 40, 24, 0, 1], ['#7a2318', 84, 92, 26, 0, 1], ['#f7e6cf', 58, 22, 56, 9]]);
  sleeve('pile-2', 0, [['#6f9ed0', 0, 0, 128, 128], ['#e9eef2', 48, 78, 24, 0, 1], ['#e9eef2', 82, 84, 28, 0, 1], ['#6f8a4a', 0, 110, 128, 18], ['#f2d21f', 12, 12, 104, 34]]);
  sleeve('leaning', 0, [['#22314e', 0, 0, 128, 128], ['#7d1f3f', 0, 0, 34, 128], ['#e4ab3c', 62, 0, 34, 90], ['#f2efe6', 16, 82, 78, 10], ['#f2efe6', 16, 98, 60, 10]]);
  sleeve('leaning-2', 0, [['#4a2a1e', 0, 0, 128, 128], ['#d9b7a4', 58, 40, 24, 0, 1], ['#b56a48', 54, 70, 22, 0, 1], ['#f0cf3a', 86, 14, 36, 11], ['#f0cf3a', 90, 30, 32, 11]]);
  { const g = groups.piles; for (const id of ['pile-1', 'pile-2']) { g.node.add(meshes[id]); place[id].fronts.forEach(q => g.node.attach(q)); g.mats.push(meshes[id].material, ...place[id].fronts.map(q => q.material)); } g.mats.forEach(m => { m.userData.o = 1; m.userData.t = false; m.userData.d = true; }); for (const id of ['pile-1', 'pile-2']) meshes[id].material.userData.inst = 1; }
  for (const [id, gr] of [['speaker-l', 'speakerL'], ['speaker-r', 'speakerR']]) { groups[gr].node.add(meshes[id]); const m = meshes[id].material; m.userData = { o: 1, t: false, d: true }; groups[gr].mats.push(m); }

  mover = new T.Mesh(new T.BoxGeometry(.009, .315, .315).translate(0, .1575, 0), new T.MeshStandardMaterial({ roughness: .5, emissive: 0xff4a10, emissiveIntensity: .22 })); mover.visible = false; mover.matrixAutoUpdate = false; scene.add(mover);
  turntable(); PLACES.forEach(p => fill(p)); stage();

  // the pip
  pip = new T.Group(); const hot = new T.MeshBasicMaterial({ color: 0xff2208, depthTest: false, transparent: true }), white = new T.MeshBasicMaterial({ color: 0xfff3d6, depthTest: false, transparent: true });
  const cone = new T.Mesh(new T.ConeGeometry(.036, .12, 16), hot), core = new T.Mesh(new T.SphereGeometry(.018, 14, 10), white), head = new T.Mesh(new T.SphereGeometry(.042, 18, 14), hot), rim = new T.Mesh(new T.ConeGeometry(.049, .15, 16), white), rimh = new T.Mesh(new T.SphereGeometry(.053, 18, 14), white); for (const o of [cone, rim]) { o.rotation.x = -Math.PI / 2; } cone.position.z = .075; rim.position.z = .068; head.position.z = rimh.position.z = .145; core.position.z = .19;
  const halo = new T.Sprite(new T.SpriteMaterial({ map: (() => { const x = glowMap(128, [[0, [255, 120, 40, 242]], [.25, [255, 96, 30, 140]], [1, [255, 70, 10, 0]]]); x.encoding = T.sRGBEncoding; return x; })(), depthTest: false, transparent: true })); halo.position.z = .13;
  pip.add(halo, rim, rimh, cone, head, core); [halo, rim, rimh, cone, head, core].forEach((o, i) => o.renderOrder = 20 + i); pip.userData = { halo }; pip.visible = false; scene.add(pip);
  pip.light = new T.PointLight(0xff6a20, 0, 1.1); scene.add(pip.light);
  hero = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: 0xff3a0c })); hero.matrixAutoUpdate = false; hero.visible = false; scene.add(hero);
  ctl = new T.OrbitControls(cam, $('room')); ctl.enableDamping = !calm; ctl.dampingFactor = .08; ctl.minPolarAngle = .3; ctl.maxPolarAngle = Math.PI / 2; ctl.minZoom = .14; ctl.maxZoom = 5; ctl.addEventListener('change', () => dirty = true); ctl.addEventListener('start', () => tween = null);
  // tap a row in the room to browse it
  let dn = null; const cv = $('room'); cv.addEventListener('pointerdown', e => dn = [e.clientX, e.clientY]); cv.addEventListener('pointerup', e => { if (!dn || Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) > 6) return; if (touchStand(e)) return; const b = cv.getBoundingClientRect(), ray = new T.Raycaster(); ray.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam); const hit = ray.intersectObjects(Object.values(meshes))[0]; if (!hit) return; const p = hit.object.userData.p; if (mv) { if (mv.step === 'area') open(mv.r, areaOf(p)); else if (mv.step === 'pick' && p.id !== mv.r.s) send(p); return; } if (p.door && !door[p.door].to) return choose({ spot: p }); let best = null; p.recs.forEach(r => { if (!best || Math.abs(r.slot - hit.instanceId) < Math.abs(best.slot - hit.instanceId)) best = r; }); best && Math.abs(best.slot - hit.instanceId) < 3 ? choose({ rec: best }) : choose({ spot: p }); });
  new ResizeObserver(size).observe($('room').parentNode); size(); $('wait').hidden = true; loop(0);
}
// a round glow as plain pixels. (Safari on iPhone slightly scrambles anything read back from a canvas, which shows up as coloured specks in a soft glow)
const glowMap = (n, stops) => { const d = new Uint8Array(n * n * 4), m = (n - 1) / 2; for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i += 4) { const r = Math.min(1, Math.hypot(x - m, y - m) / (m - .5)); let k = 1; while (k < stops.length - 1 && r > stops[k][0]) k++; const [a, p] = stops[k - 1], [b, q] = stops[k], t = Math.min(1, Math.max(0, (r - a) / (b - a))); for (let c = 0; c < 4; c++) d[i + c] = Math.round(p[c] + (q[c] - p[c]) * t); } const x = new T.DataTexture(d, n, n, T.RGBAFormat); x.magFilter = T.LinearFilter; x.minFilter = T.LinearMipmapLinearFilter; x.generateMipmaps = true; x.needsUpdate = true; return x; };
// ---------- the small lights: turntable lamp, donut lamp, wire floor lamp and Christmas tree. night runs from 0 (as by day) to 1 (only these are on)
let night = 0, nightTo = 0, lit = null, touched = performance.now(); for (const k of ['pointerdown', 'wheel', 'keydown', 'touchstart']) addEventListener(k, () => touched = performance.now(), { passive: true, capture: true });
function lamps(sky, sun, dayLamp) {
  const L = [], add = (gr, x, y, z, col, power, reach, shade) => { const l = new T.PointLight(col, 0, reach, 1.6); l.position.set(x, y, z); if (shade) { l.castShadow = true; l.shadow.mapSize.set(512, 512); l.shadow.camera.near = .03; l.shadow.camera.far = reach; l.shadow.bias = -.004; l.shadow.normalBias = .012; l.shadow.radius = 3; } l.userData = { gr, power }; l.visible = false; scene.add(l); L.push(l); };
  add('unit', .2, 1.23, .13, 0xffe2b4, 1.7, 1.7, 1); add('crates', 2.66, .9, 1.42, 0xff7a1c, 1.9, 2.5, 1); add('table', .27, 1.5, 4.62, 0xffc078, 2.3, 4.8, 1); add('holiday', -1.3, .95, 1.85, 0xff9a78, .8, 2.3); add('holiday', -1.93, 2.36, 1.2, 0xffd890, .75, 1.7);
  const C = groups.table.candle; add('table', C.at[0], C.at[1] + .02, C.at[2], 0xff9a45, .8, 1.5, 1); const fire = L[L.length - 1];
  // soft round glow, drawn as light added on top
  const tx = glowMap(128, [[0, 1], [.12, .75], [.3, .3], [.6, .07], [1, 0]].map(([k, o]) => [k, [255, 255, 255, 255 * o]]));
  const H = [], halo = (gr, x, y, z, w, col, o) => { const q = new T.Sprite(new T.SpriteMaterial({ map: tx, color: col, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); q.position.set(x, y, z); q.scale.setScalar(w); q.userData = { gr, o }; q.visible = false; q.renderOrder = 6; scene.add(q); H.push(q); };
  halo('unit', .2, 1.235, .1, .42, 0xffe6bd, .8); halo('crates', 2.72, .79, 1.375, .8, 0xff9a30, .55); halo('table', .27, 1.45, 4.62, .95, 0xffcf90, .6); halo('holiday', -1.93, 2.34, 1.13, .75, 0xffd080, .8); halo('table', ...C.at, .34, 0xff9a3c, .42); const glow = H[H.length - 1];
  // coloured bulbs wound around the tree
  const p = [], k = [], col = ['#ff3a4a', '#ffb428', '#2fd0ff', '#39e07a', '#ff62c8', '#4a78ff', '#ffd98a'], at = []; for (let i = 0; i < 10; i++) { const r = .54 * (1 - i / 10.6), m = Math.round(4 + 22 * r / .54); for (let b = 0; b < m; b++) { const t = .015 + .1 * ((b * .618 + i * .3) % 1), a = b / m * 6.2832 + i * .9, w = r * (1 - t / .32) * (1 + .1 * Math.sin(a * 6.5 + i)) + .012; at.push([a, .34 + i * .185 + t, w]); } }
  at.forEach(([t, y, r], i) => { p.push(-1.93 + Math.sin(t) * r, y, 1.12 + Math.cos(t) * r); const q = new T.Color(col[(i * 5 + (i >> 2)) % col.length]).convertSRGBToLinear(); k.push(q.r, q.g, q.b); });
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(p, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(k, 3));
  const dots = [[.17, .4], [.06, 1]].map(([w, o]) => { const q = new T.Points(geo, new T.PointsMaterial({ map: tx, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, sizeAttenuation: false })); q.userData = { gr: 'holiday', o, w }; q.visible = false; q.renderOrder = 6; scene.add(q); return q; });
  const A = h => new T.Color(h), glowing = gr => groups[gr].mats.filter(m => m.vertexColors && m.emissive.getHex()), day = 0x9a4a10;
  lit = { set(u) { // u = how far into the evening
    sky.intensity = .62 + (.155 - .62) * u; sky.color.copy(A(0xfff3e0)).lerp(A(0xb9b6d8), u); sky.groundColor.copy(A(0x6a5a50)).lerp(A(0x4a3c46), u); sun.intensity = .85 + (.07 - .85) * u; sun.color.copy(A(0xffe6c4)).lerp(A(0x9db2ff), u); dayLamp.intensity = .22 * (1 - u);
    const on = gr => u && !ghosts.has(gr) && (gr !== 'holiday' || showHoli); for (const l of L) { l.visible = u > 0; l.intensity = l.userData.power * u * (l.userData.gr !== 'holiday' || on('holiday') ? 1 : 0); } for (const h of [...H, ...dots]) { h.visible = !!on(h.userData.gr); h.material.opacity = h.userData.o * u; }
    for (const [gr, c] of [['crates', 0xd8500a], ['holiday', 0xffc870]]) for (const m of glowing(gr)) { m.emissive.copy(A(day)).lerp(A(c), u); m.emissiveIntensity = .55 + .45 * u; } const b = groups.table.bulb; b.emissiveIntensity = .08 + .92 * u; C.flame.visible = !!on('table'); C.wax.emissiveIntensity = .62 * u; dirty = true;
  }, flicker(now) { // a gentle waver, about ten times a second; it rests half a minute after the last touch to save battery
    if (!C.flame.visible || now - lit.last < 95 || now - touched > 30000) return; lit.last = now; const t = now / 1000, w = Math.sin(t * 7.3) * .5 + Math.sin(t * 11.9 + 1) * .3 + Math.sin(t * 3.1 + 2) * .4;
    fire.intensity = fire.userData.power * night * (1 + w * .09); glow.material.opacity = glow.userData.o * night * (1 + w * .08); C.flame.scale.set(1 - w * .05, 1 + w * .13, 1 - w * .05); C.flame.rotation.z = Math.sin(t * 2.3) * .07; dirty = true;
  }, last: 0, zoom() { if (night) for (const q of dots) q.material.size = q.userData.w * $('room').height / 2 * cam.zoom; } };
}
function lights(on) { nightTo = on ? 1 : 0; $('lite').setAttribute('aria-checked', on); document.documentElement.classList.toggle('night', on); document.querySelector('meta[name=theme-color]').content = on ? '#17161c' : '#f5eedd'; if (!ren) return; if (on) { lit.set(Math.max(night, .001)); ren.shadowMap.needsUpdate = true; } if (calm) lit.set(night = nightTo); dirty = true; }
// Isometric camera: parallel lines stay parallel. A view is [turn, tilt, target, half], where half = half the visible height in metres.
const RAD = Math.PI / 180, ISO = [-45 * RAD, 36 * RAD], FAR = 14;
const dirOf = (a, e) => V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
let asp = 1;
function size() { const b = $('room').parentNode.getBoundingClientRect(); if (!b.width || !b.height) return; ren.setSize(b.width, b.height, false); asp = b.width / b.height; cam.left = -asp; cam.right = asp; cam.updateProjectionMatrix(); if (mv && mv.stand) go(...standView(), true); else if (mv && /place|in|back/.test(mv.step)) { if (mv.eye) frame(...mv.eye, true); } else if (mv && mv.area) go(...areaView(mv.area), true); else if (!sel || mv) go(...homeView(), true); else focus(true); dirty = true; }
function homeView() { // fit the floor and the two far walls to the window
  const [a, e] = ISO, R = V(Math.cos(a), 0, -Math.sin(a)), U = dirOf(a, e).cross(R), t = V(.4, .5, 2.4), P = [[-2.5, -.1, -.1], [-2.5, -.1, 4.95], [3.11, -.1, 4.95], [3.11, -.1, -.1], [-2.5, 2.49, -.1], [3.11, 2.49, -.1], [3.11, 2.49, 4.95]].map(p => V(...p).sub(t));
  const x = P.map(p => p.dot(R)), y = P.map(p => p.dot(U)), x0 = Math.min(...x), x1 = Math.max(...x), y0 = Math.min(...y), y1 = Math.max(...y), h = Math.max((y1 - y0) / 2 * 1.1, (x1 - x0) / 2 / asp * 1.05);
  return [a, e, t.addScaledVector(R, (x0 + x1) / 2).addScaledVector(U, (y0 + y1) / 2 + h * (slim.matches ? 0 : .035)), h];
}
// walls between the camera and the room are hidden, so you always look in
function walls() { const x = cam.position.x - ctl.target.x, z = cam.position.z - ctl.target.z; for (const [n, on] of [['shelfWall', z > 0], ['windowWall', x < 0], ['sofaWall', z < 0]]) if (groups[n].node.visible !== on) { groups[n].node.visible = on; dirty = true; } }
function put(a, e, t, h) { ctl.target.copy(t); cam.position.copy(t).addScaledVector(dirOf(a, e), FAR); cam.zoom = 1 / h; cam.updateProjectionMatrix(); ctl.update(); dirty = true; }
function go(a, e, t, h, now) {
  if (now || calm) { tween = null; put(a, e, t, h); return; }
  const a0 = ctl.getAzimuthalAngle(); a = a0 + Math.atan2(Math.sin(a - a0), Math.cos(a - a0)); // shortest way round
  tween = { a0, e0: Math.PI / 2 - ctl.getPolarAngle(), t0: ctl.target.clone(), h0: 1 / cam.zoom, a, e, t, h, s: performance.now() };
}
function ghost(names) { ghosts = new Set(names); if (ghosts.has('speakerL')) ghosts.add('stand'); for (const n in groups) { const on = ghosts.has(n); groups[n].mats.forEach(m => { m.transparent = on || m.userData.t; m.opacity = on ? (m.userData.inst ? .02 : Math.min(.06, m.userData.o)) : m.userData.o; m.depthWrite = on ? false : m.userData.d; m.needsUpdate = true; }); groups[n].node.traverse(o => { if (o.isMesh) { if (o.userData.cs === undefined) o.userData.cs = o.castShadow; o.castShadow = o.userData.cs && !on; } }); } if (night || nightTo) lit.set(night); ren.shadowMap.needsUpdate = true; dirty = true; }
// the two unit doors: the slatted one slides up, the rattan one folds down
const door = { tambour: { u: 0, to: 0, g: 'doorTambour' }, rattan: { u: 0, to: 0, g: 'doorRattan' } };
function doors(open, now) { for (const n in door) { const d = door[n]; d.to = n === open ? 1 : 0; if ((now || calm) && d.u !== d.to) moveDoor(d, d.to); else if (d.u !== d.to) { d.from = d.u; d.s = performance.now(); } } }
function moveDoor(d, u) { d.u = u; groups[d.g].set(u); ren.shadowMap.needsUpdate = true; dirty = true; }
function focus(now) { if (playing(sel.rec)) return showStand(now); const p = sel.spot || place[sel.rec.s]; frame(p, sel.rec ? sel.rec.slot : Math.max(0, Math.floor((p.n - 1) / 2)), !!sel.rec, now); }
function tipOf(p, m) { return p.flat ? V(0, .004, 0).applyMatrix4(m) : V(0, p.kind === 'pile' ? .318 : p.door ? .2 : .285, p.kind === 'pile' ? 0 : .16).applyMatrix4(m); }
function frame(p, k, one, now) { // turn the camera to slot k of a spot; one = light up that record
  const m = slotMatrix(p, k, one && !p.flat ? .035 : 0), yaw = (p.yaw || 0) * Math.PI / 180, pile = p.kind === 'pile';
  // where the pip touches, and which way it points
  const tip = tipOf(p, m); let dir;
  if (p.flat) { dir = V(-.05, 1, .35); }
  else if (pile) { dir = V(-.3, 1, .25); }
  else if (p.door) { dir = V(.4, 1, .3); }
  else { dir = V(.12, 1, .5).applyAxisAngle(V(0, 1, 0), yaw); }
  dir.normalize(); pip.position.copy(tip); pip.quaternion.setFromUnitVectors(V(0, 0, 1), dir); pip.userData.tip = tip; pip.userData.dir = dir; pip.visible = true; pip.light.position.copy(tip).addScaledVector(dir, .16); pip.light.intensity = .05;
  hero.visible = !!one; if (one) hero.matrix.copy(m).multiply(p.flat ? new T.Matrix4().makeScale(.318, .0052, .318) : new T.Matrix4().makeTranslation(0, .1575, 0).multiply(new T.Matrix4().makeScale(Math.max(.0055, p.t), .317, .317)));
  const h = p.dist * .62 * (asp < 1.2 ? 1.1 : 1);
  doors(p.door, now); ghost(p.ghost || []); go(p.turn === undefined ? ISO[0] : p.turn * RAD, ISO[1], tip.clone().add(V(0, (slim.matches ? -.06 : -.26) * h, 0)), h, now);
}
function loop(t) {
  requestAnimationFrame(loop);
  if (tween) { const w = tween, u = Math.min(1, (performance.now() - w.s) / 1100), k = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2, mix = (p, q) => p + (q - p) * k; put(mix(w.a0, w.a), mix(w.e0, w.e), w.t0.clone().lerp(w.t, k), w.h0 * Math.pow(w.h / w.h0, k)); if (u === 1) tween = null; }
  for (const n in door) { const d = door[n]; if (d.u !== d.to) { const k = Math.min(1, Math.max(0, performance.now() - d.s - (d.to ? 350 : 0)) / 900), e = k < .5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k); moveDoor(d, k === 1 ? d.to : d.from + (d.to - d.from) * e); } }
  if (act) { const a = act, k = a.ms ? Math.min(1, Math.max(0, performance.now() - a.s) / a.ms) : 1; a.fn(k < .5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k)); dirty = true; if (k === 1) { if (act === a) act = null; a.ok(); } }
  if (night !== nightTo) { night = nightTo > night ? Math.min(1, night + .03) : Math.max(0, night - .03); lit.set(night); }
  if (night && !calm && sheet.calm) lit.flicker(performance.now());
  spin(performance.now()); ctl.update(); walls(); if (dirty) { spots(); tag(); lit.zoom(); }
  if (pip.visible && !document.hidden) { const w = calm ? 0 : Math.sin(t / 260), k = Math.min(3.4, Math.max(.5, 1.45 / cam.zoom)); pip.scale.setScalar(k); pip.position.copy(pip.userData.tip).addScaledVector(pip.userData.dir, (.012 + .014 * (w + 1)) * k); pip.userData.halo.scale.setScalar(.27 + .05 * w); if (!calm && sheet.calm) dirty = true; }
  if (dirty && !window.HOLD) { ren.render(scene, cam); dirty = false; }
}
window.VF = { stand() { const b = $('room').getBoundingClientRect(), v = V(0, .1575, 0).applyMatrix4(inSleeve()).project(cam); return [b.left + (v.x + 1) / 2 * b.width, b.top + (1 - v.y) / 2 * b.height]; }, deck: u => { deck(u); ren.render(scene, cam); }, state: () => ({ turn: +(ctl.getAzimuthalAngle() / RAD).toFixed(1), tilt: +(90 - ctl.getPolarAngle() / RAD).toFixed(1), zoom: +cam.zoom.toFixed(3), at: ctl.target.toArray().map(v => +v.toFixed(2)) }), step(q) { if (q) choose(q); else doors(null, true); tween = null; if (sel) focus(true); else if (ctl) go(...homeView(), true); walls(); lit.zoom(); ren.render(scene, cam); }, view(a, e, t, h) { go(a * RAD, e * RAD, V(...t), h, true); walls(); lit.zoom(); ren.render(scene, cam); }, place, lamps(u) { night = nightTo = u; lit.set(u); lit.zoom(); ren.shadowMap.needsUpdate = true; } };

// ---------- list and card
let tab = 'album', showHoli = true, genre = null, sub = null; // genre and sub are the filter used on the By genre tab
const GENRES = window.GENRES || {}, inGenre = (r, g, b) => (!g || r.g.includes(g)) && (!b || r.b.includes(b));
const words = f => f < .06 ? 'at the far left end' : f < .28 ? 'toward the left end' : f < .44 ? 'a little left of the middle' : f < .57 ? 'near the middle' : f < .73 ? 'a little right of the middle' : f < .94 ? 'toward the right end' : 'at the far right end';
const nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
function item(title, sub, right, col, fn, cur, rec) { const li = el('li'), b = el('button'), i = el('i'), d = el('div'); i.style.background = col; d.append(el('b', title), el('span', sub)); b.append(i, d, el('em', right || '')); b.onclick = fn; li.append(b); if (cur) li.setAttribute('aria-current', 'true'); if (rec) { li.className = 'rec'; window.COVER && COVER(i, rec); } return li; }
const bySort = (a, b) => a.sort < b.sort ? -1 : 1, many = n => n + (n === 1 ? ' record' : ' records');
let loose = false; // true when the list shows close spellings
function gap(a, b, max) { // how many typing slips turn a into b, or into the start of b
  if (Math.abs(a.length - b.length) > max && b.length < a.length) return 9; let p2 = null, p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const c = [i]; let lo = i; for (let k = 1; k <= b.length; k++) { let v = Math.min(p[k] + 1, c[k - 1] + 1, p[k - 1] + (a[i - 1] === b[k - 1] ? 0 : 1)); if (p2 && k > 1 && a[i - 1] === b[k - 2] && a[i - 2] === b[k - 1]) v = Math.min(v, p2[k - 2] + 1); c[k] = v; lo = Math.min(lo, v); } if (lo > max) return 9; p2 = p; p = c; }
  return Math.min(p[b.length], a.length > 3 ? Math.min(...p.slice(Math.max(1, a.length - 1))) + .4 : 9);
}
function guess(q, pool) { // nearest spellings, best first
  const W = q.filter(w => !/^(the|a|an|and|of|by|in|on|to|with|record|album|vinyl)$/.test(w)), memo = {}; if (!W.length) return [];
  const cost = (w, r) => { if (r.key.includes(w)) return 0; const max = w.length < 3 ? 0 : w.length < 6 ? 1 : w.length < 10 ? 2 : 3; let lo = 9; for (const b of r.bits) { const k = w + ' ' + b, d = memo[k] === undefined ? memo[k] = gap(w, b, max) : memo[k]; if (d <= max + .4 && d < lo) lo = d; } return lo; };
  const L = []; for (const r of pool) { let sum = 0, miss = 0; for (const w of W) { const c = cost(w, r); if (c === 9) miss++; else sum += c; } if (!miss || (W.length > 2 && miss === 1)) L.push([sum + miss * 3, r]); }
  L.sort((x, y) => x[0] - y[0] || bySort(x[1], y[1])); return L.filter(x => x[0] <= L[0][0] + .5).slice(0, 80).map(x => x[1]);
}
function matches() { // title and artist hits first, then records that match through a genre word such as "bossa" or "fusion", then close spellings
  const q = norm($('q').value).split(' ').filter(Boolean), pool = tab === 'genre' ? RECS.filter(r => inGenre(r, genre, sub)) : RECS;
  const name = r => q.every(w => r.key.includes(w)), wide = r => q.every(w => r.key.includes(w) || r.tags.has(w)), starts = r => q.every(w => (' ' + r.key).includes(' ' + w)), hit = pool.filter(name).sort(bySort), L = [...hit.filter(starts), ...hit.filter(r => !starts(r)), ...pool.filter(r => !name(r) && wide(r)).sort(bySort)];
  loose = false; if (L.length || !q.length) return L; const M = guess(q, pool); loose = M.length > 0; return M;
}
function chip(text, on, fn) { const b = el('button', text); b.setAttribute('aria-pressed', on); b.onclick = fn; return b; }
function pickGenre(g, b) { tab = 'genre'; genre = g; sub = b || null; $('q').value = ''; draw(); $('list').scrollTop = 0; }
function genreBar() { // back button plus subgenre chips; it scrolls away with the list
  const li = el('li'), n = b => RECS.filter(r => inGenre(r, genre, b)).length, subs = GENRES[genre] || []; li.className = 'chips';
  const back = chip('‹ All genres', false, () => pickGenre(null)); back.className = 'back'; li.append(back);
  if (subs.length) li.append(chip('All ' + n(), !sub, () => pickGenre(genre)), ...subs.map(b => chip(b + ' ' + n(b), sub === b, () => pickGenre(genre, sub === b ? null : b)))); return li;
}
function draw() {
  if (mv && mv.step === 'area') { $('list').replaceChildren(...AREAS.map(a => item(a.name, a.hint, a.of.filter(i => i !== mv.r.s).length + ' spots', '#ff5a1f', () => open(mv.r, a)))); return; }
  if (mv && mv.step === 'pick') { $('list').replaceChildren(...PLACES.filter(p => p.id !== mv.r.s && mv.area.of.includes(p.id)).map(p => item(p.name, p.hint, p.recs.length, '#ff5a1f', () => send(p)))); return; }
  const q = $('q').value.trim(), out = [], cur = sel && sel.rec; $('clear').hidden = !q; for (const t of ['album', 'place', 'genre']) $('t-' + t).setAttribute('aria-pressed', tab === t);
  if (tab === 'place' && !q) {
    for (const p of PLACES) { out.push(item(p.name, p.hint, p.recs.length || '', p.recs.length ? '#ff5a1f' : '#8aa0a3', () => choose({ spot: p }), sel && sel.spot === p)); if (sel && sel.spot === p) p.recs.forEach(r => out.push(item(r.t, r.a, '', r.c, () => choose({ rec: r }), false, r))); }
    $('count').textContent = PLACES.length + ' spots in the room. Number shows records cataloged there.';
  } else if (tab === 'genre' && !genre && !q) {
    const L = Object.keys(GENRES).map(g => [g, RECS.filter(r => r.g.includes(g)).length]).sort((a, b) => b[1] - a[1]);
    for (const [g, n] of L) { const subs = GENRES[g]; out.push(item(g, subs.length > 3 ? subs.slice(0, 3).join(', ') + ' and more' : subs.join(', '), n, '#ff5a1f', () => pickGenre(g))); }
    $('count').textContent = L.length + ' genres. A record can be in more than one.';
  } else {
    const m = matches(), inG = tab === 'genre' && genre; if (inG) out.push(genreBar());
    m.forEach(r => out.push(item(r.t, r.a, '', r.c, () => choose({ rec: r }), cur === r, r)));
    $('count').textContent = inG ? (sub || genre) + ': ' + many(m.length) + (q ? ' found' : '') : q ? many(m.length) + ' found' : 'Sorted by artist'; if (loose) $('count').textContent = 'No exact match. Closest ' + (m.length === 1 ? 'spelling' : 'spellings');
    if (!m.length) out.push(Object.assign(el('li', 'No match for “' + q + '”' + (inG ? ' in ' + (sub || genre) : '') + '. Try one word from the title or just the last name. It may also be on a spine the videos didn’t show clearly.'), { className: 'none' }), item('Add it to the catalog', 'New record, or one that was missed', '', '#ff5a1f', () => form(null, q)));
  }
  $('list').replaceChildren(...out);
}
const whereIs = r => { const p = place[r.s]; return [el('b', p.name), document.createTextNode(p.flat ? (r.slot ? ', ' + nth(r.slot + 1) + ' from the top. ' : ', on top. ') + p.hint + '.' : p.kind !== 'row' ? (r.slot ? ', ' + nth(r.slot + 1) + ' from the front. ' : ', front cover. ') + p.hint + '.' : ', ' + words(r.f) + '.')]; };
const besides = r => { const L = place[r.s].recs, i = L.indexOf(r), ok = x => !/visible/.test(x.t); return [L.slice(0, i).reverse().find(ok), L.slice(i + 1).find(ok)]; }; // nearest readable spines, left and right
function choose(s) {
  dropMove(); catchUp(); $('shelve').hidden = true; if (s.rec && !RECS.includes(s.rec)) return home();
  const was = $('list').scrollTop; sel = s; draw(); $('list').scrollTop = was; const p = s.spot || place[s.rec.s], r = s.rec;
  $('card').hidden = false; $('c-t').textContent = r ? r.t : p.name; $('c-a').textContent = r ? r.a : p.hint;
  $('c-g').replaceChildren(...(r ? [...r.g.map(g => chip(g, false, () => pickGenre(g))), ...r.b.map(b => chip(b, false, () => pickGenre(r.g.find(g => (GENRES[g] || []).includes(b)), b)))] : [])); $('c-g').hidden = !r;
  if (r && window.SLEEVE) SLEEVE($('c-p'), r); else noSleeve();
  const w = $('c-w'), pile = p.kind !== 'row', live = playing(r); w.replaceChildren();
  if (live) w.append(el('b', 'Playing now'), document.createTextNode(', on the stand on the left speaker.')); else if (r) w.append(...whereIs(r)); else w.textContent = p.recs.length ? p.recs.length + ' cataloged here, about ' + p.n + ' records in all.' : 'The videos don’t show these titles clearly yet.';
  let o = r && r.u ? /visible/.test(r.t) ? 'The video doesn’t show the full title. Check the spine.' : 'Hard to read in the video, so this title is a best guess.' : ''; if (live) o = 'Goes back to: ' + whereIs(r).map(n => n.textContent).join(''); else if (r && !pile) { const near = besides(r).filter(Boolean).map(q => q.t); if (near.length) o += (o ? ' ' : '') + 'Look near ' + near.join(' and ') + '.'; }
  $('c-o').textContent = o; $('c-o').hidden = !o; const bar = !!r && !pile && !live; $('track').hidden = !bar; document.querySelector('.ends').hidden = !bar; if (bar) $('track').style.setProperty('--f', r.f * 100 + '%');
  const u = r && latest(); buttons(...(live ? [['Reshelf', shelve, 1], ['Edit details', () => form(r)], ['Notes', () => notes(r)]] : r ? [['Play now', () => playNow(r), 1], ['Move location', () => pick(r)], ['Edit details', () => form(r)], ['Notes', () => notes(r)], ...(u && u.r === r.oid && u.k !== 'add' ? [[u.k ? 'Undo edit' : 'Undo move', () => undo(r, u)]] : [])] : []));
  $('c-b').classList.add('fit'); glance(r);
  if (slim.matches) { $('q').blur(); sheet.go(false); sheet.row(); } if (ren) focus();
}
// ---------- moving a record: pick a glowing spot, the record slides out and travels there, then the card asks where it goes
function buttons(...L) { $('c-b').classList.remove('fit'); $('c-b').replaceChildren(...L.map(([t, fn, main]) => { const b = el('button', t); if (main) b.className = 'main'; b.onclick = fn; return b; })); $('c-b').hidden = !L.length; }
const noSleeve = () => { $('c-p').hidden = true; delete $('c-p').dataset.k; };
function ask(title, by, text, ...L) { noSleeve(); sheet.go(false); $('card').hidden = false; $('c-t').textContent = title; $('c-a').textContent = by; $('c-w').replaceChildren(...text); for (const i of ['c-g', 'c-o', 'c-n', 'track']) $(i).hidden = true; document.querySelector('.ends').hidden = true; buttons(...L); }
// the room's storage in three areas: box = [left, right, bottom, top] seen head on, no box = isometric; at = where the area's pip points
const AREAS = [
  { id: 'shelving', name: 'Shelving', hint: 'The long pine shelves', of: ['pine-jazz', 'pine-floor-l', 'pine-floor'], at: [-1.35, 1.0, .3], box: [-2.42, -.12, 0, 1.75], ghost: ['chair', 'holiday', 'stump', 'table', 'bed', 'sofa', 'speakerL', 'piles'] },
  { id: 'furniture', name: 'Furniture', hint: 'The walnut unit and the left speaker', of: ['unit-top', 'unit-deck', 'rattan', 'rollup', 'speaker-l'], at: [.76, 1.3, .4], box: [-.42, 1.56, 0, 1.86], ghost: ['chair', 'holiday', 'stump', 'table', 'bed', 'sofa', 'piles'] },
  { id: 'crates', name: 'Floor crates', hint: 'The crate stack, window crates and everything around them', of: PLACES.map(p => p.id).filter(i => !/^(pine|unit|rattan|rollup|speaker-l)/.test(i)), at: [2.3, .4, .8], ghost: ['leaf'] }
];
const areaOf = p => AREAS.find(a => a.of.includes(p.id));
function overlay(L) { // glowing buttons over the room: [name, button label, point or spot, action]
  $('spots').hidden = false; $('spots').replaceChildren(document.createElementNS('http://www.w3.org/2000/svg', 'svg'), ...L.map(([name, text, at, fn]) => { const b = el('button', text); b.p = at; b.title = name; b.setAttribute('aria-label', 'Move to ' + name); b.onclick = fn; return b; })); $('spots').classList.toggle('named', !!L[0][1]); dirty = true;
}
function still(on) { document.querySelector('.tools').hidden = on; if (on && ren) { pip.visible = hero.visible = false; pip.light.intensity = 0; doors(); } }
const leave = r => { if (r.draft) { home(); form(r); } else choose({ rec: r }); };
function pick(r) { // first the area
  dropMove(); $('shelve').hidden = true; mv = { r, step: 'area' }; ask((r.draft ? 'Add “' : 'Move “') + r.t + '”', r.draft ? r.a : 'Now in: ' + place[r.s].name, ['Which area is it going to?'], [r.draft ? 'Back to details' : 'Cancel', () => leave(r)]);
  draw(); $('list').scrollTop = 0; still(true); if (!ren) return; ghost([]); go(...homeView()); overlay(AREAS.map(a => [a.name, a.name, V(...a.at), () => open(r, a)]));
}
function open(r, a) { // then the spot inside it
  dropMove(); mv = { r, step: 'pick', area: a }; ask((r.draft ? 'Add “' : 'Move “') + r.t + '”', a.name, ['Tap a glowing pip, or choose a spot from the list.'], ['Back to areas', () => pick(r)], ['Cancel', () => leave(r)]);
  draw(); $('list').scrollTop = 0; still(true); if (!ren) return; ghost(a.ghost); go(...areaView(a)); overlay(PLACES.filter(p => a.of.includes(p.id) && p.id !== r.s).map(p => [p.name, '', p, () => send(p)]));
}
const midTip = p => tipOf(p, slotMatrix(p, Math.max(0, Math.floor((p.n - 1) / 2))));
function areaView(a) {
  if (a.box) { const [l, r, b, t] = a.box; const h = Math.max((t - b) / 2, (r - l) / 2 / asp) * (slim.matches ? 1.09 : 1.42); return [0, 0, V((l + r) / 2, (b + t) / 2 - (slim.matches ? 0 : h * .25), 1), h]; } // on a wide screen the card covers the bottom
  const [z, e] = ISO, R = V(Math.cos(z), 0, -Math.sin(z)), U = dirOf(z, e).cross(R), P = a.of.map(i => midTip(place[i])), x = P.map(p => p.dot(R)), y = P.map(p => p.dot(U)), x0 = Math.min(...x), x1 = Math.max(...x), y0 = Math.min(...y), y1 = Math.max(...y);
  return [z, e, R.clone().multiplyScalar((x0 + x1) / 2).addScaledVector(U, (y0 + y1) / 2 - (slim.matches ? .08 : .42)).addScaledVector(dirOf(z, e), dirOf(z, e).dot(V(.4, .5, 2.4))), Math.max((y1 - y0) / 2 * (slim.matches ? 1.3 : 2), (x1 - x0) / 2 / asp * 1.3)];
}
function spots() { // keep the pips over their spots, nudged apart so each can be tapped
  if (!mv || !/area|pick/.test(mv.step)) return; const named = mv.step === 'area', W = $('room').clientWidth, H = $('room').clientHeight, gap = named ? 150 : slim.matches ? 28 : 34, tall = named ? 2.7 : 1, side = named ? 72 : 20;
  const L = [...$('spots').querySelectorAll('button')].map(b => { const v = (named ? b.p.clone() : midTip(b.p)).project(cam), x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H; return { b, x, y, ax: x, ay: y, on: x > -9 && y > -9 && x < W + 9 && y < H + 9 }; }), S = L.filter(q => q.on);
  for (let i = 0; i < 90; i++) { for (const q of S) { q.x += (q.ax - q.x) * .03; q.y += (q.ay - q.y) * .03; } for (let a = 0; a < S.length; a++) for (let c = a + 1; c < S.length; c++) { const p = S[a], q = S[c]; let dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy * tall); if (d < .01) { dx = .1 + a * .01; dy = .1; d = Math.hypot(dx, dy * tall); } if (d < gap) { const u = (gap - d) / d / 2; p.x -= dx * u; p.y -= dy * u; q.x += dx * u; q.y += dy * u; } } for (const q of S) { q.x = Math.min(W - side, Math.max(side, q.x)); q.y = Math.min(H - 20, Math.max(20, q.y)); } }
  let d = ''; for (const q of L) { q.b.hidden = !q.on; if (!q.on) continue; q.b.style.transform = 'translate(' + q.x.toFixed(1) + 'px,' + q.y.toFixed(1) + 'px) translate(-50%,-50%)'; if (Math.hypot(q.x - q.ax, q.y - q.ay) > 5) d += 'M' + q.x.toFixed(1) + ' ' + q.y.toFixed(1) + 'L' + q.ax.toFixed(1) + ' ' + q.ay.toFixed(1); }
  $('spots').firstChild.innerHTML = '<path d="' + d + '"/>';
}
const crew = a => norm(a).replace(/^the /, '').replace(/ (trio|quartet|quintet|sextet|orchestra|big band|band)$/, '');
function advise(r, p) { // where the record should go in spot p, and why
  if (p.kind === 'flat') return { at: 'first', why: p.n ? 'Place it on the top of the pile.' : 'Lay it flat here.', go: 'Place on top', more: p.n ? [['Place at bottom', 'last']] : [] };
  if (p.kind === 'pile') return { at: 'first', why: p.n ? 'Place it at the front of the stack, cover facing out.' : 'Lean it here, cover facing out.', go: 'Place in front', more: p.n ? [['Place in back', 'last']] : [] };
  const ends = [['Place at left end', 'first'], ['Place at right end', 'last']], L = p.recs, same = L.filter(q => crew(q.a) === crew(r.a)).pop();
  if (same) return { at: 'after', x: same, why: 'Place it to the right of “' + same.t + '”, also by ' + same.a + '.', go: 'Place it there', more: ends };
  const hits = q => q.b.filter(b => r.b.includes(b)).length, most = Math.max(0, ...L.map(hits)), kin = most ? L.filter(q => hits(q) === most).pop() : null;
  if (kin) return { at: 'after', x: kin, why: 'No ' + r.a + ' here yet. Place it to the right of “' + kin.t + '” by ' + kin.a + ', also ' + kin.b.find(b => r.b.includes(b)) + '.', go: 'Place it there', more: ends };
  return { at: 'last', why: p.n ? 'Nothing here by ' + r.a + ' or in the same subgenre. Place it at the far right end.' : 'This spot is empty. Place it here.', go: p.n ? 'Place at right end' : 'Place it here', more: p.n ? [ends[0]] : [] };
}
const slotFor = (p, at, x) => at === 'first' ? 0 : at === 'after' ? x.slot + 1 : p.n;
function pose(p, k, out) { // a record standing or lying in slot k, or held just outside it
  const m = slotMatrix(p, k); if (p.flat) { const h = new T.Matrix4().makeTranslation(0, out ? .1 : 0, out ? .37 : 0).multiply(m); return h.multiply(new T.Matrix4().makeRotationZ(Math.PI / 2)).multiply(new T.Matrix4().makeTranslation(0, -.1575, 0)); }
  return m.multiply(new T.Matrix4().makeTranslation(0, out && p.kind === 'pile' ? .37 : 0, out && p.kind === 'row' ? .37 : 0));
}
const play = (ms, fn) => new Promise(ok => { act = { s: performance.now(), ms: calm ? 0 : ms, fn, ok }; });
function glide(A, B, arc) { const part = M => { const o = [V(0, 0, 0), new T.Quaternion(), V(1, 1, 1)]; M.decompose(...o); return o; }, a = part(A), b = part(B); return k => { const v = a[0].clone().lerp(b[0], k); v.y += Math.sin(k * Math.PI) * (arc || 0); mover.matrix.compose(v, a[1].clone().slerp(b[1], k), a[2].clone().lerp(b[2], k)); mover.matrixWorldNeedsUpdate = true; }; }
async function send(p) {
  const r = mv.r, from = r.draft ? null : place[r.s], plan = advise(r, p), me = mv = { r, to: p, step: 'place' }; $('spots').hidden = true; document.querySelector('.tools').hidden = false; draw();
  ask((r.draft ? 'Add “' : 'Move “') + r.t + '”', 'To: ' + p.name, [plan.why], [plan.go, () => settle(me, plan.at, plan.x), 1], ...plan.more.map(([t, at]) => [t, () => settle(me, at)]), ['Pick another spot', () => open(r, areaOf(p))], ['Cancel', () => leave(r)]);
  if (!ren) { me.ready = true; return; }
  if (r.draft) { // a new record comes down from above
    const k = slotFor(p, plan.at, plan.x), C = pose(p, Math.min(k, Math.max(0, p.n - (p.flat ? 0 : 1))), 1), S = new T.Matrix4().makeTranslation(0, .55, 0).multiply(C); mover.material.color.set(r.c).convertSRGBToLinear();
    me.eye = [p, Math.min(k, Math.max(0, p.n - 1)), false]; frame(...me.eye); glide(S, C)(0); mover.visible = true; await play(1300, glide(S, C)); if (mv !== me) return; me.at = C; me.ready = true; if (me.want) settle(me, ...me.want); return;
  }
  me.eye = [from, r.slot, true]; frame(...me.eye); await play(1300, () => {}); if (mv !== me) return;
  mover.material.color.set(r.c).convertSRGBToLinear(); const A = pose(from, r.slot), B = pose(from, r.slot, 1), k = slotFor(p, plan.at, plan.x), C = pose(p, Math.min(k, Math.max(0, p.n - (p.flat ? 0 : 1))), 1);
  hero.visible = pip.visible = false; pip.light.intensity = 0; glide(A, B)(0); mover.visible = true; fill(from, r); await play(700, glide(A, B)); if (mv !== me) return;
  me.eye = [p, Math.min(k, Math.max(0, p.n - 1)), false]; frame(...me.eye); await play(1300, glide(B, C, .25)); if (mv !== me) return;
  me.at = C; me.ready = true; if (me.want) settle(me, ...me.want);
}
async function settle(me, at, x) { // put it in the chosen place
  if (mv !== me || me.step === 'in') return; for (const b of $('c-b').children) b.disabled = true; if (!me.ready) { me.want = [at, x]; return; }
  me.step = 'in'; const { r, to: p } = me, from = r.draft ? null : place[r.s], where = { r: r.oid, to: p.id, at, ...(x ? { x: x.oid } : {}) }; if (r.draft) { delete r.draft; made[r.oid] = r; commit({ k: 'add', ...where, v: tidy(r) }); } else commit(where);
  if (ren) { if (from) fill(from); fill(p, r); me.eye = [p, r.slot, false]; frame(...me.eye); const D = pose(p, r.slot, 1), E = pose(p, r.slot); await play(550, glide(me.at, D)); if (mv === me) await play(700, glide(D, E)); if (mv !== me) return; }
  mv = null; mover && (mover.visible = false); fill(p); catchUp(); choose({ rec: r }); if (!kept) { $('c-o').textContent = 'This browser couldn’t save the move, so it will be forgotten when the page closes.'; $('c-o').hidden = false; }
}
async function undo(r, step) { // take back the last move: the record slides out again and travels home
  dropMove(); if (step.k) { takeBack(step); choose({ rec: r }); return; } const from = place[r.s], A = ren && pose(from, r.slot), B = ren && pose(from, r.slot, 1); takeBack(step); const p = place[r.s]; if (!ren) { choose({ rec: r }); return; }
  const me = mv = { r, to: p, step: 'back' }; draw(); ask('Moving “' + r.t + '” back', 'To: ' + p.name, ['Returning it to where it was.']);
  mover.material.color.set(r.c).convertSRGBToLinear(); hero.visible = pip.visible = false; pip.light.intensity = 0; glide(A, B)(0); mover.visible = true; fill(from); fill(p, r); await play(700, glide(A, B)); if (mv !== me) return;
  const C = pose(p, r.slot, 1); me.eye = [p, r.slot, false]; frame(...me.eye); await play(1300, glide(B, C, .25)); if (mv !== me) return;
  await play(700, glide(C, pose(p, r.slot))); if (mv !== me) return;
  mv = null; mover.visible = false; fill(p); choose({ rec: r });
}
function dropMove() { if (!mv) return; mv = null; act = null; $('spots').hidden = true; document.querySelector('.tools').hidden = false; if (ren) { mover.visible = false; PLACES.forEach(p => fill(p)); stage(); } }
function home() { dropMove(); catchUp(); $('shelve').hidden = true; sheet.go(false); sel = null; $('card').hidden = true; draw(); if (!ren) return; pip.visible = hero.visible = false; pip.light.intensity = 0; doors(); ghost([]); go(...homeView()); }
// ---------- playing a record: its sleeve goes on the wood stand on the left speaker and the record itself on the turntable
let sleeve = null, disc = null, armed = 0, spun = 0; const playing = r => !!r && !!on && on.r === r, HUBCAP = [.32, 1.052, .215]; // middle of the platter
function turntable() {
  const mat = (g, o) => { const m = new T.MeshStandardMaterial(Object.assign({ roughness: .5 }, o)); m.userData = { o: 1, t: false, d: true }; g.mats.push(m); return m; }, S = groups.stand, U = groups.unit;
  const body = new T.Mesh(new T.BoxGeometry(.315, .315, .006), mat(S)), face = new T.Mesh(new T.PlaneGeometry(.315, .315), mat(S, { emissive: 0xffffff, emissiveIntensity: .16 })); body.position.y = face.position.y = .1575; face.position.z = .0035; sleeve = new T.Group(); sleeve.add(body, face); sleeve.position.set(-.02, .024, .006); sleeve.rotation.x = -.1; body.castShadow = body.receiveShadow = face.receiveShadow = true; S.node.add(sleeve);
  disc = new T.Group(); const rim = new T.Mesh(new T.CylinderGeometry(.148, .148, .003, 48), mat(U, { color: 0x0c0c0e, roughness: .35 })), top = new T.Mesh(new T.CircleGeometry(.1475, 48), mat(U, { roughness: .38 })); top.rotation.x = -Math.PI / 2; top.position.y = .0017; top.receiveShadow = true; disc.plate = new T.Group(); disc.plate.add(rim, top); disc.add(disc.plate); U.node.add(disc);
  const flat = new T.Mesh(new T.PlaneGeometry(.315, .315), new T.MeshStandardMaterial({ roughness: .5, emissive: 0xffffff, emissiveIntensity: .16 })); flat.position.set(.0048, .1575, 0); flat.rotation.y = Math.PI / 2; flat.visible = false; mover.add(flat); Object.assign(sleeve, { body, face, flat, top });
}
const paintOn = (n, f) => { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d')); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
function dress(r) { // the sleeve and label for this record: a plain printed sleeve at once, then the real cover when it arrives
  const k = r.oid + '|' + r.seen; if (sleeve.k === k) return; sleeve.k = k; const c = new T.Color(r.c), light = c.r * .3 + c.g * .59 + c.b * .11 > .55, ink = light ? '#1d1c1f' : '#f6efe0';
  const wear = t => { for (const m of [sleeve.face, sleeve.flat]) { const old = m.material.map; m.material.map = m.material.emissiveMap = t; m.material.needsUpdate = true; if (old && old !== t) old.dispose(); } dirty = true; };
  sleeve.body.material.color.set(r.c).convertSRGBToLinear();
  wear(paintOn(256, x => { x.fillStyle = r.c; x.fillRect(0, 0, 256, 256); x.fillStyle = ink; const put = (s, y, size, max) => { x.font = '700 ' + size + 'px Jost,Futura,sans-serif'; let line = ''; const L = []; for (const w of s.split(' ')) { if (line && x.measureText(line + ' ' + w).width > 220) { L.push(line); line = w; } else line = line ? line + ' ' + w : w; } L.push(line); L.slice(0, max).forEach((l, i) => x.fillText(l, 18, y + i * size * 1.1, 220)); return y + Math.min(max, L.length) * size * 1.1; }; const y = put(r.t, 48, 34, 4); put(r.a, y + 4, 20, 2); x.fillRect(18, 226, 220, 6); }));
  const old = sleeve.top.material.map; sleeve.top.material.map = paintOn(512, x => { // grooves, a soft sheen so the turning shows, and a two-colour label
    x.fillStyle = '#121214'; x.fillRect(0, 0, 512, 512); const at = (q, col, w) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.arc(256, 256, q, 0, 7); x.stroke(); }; for (let q = 96; q < 250; q += 5) at(q, q % 2 ? '#1c1c20' : '#17171a', 2); for (const q of [132, 171, 205]) at(q, '#08080a', 4);
    for (const a of [.5, .5 + Math.PI]) for (let i = 0; i < 6; i++) { x.fillStyle = 'rgba(200,205,225,.035)'; x.beginPath(); x.moveTo(256, 256); x.arc(256, 256, 250, a - .3 + i * .045, a + .3 - i * .045); x.fill(); }
    x.fillStyle = '#f3ead6'; x.beginPath(); x.arc(256, 256, 86, 0, 7); x.fill(); x.fillStyle = light ? '#1d2a47' : r.c; x.beginPath(); x.arc(256, 256, 86, Math.PI, 0); x.fill(); x.textAlign = 'center'; x.fillStyle = '#1d1c1f'; x.font = '600 17px Jost,Futura,sans-serif'; x.fillText(r.t, 256, 292, 140); x.font = '500 14px Jost,Futura,sans-serif'; x.fillText(r.a, 256, 312, 116); x.fillStyle = '#0c0c0e'; x.beginPath(); x.arc(256, 256, 7, 0, 7); x.fill();
  }); sleeve.top.material.needsUpdate = true; if (old) old.dispose();
  if (window.ART) ART(r).then(src => { if (!src || sleeve.k !== k) return; const l = new T.TextureLoader(); l.setCrossOrigin('anonymous'); l.load(src, t => { if (sleeve.k !== k) return t.dispose(); t.encoding = T.sRGBEncoding; t.anisotropy = 4; wear(t); }); });
}
const inSleeve = () => { sleeve.updateWorldMatrix(true, false); return sleeve.matrixWorld.clone(); }, onStand = () => inSleeve().multiply(new T.Matrix4().makeRotationY(-Math.PI / 2)); // where the sleeve stands, for the travelling record
function needle(u) { armed = u; const played = on ? Math.min(1, Math.max(0, Date.now() - on.t) / 1320000) : 0; groups.deckArm.node.rotation.y = -(.25 + .32 * played) * u; } // the arm creeps inward over about 22 minutes, one side of an LP
function deck(u) { // 0 = record in its sleeve, 1 = playing: the lid lifts, the record crosses over and settles, the arm swings across
  const part = (a, b) => { const k = Math.min(1, Math.max(0, (u - a) / (b - a))); return k * k * (3 - 2 * k); }, k = part(.15, .72); groups.deckLid.node.rotation.x = -.68 * part(0, .25); needle(part(.74, 1));
  const M = inSleeve(), a = V(0, .1575, .012).applyMatrix4(M), c = V(.34, 1.22, .66), b = V(...HUBCAP), q = new T.Quaternion().setFromRotationMatrix(M).multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2));
  disc.position.set(0, 0, 0).addScaledVector(a, (1 - k) * (1 - k)).addScaledVector(c, 2 * k * (1 - k)).addScaledVector(b, k * k); disc.quaternion.copy(q).slerp(new T.Quaternion(), k); disc.visible = u > .15; dirty = true; ren.shadowMap.needsUpdate = true;
}
function stage() { if (!ren || !sleeve) return; sleeve.visible = !!on; sleeve.flat.visible = false; if (on) dress(on.r); deck(on ? 1 : 0); disc.visible = !!on; if (!on) $('shelve').hidden = true; } // jump straight to how things stand
function spin(t) { // 33 1/3 turns a minute
  if (!on || !disc || !disc.visible || armed < 1 || calm || !sheet.calm || document.hidden) { spun = t; return; } if (t - spun < 30) return; const v = disc.position.clone().project(cam); if (Math.abs(v.x) < 1.2 && Math.abs(v.y) < 1.2) { disc.plate.rotation.y -= Math.min(100, t - spun) / 1000 * 3.4907; needle(1); dirty = true; } spun = t;
}
function standView() { const a = 14 * RAD, e = 24 * RAD, h = Math.max(.34, .56 / asp) * (slim.matches ? 1 : 1.35); return [a, e, V(.09, 1.13 - (slim.matches ? .02 : .3 * h), .45), h]; }
function showStand(now) { pip.visible = hero.visible = false; pip.light.intensity = 0; doors(null, now); ghost(['chair']); go(...standView(), now); }
async function playNow(r) {
  dropMove(); $('shelve').hidden = true; const old = on && on.r, from = place[r.s], near = sel && sel.rec === r && !tween, me = mv = { r, step: 'play' }; if (old === r) { mv = null; return choose({ rec: r }); } commit({ k: 'play', r: r.oid }); draw(); ask(r.t, r.a, ['Putting it on…']);
  if (ren) {
    dress(r); sleeve.visible = false; deck(0); if (old) fill(place[old.s]); me.eye = [from, r.slot, true]; if (!near) { frame(...me.eye); fill(from); await play(1300, () => {}); if (mv !== me) return; }
    mover.material.color.set(r.c).convertSRGBToLinear(); const A = pose(from, r.slot), B = pose(from, r.slot, 1); hero.visible = pip.visible = false; pip.light.intensity = 0; glide(A, B)(0); mover.visible = sleeve.flat.visible = true; fill(from); await play(700, glide(A, B)); if (mv !== me) return;
    me.stand = true; showStand(); await play(1400, glide(B, onStand(), .22)); if (mv !== me) return; mover.visible = sleeve.flat.visible = false; sleeve.visible = true; await play(2600, deck); if (mv !== me) return;
  }
  mv = null; stage(); choose({ rec: r }); if (old && RECS.includes(old)) { $('c-o').replaceChildren(el('b', 'Put “' + old.t + '” back: '), document.createTextNode(whereIs(old).map(n => n.textContent).join('') + ' ' + beside(old))); }
}
const beside = r => { if (place[r.s].kind !== 'row') return ''; const [a, b] = besides(r); return a && b ? 'Between “' + a.t + '” on its left and “' + b.t + '” on its right.' : a ? 'Just right of “' + a.t + '”.' : b ? 'Just left of “' + b.t + '”.' : ''; };
function putBack(r, done) { // the card that says where it goes
  const p = place[r.s], bar = p.kind === 'row', say = beside(r); if (done) { choose({ rec: r }); $('c-w').replaceChildren(document.createTextNode('Put it back: '), ...whereIs(r)); } else ask(r.t, r.a, [document.createTextNode('Put it back: '), ...whereIs(r)]);
  $('c-o').textContent = say; $('c-o').hidden = !say; $('track').hidden = !bar; if (bar) $('track').style.setProperty('--f', r.f * 100 + '%'); buttons(...(done ? [['Done', home, 1], ['Keep playing', () => playNow(r)]] : []));
}
async function shelve() { // the record goes back into its sleeve and home to its slot
  if (!on) return; dropMove(); $('shelve').hidden = true; const r = on.r, p = place[r.s], me = mv = { r, step: 'back', stand: true }; commit({ k: 'shelf', r: r.oid }); draw(); putBack(r);
  if (ren) {
    fill(p, r); showStand(); await play(1700, k => deck(1 - k)); if (mv !== me) return; const S = onStand(), C = pose(p, r.slot, 1); mover.material.color.set(r.c).convertSRGBToLinear(); glide(S, C)(0); sleeve.visible = false; mover.visible = sleeve.flat.visible = true;
    me.stand = false; me.eye = [p, r.slot, false]; frame(...me.eye); await play(1500, glide(S, C, .22)); if (mv !== me) return; await play(700, glide(C, pose(p, r.slot))); if (mv !== me) return; mover.visible = false; fill(p);
  }
  mv = null; stage(); putBack(r, true);
}
function touchStand(e) { // a tap on the sleeve or the turning record brings up "Reshelf?"
  const b = $('room').getBoundingClientRect(), hide = !$('shelve').hidden; $('shelve').hidden = true; if (!on || mv || ghosts.has('stand')) return false; const x = e.clientX - b.left, y = e.clientY - b.top, ray = new T.Raycaster(); ray.setFromCamera(new T.Vector2(x / b.width * 2 - 1, 1 - y / b.height * 2), cam);
  const px = v => { v.project(cam); return Math.hypot((v.x + 1) / 2 * b.width - x, (1 - v.y) / 2 * b.height - y); }, mid = V(0, .1575, 0).applyMatrix4(inSleeve()); if (!ray.intersectObjects([sleeve.body, sleeve.top]).length && px(mid) > 22) return hide; $('shelve').hidden = false; dirty = true; tag(); return true;
}
function tag() { if ($('shelve').hidden) return; const v = V(0, .33, 0).applyMatrix4(inSleeve()).project(cam), W = $('room').clientWidth, H = $('room').clientHeight, b = $('shelve'); b.style.transform = 'translate(' + Math.min(W - 66, Math.max(66, (v.x + 1) / 2 * W)).toFixed(1) + 'px,' + Math.min(H - 40, Math.max(58, (1 - v.y) / 2 * H - 4)).toFixed(1) + 'px) translate(-50%,-100%)'; }
$('shelve').onclick = shelve;
// ---------- notes about an album. Kept as lines of text: a line starting with a bullet is a list item, and only <b>, <i> and <u> are understood
const pad = $('n-t'), TAGS = ['b', 'i', 'u']; let jot = null; // the open note: { r, was: as saved, shown: as first drawn }
function showNote(text, box) { // builds the note from plain pieces, so nothing typed or received can act as page code
  const out = []; let ul = null;
  for (const line of text ? text.split('\n') : []) { const li = line.startsWith('• '), row = el(li ? 'li' : 'div'), f = {}; for (const bit of (li ? line.slice(2) : line).split(/(<\/?[biu]>)/)) { const m = bit.match(/^<(\/?)([biu])>$/); if (m) { f[m[2]] = !m[1]; continue; } if (!bit) continue; let node = document.createTextNode(bit.replace(/&lt;/g, '<').replace(/&amp;/g, '&')); for (const t of TAGS) if (f[t]) { const w = el(t); w.append(node); node = w; } row.append(node); } if (!row.firstChild) row.append(el('br')); if (li) { if (!ul) out.push(ul = el('ul')); ul.append(row); } else { ul = null; out.push(row); } }
  box.replaceChildren(...out);
}
function readNote(box) {
  const L = [{ s: '' }]; let cur = L[0], cut = false; const next = () => { L.push(cur = { s: '' }); cut = false; };
  const walk = (n, f) => {
    if (n.nodeType === 3) { const t = n.data.replace(/[\u00a0\s]/g, ' '); if (!t || (!t.trim() && /^(UL|OL)$/.test(n.parentNode.nodeName))) return; if (cut) next(); cur.used = 1; const on = TAGS.filter(k => f[k]); cur.s += on.map(k => '<' + k + '>').join('') + t.replace(/&/g, '&amp;').replace(/</g, '&lt;') + on.reverse().map(k => '</' + k + '>').join(''); return; }
    if (n.nodeType !== 1) return; const k = n.nodeName; if (k === 'BR') { if (cut) next(); cur.used = 1; cut = true; return; }
    const block = /^(DIV|P|LI|UL|OL|H\d|BLOCKQUOTE)$/.test(k), w = n.style ? n.style.fontWeight : '', st = n.style || {}; if (block && cur.used) next(); if (k === 'LI') cur.li = 1;
    const g = { b: /^(B|STRONG)$/.test(k) || w === 'bold' || +w >= 600 || (f.b && !(w === 'normal' || (+w && +w < 600))), i: /^(I|EM)$/.test(k) || st.fontStyle === 'italic' || (f.i && st.fontStyle !== 'normal'), u: k === 'U' || /underline/.test(st.textDecoration + ' ' + st.textDecorationLine) || f.u }; n.childNodes.forEach(c => walk(c, g)); if (block && cur.used) cut = true;
  };
  box.childNodes.forEach(c => walk(c, {})); const T = L.map(q => (q.li ? '• ' : '') + q.s.replace(/<\/([biu])><\1>/g, '').replace(/ +$/, '')); while (T.length && !T[T.length - 1].replace('•', '').trim()) T.pop(); while (T.length && !T[0].replace('•', '').trim()) T.shift(); return T.join('\n');
}
function glance(r) { const b = $('c-n'); b.hidden = !(r && r.n); if (!b.hidden) { showNote(r.n.replace(/\n\n+/g, '\n'), b.firstChild); b.classList.toggle('more', b.firstChild.scrollHeight > b.firstChild.clientHeight + 2); b.onclick = () => notes(r); } }
const MOST = 2400, weight = (r, n) => JSON.stringify({ i: '000000000-00000', d: dev, k: 'note', r: r.oid, n }).length; // the shared catalog takes steps up to this size
function notes(r) {
  jot = { r, was: r.n || '' }; $('n-h').textContent = r.t; $('n-a').textContent = r.a; showNote(jot.was, pad); jot.shown = readNote(pad); room4(); fitNote(); $('note').showModal(); pad.scrollTop = 0; lit2();
  if (!jot.was) pad.focus(); else $('n-ok').focus({ preventScroll: true });
}
function room4() { const left = MOST - weight(jot.r, readNote(pad)); $('n-left').textContent = left < 0 ? 'Too long to save. Shorten it by about ' + -left + ' characters.' : left < 250 ? 'About ' + left + ' characters left' : ''; pad.classList.toggle('empty', !pad.textContent.trim() && !pad.querySelector('li')); return left >= 0; }
function saveNote() { // only when something changed; if another phone changed it meanwhile, the lines new here are added to that
  if (!jot) return true; const mine = readNote(pad), { r, was, shown } = jot; if (mine === shown) return true; if (!room4()) return false; let n = mine; const now = r.n || ''; if (now && now !== was && now !== mine) { const had = new Set([...was.split('\n'), ...now.split('\n')]), both = [now, ...mine.split('\n').filter(l => !had.has(l))].join('\n'); if (weight(r, both) <= MOST) n = both; }
  commit({ k: 'note', r: r.oid, n }); jot.was = n; jot.shown = mine; if (sel && sel.rec === r && !mv) glance(r); return true;
}
function fresher() { if (jot && $('note').open && (jot.r.n || '') !== jot.was && readNote(pad) === jot.shown) { jot.was = jot.r.n || ''; showNote(jot.was, pad); jot.shown = readNote(pad); room4(); } } // an untouched open note follows the other phones
const doneNote = () => { if (saveNote()) { jot = null; pad.blur(); $('note').close(); } else pad.focus(); };
function fitNote() { const v = window.visualViewport; if (!v) return; $('note').style.setProperty('--vt', Math.max(0, v.offsetTop) + 'px'); $('note').style.setProperty('--vh', v.height + 'px'); } // stay above the keyboard
if (window.visualViewport) for (const k of ['resize', 'scroll']) visualViewport.addEventListener(k, () => { if (jot) fitNote(); });
const lit2 = () => { for (const b of $('n-b').children) { let on = false; try { on = $('note').contains(document.activeElement) && document.activeElement === pad && document.queryCommandState(b.dataset.c); } catch (e) {} b.setAttribute('aria-pressed', on); } };
for (const b of $('n-b').children) { for (const k of ['pointerdown', 'mousedown']) b.addEventListener(k, e => e.preventDefault()); b.onclick = () => { if (document.activeElement !== pad) { pad.focus(); const s = getSelection(); s.selectAllChildren(pad); s.collapseToEnd(); } document.execCommand('styleWithCSS', false, false); document.execCommand(b.dataset.c); lit2(); room4(); }; }
document.addEventListener('selectionchange', () => { if (jot) lit2(); }); pad.oninput = () => room4(); pad.onfocus = () => { try { document.execCommand('defaultParagraphSeparator', false, 'div'); } catch (e) {} };
pad.addEventListener('paste', e => { e.preventDefault(); document.execCommand('insertText', false, (e.clipboardData || { getData: () => '' }).getData('text/plain')); }); pad.addEventListener('drop', e => e.preventDefault());
$('n-ok').onclick = doneNote; $('note').addEventListener('cancel', e => { e.preventDefault(); doneNote(); }); $('note').addEventListener('click', e => { if (e.target === $('note')) doneNote(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) saveNote(); }); addEventListener('pagehide', saveNote);
// ---------- add, edit and remove
let doc = null; // what the form is showing: { r: record or null, g, b, p }
const FROM = [[/jazz/i, 'Jazz'], [/hip.?hop|rap/i, 'Hip-Hop'], [/r&b|soul|funk/i, 'Soul, R&B & Funk'], [/christmas|holiday/i, 'Christmas'], [/country|folk|americana|bluegrass/i, 'Country & Folk'], [/classical|opera/i, 'Classical'], [/reggae/i, 'Reggae'], [/soundtrack|musical/i, 'Stage & Screen'], [/electronic|dance/i, 'Electronic'], [/blues/i, 'Blues'], [/latin|brazil/i, 'Latin'], [/hawaii/i, 'Hawaiian & Exotica'], [/vocal|easy/i, 'Vocal & Traditional Pop'], [/rock|alternative|metal|punk|songwriter/i, 'Rock'], [/pop/i, 'Pop'], [/world|african/i, 'World']];
function tagsFor(a, kind) { const L = RECS.filter(r => crew(r.a) === crew(a)); if (L.length) { const top = k => { const n = {}; L.forEach(r => r[k].forEach(x => n[x] = (n[x] || 0) + 1)); return Object.keys(n).filter(x => n[x] >= L.length / 2 && x !== 'Christmas' && x !== 'Jazz Christmas'); }; const g = top('g'); if (g.length) return { g, b: top('b').filter(b => g.some(x => GENRES[x].includes(b))) }; } const m = FROM.find(([k, g]) => k.test(kind || '') && GENRES[g]); return { g: m ? [m[1]] : [], b: [] }; }
function form(r, q) { // r = record to edit, or a draft being added
  if (mv) home(); const old = r && !r.draft; doc = { r: old ? r : null, g: r ? [...r.g] : [], b: r ? [...r.b] : [], p: r ? r.p : undefined, c: r && r.draft ? r : null };
  $('f-h').textContent = old ? 'Edit record' : 'Add a record'; $('f-find').hidden = !!old; $('f-q').value = q || ''; $('f-hits').replaceChildren(); $('f-t').value = r && !/not visible/i.test(r.t) ? r.t : ''; $('f-a').value = r ? r.a : ''; $('f-del').hidden = !old; $('f-ok').textContent = old ? 'Save' : 'Choose where it goes'; $('f-sure').hidden = true; $('f-main').hidden = false; pills(); clash();
  if (!$('form').open) $('form').showModal(); $('form').scrollTop = 0; if (q) seek(); else if (!old && !r) $('f-q').focus();
}
function pills() { const flip = (L, x) => L.includes(x) ? L.filter(y => y !== x) : [...L, x]; $('f-g').replaceChildren(...Object.keys(GENRES).map(g => chip(g, doc.g.includes(g), () => { doc.g = flip(doc.g, g); doc.b = doc.b.filter(b => doc.g.some(x => GENRES[x].includes(b))); pills(); }))); const S = [...new Set(doc.g.flatMap(g => GENRES[g]))]; $('f-b').replaceChildren(...S.map(b => chip(b, doc.b.includes(b), () => { doc.b = flip(doc.b, b); pills(); }))); $('f-bs').hidden = !S.length; }
function clash() { const t = norm($('f-t').value), a = crew($('f-a').value), w = t && a ? RECS.find(r => r !== doc.r && norm(r.t) === t && crew(r.a) === a) : null; $('f-dup').hidden = !w; if (w) $('f-dup').textContent = (doc.r ? 'There’s another copy' : 'You already have this one') + ': ' + place[w.s].name + '.' + (doc.r ? '' : ' You can still add a second copy.'); $('f-ok').disabled = !(t || $('f-t').value.trim()) || !$('f-a').value.trim(); }
let ask1 = 0, hold = 0; $('f-q').oninput = () => { clearTimeout(hold); hold = setTimeout(seek, 450); }; $('f-t').oninput = $('f-a').oninput = () => { doc.p = undefined; clash(); };
$('f-a').onchange = () => { if (doc && !doc.g.length && $('f-a').value.trim()) { Object.assign(doc, tagsFor($('f-a').value)); pills(); } };
async function seek() { // look the album up online
  const q = $('f-q').value.trim(), me = ++ask1, box = $('f-hits'), say = s => box.replaceChildren(Object.assign(el('li', s), { className: 'none' })); if (q.length < 3) { box.replaceChildren(); return; } say('Looking it up…'); let L = []; try { L = await window.ALBUMS(q); } catch (e) {} if (me !== ask1) return;
  if (!L.length) return say('Nothing found online. Fill in the details below.');
  box.replaceChildren(...L.map(x => { const li = el('li'), b = el('button'), m = el('i'), d = el('div'); b.type = 'button'; if (x.src) { const im = new Image(); im.alt = ''; im.src = x.src; im.onerror = () => im.remove(); m.append(im); } d.append(el('b', x.t), el('span', x.a)); b.append(m, d); b.onclick = () => { $('f-t').value = x.t; $('f-a').value = x.a; Object.assign(doc, tagsFor(x.a, x.g), { p: x.p }); [...box.children].forEach(k => k.hidden = k !== li); li.className = 'on'; pills(); clash(); }; li.append(b); return li; }));
}
$('new').onclick = () => { home(); form(null, matches().length && !loose ? '' : $('q').value.trim()); }; $('f-x').onclick = () => $('form').close(); $('form').addEventListener('click', e => { if (e.target === $('form')) $('form').close(); });
$('f-form').onsubmit = e => {
  e.preventDefault(); if ($('f-ok').disabled) return; const v = tidy({ a: $('f-a').value, t: $('f-t').value, g: doc.g, b: doc.b, p: doc.p }); $('form').close();
  if (doc.r) { const r = doc.r; if (RECS.includes(r) && JSON.stringify(v) !== JSON.stringify(tidy(r))) commit({ k: 'edit', r: r.oid, v }); choose({ rec: r }); return; }
  const r = Object.assign(doc.c || { oid: v.a + '|' + v.t + '|' + stamp(), draft: 1, c: SPINE[Math.floor(Math.random() * SPINE.length)], u: 0, slot: 0 }, { p: undefined }, v); $('q').value = ''; pick(r);
};
$('f-del').onclick = () => { $('f-name').textContent = 'Remove “' + doc.r.t + '” from the catalog?'; $('f-main').hidden = true; $('f-sure').hidden = false; $('f-no').focus(); }; $('f-no').onclick = () => { $('f-main').hidden = false; $('f-sure').hidden = true; };
$('f-yes').onclick = () => { const r = doc.r, was = place[r.s]; $('form').close(); if (RECS.includes(r)) commit({ k: 'del', r: r.oid }); const step = latest(); home(); fill(was); stage(); ask('Removed “' + r.t + '”', r.a, ['It’s no longer in the catalog.'], ['Undo', () => { takeBack(step); fill(was); stage(); choose({ rec: r }); }], ['Done', home, 1]); };
$('q').oninput = () => { if (mv) { home(); sheet.go(true); } draw(); $('list').scrollTop = 0; };
$('q').onfocus = () => { if (!mv && slim.matches) { sheet.go(true); for (const t of [60, 380]) setTimeout(() => scrollTo(0, 0), t); } };
$('q').onkeydown = e => { if (e.key === 'Enter') { const b = $('list').querySelector('li:not(.chips) button'); if (b && $('q').value.trim()) b.click(); } };
$('clear').onclick = () => { $('q').value = ''; draw(); $('q').focus(); }; $('shut').onclick = $('home').onclick = home;
$('t-album').onclick = () => { if (mv) home(); tab = 'album'; draw(); }; $('t-genre').onclick = () => { if (mv) home(); pickGenre(null); }; $('t-place').onclick = () => { if (mv) home(); tab = 'place'; $('q').value = ''; draw(); };
$('lite').onclick = () => lights(!nightTo);
$('holi').onclick = () => { showHoli = !showHoli; $('holi').setAttribute('aria-checked', showHoli); if (!ren) return; groups.holiday.node.visible = showHoli; lit.set(night); ren.shadowMap.needsUpdate = true; dirty = true; };
addEventListener('claude:export', e => e.detail.setRows('#list', RECS.map(r => ({ Artist: r.a, Album: r.t, Genre: r.g.join(', '), Subgenre: r.b.join(', '), Location: place[r.s].name, Position: words(r.f), Note: r.u ? 'best guess' : '' }))));
if (!RECS.length) tab = 'place'; draw();
try { build(); night = 1; lights(true); ren.shadowMap.needsUpdate = true; } catch (e) { console.error(e); $('wait').hidden = false; $('wait').textContent = 'The 3D room couldn’t start in this browser. Search still tells you where each record is.'; ren = null; }
listen();
}
