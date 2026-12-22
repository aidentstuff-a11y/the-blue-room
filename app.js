{
const $ = id => document.getElementById(id), T = window.THREE, PLACES = window.PLACES, RECS = window.RECORDS;
const place = Object.fromEntries(PLACES.map(p => [p.id, p])), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/[’'.]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const el = (t, s) => { const e = document.createElement(t); if (s !== undefined) e.textContent = s; return e; };

// ---------- data: give every record a slot in its row
let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
for (const p of PLACES) {
  const rs = RECS.filter(r => r.s === p.id).sort((a, b) => a.f - b.f); p.n = Math.max(p.n, rs.length); let last = -1;
  rs.forEach((r, i) => { r.slot = Math.min(p.n - (rs.length - i), Math.max(last + 1, Math.round(r.f * (p.n - 1)))); last = r.slot; });
  p.recs = rs;
}
RECS.forEach((r, i) => { r.id = i; r.key = norm(r.a + ' ' + r.t); r.g = r.g || []; r.b = r.b || []; r.tags = new Set(norm([...r.g, ...r.b].join(' ')).split(' ')); r.sort = norm(r.a).replace(/^the /, '') + ' ' + norm(r.t); });

// on a phone the card sits between the room and the search box, so it never covers the row or an opening door
const slim = matchMedia('(max-width:860px)'), seat = () => (slim.matches ? document.querySelector('aside') : document.querySelector('main')).insertAdjacentElement(slim.matches ? 'afterbegin' : 'beforeend', $('card')); seat(); slim.addEventListener('change', seat);

// ---------- scene
let scene, cam, ctl, ren, groups, pip, hero, meshes = {}, tween = null, sel = null, dirty = true, ghosts = new Set();
const PAL = ['#f2ede2', '#e9e2d3', '#f6f2ea', '#dcd5c6', '#2a2a2d', '#c9c3b6', '#efe8da', '#b8323a', '#3d3f45', '#a7adb0', '#d8c8a4', '#35608f', '#e6dfd0', '#5d4c42'];
const V = (x, y, z) => new T.Vector3(x, y, z);
function slotMatrix(p, k, out = 0) { // out = metres pulled toward the viewer
  const m = new T.Matrix4(), t = p.w / p.n || .004;
  if (p.flat) { const ry = ((k * 37) % 11 - 5) * .025; return m.makeRotationY(ry).setPosition(p.p[0], p.p[1] - (p.id === 'speaker-l' ? 0 : 0) + (p.n - 1 - k) * .0045 + .002, p.p[2]); }
  const u = p.n > 1 ? k / (p.n - 1) : 0, lean = p.lean + ((p.lean2 === undefined ? p.lean : p.lean2) - p.lean) * u, yaw = (p.yaw || 0) * Math.PI / 180;
  const jit = ((k * 53) % 7 - 3) * .0012;
  const loc = new T.Matrix4().makeRotationZ(lean).setPosition((k + .5) * t, 0, -.1575 + jit + out); if (p.size) loc.multiply(new T.Matrix4().makeScale(1, p.size, p.size));
  return new T.Matrix4().makeRotationY(yaw).setPosition(...p.p).multiply(loc);
}
function build() {
  ren = new T.WebGLRenderer({ canvas: $('room'), antialias: true, alpha: true, preserveDrawingBuffer: !!window.TESTING }); ren.outputEncoding = T.sRGBEncoding; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; ren.shadowMap.autoUpdate = false;
  ren.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  scene = new T.Scene(); cam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 40);
  scene.add(new T.HemisphereLight(0xfff3e0, 0x6a5a50, .62));
  const sun = new T.DirectionalLight(0xffe6c4, .85); sun.position.set(-2.4, 6, 6.4); sun.target.position.set(.2, .4, 2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -4.2, right: 4.2, top: 4.2, bottom: -4.2, near: 1, far: 14 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .012; scene.add(sun, sun.target);
  const lamp = new T.PointLight(0xffa040, .22, 1.4); lamp.position.set(2.55, .95, 1.4); scene.add(lamp);
  groups = window.buildRoom(scene, T);
  // records as instances
  for (const p of PLACES) {
    const t = p.flat ? .004 : p.w / p.n * .86, g = p.flat ? new T.BoxGeometry(.315, t, .315) : new T.BoxGeometry(t, .315, .315); if (!p.flat) g.translate(0, .1575, 0);
    const m = new T.InstancedMesh(g, new T.MeshStandardMaterial({ roughness: .6 }), p.n), c = new T.Color(), by = {}; p.recs.forEach(r => by[r.slot] = r);
    const pal = p.flat ? ['#4a4d52', '#b8323a', '#8f8c86', '#2a2a2d', '#6b5a4e', '#7d8a92'] : PAL;
    for (let k = 0; k < p.n; k++) { m.setMatrixAt(k, slotMatrix(p, k)); c.set((by[k] && by[k].c) || (p.id === 'unit-top' ? (k / p.n < .5 ? ['#1d1d20', '#26262a', '#3a3b40', '#17171a', '#4a4b50'][k % 5] : PAL[Math.floor(rnd() * PAL.length)]) : pal[Math.floor(rnd() * pal.length)])).convertSRGBToLinear(); m.setColorAt(k, c); }
    m.castShadow = m.receiveShadow = true; scene.add(m); meshes[p.id] = m; m.userData.p = p; p.recs.forEach(r => r.c = r.c || (() => { m.getColorAt(r.slot, c); return '#' + c.convertLinearToSRGB().getHexString(); })());
  }
  // plain colour-block sleeves on the outward-facing records
  const sleeve = (pl, k, blocks) => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'); for (const [f, x, y, w, h, round] of blocks) { c.fillStyle = f; if (round) { c.beginPath(); c.arc(x, y, w, 0, 7); c.fill(); } else c.fillRect(x, y, w, h); } const tx = new T.CanvasTexture(cv); tx.encoding = T.sRGBEncoding; const q = new T.Mesh(new T.PlaneGeometry(.31, .31), new T.MeshStandardMaterial({ map: tx, roughness: .5 })); q.rotation.y = -Math.PI / 2; const h = new T.Group(); h.add(q); q.position.set(-.004, .1575, 0); h.applyMatrix4(slotMatrix(place[pl], k)); scene.add(h); (place[pl].fronts = place[pl].fronts || []).push(q); };
  sleeve('pile-1', 0, [['#b5452a', 0, 0, 128, 128], ['#e08a4a', 34, 40, 24, 0, 1], ['#7a2318', 84, 92, 26, 0, 1], ['#f7e6cf', 58, 22, 56, 9]]);
  sleeve('pile-2', 0, [['#6f9ed0', 0, 0, 128, 128], ['#e9eef2', 48, 78, 24, 0, 1], ['#e9eef2', 82, 84, 28, 0, 1], ['#6f8a4a', 0, 110, 128, 18], ['#f2d21f', 12, 12, 104, 34]]);
  sleeve('leaning', 0, [['#22314e', 0, 0, 128, 128], ['#7d1f3f', 0, 0, 34, 128], ['#e4ab3c', 62, 0, 34, 90], ['#f2efe6', 16, 82, 78, 10], ['#f2efe6', 16, 98, 60, 10]]);
  sleeve('leaning-2', 0, [['#4a2a1e', 0, 0, 128, 128], ['#d9b7a4', 58, 40, 24, 0, 1], ['#b56a48', 54, 70, 22, 0, 1], ['#f0cf3a', 86, 14, 36, 11], ['#f0cf3a', 90, 30, 32, 11]]);
  { const g = groups.piles; for (const id of ['pile-1', 'pile-2']) { g.node.add(meshes[id]); place[id].fronts.forEach(q => g.node.attach(q)); g.mats.push(meshes[id].material, ...place[id].fronts.map(q => q.material)); } g.mats.forEach(m => { m.userData.o = 1; m.userData.t = false; m.userData.d = true; }); for (const id of ['pile-1', 'pile-2']) meshes[id].material.userData.inst = 1; }
  for (const [id, gr] of [['speaker-l', 'speakerL'], ['speaker-r', 'speakerR']]) { groups[gr].node.add(meshes[id]); const m = meshes[id].material; m.userData = { o: 1, t: false, d: true }; groups[gr].mats.push(m); }

  // the pip
  pip = new T.Group(); const hot = new T.MeshBasicMaterial({ color: 0xff2208, depthTest: false, transparent: true }), white = new T.MeshBasicMaterial({ color: 0xfff3d6, depthTest: false, transparent: true });
  const cone = new T.Mesh(new T.ConeGeometry(.036, .12, 16), hot), core = new T.Mesh(new T.SphereGeometry(.018, 14, 10), white), head = new T.Mesh(new T.SphereGeometry(.042, 18, 14), hot), rim = new T.Mesh(new T.ConeGeometry(.049, .15, 16), white), rimh = new T.Mesh(new T.SphereGeometry(.053, 18, 14), white); for (const o of [cone, rim]) { o.rotation.x = -Math.PI / 2; } cone.position.z = .075; rim.position.z = .068; head.position.z = rimh.position.z = .145; core.position.z = .19;
  const gl = document.createElement('canvas'); gl.width = gl.height = 128; { const c = gl.getContext('2d'), a = c.createRadialGradient(64, 64, 2, 64, 64, 64); a.addColorStop(0, 'rgba(255,120,40,.95)'); a.addColorStop(.25, 'rgba(255,96,30,.55)'); a.addColorStop(1, 'rgba(255,70,10,0)'); c.fillStyle = a; c.fillRect(0, 0, 128, 128); }
  const halo = new T.Sprite(new T.SpriteMaterial({ map: (() => { const x = new T.CanvasTexture(gl); x.encoding = T.sRGBEncoding; return x; })(), depthTest: false, transparent: true })); halo.position.z = .13;
  pip.add(halo, rim, rimh, cone, head, core); [halo, rim, rimh, cone, head, core].forEach((o, i) => o.renderOrder = 20 + i); pip.userData = { halo }; pip.visible = false; scene.add(pip);
  pip.light = new T.PointLight(0xff6a20, 0, 1.1); scene.add(pip.light);
  hero = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: 0xff3a0c })); hero.matrixAutoUpdate = false; hero.visible = false; scene.add(hero);
  ctl = new T.OrbitControls(cam, $('room')); ctl.enableDamping = !calm; ctl.dampingFactor = .08; ctl.minPolarAngle = .3; ctl.maxPolarAngle = 1.5; ctl.minZoom = .14; ctl.maxZoom = 5; ctl.addEventListener('change', () => dirty = true); ctl.addEventListener('start', () => tween = null);
  // tap a row in the room to browse it
  let dn = null; const cv = $('room'); cv.addEventListener('pointerdown', e => dn = [e.clientX, e.clientY]); cv.addEventListener('pointerup', e => { if (!dn || Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) > 6) return; const b = cv.getBoundingClientRect(), ray = new T.Raycaster(); ray.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam); const hit = ray.intersectObjects(Object.values(meshes))[0]; if (!hit) return; const p = hit.object.userData.p; if (p.door && !door[p.door].to) return choose({ spot: p }); let best = null; p.recs.forEach(r => { if (!best || Math.abs(r.slot - hit.instanceId) < Math.abs(best.slot - hit.instanceId)) best = r; }); best && Math.abs(best.slot - hit.instanceId) < 3 ? choose({ rec: best }) : choose({ spot: p }); });
  new ResizeObserver(size).observe($('room').parentNode); size(); $('wait').hidden = true; loop(0);
}
// Isometric camera: parallel lines stay parallel. A view is [turn, tilt, target, half], where half = half the visible height in metres.
const RAD = Math.PI / 180, ISO = [-45 * RAD, 36 * RAD], FAR = 14;
const dirOf = (a, e) => V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
let asp = 1;
function size() { const b = $('room').parentNode.getBoundingClientRect(); if (!b.width || !b.height) return; ren.setSize(b.width, b.height, false); asp = b.width / b.height; cam.left = -asp; cam.right = asp; cam.updateProjectionMatrix(); if (!sel) go(...homeView(), true); else focus(true); dirty = true; }
function homeView() { // fit the floor and the two far walls to the window
  const [a, e] = ISO, R = V(Math.cos(a), 0, -Math.sin(a)), U = dirOf(a, e).cross(R), t = V(.4, .5, 2.4), P = [[-2.5, -.1, -.1], [-2.5, -.1, 4.95], [3.11, -.1, 4.95], [3.11, -.1, -.1], [-2.5, 2.49, -.1], [3.11, 2.49, -.1], [3.11, 2.49, 4.95]].map(p => V(...p).sub(t));
  const x = P.map(p => p.dot(R)), y = P.map(p => p.dot(U)), x0 = Math.min(...x), x1 = Math.max(...x), y0 = Math.min(...y), y1 = Math.max(...y), h = Math.max((y1 - y0) / 2 * 1.1, (x1 - x0) / 2 / asp * 1.05);
  return [a, e, t.addScaledVector(R, (x0 + x1) / 2).addScaledVector(U, (y0 + y1) / 2 + h * (slim.matches ? 0 : .035)), h];
}
// walls between the camera and the room are hidden, so you always look in
function walls() { const x = cam.position.x - ctl.target.x, z = cam.position.z - ctl.target.z; for (const [n, on] of [['shelfWall', z > 0], ['windowWall', x < 0], ['sofaWall', z < 0]]) if (groups[n].node.visible !== on) { groups[n].node.visible = on; dirty = true; } }
function sofaSide(now) { sel = null; $('card').hidden = true; draw(); pip.visible = hero.visible = false; pip.light.intensity = 0; doors(null, now); ghost([]); go(-135 * RAD, ISO[1], V(1.7, .85, 3.1), Math.max(1.75, 2.1 / asp), now); }
function put(a, e, t, h) { ctl.target.copy(t); cam.position.copy(t).addScaledVector(dirOf(a, e), FAR); cam.zoom = 1 / h; cam.updateProjectionMatrix(); ctl.update(); dirty = true; }
function go(a, e, t, h, now) {
  if (now || calm) { tween = null; put(a, e, t, h); return; }
  const a0 = ctl.getAzimuthalAngle(); a = a0 + Math.atan2(Math.sin(a - a0), Math.cos(a - a0)); // shortest way round
  tween = { a0, e0: Math.PI / 2 - ctl.getPolarAngle(), t0: ctl.target.clone(), h0: 1 / cam.zoom, a, e, t, h, s: performance.now() };
}
function ghost(names) { ghosts = new Set(names); for (const n in groups) { const on = ghosts.has(n); groups[n].mats.forEach(m => { m.transparent = on || m.userData.t; m.opacity = on ? (m.userData.inst ? .02 : Math.min(.06, m.userData.o)) : m.userData.o; m.depthWrite = on ? false : m.userData.d; m.needsUpdate = true; }); groups[n].node.traverse(o => { if (o.isMesh) { if (o.userData.cs === undefined) o.userData.cs = o.castShadow; o.castShadow = o.userData.cs && !on; } }); } ren.shadowMap.needsUpdate = true; dirty = true; }
// the two unit doors: the slatted one slides up, the rattan one folds down
const door = { tambour: { u: 0, to: 0, g: 'doorTambour' }, rattan: { u: 0, to: 0, g: 'doorRattan' } };
function doors(open, now) { for (const n in door) { const d = door[n]; d.to = n === open ? 1 : 0; if ((now || calm) && d.u !== d.to) moveDoor(d, d.to); else if (d.u !== d.to) { d.from = d.u; d.s = performance.now(); } } }
function moveDoor(d, u) { d.u = u; groups[d.g].set(u); ren.shadowMap.needsUpdate = true; dirty = true; }
function focus(now) {
  const p = sel.spot || place[sel.rec.s], k = sel.rec ? sel.rec.slot : Math.floor((p.n - 1) / 2), m = slotMatrix(p, k, sel.rec && !p.flat ? .035 : 0);
  const yaw = (p.yaw || 0) * Math.PI / 180, pile = /^(pile|leaning)/.test(p.id);
  // where the pip touches, and which way it points
  let tip, dir;
  if (p.flat) { tip = V(0, .004, .0).applyMatrix4(m); dir = V(-.05, 1, .35); }
  else if (pile) { tip = V(0, .318, 0).applyMatrix4(m); dir = V(-.3, 1, .25); }
  else if (p.door) { tip = V(0, .2, .16).applyMatrix4(m); dir = V(.4, 1, .3); }
  else { tip = V(0, .285, .16).applyMatrix4(m); dir = V(.12, 1, .5).applyAxisAngle(V(0, 1, 0), yaw); }
  dir.normalize(); pip.position.copy(tip); pip.quaternion.setFromUnitVectors(V(0, 0, 1), dir); pip.userData.tip = tip; pip.userData.dir = dir; pip.visible = true; pip.light.position.copy(tip).addScaledVector(dir, .16); pip.light.intensity = .05;
  hero.visible = !!sel.rec; if (sel.rec) hero.matrix.copy(m).multiply(p.flat ? new T.Matrix4().makeScale(.318, .0052, .318) : new T.Matrix4().makeTranslation(0, .1575, 0).multiply(new T.Matrix4().makeScale(Math.max(.0055, p.w / p.n), .317, .317)));
  const h = p.dist * .62 * (asp < 1.2 ? 1.1 : 1);
  doors(p.door, now); ghost(p.ghost || []); go(p.turn === undefined ? ISO[0] : p.turn * RAD, ISO[1], tip.clone().add(V(0, (slim.matches ? -.06 : -.26) * h, 0)), h, now);
}
function loop(t) {
  requestAnimationFrame(loop);
  if (tween) { const w = tween, u = Math.min(1, (performance.now() - w.s) / 1100), k = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2, mix = (p, q) => p + (q - p) * k; put(mix(w.a0, w.a), mix(w.e0, w.e), w.t0.clone().lerp(w.t, k), w.h0 * Math.pow(w.h / w.h0, k)); if (u === 1) tween = null; }
  for (const n in door) { const d = door[n]; if (d.u !== d.to) { const k = Math.min(1, Math.max(0, performance.now() - d.s - (d.to ? 350 : 0)) / 900), e = k < .5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k); moveDoor(d, k === 1 ? d.to : d.from + (d.to - d.from) * e); } }
  ctl.update(); walls();
  if (pip.visible && !document.hidden) { const w = calm ? 0 : Math.sin(t / 260), k = Math.min(3.4, Math.max(.5, 1.45 / cam.zoom)); pip.scale.setScalar(k); pip.position.copy(pip.userData.tip).addScaledVector(pip.userData.dir, (.012 + .014 * (w + 1)) * k); pip.userData.halo.scale.setScalar(.27 + .05 * w); if (!calm) dirty = true; }
  if (dirty && !window.HOLD) { ren.render(scene, cam); dirty = false; }
}
window.VF = { state: () => ({ turn: +(ctl.getAzimuthalAngle() / RAD).toFixed(1), tilt: +(90 - ctl.getPolarAngle() / RAD).toFixed(1), zoom: +cam.zoom.toFixed(3), at: ctl.target.toArray().map(v => +v.toFixed(2)) }), step(q) { if (q) choose(q); else doors(null, true); tween = null; if (sel) focus(true); else if (ctl) go(...homeView(), true); walls(); ren.render(scene, cam); }, sofa() { sofaSide(true); walls(); ren.render(scene, cam); }, view(a, e, t, h) { go(a * RAD, e * RAD, V(...t), h, true); walls(); ren.render(scene, cam); }, place };

