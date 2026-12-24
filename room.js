// Low-poly room. Everything static is baked into a few vertex-coloured meshes per furniture group.
window.buildRoom = function (scene, T) {
  const groups = {};
  let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rr = (a, b) => a + R() * (b - a), pick = a => a[Math.floor(R() * a.length)];
  const KIND = {
    matte: { roughness: .85, metalness: 0 }, gloss: { roughness: .32, metalness: .05 }, metal: { roughness: .3, metalness: .7 },
    leaf: { roughness: .55, metalness: 0, side: T.DoubleSide }, glow: { roughness: .4, emissive: 0xffffff, emissiveIntensity: .55 },
    glass: { roughness: .08, metalness: .1, transparent: true, opacity: .28, depthWrite: false }
  };
  function G(name) {
    const buf = {}, node = new T.Group(); node.name = name; scene.add(node);
    let base = new T.Matrix4();
    const g = {
      node, mats: [],
      at(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) { base = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), new T.Vector3(1, 1, 1)); return g; },
      geo(geo, x, y, z, col, o = {}) {
        const k = o.k || 'matte', b = buf[k] || (buf[k] = { p: [], c: [] });
        const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), new T.Vector3(o.sx || 1, o.sy || 1, o.sz || 1)).premultiply(base);
        const s = (geo.index ? geo.toNonIndexed() : geo).attributes.position, v = new T.Vector3(), c = new T.Color(), j = o.j === undefined ? .035 : o.j;
        for (let i = 0; i < s.count; i += 3) {
          c.set(col); const d = 1 + (R() - .5) * 2 * j; c.r *= d; c.g *= d; c.b *= d; c.convertSRGBToLinear();
          for (let q = 0; q < 3; q++) { v.fromBufferAttribute(s, i + q).applyMatrix4(m); b.p.push(v.x, v.y, v.z); b.c.push(c.r, c.g, c.b); }
        }
        return g;
      },
      box(w, h, d, x, y, z, col, o) { return g.geo(new T.BoxGeometry(w, h, d), x, y, z, col, Object.assign({ j: .015 }, o)); },
      cyl(a, b, h, x, y, z, col, o = {}) { return g.geo(new T.CylinderGeometry(a, b, h, o.n || 12), x, y, z, col, o); },
      ball(r, x, y, z, col, o = {}) { return g.geo(new T.IcosahedronGeometry(r, o.d === undefined ? 1 : o.d), x, y, z, col, o); },
      pill(w, h, d, r, x, y, z, col, o) { return g.geo(pill(w, h, d, r), x, y, z, col, o); },
      tex(geo, x, y, z, mat, o = {}) { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); m.applyMatrix4(base); m.castShadow = !!o.cast; m.receiveShadow = true; node.add(m); g.mats.push(mat); return g; },
      done() {
        for (const k in buf) {
          const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(buf[k].p, 3)); q.setAttribute('color', new T.Float32BufferAttribute(buf[k].c, 3)); q.computeVertexNormals();
          const mat = new T.MeshStandardMaterial(Object.assign({ vertexColors: true }, KIND[k])); if (k === 'glow') mat.emissive = new T.Color(0x9a4a10);
          const m = new T.Mesh(q, mat); m.castShadow = k !== 'glass'; m.receiveShadow = true; node.add(m); g.mats.push(mat);
        }
        g.mats.forEach(m => { m.userData.o = m.opacity; m.userData.t = m.transparent; m.userData.d = m.depthWrite; });
        return g;
      }
    };
    return groups[name] = g;
  }
  function pill(w, h, d, r) { // softly bevelled block, centred
    const s = new T.Shape(), a = w / 2 - r, b = h / 2 - r, e = r * .55;
    s.moveTo(-a, -b - r + e); s.lineTo(a, -b - r + e); s.lineTo(a + r - e, -b); s.lineTo(a + r - e, b); s.lineTo(a, b + r - e); s.lineTo(-a, b + r - e); s.lineTo(-a - r + e, b); s.lineTo(-a - r + e, -b); s.closePath();
    const q = new T.ExtrudeGeometry(s, { depth: Math.max(.001, d - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: e, bevelSegments: 2, curveSegments: 1, steps: 1 }); q.translate(0, 0, -d / 2 + r); return q;
  }
  function canvas(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; }
  const texMat = (t, o) => new T.MeshStandardMaterial(Object.assign({ map: t, roughness: .8 }, o));
  const WAL = '#87522a', WAL2 = '#9c6331', WALD = '#5a3419', HON = '#b87d38', PINE = '#dcae6c', PINE2 = '#e3bb80', PLY = '#e6c793', WALL = '#d3c8b8', WALL2 = '#ddd4c6', INK = '#1c1a19';
  const PI = Math.PI;

  // ---------- shell
  { const g = G('shell'), sw = G('shelfWall'), ww = G('windowWall'); // walls are their own groups so app.js can hide the near ones
    g.box(5.61, .1, 5.05, .305, -.056, 2.425, '#3a2a22');
    for (let r = 0; r < 25; r++) for (let x = -2.75 - (r % 3) * .4; x < 2.95; x += 1.2) { const a = Math.max(x, -2.5), b = Math.min(x + 1.2, 2.95); if (b - a > .02) g.box(b - a - .008, .012, .192, (a + b) / 2, -.002, .1 + r * .2, pick(['#6a4b3b', '#72523f', '#614436', '#7a5946', '#684a3c']), { j: .03 }); }
    sw.box(5.61, 2.5, .1, .305, 1.24, -.05, WALL);
    sw.box(5.45, .08, .014, .225, .04, .007, '#e9e2d6');
    const W = [[.36, .59], [.93, 1.16], [1.5, 1.73]], y0 = .45, y1 = 2.12; let z = 0;
    for (const [a, b] of W.concat([[4.95, 4.95]])) { ww.box(.16, 2.5, a - z, 3.03, 1.24, (a + z) / 2, WALL2); z = b; }
    for (const [a, b] of W) { const m = (a + b) / 2, w = b - a;
      ww.box(.16, y0, w, 3.03, y0 / 2 - .01, m, WALL2); ww.box(.16, 2.49 - y1, w, 3.03, (2.49 + y1) / 2, m, WALL2);
      ww.box(.02, y1 - y0, w, 3.09, (y0 + y1) / 2, m, '#33424a', { k: 'gloss' }); ww.box(.012, 1.33, w - .03, 3.07, 1.12, m, '#74857f');
      ww.box(.03, .022, w, 3.065, 1.79, m, '#23292c'); for (const s of [a + .009, b - .009]) ww.box(.03, y1 - y0, .018, 3.065, (y0 + y1) / 2, s, '#c9c4ba');
      for (let i = 0; i < 7; i++) ww.ball(.008, 3.055, y1 - .04 - i * .042, m + Math.sin(i * 2.2) * w * .3, '#ffe2a6', { k: 'glow', d: 0 }); }
    // framed print over the sofa: the real scan, see art.js
    const motel = new T.Texture(); motel.encoding = T.sRGBEncoding; motel.anisotropy = 8; { const im = new Image(); im.onload = () => { motel.image = im; motel.needsUpdate = true; scene.userData.redraw && scene.userData.redraw(); }; im.src = window.PRINT; }
    ww.box(.03, .92, 1.26, 2.932, 1.62, 2.76, '#ffffff'); ww.box(.008, .84, 1.18, 2.914, 1.62, 2.76, '#e9e9e7'); ww.tex(new T.PlaneGeometry(1.16, 0.7948), 2.908, 1.62, 2.76, texMat(motel), { ry: -PI / 2 });
    // cowhide: russet with a ragged white edge
    const hide = (k, ph, y, col) => { const pts = []; for (let i = 0; i < 44; i++) { const a = i / 44 * 2 * PI, q = k * (1 + .13 * Math.sin(a * 4 + .6) + .06 * Math.sin(a * 7 + ph) + .035 * Math.sin(a * 17 + ph * 3)); pts.push(new T.Vector2(Math.cos(a) * 1.22 * q, Math.sin(a) * .98 * q)); } g.geo(new T.ExtrudeGeometry(new T.Shape(pts), { depth: .006, bevelEnabled: false }), .95, y, 2.62, col, { rx: -PI / 2, j: .05 }); };
    hide(1, 0, .008, '#eee4d3'); hide(.88, 2.1, .0125, '#9a5426');
    // ---------- art on the wall
    const sea = canvas(128, 96, (c, w, h) => { const f = (a, y, k) => { c.fillStyle = a; c.fillRect(0, y, w, k); }; f('#b9cdd6', 0, 30); f('#3c7ea3', 28, 14); f('#2f6c96', 38, 12); f('#4f9cb8', 50, 9); f('#dfe9e4', 58, 6); f('#d9c39a', 63, 33); c.strokeStyle = '#ffffff88'; for (let i = 0; i < 22; i++) { c.beginPath(); const y = 32 + i * 1.3, x = (i * 37) % 120; c.moveTo(x, y); c.lineTo(x + 14, y); c.stroke(); } c.fillStyle = '#c2a26f'; for (let i = 0; i < 30; i++) c.fillRect((i * 29) % 128, 68 + (i * 11) % 26, 9, 2); });
    sw.box(.44, .4, .03, 1.79, 1.68, .015, '#b8b2a4'); sw.box(.38, .34, .012, 1.79, 1.68, .034, '#d8d3c6'); sw.tex(new T.PlaneGeometry(.32, .27), 1.79, 1.68, .043, texMat(sea));
    sw.box(.32, .44, .022, 2.23, 1.5, .012, '#b78a5b'); sw.box(.29, .41, .01, 2.23, 1.5, .02, '#f7f3ea'); sw.box(.05, .13, .006, 2.23, 1.48, .027, '#2d8f93'); sw.ball(.028, 2.23, 1.56, .027, '#54b3a4', { sz: .2 }); for (const a of [-.06, .06]) sw.cyl(.004, .006, .12, 2.23 + a, 1.48, .027, '#3c6a48', { n: 5 }).ball(.022, 2.23 + a, 1.55, .027, '#4b9a62', { sz: .2, d: 0 });
    sw.box(.34, .4, .02, 1.8, 1.24, .011, INK).box(.24, .3, .01, 1.8, 1.24, .02, '#e9dfc0'); sw.box(.24, .19, .02, 2.2, 1.12, .011, '#3b2a20').box(.2, .15, .01, 2.2, 1.12, .02, '#efe9dc');
    g.done(); sw.done(); ww.done(); }

  // ---------- wall behind the right section of the sofa (hidden while the camera is outside it, see app.js)
  { const g = G('sofaWall'), Z = 4.85, X0 = .22, X1 = 2.95, y0 = .3, y1 = 2.12, S = '#b3afab'; let x = X0;
    const W = [[.55, 1.45], [1.73, 2.63]];
    for (const [a, b] of W.concat([[X1, X1]])) { if (a > x) g.box(a - x, 2.5, .1, (a + x) / 2, 1.24, Z + .05, WALL2); x = b; }
    for (const [a, b] of W) { const m = (a + b) / 2, w = b - a;
      g.box(w, y0, .1, m, y0 / 2 - .01, Z + .05, WALL2).box(w, 2.49 - y1, .1, m, (2.49 + y1) / 2, Z + .05, WALL2);
      g.box(w, y1 - y0, .02, m, (y0 + y1) / 2, Z + .08, '#2b363c', { k: 'gloss' }); // glass
      g.box(w - .02, y1 - y0 - .06, .01, m, (y0 + y1) / 2 - .02, Z + .03, S); g.box(w - .02, .025, .022, m, y0 + .04, Z + .028, '#7f7b78'); // shade and hem bar
      g.box(w + .06, .13, .09, m, y1 + .015, Z - .035, '#a29e9a').box(w + .064, .008, .094, m, y1 - .046, Z - .035, '#75716f'); } // valance
    g.box(X1 - X0, .08, .014, (X0 + X1) / 2, .04, Z - .007, '#e9e2d6'); g.done(); g.node.traverse(o => { if (o.isMesh) o.castShadow = false; }); }

  // ---------- walnut unit
  { const g = G('unit'), Z = .4;
    const v = (x, y0, y1, d, c) => g.box(.028, y1 - y0, d, x, (y0 + y1) / 2, d / 2 + .004, c || WAL), h = (x0, x1, y, d, c, t = .024) => g.box(x1 - x0, t, d, (x0 + x1) / 2, y, d / 2 + .004, c || WAL2);
    // base cabinet
    g.box(1.56, .03, .46, .76, .635, .234, HON); g.box(.95, .47, .42, 1.055, .385, .214, WAL); g.box(.024, .47, .42, .002, .385, .214, WAL); g.box(.57, .02, .42, .295, .611, .214, WALD); g.box(.57, .47, .012, .295, .385, .012, '#3a2213'); // hollow bay on the left g.box(1.56, .028, .46, .76, .145, .234, WAL2);
    for (const x of [.1, 1.42]) for (const z of [.07, .4]) g.cyl(.017, .012, .13, x, .065, z, WALD, { n: 7 }); g.box(1.4, .03, .03, .76, .115, .4, WALD);
    for (const x of [.735, 1.03, 1.325]) { g.box(.285, .43, .016, x, .39, .432, '#7d431d'); g.box(.255, .4, .012, x, .39, .44, '#935a2a', { j: .03 }); }
    for (const x of [-.008, .58, 1.528]) g.box(.024, .47, .03, x, .385, .432, WAL2);
    // hutch
    v(.014, .65, 1.8, Z); v(.597, .65, 1.8, Z); v(1.486, .65, 1.8, Z); h(0, 1.5, 1.8, Z + .015, WAL2, .03); g.box(1.44, .07, .016, .75, 1.75, Z - .01, WAL2);
    g.box(1.46, .32, .012, .75, 1.64, .014, WALD); // dark back at the top
    h(.028, .584, 1.31, Z, WAL2); h(.028, .584, .95, Z + .01, WAL2); h(.61, 1.472, .982, Z - .01, WAL2); h(.61, 1.472, 1.245, Z - .03); h(.61, 1.472, 1.515, Z - .03); h(0, 1.5, .662, Z + .01, WAL2);
    for (let i = 0; i < 3; i++) { const y = .72 + i * .09; g.box(.552, .085, .02, .306, y, Z - .004, ['#b06f2c', '#a96827', '#b57632'][i], { j: .03 }); g.box(.552, .003, .024, .306, y + .044, Z - .006, WALD); g.cyl(.008, .008, .026, .306, y + .01, Z + .018, '#c9a45a', { n: 8, rx: PI / 2, k: 'metal' }); }
    const ratt = canvas(256, 96, (c, w, hh) => { c.fillStyle = '#c98f43'; c.fillRect(0, 0, w, hh); for (let y = 0; y < hh; y += 4) for (let x = 0; x < w; x += 6) { c.fillStyle = (x / 6 + y / 4) % 2 ? '#e0ab5c' : '#a96f2c'; c.fillRect(x, y, 5, 3); } });
    g.box(.862, .31, .012, 1.041, .822, .012, '#3a2213');
    // two moving doors: set(0) shut, set(1) open
    { const d = G('doorTambour'), slats = [], mk = (w, h, dp, x, y, z, col) => { const m = new T.Mesh(new T.BoxGeometry(w, h, dp), new T.MeshStandardMaterial({ color: new T.Color(col).convertSRGBToLinear(), roughness: .85 })); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; m.userData.y = y; d.node.add(m); d.mats.push(m.material); slats.push(m); };
      for (let i = 0; i < 26; i++) mk(.56, .0125, .02, .285, .176 + i * .0172, .436, i % 2 ? '#7a4520' : '#93592b'); mk(.09, .016, .02, .285, .19, .452, HON); d.done();
      d.set = u => { for (const m of slats) { m.position.y = m.userData.y + u * .405; m.visible = m.position.y < .628; } }; }
    { const d = G('doorRattan'), y0 = .677, z0 = Z - .002; d.box(.862, .296, .014, 0, .149, -.008, WAL); d.tex(new T.PlaneGeometry(.8, .24), 0, .149, .0005, texMat(ratt)); d.tex(new T.PlaneGeometry(.82, .27), 0, .149, -.0158, texMat(ratt), { ry: PI });
      for (const y of [.012, .284]) d.box(.862, .024, .026, 0, y, .002, WAL2); for (const x of [-.419, .419]) d.box(.024, .248, .026, x, .148, .002, WAL2); d.box(.14, .014, .03, 0, .283, .022, WALD); d.done();
      d.node.position.set(1.041, y0, z0); d.set = u => { d.node.rotation.x = u * PI / 2 * .98; }; }
    // turntable
    const slip = canvas(128, 128, c => { c.fillStyle = '#e5446d'; c.fillRect(0, 0, 128, 128); const cols = ['#f3a5b8', '#d92c5c', '#2a5fb0', '#5cc0ea', '#1f4a9a', '#8fd8f2', '#2f8a5b', '#f0a53a']; for (let i = 0; i < 8; i++) { c.strokeStyle = cols[i]; c.lineWidth = 11; c.beginPath(); c.moveTo(10 + i * 15, 0); c.bezierCurveTo(70 + i * 12, 34, -10 + i * 14, 70, 40 + i * 16, 128); c.stroke(); } });
    g.box(.42, .036, .31, .345, 1.012, .215, '#24345c', { k: 'gloss' }); for (const x of [.18, .51]) for (const z of [.1, .33]) g.cyl(.022, .024, .03, x, .977, z, INK, { n: 9 });
    g.cyl(.142, .142, .016, .32, 1.04, .215, '#b9b9bd', { n: 28, k: 'metal' }); g.tex(new T.CircleGeometry(.14, 28), .32, 1.0495, .215, texMat(slip), { rx: -PI / 2 }); g.cyl(.004, .004, .02, .32, 1.056, .215, '#ddd', { n: 6 });
    g.cyl(.02, .02, .035, .51, 1.045, .12, INK, { n: 10 }); // the arm swings and the lid lifts when a record plays
    { const d = G('deckArm'); d.box(.009, .008, .2, -.018, 0, .09, '#2a2a2c', { ry: -.18 }).box(.02, .014, .03, -.036, -.006, .19, INK); d.done(); d.node.position.set(.51, 1.066, .12); }
    { const d = G('deckLid'); d.box(.42, .075, .31, 0, .0375, .155, '#b9c7d6', { k: 'glass' }); d.done(); d.node.position.set(.345, 1.0325, .06); }
    // amplifier
    g.box(.31, .13, .25, .79, 1.068, .24, '#a5652d'); g.box(.29, .075, .006, .79, 1.083, .367, '#cfcfcb', { k: 'metal' }); g.box(.29, .034, .006, .79, 1.028, .367, INK);
    for (const [x, r] of [[.69, .019], [.745, .009], [.8, .009], [.835, .009], [.89, .019]]) g.cyl(r, r, .018, x, 1.083, .377, '#e9e9e6', { n: 12, rx: PI / 2, k: 'metal' }); g.cyl(.036, .036, .03, .75, 1.15, .24, INK, { n: 14 }).cyl(.026, .036, .014, .75, 1.17, .24, '#333', { n: 14 }); g.box(.12, .012, .03, .87, 1.14, .22, INK, { ry: .2 });
    // bar tray
    g.cyl(.15, .15, .012, 1.19, 1.0, .22, '#70665a', { n: 18, k: 'metal' }); g.cyl(.05, .055, .1, 1.24, 1.056, .15, '#7b2413', { n: 8, k: 'gloss' }).cyl(.014, .03, .05, 1.24, 1.13, .15, '#e8eef0', { n: 8, k: 'glass' }).ball(.018, 1.24, 1.17, .15, '#e8eef0', { k: 'glass' });
    g.cyl(.045, .05, .09, 1.13, 1.052, .16, '#dfe9ec', { n: 10, k: 'glass' }).cyl(.022, .026, .05, 1.13, 1.12, .16, '#dfe9ec', { n: 10, k: 'glass' }); for (const [x, z] of [[1.1, .29], [1.17, .3], [1.24, .28], [1.3, .24], [1.05, .22]]) g.cyl(.026, .021, .06, x, 1.036, z, '#dfe9ec', { n: 9, k: 'glass' });
    g.cyl(.017, .017, .08, 1.38, 1.034, .27, '#c22a33', { n: 9 }).cyl(.0175, .0175, .02, 1.38, 1.05, .27, '#f3e8dd', { n: 9 }); g.cyl(.026, .026, .058, 1.435, 1.023, .27, '#efe9da', { n: 11 }).cyl(.027, .027, .014, 1.435, 1.058, .27, '#c9a45a', { n: 11, k: 'metal' });
    // tiki mugs: carved totems from stacked rings with brows, eyes, nose and mouth
    const tiki = (x, y, z, ht, r, a, b, sq) => { const n = sq ? 4 : 9, ry = sq ? PI / 4 : rr(-.2, .2), k = 'gloss'; g.cyl(r * .95, r * .8, ht * .3, x, y + ht * .15, z, a, { n, ry, k }).cyl(r, r * .86, ht * .42, x, y + ht * .5, z, a, { n, ry, k }).cyl(r * 1.08, r * .96, ht * .28, x, y + ht * .85, z, a, { n, ry, k }).cyl(r * .92, r * .92, .004, x, y + ht, z, '#2b1c14', { n, ry }); const f = z + r * (sq ? .72 : .93);
      g.box(r * 1.35, ht * .05, r * .3, x, y + ht * .72, f, b); for (const s of [-1, 1]) g.box(r * .42, ht * .08, r * .2, x + s * r * .42, y + ht * .62, f, b, { rz: s * .25 }); g.box(r * .26, ht * .22, r * .45, x, y + ht * .56, f, a, { k }); g.box(r * 1.05, ht * .11, r * .24, x, y + ht * .34, f, b).box(r * .8, ht * .04, r * .28, x, y + ht * .34, f, '#2b1c14'); for (const s of [-1, 1]) g.box(r * .3, ht * .2, r * .3, x + s * r * .75, y + ht * .14, f - r * .2, b); };
    const m1 = 1.257, m2 = 1.527;
    tiki(.655, m1, .29, .16, .033, '#e4d8c3', '#3a2c25'); tiki(.735, m1, .27, .165, .035, '#c9a57c', '#f0dfc0'); tiki(.83, m1, .28, .18, .034, '#4b2f25', '#7fa79a'); tiki(.925, m1, .27, .17, .036, '#1d6d8c', '#59b2c4', 1); tiki(1.02, m1, .28, .185, .038, '#dc8a36', '#f6c878', 1); tiki(1.115, m1, .27, .165, .034, '#2f211c', '#8a6a53'); tiki(1.2, m1, .25, .17, .034, '#b4541a', '#e08a3b');
    tiki(.78, m1, .14, .12, .03, '#a12f26', '#e8b27b'); tiki(.88, m1, .13, .12, .03, '#2d5a4c', '#8fc0a0'); tiki(.98, m1, .13, .12, .03, '#6b3b28', '#e0b58a'); tiki(1.07, m1, .15, .1, .028, '#d65a24', '#ffe0a8');
    g.box(.15, .185, .016, 1.35, m1 + .09, .27, '#e9e1cd', { rx: -.16, ry: -.15 }).box(.09, .12, .018, 1.35, m1 + .09, .272, '#6fa5c9', { rx: -.16, ry: -.15 });
    tiki(.68, m2, .27, .17, .034, '#1a2b46', '#3f5f8a'); tiki(.79, m2, .27, .175, .032, '#b98d33', '#f0d27a'); tiki(.74, m2, .13, .15, .03, '#8d2320', '#d2614c'); tiki(1.04, m2, .27, .17, .036, '#6b3322', '#e7413b'); tiki(1.14, m2, .27, .165, .037, '#efe3c4', '#8bbf6a');
    const nut = (x, a, b) => { g.ball(.05, x, m2 + .048, .27, a, { k: 'gloss' }).cyl(.036, .036, .008, x, m2 + .093, .27, '#20140e', { n: 10 }); for (let i = -2; i < 3; i++) g.box(.007, .034, .008, x + i * .015, m2 + .05, .27 + .049 - Math.abs(i) * .004, b, { rz: i * .14 }); }; nut(.92, '#3a2318', '#f5efe2'); nut(1.25, '#2e2a1c', '#d9b52f');
    g.ball(.046, 1.36, m2 + .045, .26, '#d8a27a', { d: 1, sy: .9 }).box(.05, .015, .03, 1.36, m2 + .035, .3, '#f4e6d2').box(.02, .012, .02, 1.34, m2 + .062, .298, '#3a2318').box(.02, .012, .02, 1.38, m2 + .062, .298, '#3a2318'); g.cyl(.045, .04, .09, .87, m2 + .045, .13, '#a7531f', { n: 9 });
    g.done(); }

  // ---------- pine floating shelves and books
  { const g = G('pine'); const X0 = -2.75, X1 = -.14, D = .3, tops = [.45, .855, 1.235, 1.6, 1.93];
    for (const t of tops) g.box(X1 - X0, .08, D, (X0 + X1) / 2, t - .04, D / 2 + .002, pick([PINE, PINE2]), { j: .03 }).box(X1 - X0, .004, .004, (X0 + X1) / 2, t - .03, D + .003, '#c1914f').box(X1 - X0, .003, .004, (X0 + X1) / 2, t - .055, D + .003, '#c99a58');
    for (const x of [-2.1, -1.2, -.35]) g.box(.03, 1.9, .012, x, 1.0, .008, '#4a4a4c');
    const cook = ['#e9e4d8', '#f4f1ea', '#d8343a', '#2a6db3', '#e8488a', '#f0a6a0', '#f7f2e6', '#a9cfe0', '#d9a44b', '#c0202b', '#3f8fd0', '#6b2f3e', '#24613a', '#4c86b8', '#357a63', '#efe7d2', '#c22f35', '#1f4d78', '#e9e1d2', '#d24a2c', '#b8dcc6', '#dfe8d4', '#222', '#f2c230', '#1e8a9a'];
    const row = (x, end, y, lo, hi, pal, wl = .014, wh = .042) => { while (x < end) { const w = rr(wl, wh), h = rr(lo, hi), d = rr(.17, .23); if (x + w > end) break; const c = pick(pal); g.box(w - .002, h, d, x + w / 2, y + h / 2, D - .025 - d / 2, c); g.box(w * .45, h * rr(.25, .5), .002, x + w / 2, y + h * rr(.45, .6), D - .024, pick(['#ffffff', '#1f1f1f', '#f3d27a', '#e8e0d0'])); x += w; } };
    const flat = (x, y, n) => { let t = y; for (let i = 0; i < n; i++) { const h = rr(.02, .034); g.box(rr(.22, .28), h, .19, x + rr(-.01, .01), t + h / 2, .16, pick(cook), { ry: rr(-.05, .05) }); t += h; } };
    row(-2.3, -.86, .855, .235, .265, cook, .024, .05); flat(-1.9, 1.122, 2); flat(-1.45, 1.122, 2); flat(-1.05, 1.122, 2); row(-2.72, -2.56, .855, .18, .22, cook); 
    row(-2.72, -1.98, 1.235, .19, .25, cook, .012, .03); row(-1.72, -.34, 1.235, .2, .26, cook, .016, .04); flat(-1.5, 1.5, 1);
    const mix = ['#f3efe6', '#efe9da', '#e07c2a', '#2c67a8', '#ffffff', '#1f8a86', '#e6c229', '#7b3e8c', '#2d2d30', '#f0ece2', '#58a6c9', '#c9282d', '#e7dcc4', '#8fbf5a']; row(-2.45, -.62, 1.6, .16, .225, mix, .012, .03); row(-.6, -.18, 1.6, .16, .22, ['#1c1c1f', '#a91f25', '#2b3d66', '#1d8aa0', '#c62a30', '#222', '#e8c44a'], .014, .03);
    g.pill(.27, .33, .27, .035, -1.432, .177, .15, '#17181a'); // black speaker between the two floor rows
    // moai, tiki carving, headphones, dac, black speaker, coral, gnomes, records player boxes
    g.box(.07, .13, .05, -.24, 1.305, .2, '#e9e4d8', { rx: -.06 }).box(.018, .06, .03, -.24, 1.31, .23, '#f4f0e6').box(.08, .016, .05, -.24, 1.35, .21, '#dcd6c8').cyl(.025, .025, .018, -.24, 1.245, .26, '#8b8b86', { n: 12, k: 'metal' });
    g.cyl(.03, .034, .24, -.6, .975, .16, '#7a3d1c', { n: 8 }); for (let i = 0; i < 5; i++) g.cyl(.036, .032, .014, -.6, .88 + i * .05, .16, '#5b2b12', { n: 8 }); g.box(.05, .012, .02, -.6, 1.04, .19, '#4a2210').box(.02, .05, .02, -.6, 1.01, .195, '#8d4a24');
    g.geo(new T.TorusGeometry(.05, .012, 6, 14), -.72, .91, .19, INK, { rx: -.9 }).cyl(.03, .03, .028, -.76, .872, .22, '#2a2a2a', { n: 12 }).cyl(.03, .03, .028, -.68, .872, .22, '#b9b9b9', { n: 12 }); g.box(.13, .034, .09, -.42, .872, .17, INK).cyl(.011, .011, .05, -.5, .88, .18, '#cda56a', { n: 7 }); g.box(.35, .3, .008, -.4, 1.01, .012, '#a7a39c');
    g.pill(.11, .24, .1, .03, -2.45, .975, .18, '#17181a'); for (let i = 0; i < 9; i++) g.ball(.018, -2.54 + rr(-.02, .02), .875 + rr(0, .025), .24 + rr(-.01, .02), '#f3eee4', { d: 0 });
    for (const x of [-1.87, -1.79]) g.cyl(.018, .034, .09, x, 1.28, .2, '#f1ede6', { n: 8 }).cyl(.002, .024, .1, x, 1.36, .2, '#c81f2c', { n: 8 }).ball(.01, x, 1.326, .222, '#e6b08c', { d: 0 }); g.box(.36, .045, .24, -2.4, 1.955, .16, INK).box(.28, .03, .2, -2.38, 1.99, .16, '#2b1d18'); g.box(.4, .012, .24, -1.6, 1.94, .15, '#27364f');
    for (let i = 0; i < 8; i++) g.cyl(.003, .005, .16, -2.52 + i * .012, 1.67, .2, '#b98d5c', { n: 4, rz: rr(-1.1, 1.1), rx: rr(-.4, .4) });
    g.done(); g.node.scale.x = .885; g.node.position.x = -.0161; }

  // ---------- crates
  const crate = (g, w, x, y, z, yaw) => { const D = .33, H = .352, t = .012; g.at(x, y, z, yaw); g.box(w, t, D, w / 2, t / 2, -D / 2, PLY).box(w, t, D, w / 2, H - t / 2, -D / 2, PLY).box(t, H, D, t / 2, H / 2, -D / 2, PLY).box(t, H, D, w - t / 2, H / 2, -D / 2, PLY).box(w, H, .008, w / 2, H / 2, -D + .004, '#b8955f'); g.at(); };
  { const g = G('crates'); for (let i = 0; i < 3; i++) crate(g, .36, 1.56, .012 + i * .352, .345, 0);
    for (const z of [.72, 1.105]) crate(g, .383, 2.2, .012, z, -PI / 2); crate(g, .358, 2.2, .012, .358, -PI / 2); g.box(.32, .19, .3, 2.73, .097, .27, PLY); for (const z of [.5, .885, 1.27]) for (const y of [.012, .364]) crate(g, z > 1.2 ? .22 : .383, 2.56, y, z, -PI / 2);
    // record tops and odds in the back crates
    for (let i = 0; i < 120; i++) g.box(.24, .3, .0055, 2.7, .53, .52 + i * .0079, pick(['#efeae0', '#ddd6c9', '#2a2828', '#b8343a', '#8a8f93', '#3a5f8a', '#cfc7b6']));
    g.box(.07, .02, .12, 2.36, .374, 1.3, '#3a2a1c');
    // record cleaner
    g.pill(.21, .27, .36, .02, 2.33, .51, 1.29, '#8d7f72', { k: 'gloss' }); g.box(.2, .012, .34, 2.33, .648, 1.29, '#3a332e').cyl(.036, .036, .01, 2.223, .47, 1.38, INK, { n: 18, rz: PI / 2 }).cyl(.02, .02, .012, 2.221, .47, 1.38, '#77736e', { n: 16, rz: PI / 2 });
    // books, orchid pot, lamp
    let y = .716; for (const [c, h] of [['#d9b98a', .028], ['#2a4a3a', .022], ['#efe7d8', .03], ['#1d1d1d', .026], ['#8fa24b', .008]]) { g.box(.27, h, .27, 2.74, y + h / 2, 1.08, c, { ry: rr(-.08, .08) }); y += h; }
    g.cyl(.075, .066, .11, 2.74, y + .055, 1.08, '#b8651f', { n: 14 }); for (let i = 0; i < 4; i++) g.cyl(.077 - i * .001, .077 - i * .001, .006, 2.74, y + .095 - i * .025, 1.08, '#d68a3b', { n: 14 }); g.cyl(.066, .066, .01, 2.74, y + .112, 1.08, '#6b553c', { n: 12 }); const oy = y + .115;
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + .3; g.geo(new T.SphereGeometry(.1, 6, 4), 2.74 + Math.cos(a) * .08, oy + .03, 1.08 + Math.sin(a) * .08, '#2f5d33', { k: 'leaf', ry: -a, rz: .45, sy: .1, sz: .34 }); }
    const st = new T.CatmullRomCurve3([[2.74, oy, 1.08], [2.75, oy + .2, 1.1], [2.7, oy + .36, 1.04], [2.62, oy + .34, .98], [2.57, oy + .18, .94]].map(p => new T.Vector3(...p))); g.geo(new T.TubeGeometry(st, 14, .004, 5), 0, 0, 0, '#46613a');
    for (let i = 0; i < 11; i++) { const p = st.getPoint(.52 + i * .047), s = .026 + (i < 7 ? .006 : 0), o = (i % 2 ? .024 : -.024); for (let k = 0; k < 5; k++) { const a = k * 1.257 + .3; g.geo(new T.CircleGeometry(s, 6), p.x - .02, p.y + Math.sin(a) * s * .8, p.z + o + Math.cos(a) * s * .8, k % 2 ? '#f6eef2' : '#ffffff', { k: 'leaf', ry: -PI / 2 + .3 }); } g.ball(.009, p.x - .034, p.y, p.z + o, '#b01d6c', { d: 0 }); }
    g.geo(new T.TorusGeometry(.075, .048, 9, 22), 2.74, .768, 1.375, '#ff8a1f', { k: 'glow', rx: PI / 2, j: .02 });
    // monstera pot
    g.cyl(.19, .19, .016, 2.74, .724, .74, '#8d4a26', { n: 18 }).cyl(.15, .135, .26, 2.74, .862, .74, '#f3f0ec', { n: 16 }).cyl(.135, .135, .01, 2.74, .99, .74, '#4b3a2b', { n: 14 }); g.ball(.035, 2.62, .74, .95, '#f5f1ea', { sy: .6 });
    g.done(); }

  // ---------- monstera
  { const g = G('leaf'); const leafGeo = s => { const o = [[0, -.12]], N = 6; const half = sg => { const a = []; for (let i = 0; i < N; i++) { const t = i / (N - 1), w = Math.sin(PI * (.2 + t * .74)) * .5, y = -.22 + t * .98; a.push([sg * w * .8, y - .02], [sg * w, y + .06]); if (i < N - 1) a.push([sg * w * .42, y + .1 - .02]); } return a; }; const r = half(1), l = half(-1).reverse(); const pts = o.concat(r, [[0, .95]], l).map(p => new T.Vector2(p[0] * s, p[1] * s)); const q = new T.ShapeGeometry(new T.Shape(pts)), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / s, y = p.getY(i) / s; p.setZ(i, -s * (.35 * x * x + .22 * Math.max(0, y) ** 2)); } return q; };
    const stem = (a, b, m, r = .008) => g.geo(new T.TubeGeometry(new T.CatmullRomCurve3([a, m, b].map(p => new T.Vector3(...p))), 8, r, 5), 0, 0, 0, '#5b8040');
    const L = (x, y, z, s, ry, rx, rz, from, mid) => { stem(from, [x, y, z], mid); g.geo(leafGeo(s), x, y, z, pick(['#24552f', '#2b6136', '#1f4a2b', '#326b3c']), { k: 'leaf', ry, rx, rz, j: .1 }); };
    const O = [2.72, 1.0, .74];
    L(2.6, 1.3, .5, .27, -1.0, -.9, .8, O, [2.66, 1.2, .62]); L(2.52, 1.33, .72, .3, -1.35, -1.0, -.5, O, [2.62, 1.25, .73]); L(2.62, 1.42, 1.0, .32, -1.5, -1.0, -1.1, O, [2.6, 1.2, .9]); L(2.76, 1.36, .62, .24, -.6, -.7, .2, O, [2.76, 1.2, .68]);
    L(2.24, .84, 1.06, .36, -1.45, -1.1, -2.0, [2.58, .8, .78], [2.36, .92, .9]); L(2.1, .62, .86, .28, -1.4, -.75, -2.8, [2.58, .8, .78], [2.28, .82, .8]);
    g.geo(new T.TubeGeometry(new T.CatmullRomCurve3([[2.72, 1.0, .74], [2.56, 1.06, .72], [2.52, .92, .72], [2.58, .8, .78]].map(p => new T.Vector3(...p))), 12, .017, 6), 0, 0, 0, '#7a8a55', { j: .15 });
    for (let i = 0; i < 4; i++) g.geo(new T.TubeGeometry(new T.CatmullRomCurve3([[2.66, 1.0, .74], [2.5 - i * .03, 1.05 - i * .04, .65 + i * .07], [2.52, .74, .6 + i * .12]].map(p => new T.Vector3(...p))), 8, .004, 4), 0, 0, 0, '#8c6f52'); g.done(); }

  // ---------- speakers
  const speaker = (g, x, z, yaw, by) => { g.at(x, 0, z, yaw); g.box(.25, .42, .27, 0, by + .21, 0, '#6d3a23', { j: .03 }).box(.234, .404, .012, 0, by + .21, .139, '#161616').box(.034, .022, .004, -.07, by + .375, .147, '#d6a93a', { k: 'metal' }); for (const a of [-.04, .04]) g.cyl(.022, .022, by - .03, a, by / 2, 0, '#17181a', { n: 9 }); g.box(.26, .02, .3, 0, .022, 0, '#1f2526').box(.16, .012, .18, 0, by - .006, 0, '#17181a'); g.at(); };
  { const g = G('speakerL'); speaker(g, -.21, .66, .5, .58); g.done();
    const d = G('stand'); d.box(.1, .034, .1, -.02, .02, 0, '#9a5a32').box(.1, .014, .05, -.02, .044, -.024, '#7f4626'); d.done(); d.node.position.set(-.21, 1.02, .66); d.node.rotation.y = .4; } // the wood block that holds the sleeve of the record being played
  { const g = G('speakerR'); speaker(g, 2.1, .24, -.35, .575); g.done(); }

  // ---------- floor things
  { const g = G('stump'); const q = new T.CylinderGeometry(.19, .21, .4, 13, 3), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + .07 * Math.sin(a * 3 + 1) + .04 * Math.sin(a * 5); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.geo(q, .12, .206, 1.18, '#5c2a18', { k: 'gloss', j: .09 }); g.cyl(.17, .17, .004, .12, .409, 1.18, '#8a4526', { n: 13, k: 'gloss' });
    g.cyl(.055, .035, .024, .05, .424, 1.17, '#d7a83c', { n: 14, k: 'metal' }).cyl(.052, .052, .006, .15, .415, 1.09, '#1f7a4d', { n: 16 }).box(.1, .012, .085, .18, .418, 1.24, '#54291a', { ry: .3 }); g.done(); }
  { const g = G('bed'); const st = canvas(256, 128, (c, w, h) => { c.fillStyle = '#1d2a47'; c.fillRect(0, 0, w, h); const S = [['#f0b11e', 9], ['#1d2a47', 1], ['#f0a11c', 8], ['#ee7b22', 9], ['#e8521f', 9], ['#d63a22', 8], ['#7d2030', 9], ['#a32a2e', 5], ['#7d2030', 9], ['#d63a22', 8], ['#e8521f', 9], ['#ee7b22', 9], ['#f0a11c', 8], ['#1d2a47', 1], ['#f0b11e', 9]]; let x = 50; for (const [k, q] of S) { c.fillStyle = k; c.fillRect(x, 0, q, h); x += q; } });
    g.pill(1.08, .15, .74, .06, .98, .095, 1.16, '#1f2c4a', { j: .05 }); g.tex(new T.PlaneGeometry(.96, .62), .98, .1715, 1.16, texMat(st, { roughness: .95 }), { rx: -PI / 2 }); g.box(.07, .004, .06, 1.36, .175, 1.36, '#d9c48e', { ry: .2 }).box(.06, .004, .045, 1.28, .175, 1.41, '#a98c78', { ry: .2 }); g.done(); }
  { const g = G('sofa'); // L-shaped sofa. Soft shapes are smooth meshes; everything upholstered butts edge to edge.
    const cloth = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: new T.Color(c).convertSRGBToLinear(), roughness: .92, side: T.DoubleSide }, o));
    const base = cloth('#66747f'), seat = cloth('#74838e'), back = cloth('#7b8a95');
    const smooth = (p, ix, uv) => { const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(p, 3)); if (uv) q.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); q.setIndex(ix); q.computeVertexNormals(); return q; };
    // rounded box; puff swells the middle of the two big faces (along z)
    const soft = (w, h, d, r, puff = 0) => { const b = new T.BoxGeometry(2, 2, 2, 18, 18, 8), P = b.attributes.position, I = b.index, key = {}, p = [], map = [], ix = [], H = [w / 2, h / 2, d / 2], ease = v => Math.sign(v) * (1 - Math.pow(1 - Math.abs(v), 1.7));
      for (let k = 0; k < P.count; k++) { const u = [P.getX(k), P.getY(k), P.getZ(k)], id = u.map(v => v.toFixed(3)).join(); if (key[id] === undefined) { key[id] = p.length / 3; const a = u.map((v, n) => ease(v) * H[n]), c = a.map((v, n) => Math.max(-H[n] + r, Math.min(H[n] - r, v))), e = a.map((v, n) => v - c[n]), L = Math.hypot(...e) || 1, m = Math.max(...e.map(Math.abs)); const o = c.map((v, n) => v + e[n] / L * (m > 1e-6 ? r * Math.min(1, m / r) : 0)); const x = o[0] / H[0], y = o[1] / H[1]; o[2] += Math.sign(o[2]) * puff * Math.max(0, 1 - x * x) * Math.max(0, 1 - y * y); p.push(...o); } map[k] = key[id]; }
      for (let k = 0; k < I.count; k += 3) { const t = [0, 1, 2].map(n => map[I.getX(k + n)]); if (t[0] !== t[1] && t[1] !== t[2] && t[0] !== t[2]) ix.push(...t); } return smooth(p, ix); };
    // throw pillow: thin seam round the edge, gently pinched corners, plump middle
    const pillow = (w, t) => { const N = 20, p = [], uv = [], ix = [], id = {}; for (const f of [1, -1]) for (let a = 0; a <= N; a++) for (let b = 0; b <= N; b++) { const u = a / N * 2 - 1, v = b / N * 2 - 1, edge = a % N === 0 || b % N === 0, k = edge ? a + ',' + b : f + ':' + a + ',' + b; if (id[k] !== undefined) continue; id[k] = p.length / 3; p.push(u * w / 2 * (1 - .07 * (1 - v * v)), v * w / 2 * (1 - .07 * (1 - u * u)), f * t / 2 * Math.pow((1 - u ** 4) * (1 - v ** 4), .55)); uv.push(a / N, b / N); }
      const at = (f, a, b) => id[a + ',' + b] !== undefined && (a % N === 0 || b % N === 0) ? id[a + ',' + b] : id[f + ':' + a + ',' + b]; for (const f of [1, -1]) for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) { const q = [at(f, a, b), at(f, a + 1, b), at(f, a + 1, b + 1), at(f, a, b + 1)]; f > 0 ? ix.push(q[0], q[1], q[2], q[0], q[2], q[3]) : ix.push(q[0], q[2], q[1], q[0], q[3], q[2]); } return smooth(p, ix, uv); };
    const put = (geo, m, x, y, z, o = {}) => g.tex(geo, x, y, z, m, Object.assign({ cast: 1 }, o));
    // frame
    put(soft(.8, .17, 2.8, .03), base, 2.52, .24, 3.02); put(soft(2.35, .17, .8, .03), base, 1.745, .24, 4.02);
    put(soft(.17, .5, 2.8, .05), base, 2.845, .5, 3.02); put(soft(2.36, .5, .17, .05), base, 1.75, .5, 4.335); put(soft(.84, .42, .15, .05), seat, 2.51, .39, 1.625);
    for (const [x, z] of [[2.17, 1.63], [2.87, 1.63], [.62, 3.68], [.62, 4.36], [2.87, 4.36]]) g.cyl(.018, .012, .16, x, .08, z, INK, { n: 8 });
    // seat cushions, meeting at the inside corner
    put(soft(.7, .145, 1.92, .045), seat, 2.41, .392, 2.655); put(soft(2.2, .145, .67, .045), seat, 1.665, .392, 3.945);
    for (let z = 1.93; z < 3.5; z += .27) for (const x of [2.24, 2.48]) g.ball(.008, x, .464, z, '#46525b', { d: 0 }); for (let x = .8; x < 2.3; x += .27) for (const z of [3.76, 3.98]) g.ball(.008, x, .464, z, '#46525b', { d: 0 });
    // back cushions: two per side, no gap at the corner
    const L1 = 1.7, L2 = 4.245, wz = (L2 - L1) / 2, X1 = .6, X2 = 2.6, wx = (X2 - X1) / 2;
    for (let k = 0; k < 2; k++) { put(soft(wz + .012, .37, .15, .06, .022), back, 2.69, .63, L1 + wz * (k + .5), { ry: -PI / 2, rx: -.1 }); put(soft(wx + .012, .37, .15, .06, .022), back, X1 + wx * (k + .5), .63, 4.18, { ry: PI, rx: -.1 }); }
    // pillows: a matching pair at the arm, a trio squared up in the corner
    const wave = canvas(128, 128, c => { c.fillStyle = '#d9a21b'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#f7efd9'; c.lineWidth = 3.5; for (let y = -8; y < 136; y += 14) { c.beginPath(); for (let x = 0; x <= 128; x += 2) c[x ? 'lineTo' : 'moveTo'](x, y + Math.sin(x / 128 * 8 * PI) * 5); c.stroke(); } });
    const knit = canvas(128, 128, c => { c.fillStyle = '#8d8878'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#c4bdaa'; c.lineWidth = 2.5; for (let x = -128; x < 128; x += 11) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 64, 64); c.lineTo(x, 128); c.stroke(); } });
    const prop = (w, t, m, x, z, ry, lean) => put(pillow(w, t), m, x, .462 + w / 2 * .97 * Math.cos(lean), z, { ry, rx: -lean });
    prop(.4, .13, cloth('#efe9dd'), 2.535, 1.92, -PI / 2, .2); prop(.34, .12, cloth('#ffffff', { map: wave, color: 0xffffff }), 2.415, 1.96, -PI / 2, .26);
    prop(.4, .13, cloth('#cdbb9f'), 2.535, 3.6, -PI / 2, .2); prop(.4, .13, cloth('#ffffff', { map: knit, color: 0xffffff }), 2.19, 4.02, PI, .2); prop(.33, .12, cloth('#d9ae3f'), 2.42, 3.9, -PI * .75, .24);
    // white throw, laid over the back cushion and across the seat
    { const path = new T.CatmullRomCurve3([[2.86, .8], [2.76, .845], [2.665, .838], [2.6, .77], [2.578, .64], [2.565, .51], [2.51, .478], [2.35, .474], [2.16, .475], [2.075, .455], [2.045, .39], [2.04, .3]].map(p => new T.Vector3(p[0], p[1], 0))), n = 60, k = 18, p = [], ix = []; for (let a = 0; a <= n; a++) { const q = path.getPoint(a / n), t = path.getTangent(a / n); for (let b = 0; b <= k; b++) { const v = b / k - .5, r = .005 * (1 + Math.sin(v * 38 + a * .03)); p.push(q.x + t.y * r, q.y - t.x * r, 2.62 + v * .42); if (a && b) { const A = (a - 1) * (k + 1) + b - 1, B = a * (k + 1) + b - 1; ix.push(A, B, A + 1, A + 1, B, B + 1); } } } put(smooth(p, ix), cloth('#f4f3ef'), 0, 0, 0); }
    // folded blanket on the back, laptop and folded blanket at the open end
    const fold = (x, y, z, w, d, ry, c1, c2) => { put(soft(w, .045, d, .02), cloth(c1), x, y, z, { ry }); put(soft(w * .97, .045, d * .97, .02), cloth(c2), x, y + .043, z, { ry }); };
    fold(2.79, .85, 3.13, .2, .44, 0, '#b9aa90', '#d3c7b1'); fold(.76, .487, 4.0, .3, .36, 0, '#b9aa90', '#d8cdb8');
    g.box(.34, .016, .24, 1.2, .473, 3.86, '#25272a').box(.336, .004, .236, 1.2, .483, 3.86, '#34373b'); g.done(); }
  { const g = G('table'); const M = [1.12, 2.72], q = canvas(1024, 1024, (c, W) => { // Carrara marble: pale facets, then grey veins that run one way, taper and fork
      let sd = 23; const n = () => (sd = (sd * 16807) % 2147483647) / 2147483647, f = (a, b) => a + n() * (b - a);
      const N = 9, P = []; for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) P.push([(x + (x % N ? f(-.38, .38) : 0)) * W / N, (y + (y % N ? f(-.38, .38) : 0)) * W / N]);
      const tone = (x, y) => { const u = (x + y * .62) / W, v = 206 + 9 * Math.sin(u * 9 + 1.2 * Math.sin(y / W * 5)) + f(-3.5, 3.5); return 'rgb(' + [v, v + .5, v + 1.5].map(Math.round) + ')'; };
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = y * (N + 1) + x, q = [a, a + 1, a + N + 2, a + N + 1]; for (const t of (x + y) % 2 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]]) { const p = t.map(k => P[q[k]]); c.fillStyle = c.strokeStyle = tone((p[0][0] + p[1][0] + p[2][0]) / 3, (p[0][1] + p[1][1] + p[2][1]) / 3); c.lineWidth = 1.5; c.beginPath(); p.forEach(k => c.lineTo(...k)); c.closePath(); c.fill(); c.stroke(); } }
      const vein = (x, y, ang, len, w, col, fork) => { const L = [], M = []; let a = ang; const k = Math.max(4, Math.round(len / 52)); for (let i = 0; i <= k; i++) { const t = i / k, h = w * Math.pow(Math.sin(Math.PI * Math.min(1, t * .94 + .05)), .8) * f(.55, 1.25) / 2; L.push([x - Math.sin(a) * h, y + Math.cos(a) * h]); M.unshift([x + Math.sin(a) * h, y - Math.cos(a) * h]); if (fork && n() < .3) vein(x, y, a + (n() < .5 ? -1 : 1) * f(.12, .28), len * f(.25, .5), w * .45, col, 0); a = ang + f(-.2, .2); x += Math.cos(a) * len / k; y += Math.sin(a) * len / k; } c.fillStyle = col; c.beginPath(); [...L, ...M].forEach(p => c.lineTo(...p)); c.closePath(); c.fill(); };
      const D = -.62; for (let i = 0; i < 9; i++) vein(f(-150, W * .7), f(80, W * 1.35), D + f(-.12, .12), f(500, 1000), f(26, 58), 'rgba(142,150,162,.3)', 0);
      for (let i = 0; i < 17; i++) vein(f(-150, W * .75), f(40, W * 1.4), D + f(-.14, .14), f(380, 950), f(6, 12), 'rgba(98,107,121,' + f(.45, .8).toFixed(2) + ')', 1);
      for (let i = 0; i < 26; i++) vein(f(-50, W * .9), f(0, W * 1.3), D + f(-.2, .2), f(160, 420), f(3, 5.5), 'rgba(92,100,114,.5)', 0); });
    g.cyl(.47, .46, .026, M[0], .4, M[1], '#dededd', { n: 34 }); g.tex(new T.CircleGeometry(.468, 34), M[0], .4135, M[1], texMat(q, { roughness: .3 }), { rx: -PI / 2 }); for (const y of [.376, .03]) g.geo(new T.TorusGeometry(.43, .011, 6, 34), M[0], y, M[1], '#c9ccd0', { rx: PI / 2, k: 'metal' }); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .5; g.cyl(.009, .009, .35, M[0] + Math.cos(a) * .43, .2, M[1] + Math.sin(a) * .43, '#c9ccd0', { n: 6, k: 'metal' }); }
    const Y = .414; g.box(.27, .07, .21, M[0] + .06, Y + .035, M[1] - .27, '#4f9cc4', { ry: .25 }).box(.272, .072, .05, M[0] + .06, Y + .035, M[1] - .27, '#f4f6f7', { ry: .25 }); // boxed calendar
    g.cyl(.045, .034, .15, M[0] - .04, Y + .075, M[1] - .07, '#d3a021', { n: 10, k: 'gloss' }); for (let i = 0; i < 7; i++) { const a = i * .9, x = M[0] - .04 + Math.cos(a) * .065, z = M[1] - .07 + Math.sin(a) * .065; g.cyl(.003, .003, .14, (x + M[0] - .04) / 2, Y + .2, (z + M[1] - .07) / 2, '#4d7a3c', { n: 4 }).ball(.038, x, Y + .27 + (i % 3) * .025, z, pick(['#d873a8', '#e38db9', '#c95e97']), { j: .1 }); }
    g.cyl(.06, .056, .05, M[0] - .22, Y + .025, M[1] - .1, '#d11f45', { n: 14, k: 'gloss' }); let y = Y; for (const [c, h] of [['#2f7d4a', .02], ['#f0ede4', .02], ['#c3212b', .024], ['#d92f35', .018]]) { g.box(.24, h, .18, M[0] + .02, y + h / 2, M[1] + .2, c, { ry: rr(-.1, .1) }); y += h; } g.box(.08, .015, .07, M[0] + .03, y + .008, M[1] + .2, '#7a4a34').box(.1, .02, .1, M[0] - .2, Y + .01, M[1] + .14, '#6d3a24', { ry: .5 }); for (const [x, z] of [[.24, .02], [.3, .14], [.27, -.1]]) g.cyl(.045, .045, .008, M[0] + x, Y + .004, M[1] + z, '#c8743f', { n: 14 });
    { const x = M[0] - .115, z = M[1] + .035, lin = c => new T.Color(c).convertSRGBToLinear(), std = o => new T.MeshStandardMaterial(o); // candle in a glass jar; the flame shows only in the evening
      const wax = std({ color: lin('#f3dcc0'), roughness: .6, emissive: lin('#ff8a2e'), emissiveIntensity: 0 }), jar = std({ color: 0xf4f7f8, roughness: .08, transparent: true, opacity: .24, side: T.DoubleSide, depthWrite: false });
      g.tex(new T.CylinderGeometry(.031, .029, .05, 14), x, Y + .031, z, wax).tex(new T.CylinderGeometry(.037, .034, .092, 14, 1, true), x, Y + .046, z, jar).tex(new T.CylinderGeometry(.034, .034, .006, 14), x, Y + .003, z, jar).tex(new T.CylinderGeometry(.0018, .0018, .014, 4), x, Y + .062, z, std({ color: 0x1a1512 })).tex(new T.BoxGeometry(.016, .048, .003), x - .0252, Y + .036, z + .0252, std({ color: lin('#17171a'), roughness: .7 }), { ry: -PI / 4 });
      const drop = (w, h) => new T.LatheGeometry([[0, 0], [.7, .14], [1, .32], [.8, .55], [.38, .8], [0, 1]].map(([a, b]) => new T.Vector2(a * w, b * h)), 8), fire = (c, o) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false });
      const flame = new T.Group(); flame.add(new T.Mesh(drop(.0105, .042), fire(0xffa02e, .9)), new T.Mesh(drop(.006, .026), fire(0xfff3c4, 1))); flame.position.set(x, Y + .064, z); flame.visible = false; flame.children.forEach((m, i) => m.renderOrder = 4 + i); g.candle = { flame, wax, at: [x, Y + .085, z] }; }
    // magazines, side table and lamp at the end of the sofa
    for (const [x, z, n] of [[.36, 3.62, 11], [.12, 3.84, 15]]) { let y = .008; for (let i = 0; i < n; i++) { const h = rr(.008, .022); g.box(.23, h, .29, x + rr(-.015, .015), y + h / 2, z + rr(-.015, .015), pick(['#efeae0', '#2a2a2d', '#c42a30', '#e8a92a', '#3a5f8a', '#d9d2c4', '#6b2f3e']), { ry: rr(-.12, .12) }); y += h; } }
    g.box(.34, .025, .34, .25, .46, 4.2, '#8d5a34').box(.32, .3, .02, .25, .3, 4.35, INK).box(.02, .45, .3, .09, .225, 4.2, INK).box(.02, .45, .3, .41, .225, 4.2, INK); for (let i = 0; i < 6; i++) g.box(.21, .014, .27, .25, .482 + i * .0145, 4.2, pick(['#efeae0', '#c42a30', '#3b3b3f', '#d9a26a']), { ry: rr(-.15, .15) });
    { const x = .27, z = 4.62, H = 1.44, chrome = new T.MeshStandardMaterial({ color: 0xc9ced4, roughness: .25, metalness: .55 }), glass = new T.MeshStandardMaterial({ color: 0xf6f3ea, roughness: .15, emissive: 0xffd9a0, emissiveIntensity: .08, transparent: true, opacity: .8 }); // floor lamp: two crossed wire frames around four globe bulbs
      g.cyl(.13, .13, .012, x, .014, z, '#b9bcc0', { n: 22, k: 'metal' }).cyl(.008, .008, H - .02, x, H / 2, z, '#b9bcc0', { n: 7, k: 'metal' }).cyl(.012, .012, .03, x, .86, z, '#c9ccd0', { n: 8, k: 'metal' });
      const hoop = (() => { const p = [], a = .2, b = .075, c = .028; for (const [sx, sy, t] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let k = 0; k < 5; k++) { const q = (t + k / 4) * PI / 2; p.push(new T.Vector3(sx * (a - c) + Math.cos(q) * c, 0, sy * (b - c) + Math.sin(q) * c)); } return new T.TubeGeometry(new T.CatmullRomCurve3(p, true), 72, .0055, 5, true); })();
      g.at(x, H, z, -.5); for (const s of [-1, 1]) { g.tex(hoop, 0, 0, s * .012, chrome, { rz: s * .66 }); for (const e of [-1, 1]) g.tex(new T.IcosahedronGeometry(.044, 2), e * .115 * Math.cos(.66), e * s * .115 * Math.sin(.66), s * .012, glass); }
      g.tex(new T.IcosahedronGeometry(.026, 1), 0, 0, 0, chrome); g.at(); g.bulb = glass; }
    g.done(); g.node.add(g.candle.flame); }
  { const g = G('chair'); // Eames lounge chair and ottoman: bent plywood shells, buttoned leather pads, star bases
    const mat = (c, rough, o) => new T.MeshStandardMaterial(Object.assign({ color: new T.Color(c).convertSRGBToLinear(), roughness: rough, side: T.DoubleSide }, o));
    const leather = mat('#252527', .36), wood = mat('#a4531f', .42), ply = mat('#dca262', .6), rubber = mat('#161617', .6);
    // a surface over a rounded rectangle: rows = [scale, height above the bent sheet] from the middle outward
    const N = 56, sheet = (hw, hh, bend, rows, extra) => { const p = [], ix = []; rows.forEach(([r, h], k) => { for (let i = 0; i < N; i++) { const a = i / N * 2 * PI, c = Math.cos(a), q = Math.sin(a), e = 2 / 3.7, u = r * Math.sign(c) * Math.abs(c) ** e, v = r * Math.sign(q) * Math.abs(q) ** e; p.push(u * hw, v * hh, bend(u, v) + h + (extra ? extra(u * hw, v * hh) : 0)); if (k) { const A = (k - 1) * N + i, B = (k - 1) * N + (i + 1) % N, C = k * N + i, D = k * N + (i + 1) % N; ix.push(A, C, B, B, C, D); } } }); const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(p, 3)); geo.setIndex(ix); geo.computeVertexNormals(); return geo; };
    const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
    const pad = (hw, hh, t, bend, y, z, rx, o = {}) => { const x = o.x || 0, put = (geo, m) => g.tex(geo, x, y, z, m, { rx, cast: 1 }), bx = o.button || 0;
      const dent = (px, py) => { if (!bx) return 0; let d = 0; for (const s of [-1, 1]) { const ex = px - s * bx, ey = py, R2 = Math.hypot(ex, ey), a = Math.atan2(ey, ex); d -= t * .62 * Math.exp(-R2 * R2 / .0016) + t * .16 * Math.exp(-R2 * R2 / .012) * (1 + .55 * Math.cos(a * 7)); } return d; };
      put(sheet(hw, hh, bend, span(.001, 1, 22).map(r => [r, .004 + t * Math.pow(1 - Math.pow(r, 5), .5)]), dent), leather);
      if (o.shell !== 0) { const w = 1 + .011 / hw, D = o.deep || .03; put(sheet(hw, hh, bend, [[.9, 0], [w, .001], [w + .004, -.004], [w, -.008]]), ply); put(sheet(hw, hh, bend, span(0, 1, 12).map(q => [Math.max(.001, w * Math.sin(q * PI / 2)), -.008 - D * Math.pow(Math.cos(q * PI / 2), .8)])), wood); } else put(sheet(hw, hh, bend, span(.001, 1, 6).map(r => [r, -.012 * (1 - r * r)])), rubber);
      if (bx) for (const s of [-1, 1]) { const v = new T.Vector3(s * bx, 0, bend(s * bx / hw, 0) + t * .32).applyEuler(new T.Euler(rx, 0, 0)); g.ball(.0085, v.x + x, v.y + y, v.z + z, '#0c0c0d', { d: 1, k: 'gloss' }); } };
    const star = (n, L, turn, top) => { for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + turn, c = Math.cos(a), q = Math.sin(a); g.cyl(.012, .022, L, c * L * .52, .058, q * L * .52, '#1d1d1f', { n: 4, rz: -PI / 2 - .1, ry: -a, j: 0 }).cyl(.008, .015, L * .98, c * L * .52, .068, q * L * .52, '#d5d6d8', { n: 4, rz: -PI / 2 - .1, ry: -a, k: 'metal', j: 0 }).cyl(.014, .017, .026, c * L * .98, .02, q * L * .98, '#19191a', { n: 10 }); } g.cyl(.03, .036, .05, 0, .075, 0, '#1d1d1f', { n: 14 }).cyl(.019, .019, top - .08, 0, (top + .08) / 2, 0, '#c4c6c9', { n: 12, k: 'metal' }).cyl(.11, .05, .03, 0, top, 0, '#1b1b1c', { n: 14 }); };
    const sq = v => v * v, up = v => Math.max(0, v);
    g.at(-.72, 0, 1.6, .62); star(5, .33, .3, .25);
    pad(.315, .285, .085, (u, v) => .075 * u * u * up(.35 + .65 * v) - .06 * sq(up(-v - .35)) + .03 * sq(up(v - .2)), .325, .05, -PI / 2 - .2, { button: .13, deep: .075 }); // seat, tipped back
    pad(.315, .165, .075, (u, v) => .07 * u * u + .02 * sq(up(-v)), .505, -.265, -.4, { button: .13 }); // back
    pad(.315, .145, .07, (u, v) => .05 * u * u + .012 * sq(v), .825, -.395, -.33, { button: .13 }); // headrest
    for (const s of [-1, 1]) { g.box(.034, .34, .014, s * .14, .655, -.372, '#1b1b1c', { rx: -.37 }); // back braces
      pad(.052, .165, .042, (u, v) => -.02 * sq(up(-v)), .545, -.075, -PI / 2 - .13, { x: s * .375, shell: 0 }); g.box(.062, .014, .22, s * .366, .53, -.085, '#1b1b1c', { rx: -.13 }); // plate under the pad
      const a = new T.Shape(); a.moveTo(-.2, .345); a.quadraticCurveTo(-.05, .325, .11, .336); a.quadraticCurveTo(.045, .4, .03, .54); a.lineTo(-.235, .512); a.closePath(); // wood arm: grows out of the seat shell, meets the back shell, carries the pad
      const q = new T.ExtrudeGeometry(a, { depth: .012, bevelEnabled: true, bevelThickness: .004, bevelSize: .004, bevelSegments: 2, curveSegments: 10 }); g.tex(q, s * .34 + .006, 0, 0, wood, { ry: -PI / 2, cast: 1 }); } // armrests
    g.at(-.12, 0, 2.42, .62); star(4, .29, .5, .285);
    pad(.315, .265, .08, (u, v) => .03 * u * u - .035 * v * v, .335, 0, -PI / 2, { button: .13, deep: .06 }); g.at(); g.done(); }

  // ---------- holiday things
  { const g = G('holiday'); const X = -1.93, Z = 1.12; g.cyl(.04, .05, .2, X, .1, Z, '#5b3a22', { n: 7 }); g.cyl(.42, .46, .02, X, .02, Z, '#a01f2a', { n: 16 });
    for (let i = 0; i < 10; i++) { const r = .54 * (1 - i / 10.6), y = .3 + i * .185, q = new T.ConeGeometry(r, .32, 13, 1), p = q.attributes.position; for (let k = 0; k < p.count; k++) if (p.getY(k) < 0) { const a = Math.atan2(p.getX(k), p.getZ(k)), d = 1 + .14 * Math.sin(a * 13 * .5 + i) + .05 * Math.sin(a * 3 + i * 2); p.setX(k, p.getX(k) * d); p.setZ(k, p.getZ(k) * d); p.setY(k, p.getY(k) - .03 * Math.sin(a * 6 + i)); } g.geo(q, X, y + .1, Z, pick(['#2c5538', '#335f3f', '#264b33']), { ry: i * .7, j: .13 }); for (let k = 0; k < 6 - i * .4; k++) { const a = k * 1.1 + i * .9; g.ball(k % 3 ? .024 : .009, X + Math.cos(a) * r * .93, y - .035, Z + Math.sin(a) * r * .93, k % 3 ? pick(['#c5202f', '#1f8a80', '#d9dbe0', '#ee8fb0', '#d9a62e']) : '#ffdc8a', { k: k % 3 ? 'gloss' : 'glow', d: k % 3 ? 1 : 0 }); } } for (let i = 0; i < 12; i++) { const a = i * PI / 6; g.geo(new T.ConeGeometry(.018, .13, 4), X + Math.sin(a) * .07, 2.34 + Math.cos(a) * .07, Z, '#f0dfae', { rz: -a, k: i % 2 ? 'metal' : 'matte' }); }
    const gift = (w, h, d, x, z, a, b, ry) => { g.at(x, .012, z, ry); g.box(w, h, d, 0, h / 2, 0, a).box(w * .14, h + .004, d + .004, 0, h / 2, 0, b).box(w + .004, h + .004, d * .14, 0, h / 2, 0, b).ball(.03, 0, h + .012, 0, b, { d: 0, sy: .6 }); g.at(); };
    gift(.34, .1, .28, -1.42, .72, '#f3efe8', '#c5202f', .2); gift(.2, .15, .2, -1.72, .62, '#b01f2c', '#f4f0ea', .2); gift(.16, .2, .16, -1.62, .9, '#23201d', '#d9a62e', .1); gift(.3, .1, .24, -1.75, 1.95, '#a9754a', '#c5202f', -.3); gift(.2, .17, .2, -2.2, 1.85, '#1f6b46', '#e9c25a', .3);
    const bag = (x, z, c, ry) => { g.at(x, .012, z, ry); g.box(.3, .38, .13, 0, .19, 0, c); for (let i = 0; i < 9; i++) g.geo(new T.ConeGeometry(.06, .15, 4), rr(-.11, .11), .42, rr(-.03, .03), '#f7f5f1', { rz: rr(-.7, .7), rx: rr(-.5, .5), ry: rr(0, 3) }); if (c === '#b4202f') for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) g.geo(new T.ConeGeometry(.032, .07, 5), -.1 + q * .1 + (r % 2) * .02, .08 + r * .115, .066, '#1f5a3a', { sz: .15 }); g.geo(new T.TorusGeometry(.05, .004, 5, 12, PI), 0, .4, .062, '#d2202f'); g.at(); };
    bag(-.78, .58, '#b4202f', .1); bag(-2.02, .58, '#b98a5a', -.1);
    const nc = (x, z, h, a, b, hat) => { g.at(x, .366, z, -1.25); const s = h / .3; g.box(.09 * s, .02 * s, .08 * s, 0, .01 * s, 0, b); for (const q of [-1, 1]) g.box(.022 * s, .07 * s, .024 * s, q * .017 * s, .055 * s, 0, INK).cyl(.011 * s, .011 * s, .075 * s, q * .045 * s, .125 * s, 0, a, { n: 6 }).ball(.012 * s, q * .045 * s, .082 * s, 0, '#f1d3b2', { d: 0 }); g.cyl(.034 * s, .03 * s, .085 * s, 0, .13 * s, 0, a, { n: 9 }).box(.07 * s, .008 * s, .066 * s, 0, .105 * s, 0, INK); for (let i = 0; i < 3; i++) g.box(.03 * s, .005 * s, .004, 0, (.125 + i * .015) * s, .034 * s, '#e9c25a'); g.cyl(.027 * s, .027 * s, .05 * s, 0, .197 * s, 0, '#f1d3b2', { n: 9 }).box(.03 * s, .03 * s, .016 * s, 0, .178 * s, .026 * s, '#fff').box(.036 * s, .006 * s, .01 * s, 0, .198 * s, .027 * s, INK); for (const q of [-1, 1]) g.ball(.016 * s, q * .028 * s, .2 * s, -.004, '#fff', { d: 0 }).box(.006 * s, .006 * s, .004, q * .01 * s, .21 * s, .028 * s, '#1d3f7a'); hat ? g.cyl(.002, .029 * s, .08 * s, 0, .262 * s, 0, '#1b2f66', { n: 9 }) : g.cyl(.036 * s, .028 * s, .04 * s, 0, .242 * s, 0, '#6b3a1d', { n: 9 }); g.cyl(.03 * s, .03 * s, .01 * s, 0, .223 * s, 0, '#e9c25a', { n: 9 }); g.at(); };
    nc(2.33, .97, .3, '#1b2f66', '#1b2f66', 1); nc(2.27, 1.07, .22, '#b3224a', '#1f5a3a', 0); g.done(); }
  { G('piles').done(); }
  return groups;
};