// ---------- list and card
let tab = 'album', showHoli = true, genre = null, sub = null; // genre and sub are the filter used on the By genre tab
const GENRES = window.GENRES || {}, inGenre = (r, g, b) => (!g || r.g.includes(g)) && (!b || r.b.includes(b));
const words = f => f < .06 ? 'at the far left end' : f < .28 ? 'toward the left end' : f < .44 ? 'a little left of the middle' : f < .57 ? 'near the middle' : f < .73 ? 'a little right of the middle' : f < .94 ? 'toward the right end' : 'at the far right end';
const nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
function item(title, sub, right, col, fn, cur, rec) { const li = el('li'), b = el('button'), i = el('i'), d = el('div'); i.style.background = col; d.append(el('b', title), el('span', sub)); b.append(i, d, el('em', right || '')); b.onclick = fn; li.append(b); if (cur) li.setAttribute('aria-current', 'true'); if (rec) { li.className = 'rec'; window.COVER && COVER(i, rec); } return li; }
const bySort = (a, b) => a.sort < b.sort ? -1 : 1, many = n => n + (n === 1 ? ' record' : ' records');
function matches() { // title and artist hits first, then records that match through a genre word such as "bossa" or "fusion"
  const q = norm($('q').value).split(' ').filter(Boolean), pool = tab === 'genre' ? RECS.filter(r => inGenre(r, genre, sub)) : RECS;
  const name = r => q.every(w => r.key.includes(w)), wide = r => q.every(w => r.key.includes(w) || r.tags.has(w));
  return [...pool.filter(name).sort(bySort), ...pool.filter(r => !name(r) && wide(r)).sort(bySort)];
}
function chip(text, on, fn) { const b = el('button', text); b.setAttribute('aria-pressed', on); b.onclick = fn; return b; }
function pickGenre(g, b) { tab = 'genre'; genre = g; sub = b || null; $('q').value = ''; draw(); $('list').scrollTop = 0; }
function genreBar() { // back button plus subgenre chips; it scrolls away with the list
  const li = el('li'), n = b => RECS.filter(r => inGenre(r, genre, b)).length, subs = GENRES[genre] || []; li.className = 'chips';
  const back = chip('‹ All genres', false, () => pickGenre(null)); back.className = 'back'; li.append(back);
  if (subs.length) li.append(chip('All ' + n(), !sub, () => pickGenre(genre)), ...subs.map(b => chip(b + ' ' + n(b), sub === b, () => pickGenre(genre, sub === b ? null : b)))); return li;
}
function draw() {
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
    $('count').textContent = inG ? (sub || genre) + ': ' + many(m.length) + (q ? ' found' : '') : q ? many(m.length) + ' found' : 'Sorted by artist';
    if (!m.length) out.push(Object.assign(el('li', 'No match for “' + q + '”' + (inG ? ' in ' + (sub || genre) : '') + '. Try one word from the title or just the last name. It may also be on a spine the videos didn’t show clearly.'), { className: 'none' }));
  }
  $('list').replaceChildren(...out);
}
function choose(s) {
  const was = $('list').scrollTop; sel = s; draw(); $('list').scrollTop = was; const p = s.spot || place[s.rec.s], r = s.rec;
  $('card').hidden = false; $('c-t').textContent = r ? r.t : p.name; $('c-a').textContent = r ? r.a : p.hint;
  $('c-g').replaceChildren(...(r ? [...r.g.map(g => chip(g, false, () => pickGenre(g))), ...r.b.map(b => chip(b, false, () => pickGenre(r.g.find(g => (GENRES[g] || []).includes(b)), b)))] : [])); $('c-g').hidden = !r;
  const w = $('c-w'); w.replaceChildren(); const pile = p.flat || /^(pile|leaning)/.test(p.id);
  if (r) { w.append(el('b', p.name), document.createTextNode(p.flat ? (r.slot ? ', ' + nth(r.slot + 1) + ' from the top. ' : ', on top. ') + p.hint + '.' : pile ? (r.slot ? ', ' + nth(r.slot + 1) + ' from the front. ' : ', front cover. ') + p.hint + '.' : ', ' + words(r.f) + '.')); } else w.textContent = p.recs.length ? p.recs.length + ' cataloged here, about ' + p.n + ' records in all.' : 'The videos don’t show these titles clearly yet.';
  let o = r && r.u ? /visible/.test(r.t) ? 'The video doesn’t show the full title. Check the spine.' : 'Hard to read in the video, so this title is a best guess.' : ''; if (r && !pile) { const i = p.recs.indexOf(r), ok = x => !/visible/.test(x.t), a = p.recs.slice(0, i).reverse().find(ok), b = p.recs.slice(i + 1).find(ok); const near = [a && a.t, b && b.t].filter(Boolean); if (near.length) o += (o ? ' ' : '') + 'Look near ' + near.join(' and ') + '.'; }
  $('c-o').textContent = o; $('c-o').hidden = !o; const bar = !!r && !pile; $('track').hidden = !bar; document.querySelector('.ends').hidden = !bar; if (bar) $('track').style.setProperty('--f', r.f * 100 + '%');
  if (ren) focus();
}
function home() { sel = null; $('card').hidden = true; draw(); if (!ren) return; pip.visible = hero.visible = false; pip.light.intensity = 0; doors(); ghost([]); go(...homeView()); }
$('q').oninput = () => { draw(); $('list').scrollTop = 0; };
$('q').onkeydown = e => { if (e.key === 'Enter') { const b = $('list').querySelector('li:not(.chips) button'); if (b && $('q').value.trim()) b.click(); } };
$('clear').onclick = () => { $('q').value = ''; draw(); $('q').focus(); }; $('shut').onclick = $('home').onclick = home; $('sofa').onclick = () => ren && sofaSide();
$('t-album').onclick = () => { tab = 'album'; draw(); }; $('t-genre').onclick = () => pickGenre(null); $('t-place').onclick = () => { tab = 'place'; $('q').value = ''; draw(); };
$('holi').onclick = () => { showHoli = !showHoli; $('holi').setAttribute('aria-pressed', showHoli); groups.holiday.node.visible = showHoli; ren.shadowMap.needsUpdate = true; dirty = true; };
addEventListener('claude:export', e => e.detail.setRows('#list', RECS.map(r => ({ Artist: r.a, Album: r.t, Genre: r.g.join(', '), Subgenre: r.b.join(', '), Location: place[r.s].name, Position: words(r.f), Note: r.u ? 'best guess' : '' }))));
if (!RECS.length) tab = 'place'; draw();
try { build(); ren.shadowMap.needsUpdate = true; } catch (e) { console.error(e); $('wait').hidden = false; $('wait').textContent = 'The 3D room couldn’t start in this browser. Search still tells you where each record is.'; ren = null; }
}
