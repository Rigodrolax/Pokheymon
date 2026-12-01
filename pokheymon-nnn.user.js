// ==UserScript==
// @name         Pokheymon — Version NNN
// @namespace    https://github.com/Rigodrolax
// @version      1.2.0-beta
// @description  Jeu façon Pokémon DS pour le topic NNN : attrape des pokheymon, affronte des dresseurs.
// @author       Rigodrolax
// @match        https://www.jeuxvideo.com/forums/*
// @match        https://m.jeuxvideo.com/forums/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';
  if (window.__pokheymonLoaded) return;
  window.__pokheymonLoaded = true;

  const VERSION = 'V1.2 bêta';
  const SAVE_KEY = 'pokheymon_nnn_save_v1';
  const W = 256, H = 192, S = 3;
  const FONT = "'Trebuchet MS','Verdana','DejaVu Sans','Segoe UI',Arial,sans-serif";
  const rnd = (n) => Math.floor(Math.random() * n);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* =====================================================================
     PALETTE
     ===================================================================== */
  const C = {}, COLS = [];
  const PALDEF = {
    ol: '#283038', white: '#f8f8f8', black: '#181820', shadow: '#000000',
    g1: '#98d888', g2: '#80c870', g3: '#68b060', g4: '#b0e8a0',
    p1: '#f0e0b0', p2: '#e0cc90', p3: '#c8ac70',
    t1: '#58b850', t2: '#3a9038', t3: '#246c2c', t4: '#90e078',
    tr1: '#1c4424', tr2: '#2c7034', tr3: '#46a042', tr4: '#7cc860', trk: '#8a5a30', trk2: '#5c3a1c',
    w1: '#4888e0', w2: '#68a8f0', w3: '#b8e0ff', w4: '#2c60b8',
    rR: '#e45a5a', rR2: '#b43a3a', rR3: '#fa9090',
    rG: '#5aaa6a', rG2: '#3a7a4a', rG3: '#8ad89a',
    rB: '#6a86c8', rB2: '#46609c', rB3: '#9ab4ec',
    rO: '#f07a3a', rO2: '#c0521e', rO3: '#ffa868',
    wl1: '#fbf3dc', wl2: '#e6d6b2', wl3: '#bba98a',
    gl1: '#90c8f0', gl2: '#5a94d4', gl3: '#dff4ff',
    d1: '#a86c3a', d2: '#7a4a22', d3: '#d09058',
    fl1: '#ecc894', fl2: '#d4aa70', fl3: '#b88a52',
    wp1: '#f6ecc6', wp2: '#e2d29a', wp3: '#b09860', wp4: '#8a7448',
    ct1: '#f4f4fa', ct2: '#d4dcec', ct3: '#aab6cc',
    gy1: '#dcdce4', gy2: '#a8a8b8', gy3: '#70707e', gy4: '#4a4a56',
    red: '#e03838', red2: '#a82424', yel: '#f8d030', yel2: '#c8a018', pink: '#f888a8', pink2: '#d05878', blu: '#4888e0', blu2: '#2c5cb0',
    // Dextro
    dx1: '#7ccc54', dx2: '#549c3a', dx3: '#b0e888', dx4: '#2a5a2a', be1: '#f8f0b8', be2: '#e0c878', to1: '#f47a98', to2: '#c04a6a', sp1: '#f0a838', sp2: '#b8741c',
    // persos
    sk1: '#f8d0a8', sk2: '#d8a078', sk3: '#b07850',
    cap: '#d83a3a', cap2: '#a02828', hr: '#4a3426', hr2: '#2c1e14', sh: '#3a6ad0', sh2: '#284ca0', pa: '#424a5a', pa2: '#2a2e3a', sho: '#d83a3a',
    gh: '#d6d6d6', gh2: '#9a9a9a', su: '#4a4a5a', su2: '#30303e', tie: '#a82a3c',
    pg1: '#8cd05a', pg2: '#5c9c3a', rb1: '#f0962e', rb2: '#b86818',
    mh: '#a86a3a', mh2: '#7a4824', mc: '#f4a0b8', mc2: '#c87890', ms: '#6a7ac8', ms2: '#4a58a0',
    nh: '#f898bc', nh2: '#d06a94', nc: '#ffffff', nc2: '#d8d0e4',
    ch: '#5a3a22', cc: '#4a96dc', cc2: '#2c6cb0',
    ah: '#283040', ac: '#f4f4f4', ac2: '#c8c8d4',
    fy: '#f8d830', fy2: '#d0a818', fk: '#202020', fr: '#e03030', pole: '#8a6030',
    // UI
    cv1: '#9a58b8', cv2: '#6c3a88',
    ui1: '#f8f8f8', ui2: '#3c5cb8', ui3: '#f8a830', txt: '#383840', txs: '#c8c8d0',
  };
  for (const k in PALDEF) { C[k] = COLS.length; COLS.push(PALDEF[k]); }
  const RGB = COLS.map((h) => [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16)));
  const hex = (k) => PALDEF[k] || k;

  /* =====================================================================
     PIXEL ART (grilles indexées)
     ===================================================================== */
  function G(w, h) { return { w, h, d: new Int16Array(w * h).fill(-1) }; }
  function gs(g, x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < g.w && y < g.h) g.d[y * g.w + x] = typeof c === 'string' ? C[c] : c; }
  function gg(g, x, y) { return x < 0 || y < 0 || x >= g.w || y >= g.h ? -1 : g.d[y * g.w + x]; }
  function ell(g, cx, cy, rx, ry, c) {
    for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++)
      for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
        const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) gs(g, x, y, c);
      }
  }
  function rect(g, x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) gs(g, x + i, y + j, c); }
  function line(g, x0, y0, x1, y1, c, t = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
    for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n; for (let k = 0; k < t; k++) gs(g, x, y + k, c); }
  }
  function tri(g, ax, ay, bx, by, cx, cy, c) {
    const s = (px, py, qx, qy, rx, ry) => (px - rx) * (qy - ry) - (qx - rx) * (py - ry);
    for (let y = Math.floor(Math.min(ay, by, cy)); y <= Math.max(ay, by, cy); y++)
      for (let x = Math.floor(Math.min(ax, bx, cx)); x <= Math.max(ax, bx, cx); x++) {
        const d1 = s(x + 0.5, y + 0.5, ax, ay, bx, by), d2 = s(x + 0.5, y + 0.5, bx, by, cx, cy), d3 = s(x + 0.5, y + 0.5, cx, cy, ax, ay);
        if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) gs(g, x, y, c);
      }
  }
  function boxOn(g, x0, y0, x1, y1, fillc, border) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) gs(g, x, y, border && (x === x0 || x === x1 || y === y0 || y === y1) ? border : fillc); }
  function stampMap(g, x, y, rows, map) {
    rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const k = map[r[i]]; if (k) gs(g, x + i, y + j, k); } });
  }
  function outline(g, c = 'ol') {
    const src = g.d.slice(), ci = C[c];
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
      const i = y * g.w + x; if (src[i] >= 0) continue;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const xx = x + a, yy = y + b;
        if (xx >= 0 && yy >= 0 && xx < g.w && yy < g.h && src[yy * g.w + xx] >= 0) { g.d[i] = ci; break; }
      }
    }
  }
  // ombrage bas-droite / reflet haut-gauche
  function rim(g, from, to, depth = 1, dir = 1) {
    const f = C[from], t = C[to], src = g.d.slice();
    const at = (x, y) => (x < 0 || y < 0 || x >= g.w || y >= g.h ? -1 : src[y * g.w + x]);
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
      if (src[y * g.w + x] !== f) continue;
      let hitIt = false;
      for (let k = 1; k <= depth && !hitIt; k++) if (at(x + dir * k, y) < 0 || at(x, y + dir * k) < 0) hitIt = k < depth || (x + y) % 2 === 0;
      if (hitIt) g.d[y * g.w + x] = t;
    }
  }
  function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function toCanvas(g) {
    const c = mk(g.w, g.h), x = c.getContext('2d'), id = x.createImageData(g.w, g.h);
    for (let i = 0; i < g.d.length; i++) {
      const v = g.d[i]; if (v < 0) continue;
      id.data[i * 4] = RGB[v][0]; id.data[i * 4 + 1] = RGB[v][1]; id.data[i * 4 + 2] = RGB[v][2]; id.data[i * 4 + 3] = 255;
    }
    x.putImageData(id, 0, 0); return c;
  }
  function flipCanvas(src) { const c = mk(src.width, src.height), x = c.getContext('2d'); x.translate(src.width, 0); x.scale(-1, 1); x.drawImage(src, 0, 0); return c; }
  function fillG(fn, w = 16, h = 16) { const g = G(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = fn(x, y); g.d[y * w + x] = v == null ? -1 : C[v]; } return g; }
  const hash = (x, y) => { let h = x * 374761393 + y * 668265263; h = (h ^ (h >> 13)) * 1274126177; return ((h ^ (h >> 16)) >>> 0) / 4294967296; };

  /* =====================================================================
     TUILES DE SOL
     ===================================================================== */
  const T = {};
  function grassFn(x, y) {
    for (const [a, b] of [[3, 4], [11, 11], [12, 3], [5, 12]]) { if ((x === a && y === b) || (x === a + 2 && y === b)) return 'g2'; if (x === a + 1 && y === b + 1) return 'g2'; }
    if ((x * 7 + y * 3) % 23 === 0) return 'g4';
    return 'g1';
  }
  function buildGround() {
    T.grass = toCanvas(fillG(grassFn));
    T.path = toCanvas(fillG((x, y) => { const h = hash(x, y); return h < 0.06 ? 'p3' : h < 0.2 ? 'p2' : 'p1'; }));
    T.tall = toCanvas(tallG(false)); T.tallFront = toCanvas(tallG(true));
    T.water = [0, 1].map((f) => toCanvas(fillG((x, y) => {
      const k = (x + f * 4 + (y >> 3) * 5) % 16;
      if (y % 8 === 2 && k < 5) return 'w3';
      if (y % 8 === 3 && k > 0 && k < 6) return 'w2';
      return (x + y) % 9 === 0 ? 'w2' : 'w1';
    })));
    T.flower = [0, 1].map((f) => { const g = fillG(grassFn); for (const [a, b, c] of [[4, 4, 'red'], [11, 10, 'white'], [3, 12, 'yel']]) { const o = f && c !== 'yel' ? 1 : 0; gs(g, a, b - o, c); gs(g, a - 1, b + 1 - o, c); gs(g, a + 1, b + 1 - o, c); gs(g, a, b + 2 - o, c); gs(g, a, b + 1 - o, 'yel'); gs(g, a, b + 3, 'g3'); } return toCanvas(g); });
    T.floor = toCanvas(fillG((x, y) => (y % 8 === 7 ? 'fl3' : x === ((y >> 3) % 2 ? 5 : 13) ? 'fl3' : (y % 8 === 0 ? 'fl1' : hash(x >> 2, y) < 0.3 ? 'fl2' : 'fl1'))));
    T.ctile = toCanvas(fillG((x, y) => (x === 15 || y === 15 ? 'ct3' : ((x >> 3) + (y >> 3)) % 2 ? 'ct2' : 'ct1')));
    T.wallTop = toCanvas(fillG((x, y) => (y < 3 ? (y === 2 ? 'wp4' : 'wp3') : x % 8 === 3 ? 'wp2' : 'wp1')));
    T.wallLow = toCanvas(fillG((x, y) => (y >= 12 ? (y === 12 ? 'wp4' : y === 15 ? 'wp4' : 'd1') : x % 8 === 3 ? 'wp2' : 'wp1')));
    { const g = fillG(() => 'fl1'); boxOn(g, 1, 2, 14, 13, 'red', 'red2'); for (let x = 3; x < 13; x += 3) line(g, x, 4, x, 11, 'rR3'); T.mat = toCanvas(g); }
  }
  function tallG(front) {
    const g = G(16, 16);
    if (!front) rect(g, 0, 0, 16, 16, 't2');
    const blade = (bx, by) => {
      for (let i = 0; i < 6; i++) { gs(g, bx, by - i, i > 3 ? 't4' : 't1'); gs(g, bx + 1, by - i + 1, 't1'); }
      gs(g, bx - 1, by - 2, 't1'); gs(g, bx + 2, by - 3, 't4'); gs(g, bx + 3, by - 4, 't1');
      line(g, bx - 1, by + 1, bx + 3, by + 1, 't3');
    };
    for (const [bx, by] of front ? [[2, 15], [10, 15], [6, 12]] : [[2, 7], [10, 7], [6, 4], [14, 4], [2, 15], [10, 15], [6, 12], [14, 12]]) blade(bx, by);
    return g;
  }

  /* =====================================================================
     OBJETS (arbres, bâtiments, mobilier)
     ===================================================================== */
  const OBJ = {};
  // tileset extérieur (fourni par Rigodrolax)
  const TSET = {"mart": [0, 0, 64, 64], "gym": [64, 0, 64, 64], "prison": [128, 0, 48, 64], "grass": [176, 0, 16, 16], "tall": [192, 0, 16, 16], "flower": [208, 0, 16, 16], "sign": [224, 0, 16, 16], "sand9": [240, 0, 48, 48], "pond9": [288, 0, 48, 48], "tree1": [336, 0, 16, 32], "treeBig": [352, 0, 32, 32], "houseR": [384, 0, 48, 64], "houseG": [432, 0, 48, 64], "pc": [480, 0, 64, 64], "lab": [544, 0, 64, 64]};
  const TSET_IMG = new Image(); TSET_IMG.src = 'data:image/png;base64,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';
  function tsCut(name, dx = 0, dy = 0, w, h) { const [x, y, W0, H0] = TSET[name]; w = w || W0; h = h || H0; const c = mk(w, h); c.getContext('2d').drawImage(TSET_IMG, x + dx, y + dy, w, h, 0, 0, w, h); return c; }
  function applyTileset() {
    T.grass = tsCut('grass'); T.tall = tsCut('tall'); T.tallFront = T.tall; T.flowerTS = tsCut('flower');
    T.sand9 = []; T.pond9 = [];
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { T.sand9.push(tsCut('sand9', i * 16, j * 16, 16, 16)); T.pond9.push(tsCut('pond9', i * 16, j * 16, 16, 16)); }
    const o = (name, img, tw, th, extra = {}) => (OBJ[name] = Object.assign({ img, tw, th, solid: 'all' }, extra));
    o('tree', tsCut('tree1'), 1, 2);
    o('treeBig', tsCut('treeBig'), 2, 2);
    o('houseR', tsCut('houseR'), 3, 4, { door: [1, 3] });
    o('houseG', tsCut('houseG'), 3, 4, { door: [1, 3] });
    { const c = tsCut('houseR'), x = c.getContext('2d'), id = x.getImageData(0, 0, c.width, 34);
      for (let i = 0; i < id.data.length; i += 4) { const r = id.data[i], g = id.data[i + 1], b = id.data[i + 2]; if (r > g + 30 && r > b + 30) { id.data[i] = Math.round(g * 0.8); id.data[i + 1] = Math.round(g * 0.9 + 20); id.data[i + 2] = r; } }
      x.putImageData(id, 0, 0); o('houseB', c, 3, 4, { door: [1, 3] }); }
    o('lab', tsCut('lab'), 4, 4, { door: [1, 3] });
    o('centre', tsCut('pc'), 4, 4, { door: [1, 3] });
    o('sign', tsCut('sign'), 1, 1);
    o('mart', tsCut('mart'), 4, 4, { door: [1, 3] });
    o('gym', tsCut('gym'), 4, 4, { door: [1, 3] });
    o('prison', tsCut('prison'), 3, 4, { door: [1, 3] });
  }
  function treeImg() {
    const g = G(32, 34);
    ell(g, 16, 31, 11, 2.5, 'g3');
    rect(g, 13, 22, 6, 9, 'trk'); rect(g, 17, 22, 2, 9, 'trk2');
    ell(g, 16, 14, 15, 11.5, 'tr2');
    ell(g, 16, 22, 13, 4, 'tr2');
    ell(g, 11, 10, 8, 6.5, 'tr3'); ell(g, 22, 9, 7, 5.5, 'tr3'); ell(g, 16, 16, 9, 5, 'tr3');
    ell(g, 10, 8, 4, 3, 'tr4'); ell(g, 21, 7, 3.5, 2.5, 'tr4'); ell(g, 15, 14, 3.5, 2.2, 'tr4');
    rim(g, 'tr2', 'tr1', 2);
    outline(g, 'tr1');
    for (let y = 0; y < 34; y++) for (let x = 0; x < 32; x++) if (gg(g, x, y) === C.tr3 && hash(x, y) < 0.08) gs(g, x, y, 'tr2');
    return g;
  }
  function houseImg(roof, w = 80, h = 64, opts = {}) {
    const g = G(w, h), rh = opts.roofH || 34;
    const [r1, r2, r3] = [roof, roof + '2', roof + '3'];
    // murs
    rect(g, 3, rh - 2, w - 6, h - rh + 2, 'wl1');
    for (let y = rh; y < h; y += 6) line(g, 3, y, w - 4, y, 'wl2');
    rect(g, 3, h - 3, w - 6, 3, 'wl3');
    rect(g, w - 7, rh - 2, 4, h - rh + 2, 'wl2');
    // toit en perspective
    for (let y = 0; y < rh; y++) {
      const ins = Math.max(0, Math.round((10 - y) / 2.5));
      for (let x = ins; x < w - ins; x++) {
        let c = r1;
        if (y < 5) c = r3; else if ((y - 5) % 5 === 4) c = r2; else if ((x + Math.floor((y - 5) / 5) * 6) % 12 === 0) c = r2;
        if (y >= rh - 3) c = r2;
        gs(g, x, y, c);
      }
    }
    line(g, 6, 1, w - 7, 1, 'white');
    if (opts.chimney) { rect(g, w - 22, -2, 8, 10, 'gy2'); rect(g, w - 22, 0, 8, 2, 'gy3'); }
    // fenêtres
    const win = (x, y, ww = 14, hh = 12) => { boxOn(g, x, y, x + ww, y + hh, 'gl1', 'white'); line(g, x + 1, y + 1, x + 1, y + hh - 1, 'gl2'); line(g, x + 3, y + 2, x + 6, y + 2, 'gl3'); line(g, x + 3, y + 3, x + 4, y + 3, 'gl3'); line(g, x + ww / 2, y + 1, x + ww / 2, y + hh - 1, 'white'); rect(g, x - 1, y + hh + 1, ww + 3, 2, 'wl3'); };
    (opts.windows || []).forEach(([x, y, ww, hh]) => win(x, y, ww, hh));
    // porte
    const [dx, dy, dw] = opts.door;
    if (opts.glassDoor) { boxOn(g, dx, dy, dx + dw - 1, h - 1, 'gl1', 'gy3'); line(g, dx + dw / 2, dy, dx + dw / 2, h - 1, 'gy3'); line(g, dx + 2, dy + 2, dx + 5, dy + 2, 'gl3'); }
    else { boxOn(g, dx, dy, dx + dw - 1, h - 1, 'd1', 'd2'); line(g, dx + 2, dy + 2, dx + 2, h - 2, 'd3'); boxOn(g, dx + 3, dy + 3, dx + dw - 4, dy + 8, 'd1', 'd2'); gs(g, dx + dw - 4, dy + 12, 'yel'); }
    outline(g);
    return g;
  }
  function buildObjects() {
    const o = (name, g, tw, th, solid, extra = {}) => (OBJ[name] = Object.assign({ img: toCanvas(g), tw, th, solid }, extra));
    o('tree', treeImg(), 2, 2, 'all');
    o('houseR', houseImg('rR', 80, 64, { chimney: true, door: [33, 42, 14], windows: [[9, 40], [56, 40]] }), 5, 4, 'all', { door: [2, 3] });
    o('houseG', houseImg('rG', 80, 64, { door: [33, 42, 14], windows: [[9, 40], [56, 40]] }), 5, 4, 'all', { door: [2, 3] });
    { // labo
      const g = houseImg('rB', 112, 80, { roofH: 38, door: [48, 52, 16], glassDoor: true, windows: [[8, 46, 14, 14], [26, 46, 14, 14], [72, 46, 14, 14], [90, 46, 14, 14]] });
      boxOn(g, 44, 40, 67, 48, 'white', 'gy3'); rect(g, 52, 42, 2, 5, 'blu'); tri(g, 55, 42, 60, 42, 57, 47, 'blu'); // panneau labo
      o('lab', g, 7, 5, 'all', { door: [3, 4] });
    }
    { // centre
      const g = houseImg('rO', 96, 64, { roofH: 32, door: [32, 40, 16], glassDoor: true, windows: [[8, 40, 16, 12], [64, 40, 22, 12]] });
      ell(g, 48, 18, 9, 9, 'white'); ell(g, 48, 18, 7, 7, 'rO'); rect(g, 46, 13, 4, 11, 'white'); rect(g, 43, 16, 10, 4, 'white');
      boxOn(g, 28, 33, 52, 38, 'white', 'rO2');
      o('centre', g, 6, 4, 'all', { door: [2, 3] });
    }
    { const g = G(16, 18); rect(g, 7, 9, 2, 8, 'd2'); boxOn(g, 1, 2, 14, 10, 'd3', 'd2'); line(g, 3, 5, 12, 5, 'd1'); line(g, 3, 7, 10, 7, 'd1'); outline(g); o('sign', g, 1, 1, 'all'); }
    { const g = G(16, 34); rect(g, 7, 8, 2, 24, 'gy3'); rect(g, 5, 30, 6, 3, 'gy4'); boxOn(g, 4, 2, 11, 9, 'yel', 'gy4'); rect(g, 6, 4, 2, 3, 'white'); outline(g); o('lamp', g, 1, 1, 'all'); }
    { const g = G(32, 22); rect(g, 3, 6, 3, 15, 'gy3'); rect(g, 26, 6, 3, 15, 'gy3');
      for (let x = 1; x < 31; x++) for (let y = 8; y < 14; y++) gs(g, x, y, Math.floor((x + y) / 4) % 2 ? 'red' : 'white');
      boxOn(g, 11, 0, 21, 8, 'yel', 'ol'); rect(g, 15, 2, 2, 3, 'ol'); gs(g, 15, 6, 'ol'); gs(g, 16, 6, 'ol');
      outline(g); o('barrier', g, 2, 1, 'all'); }
    // mobilier
    { const g = G(32, 34); boxOn(g, 1, 2, 30, 33, 'd1', 'd2'); for (const y of [12, 22]) rect(g, 2, y, 28, 2, 'd2');
      for (let x = 3; x < 29; x++) for (const [y0, y1] of [[4, 11], [14, 21], [24, 31]]) { const h = hash(x, y0); if (x % 4 === 0) continue; for (let y = y0 + (h < 0.3 ? 2 : 0); y <= y1; y++) gs(g, x, y, ['red', 'blu', 'yel', 'rG', 'pink'][Math.floor(hash(x >> 1, y0) * 5)]); }
      outline(g); o('shelf', g, 2, 2, 'all'); }
    { const g = G(16, 26); boxOn(g, 1, 2, 14, 13, 'gy4', 'ol'); boxOn(g, 3, 4, 12, 11, 'gl2', 'ol'); line(g, 4, 5, 7, 5, 'gl3'); rect(g, 2, 16, 12, 9, 'd1'); rect(g, 2, 16, 12, 2, 'd3'); rect(g, 6, 14, 4, 2, 'gy3'); outline(g); o('tv', g, 1, 1, 'all'); }
    { const g = G(32, 26); rect(g, 1, 2, 30, 14, 'd3'); rect(g, 1, 13, 30, 4, 'd1'); rect(g, 3, 17, 3, 8, 'd2'); rect(g, 26, 17, 3, 8, 'd2'); ell(g, 10, 7, 3, 2, 'white'); outline(g); o('table', g, 2, 1, 'all'); }
    { const g = G(48, 26); rect(g, 1, 2, 46, 14, 'gy1'); rect(g, 1, 13, 46, 4, 'gy2'); rect(g, 3, 17, 3, 8, 'gy3'); rect(g, 42, 17, 3, 8, 'gy3');
      for (const x of [12, 24, 36]) { ell(g, x, 7, 4, 4, 'tr3'); ell(g, x, 8.5, 4, 2.2, 'white'); line(g, x - 4, 8, x + 3, 8, 'ol'); }
      outline(g); o('labtable', g, 3, 1, 'all'); }
    { const g = G(16, 34); boxOn(g, 1, 2, 14, 31, 'white', 'gy3'); rect(g, 2, 3, 12, 8, 'rB3'); rect(g, 2, 26, 12, 5, 'blu'); line(g, 2, 11, 13, 11, 'gy2'); outline(g); o('bed', g, 1, 2, 'all'); }
    { const g = G(16, 26); boxOn(g, 4, 17, 11, 25, 'rO2', 'd2'); ell(g, 8, 10, 6.5, 7, 'tr3'); ell(g, 6, 8, 3, 3, 'tr4'); ell(g, 11, 13, 3, 2.5, 'tr2'); outline(g); o('plant', g, 1, 1, 'all'); }
    { const g = G(16, 34); boxOn(g, 1, 4, 14, 33, 'gy2', 'gy3'); boxOn(g, 3, 7, 12, 15, 'gl2', 'ol'); line(g, 4, 9, 9, 9, 'gl3'); line(g, 4, 11, 7, 11, 'gl3');
      for (const [x, c] of [[4, 'red'], [7, 'yel'], [10, 'rG']]) gs(g, x, 20, c); rect(g, 3, 24, 10, 6, 'gy3'); outline(g); o('pc', g, 1, 2, 'all'); }
    { const g = G(96, 26); rect(g, 0, 2, 96, 9, 'white'); rect(g, 0, 10, 96, 2, 'gy2'); rect(g, 0, 12, 96, 14, 'rO'); for (let x = 6; x < 96; x += 16) rect(g, x, 14, 4, 10, 'rO3'); rect(g, 0, 24, 96, 2, 'rO2'); outline(g); o('counter', g, 6, 1, 'all', { over: true }); }
  }

  /* =====================================================================
     PERSONNAGES (16x24, 4 directions)
     ===================================================================== */
  const BODY_D = [
    '................', '.....OOOOOO.....', '....OHHHHHHO....', '...OHHHHHHHHO...', '..OHHHHHHHHHHO..', '..OHHHHHHHHHHO..',
    '..OHhSSSSSShHO..', '..OHSSSSSSSShO..', '..OSSESSSSESSO..', '..OSSESSSSESSO..', '...OSSSSSSSSO...', '....OsSSSSsO....',
    '...OOCCCCCCOO...', '..OSCCCCCCCCSO..', '..OSCCCCCCCCSO..', '..OsOcCCCCcOsO..', '...OOccccccOO...', '....OPPPPPPO....',
    '....OPPOOPPO....', '....OPPOOPPO....', '....OBBOOBBO....', '....OOO..OOO....', '................', '................'];
  const BODY_U = [
    '................', '.....OOOOOO.....', '....OHHHHHHO....', '...OHHHHHHHHO...', '..OHHHHHHHHHHO..', '..OHHHHHHHHHHO..',
    '..OHHHHHHHHHHO..', '..OHHHHHHHHHHO..', '..OhHHHHHHHHhO..', '..OhhHHHHHHhhO..', '...OhhhhhhhhO...', '....OssssssO....',
    '...OOCCCCCCOO...', '..OSCCCCCCCCSO..', '..OSCCCCCCCCSO..', '..OsOcCCCCcOsO..', '...OOccccccOO...', '....OPPPPPPO....',
    '....OPPOOPPO....', '....OPPOOPPO....', '....OBBOOBBO....', '....OOO..OOO....', '................', '................'];
  const BODY_L = [
    '................', '.....OOOOOO.....', '....OHHHHHHO....', '...OHHHHHHHHO...', '..OHHHHHHHHHHO..', '..OHHHHHHHHHHO..',
    '..OSSSShHHHHHO..', '..OSSSSShHHHHO..', '.OSESSSSSHHHHO..', '.OSSSSSSShHHHO..', '..OSSSSSShhO....', '...OOsSSSsO.....',
    '....OCCCCCCO....', '....OCCSSCCO....', '....OCCSSCCO....', '....OccssccO....', '....OOccccOO....', '.....OPPPPO.....',
    '.....OPPPPO.....', '.....OPPPPO.....', '....OBBBBBO.....', '....OOOOOOO.....', '................', '................'];
  const WALK_D = ['....OPPPPPPO....', '....OPPOOPPO....', '....OBBOOPPO....', '....OOO.OBBO....', '........OOOO....'];
  const WALK_L = ['.....OPPPPO.....', '....OPPOOPPO....', '...OPPO..OPPO...', '..OBBBO..OBBO...', '..OOOO....OOO...'];
  const withRows = (base, over) => base.map((r, i) => (over && over[i] != null ? over[i] : r));
  const walk = (base, legs) => base.map((r, i) => (i >= 17 && i <= 21 ? legs[i - 17] : r));
  const mirrorRow = (r) => r.split('').reverse().join('');

  const CHARS = {
    hero: { map: { O: 'ol', H: 'hr', h: 'hr2', S: 'sk1', s: 'sk2', E: 'black', C: 'sh', c: 'sh2', P: 'pa', p: 'pa2', B: 'sho', K: 'cap', k: 'cap2', W: 'white', Y: 'yel' },
      over: {
        down: { 1: '.....OOOOOO.....', 2: '....OKKKKKKO....', 3: '...OKKKWWKKKO...', 4: '..OKKKKKKKKKKO..', 5: '..OkkkkkkkkkkO..' },
        up: { 2: '....OKKKKKKO....', 3: '...OKKKKKKKKO...', 4: '..OKKKKKKKKKKO..', 5: '..OKKKKKKKKKKO..', 13: '..OSCYYYYYYCSO..', 14: '..OSCYYYYYYCSO..', 15: '..OsOYYYYYYOsO..' },
        left: { 2: '....OKKKKKKO....', 3: '...OKKKKKKWKO...', 4: '..OKKKKKKKKKKO..', 5: 'OkkkkkKKKKKKKO..' },
      } },
    mom: { map: { O: 'ol', H: 'mh', h: 'mh2', S: 'sk1', s: 'sk2', E: 'black', C: 'mc', c: 'mc2', P: 'ms', p: 'ms2', B: 'mh2' },
      over: { down: { 10: '..OHSSSSSSSSHO..', 11: '..OHOsSSSSsOHO..', 12: '..OHOCCCCCCOHO..' } } },
    prof: { map: { O: 'ol', H: 'pg1', h: 'pg2', S: 'pg1', s: 'pg2', E: 'black', C: 'rb1', c: 'rb2', P: 'rb1', p: 'rb2', B: 'd2', M: 'pg2' },
      over: { down: { 1: '....OOOOOOOO....', 2: '...OHHHHHHHHO...', 3: '..OHHHHHHHHHHO..', 4: '.OHHHHHHHHHHHHO.', 5: '.OHHHHHHHHHHHHO.', 6: '.OHHHHHHHHHHHhO.', 7: '.OHHOOHHHHOOHhO.', 8: '.OHHHEHHHHEHHhO.', 9: '.OHHHHHHHHHHHhO.', 10: '..OHHHMMMMHHhO..', 11: '...OOhhhhhhOO...' } } },
    nurse: { map: { O: 'ol', H: 'nh', h: 'nh2', S: 'sk1', s: 'sk2', E: 'black', C: 'nc', c: 'nc2', P: 'nc', p: 'nc2', B: 'nc2', R: 'red' },
      over: { down: { 2: '....OWWRRWWO....', 3: '...OWWRRRRWWO...' } }, extra: { W: 'white' } },
    caroline: { map: { O: 'ol', H: 'hr', h: 'hr2', S: 'sk1', s: 'sk2', E: 'black', C: 'cv1', c: 'cv2', P: 'pa', p: 'pa2', B: 'black' },
      over: { down: { 10: '..OHSSSSSSSSHO..', 11: '..OHOsSSSSsOHO..', 12: '..OHOCCCCCCOHO..', 13: '..OHSCCCCCCSHO..' } } },
    clerk: { map: { O: 'ol', H: 'ch', h: 'hr2', S: 'sk1', s: 'sk2', E: 'black', C: 'cc', c: 'cc2', P: 'pa', p: 'pa2', B: 'ol' } },
    aide: { map: { O: 'ol', H: 'ah', h: 'black', S: 'sk1', s: 'sk2', E: 'black', C: 'ac', c: 'ac2', P: 'gy3', p: 'gy4', B: 'ol' } },
    celestin: { map: { O: 'ol', H: 'gh', h: 'gh2', S: 'sk1', s: 'sk2', E: 'black', C: 'su', c: 'su2', P: 'su2', p: 'black', B: 'black', K: 'black', W: 'white', T: 'tie' },
      over: {
        down: { 5: '..OHHHSSSSHHHO..', 6: '..OHSSSSSSSShO..', 7: '..OSKKSSSSKKSO..', 9: '..OSSSSssSSSSO..', 10: '...OSKKKKKKSO...', 12: '...OOCWTTWCOO...', 13: '..OSCCCTTCCCSO..', 14: '..OSCCCTTCCCSO..' },
        left: { 6: '..OSSSSShHHHHO..', 7: '..OKKSSSShHHHO..', 10: '..OKKKKSShhO....' },
      } },
  };
  function charRows(spec, dir) {
    const base = dir === 'up' ? BODY_U : dir === 'down' ? BODY_D : BODY_L;
    const ov = spec.over && spec.over[dir === 'right' ? 'left' : dir];
    return withRows(base, ov);
  }
  function rowsCanvas(rows, map) { const g = G(16, 24); stampMap(g, 0, 0, rows, map); return toCanvas(g); }
  function buildChar(spec) {
    const map = Object.assign({}, spec.map, spec.extra || {});
    const d = charRows(spec, 'down'), u = charRows(spec, 'up'), l = charRows(spec, 'left');
    const dA = walk(d, WALK_D), dB = walk(d, WALK_D.map(mirrorRow)), uA = walk(u, WALK_D), uB = walk(u, WALK_D.map(mirrorRow)), lA = walk(l, WALK_L);
    const cv = (r) => rowsCanvas(r, map);
    const L = [cv(l), cv(lA), cv(l), cv(lA)];
    return { down: [cv(d), cv(dA), cv(d), cv(dB)], up: [cv(u), cv(uA), cv(u), cv(uB)], left: L, right: L.map(flipCanvas) };
  }
  const FRUS = [
    '................', '...OOOOO...OOOOO', '.OOYYYYYOO.DKYRO', '.OYYYYYYYO.DKYRO', 'OYYEYYYEYYODKYRO', 'OYYEYYYEYYODKYRO',
    'OYYYYYYYYYODKYRO', 'OYEyYYYyEYODOOOO', 'OYyEEEEEyYOD....', '.OYYYYYYYO.D....', '..OOYYYOO..D....', '...OOOOO...D....',
    '..OYYYYYO..D....', '..OYYYYYYOOD....', '..OYYYYYO..D....', '..OYYYYYO..D....', '...OYYYO...D....', '...OYOYO...D....',
    '...OYOYO...D....', '..OOO.OOO..D....', '...........D....', '................', '................', '................'];

  /* =====================================================================
     SPRITES DE COMBAT
     ===================================================================== */
  function dextroFront() {
    const g = G(64, 64);
    // pointes dorsales
    for (const [x, y, s] of [[30, 12, 6], [40, 16, 6], [48, 24, 5.5], [53, 33, 5], [56, 41, 4]]) tri(g, x - s, y + 2, x + 2, y - s - 2, x + s, y + 4, 'sp1');
    // queue
    ell(g, 50, 46, 11, 5.5, 'dx1'); ell(g, 58.5, 40.5, 4, 4.5, 'dx1');
    // corps
    ell(g, 34, 42, 16, 15, 'dx1');
    // pattes
    ell(g, 25, 56, 6.5, 6.5, 'dx1'); ell(g, 43, 56, 6.5, 6.5, 'dx1');
    // tête + museau
    ell(g, 24, 22, 16, 14.5, 'dx1');
    ell(g, 12, 28, 10.5, 8, 'dx1');
    rim(g, 'dx1', 'dx2', 3); rim(g, 'dx1', 'dx3', 2, -1);
    rim(g, 'sp1', 'sp2', 2);
    outline(g, 'dx4');
    // ventre
    ell(g, 30, 45, 9, 11, 'be1'); rim(g, 'be1', 'be2', 2);
    for (let y = 38; y <= 52; y += 5) line(g, 24, y, 35, y, 'be2');
    // bras
    ell(g, 16, 39, 4, 3.5, 'dx1'); rim(g, 'dx1', 'dx2', 1); for (const [a, b] of [[12, 41], [13, 42], [14, 43]]) gs(g, a, b, 'white');
    // œil
    ell(g, 18, 18, 5, 5.5, 'white'); ell(g, 17, 19, 3, 3.8, 'black'); rect(g, 15, 16, 2, 2, 'white'); line(g, 12, 11, 22, 12, 'dx4', 2);
    // bouche + langue
    line(g, 3, 33, 18, 34, 'dx4'); gs(g, 19, 33, 'dx4'); gs(g, 20, 32, 'dx4');
    ell(g, 6, 38.5, 3.5, 5, 'to1'); rim(g, 'to1', 'to2', 1); line(g, 6, 35, 6, 41, 'to2');
    gs(g, 4, 25, 'dx4'); gs(g, 8, 25, 'dx4');
    // griffes
    for (const x of [21, 25, 29, 39, 43, 47]) gs(g, x, 62, 'white');
    // reflets
    ell(g, 20, 11, 4, 2, 'dx3');
    return g;
  }
  function dextroBack() {
    const g = G(48, 48);
    for (const [x, y, s] of [[14, 6, 4], [8, 12, 4], [5, 20, 4], [4, 28, 3.5]]) tri(g, x + 2, y + s, x - s - 1, y - 1, x + s, y - 2, 'sp1');
    ell(g, 7, 39, 8, 4.5, 'dx1');
    ell(g, 23, 35, 16, 13, 'dx1');
    ell(g, 26, 17, 14, 12, 'dx1');
    ell(g, 38, 21, 8, 6, 'dx1');
    ell(g, 37, 33, 3.5, 3, 'dx1');
    rim(g, 'dx1', 'dx2', 3); rim(g, 'dx1', 'dx3', 2, -1); rim(g, 'sp1', 'sp2', 1);
    outline(g, 'dx4');
    ell(g, 34, 13, 2.5, 3, 'white'); rect(g, 35, 13, 2, 3, 'black');
    line(g, 37, 26, 45, 25, 'dx4');
    ell(g, 43, 29, 2.5, 3.5, 'to1'); gs(g, 43, 31, 'to2');
    return g;
  }
  function heroBack() {
    const g = G(48, 48);
    ell(g, 24, 44, 20, 14, 'sh');
    ell(g, 41, 37, 4.5, 7, 'sh'); ell(g, 41, 44, 3.5, 3.5, 'sk1');
    rect(g, 12, 28, 18, 18, 'yel'); rect(g, 12, 28, 18, 3, 'yel2'); line(g, 14, 36, 27, 36, 'yel2');
    ell(g, 24, 17, 12, 12, 'hr');
    ell(g, 24, 12, 13, 8.5, 'cap'); rect(g, 33, 15, 12, 4, 'cap2');
    rim(g, 'sh', 'sh2', 2); rim(g, 'cap', 'cap2', 2); rim(g, 'hr', 'hr2', 2);
    outline(g);
    line(g, 13, 7, 30, 7, 'white'); line(g, 24, 4, 24, 19, 'cap2');
    return g;
  }
  function celestinBig() {
    const g = G(64, 80);
    ell(g, 32, 84, 31, 22, 'su');
    rect(g, 24, 52, 16, 14, 'sk1');
    ell(g, 14, 37, 4, 6.5, 'sk1'); ell(g, 50, 37, 4, 6.5, 'sk1');
    ell(g, 32, 35, 17, 20, 'sk1');
    ell(g, 32, 45, 16, 12, 'sk1');
    ell(g, 32, 18, 18, 12, 'gh');
    rect(g, 14, 20, 5, 14, 'gh'); rect(g, 45, 20, 5, 14, 'gh');
    ell(g, 24, 24, 6, 7, 'sk1'); ell(g, 40, 24, 6, 7, 'sk1');
    ell(g, 32, 18, 3.5, 4.5, 'gh');
    rim(g, 'sk1', 'sk2', 3); rim(g, 'gh', 'gh2', 3); rim(g, 'su', 'su2', 3);
    outline(g);
    for (const [x0, y0, x1, y1] of [[19, 16, 24, 7], [26, 14, 30, 5], [34, 14, 37, 5], [39, 16, 43, 7], [44, 20, 47, 12], [17, 22, 18, 14]]) line(g, x0, y0, x1, y1, 'gh2');
    // chemise, cravate
    tri(g, 23, 61, 41, 61, 32, 80, 'white'); tri(g, 30, 62, 34, 62, 32, 80, 'tie'); line(g, 23, 61, 32, 76, 'ol'); line(g, 41, 61, 32, 76, 'ol');
    line(g, 15, 66, 23, 61, 'su2'); line(g, 49, 66, 41, 61, 'su2');
    // sourcils
    line(g, 19, 29, 28, 27, 'black', 3); line(g, 36, 27, 45, 29, 'black', 3);
    // yeux
    rect(g, 22, 32, 5, 2, 'white'); rect(g, 24, 32, 2, 2, 'black'); rect(g, 38, 32, 5, 2, 'white'); rect(g, 38, 32, 2, 2, 'black');
    line(g, 22, 35, 26, 35, 'sk2'); line(g, 38, 35, 42, 35, 'sk2');
    // nez large
    line(g, 32, 31, 31, 37, 'sk2'); ell(g, 32, 40, 6, 4, 'sk1'); line(g, 26, 41, 28, 43, 'sk2'); line(g, 38, 41, 36, 43, 'sk2'); line(g, 28, 44, 36, 44, 'sk2');
    gs(g, 29, 43, 'sk3'); gs(g, 35, 43, 'sk3');
    line(g, 25, 43, 22, 52, 'sk2'); line(g, 39, 43, 42, 52, 'sk2'); line(g, 23, 21, 41, 21, 'sk2');
    // moustache chevron
    for (let y = 45; y <= 51; y++) { const half = 7 + (y - 45); for (let x = 32 - half; x <= 32 + half; x++) { if (y >= 49 && Math.abs(x - 32) < half - 4) continue; gs(g, x, y, hash(x, y) < 0.15 ? 'gy4' : 'black'); } }
    line(g, 29, 53, 35, 53, 'sk3'); gs(g, 32, 57, 'sk2');
    return g;
  }
  function dextroIcon(f) {
    const g = G(24, 24), o = f ? 1 : 0;
    ell(g, 19, 17 - o, 4, 2.5, 'dx1'); ell(g, 13, 16 - o, 7, 6, 'dx1'); ell(g, 9, 9 - o, 7, 6, 'dx1');
    tri(g, 14, 4 - o, 18, 6 - o, 16, 9 - o, 'sp1');
    rim(g, 'dx1', 'dx2', 1); outline(g, 'dx4');
    gs(g, 7, 7 - o, 'black'); gs(g, 7, 8 - o, 'black'); line(g, 3, 12 - o, 8, 12 - o, 'dx4'); gs(g, 4, 13 - o, 'to1'); ell(g, 13, 18 - o, 3, 3, 'be1');
    return g;
  }
  function ballImg(sz) {
    const g = G(sz, sz), r = sz / 2;
    ell(g, r, r, r - 0.5, r - 0.5, 'white');
    for (let y = 0; y < sz; y++) for (let x = 0; x < sz; x++) if (gg(g, x, y) >= 0 && y < r - 1) gs(g, x, y, 'tr3');
    for (let x = 0; x < sz; x++) { if (gg(g, x, Math.floor(r - 1)) >= 0) gs(g, x, Math.floor(r - 1), 'ol'); }
    ell(g, r, r - 0.5, sz / 6, sz / 6, 'yel');
    outline(g);
    gs(g, Math.floor(r / 2), Math.floor(r / 2), 'tr4');
    return g;
  }
  function platform(w, h) {
    const g = G(w, h);
    ell(g, w / 2, h / 2, w / 2 - 1, h / 2 - 1, 'g2'); ell(g, w / 2, h / 2 - 2, w / 2 - 3, h / 2 - 3, 'g4');
    ell(g, w / 2, h / 2 - 3, w / 2 - 12, h / 2 - 7, 'g1');
    return g;
  }
  function shadowImg() { const g = G(14, 5); ell(g, 7, 2.5, 7, 2.5, 'shadow'); return g; }

  /* ---------- sprites des personnages (fournis par Rigodrolax) ----------
     19 planches : chaque ligne = 12 images 34x40 (bas, haut, gauche, droite × debout, pas A, pas B), pieds en bas */
  const NPC_ATLAS = { names: ["bonnasse", "bufalika", "caroline", "celestin", "fleurisse", "gilbert", "herosI", "herosII", "herosIII", "infirmiere", "jeanspring", "jesus", "maman", "melenchon", "mohammed", "nougatine", "olr", "pablo", "petitcoomer"], fw: 34, fh: 40 };
  const NPC_IMG = new Image(); NPC_IMG.src = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAZgAAAL4CAMAAABx+RGgAAAC/VBMVEUtZCSgXh8UIyWgih+enGDk2eLalaRZlVXOaWFoobNZYpPZVDDNpS6VKxeQZ6VOdWNaVxaXqc7Wb5ljHCDnqnhLjjDlyJPnzlovaYYlMVavxd+bo521wrckYlhWOWs9ghRwveGrTWPBNx17YcW2MU81jkfTsMmIZuLixC/IL0QAAAAFAgPRmHT2zLX10LcwMzRyREVXYW3ltJFzRDhOODMvKi4rRlEXIytLSE/r6PLWSFBMVFdQKxMzN0dxV0yXqK/wd4yMWkhlZUZuLStOV2dTQjRsNS8OFhD29vjk0nKJWTkOgKAPWIcuZW6oIin02IaGZ9S1Nkdud3iMY0nExc6qa0msTEpTMhNoZTdarctqZ23NmoaoU2ISfaCopMvUVkpFhZlXsM9qAgHRVjlzPUYNRm3RqHLCM0bEpU9SPEorFxHIwVNIKytxgYS3x89yVzMwVWeJYTvIh3cXGibTpYqvUguznSwzJxZHTGPRaExQQhTv1MgyU1WISUu1mFCzOC4TepyqpLApBweKSTWyoCtDh6JxfINXZU3izXCrVFSPiY7GvM1vWHKxhnFkSZPJvFRuWYkRJRCRaGratZPsu6pvt9K4h1PG0dHgUEtIeJBIK0jEmE/e0XAqSmRvJxbYym3Uqq2ymI0OgJ0yRTPlrIqreGy7plPJhIiqdVKMODSQd222d4UpGyc1ZkqTKC09iaIVVHYrShMOZ48zLUO1mHXJuGy6ustiSKWxh4jiTkxsrMeqm7CSV2arncWLdyyQdlA9h5yxRjDOubCMlJQ5hzDRd4xNeC1EexUwNBVOm1WROkSWmKclUw1vwd3n4IZSBwm3ubnMxbd4ezlrZY3Y2OmraXB2eUjvzcS+0NB2ZBdxgXySeRdcSo9UVDIVOU1uwOHNVmU3d5GpHierhA/WmRESSllLGBNmSm7rxjKuo5TNZnfEh1ByV7GxVTHmkrCrexHnjbMWPWo1Vod1gjmHGBhTZzPa5OxCgROUhHRMmLNpNROIeYyNhqiJpVjCOCqWgyhDAAAA/3RSTlP///////////////////////////////////////////////////////8A//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////+hW2w8AADbDUlEQVR42uz9CXxUVbYvjodRsQXHVtse7vQ+771/7VN1TnKqKqesVGGFGiQymFQwUIVJ0IAmhCSQSIAEQgKEIQmTDI0IiMAVkGZQQGQW2qHBAZxwnsduu217sB36+vmvtU8lqaTW3hWh7/u9d29tJUHPqrXX/n7XWnufU2ftnWZJtf8rW1oKghQxqZYiJkVMqqWISRGTailiUi1FTIqYVEsRkyIm1VLEpNr5EBPJy8uLNOflNYtF3PX1lki9+0KMcvsnwc/vmiNCifRJKDEpPT1FjNn8gwcPdsOfZkMm4ZdKJG2GOx1gXzRpUrqIXvfgisGTLM2DK878Z1LjRuVuaP/ZJESg8Z8iYvyTJk3CPxEx6qdPD56EP04LZAzgBCSQGXFUNScBpBFhXzR48JlmP91JXkWsl4qTNGr+PBiJP++yvIj//HmBDgw3pIg89wWw70cFfkA1T6zEJD+9iwekdUcV4yFPjLrbfRJ/TBrsjtCuPLi+HiUMkQQOWJ6G3JMQ9maE/YxBxp07f3U7Ma+6SeTr4WK9uxlBjYjRkMcDqGie1DzJ73bnuZNh6hdKGK+Dp9cDaieFIkj+JAT2pJ8mJhYPJ08DNYIM4kY8wOK803kRuUT6SXeeJA1Ngp8CZtyr89thX026Wf2k/FcHm60i/4xbBCoETXp6ughU8BxwMEk8gBfmNfPYr4BZU4hpO+zzBd3kpfthQsybBMg2i0Tc9W7wAOiLu2wCMTweBkD4irwdNOS3AzIpnfLl+rz6DsgGR9x0POTH4iGf9iFjEo8HbPCXdDJg8ldXmJ2sXr3aoEHlAwUJUUTweJgkiQf3JCOvvZN8QXZH2CFLNQPsA5oFEcUhmzTp9ZOD3aKgW22KTIoXiSPGfdqPjgqJ6LKTZJ4xWEUMkMGr8w0HKbG6IgbZq68yhzwe8leTvup+FdDugH1AhGAOLlSszgd6sE0ixutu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';
  // 2e planche (fournie par Rigodrolax) : même format, pour les personnages qui n'avaient pas de sprite
  const NPC2_ATLAS = { names: ["sbire", "suumas", "vendeuse", "hardmoine", "asterion", "zephyr"], as: { sbire: ['sbire', 'sbire2'], suumas: ['suumas'], vendeuse: ['clerk'], hardmoine: ['prof'], asterion: ['asterion'], zephyr: ['champ'] } };
  const NPC2_IMG = new Image(); NPC2_IMG.src = 'data:image/png;base64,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';
  const AVATARS = { h1: { name: 'herosI', label: 'Rouge' }, h2: { name: 'herosII', label: 'Bleu' }, h3: { name: 'herosIII', label: 'Violet' } };
  const AV_OLD = { red: 'h1', blue: 'h2' };
  function trimCanvas(c) {
    const x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
    for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) if (d[(j * c.width + i) * 4 + 3] > 10) { x0 = Math.min(x0, i); y0 = Math.min(y0, j); x1 = Math.max(x1, i); y1 = Math.max(y1, j); }
    if (x1 < 0) return c;
    const o = mk(x1 - x0 + 1, y1 - y0 + 1); o.getContext('2d').drawImage(c, -x0, -y0); o.footY = y1 - y0; return o;
  }
  function scaled(c, k) { const o = mk(c.width * k, c.height * k), x = o.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(c, 0, 0, o.width, o.height); return o; }
  function buildNpcAtlas() {
    SPR.npc = {};
    NPC_ATLAS.names.forEach((nm, r) => {
      const cut = (i) => { const c = mk(34, 40); c.getContext('2d').drawImage(NPC_IMG, i * 34, r * 40, 34, 40, 0, 0, 34, 40); c.footY = 39; return c; };
      const f = [...Array(12)].map((_, i) => cut(i));
      const dir = (i) => [f[i], f[i + 1], f[i], f[i + 2]];
      SPR.npc[nm] = { down: dir(0), up: dir(3), left: dir(6), right: dir(9), stand: f[0], upStand: f[3] };
      SPR.ch[nm] = SPR.npc[nm];
    });
    if (NPC2_IMG.naturalWidth) NPC2_ATLAS.names.forEach((nm, r) => {
      const cut = (i) => { const c = mk(34, 40); c.getContext('2d').drawImage(NPC2_IMG, i * 34, r * 40, 34, 40, 0, 0, 34, 40); c.footY = 39; return c; };
      const f = [...Array(12)].map((_, i) => cut(i)), dir = (i) => [f[i], f[i + 1], f[i], f[i + 2]];
      const set = { down: dir(0), up: dir(3), left: dir(6), right: dir(9), stand: f[0], upStand: f[3] };
      for (const k of NPC2_ATLAS.as[nm]) { SPR.npc[k] = set; SPR.ch[k] = set; }
    });
    Object.assign(SPR.ch, { mom: SPR.npc.maman, caroline: SPR.npc.caroline, celestin: SPR.npc.celestin, nurse: SPR.npc.infirmiere });
    SPR.av = {};
    for (const k in AVATARS) { const s = SPR.npc[AVATARS[k].name]; SPR.av[k] = Object.assign({}, s, { back: trimCanvas(s.upStand) }); }
  }
  // portrait de dresseur pour les combats
  function trainerPic(name) {
    SPR.tp = SPR.tp || {};
    if (!SPR.tp[name]) SPR.tp[name] = SPR.npc && SPR.npc[name] ? scaled(trimCanvas(SPR.npc[name].stand), 3) : scaled(SPR.ch[name].down[0], 3);
    return SPR.tp[name];
  }
  // personnages sans planche : modèles 16x24
  const TPL = (H, h, C, c, P, p, B, over) => ({ map: { O: 'ol', H, h, S: 'sk1', s: 'sk2', E: 'black', C, c, P, p, B }, over });
  const GIRL = { down: { 10: '..OHSSSSSSSSHO..', 11: '..OHOsSSSSsOHO..', 12: '..OHOCCCCCCOHO..' } };
  Object.assign(CHARS, {
    suumas: TPL('red', 'red2', 'black', 'gy4', 'gy4', 'black', 'black', { down: { 2: '...OHHOHHOHHO...', 3: '..OHHHHHHHHHHO..' } }),
    asterion: TPL('gy1', 'gy2', 'white', 'gy2', 'd2', 'd3', 'ol'),
    champ: TPL('gy3', 'gy4', 'blu2', 'blu', 'blu2', 'ol', 'black'),
    sbire: TPL('black', 'gy4', 'gy3', 'gy4', 'gy4', 'ol', 'black'),
    sbire2: TPL('yel', 'yel2', 'gy3', 'gy4', 'gy4', 'ol', 'black'),
    vil1: TPL('d2', 'd3', 'pink', 'pink2', 'blu', 'blu2', 'd3', GIRL),
    vil2: TPL('gy2', 'gy3', 'rG', 'rG2', 'd1', 'd2', 'd3'),
    vil3: TPL('d3', 'ol', 'yel', 'yel2', 'blu2', 'ol', 'black'),
  });
  function extraSprites() {
    const still = (c) => ({ down: [c, c, c, c], up: [c, c, c, c], left: [c, c, c, c], right: [c, c, c, c] });
    { const c = mk(16, 16); c.getContext('2d').drawImage(SPR.ball, 2, 3); c.footY = 14; SPR.ch.itemball = still(c); }
    { // porte de cellule (barreaux + serrure)
      const c = mk(16, 28), x = c.getContext('2d'); x.fillStyle = '#3a3e48'; x.fillRect(0, 2, 16, 3); x.fillRect(0, 25, 16, 3);
      for (let i = 1; i < 16; i += 4) { x.fillStyle = '#5a606c'; x.fillRect(i, 2, 2, 26); x.fillStyle = '#9aa0ac'; x.fillRect(i, 2, 1, 26); }
      x.fillStyle = '#e0b030'; x.fillRect(6, 13, 4, 4); c.footY = 27; SPR.ch.celldoor = still(c);
    }
    { const c = mk(10, 6), x = c.getContext('2d'); x.fillStyle = '#2a2a30'; x.fillRect(0, 0, 10, 3); x.fillRect(1, 3, 3, 3); x.fillStyle = '#6a6a74'; x.fillRect(1, 0, 8, 1); SPR.gun = c; }
    { const c = mk(6, 9), x = c.getContext('2d'); x.fillStyle = '#20242c'; x.fillRect(0, 0, 6, 9); x.fillStyle = '#8ad0ff'; x.fillRect(1, 1, 4, 5); SPR.phone = c; }
  }
  // barreaux de prison (objet de décor)
  function barsObject() {
    const c = mk(16, 28), x = c.getContext('2d'); x.fillStyle = '#3a3e48'; x.fillRect(0, 2, 16, 3); x.fillRect(0, 25, 16, 3);
    for (let i = 1; i < 16; i += 4) { x.fillStyle = '#5a606c'; x.fillRect(i, 2, 2, 26); x.fillStyle = '#9aa0ac'; x.fillRect(i, 2, 1, 26); }
    OBJ.bars = { img: c, tw: 1, th: 1, solid: 'all' };
  }
  /* ---------- sprites provisoires dessinés à la main : CHATTEMOUSTACHE et CADAVREROTI ---------- */
  function drawCanvas(w, h, fn) { const c = mk(w, h), x = c.getContext('2d'); x.imageSmoothingEnabled = false; fn(x); return c; }
  function pixelize(c, k) { const s = mk(Math.round(c.width / k), Math.round(c.height / k)), x = s.getContext('2d'); x.imageSmoothingEnabled = true; x.drawImage(c, 0, 0, s.width, s.height); return scaled(s, k); }
  const circle = (x, cx, cy, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };
  const ellipse = (x, cx, cy, rx, ry, col) => { x.fillStyle = col; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.fill(); };
  function chatteFront(s = 1) {
    return pixelize(drawCanvas(56 * s, 56 * s, (x) => {
      x.scale(s, s);
      x.strokeStyle = '#141418'; x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); x.moveTo(40, 46); x.quadraticCurveTo(54, 40, 48, 22); x.stroke();
      ellipse(x, 28, 42, 15, 11, '#1c1c22'); ellipse(x, 28, 24, 15, 13, '#1c1c22');
      for (const d of [-1, 1]) { x.fillStyle = '#1c1c22'; x.beginPath(); x.moveTo(28 + d * 15, 20); x.lineTo(28 + d * 13, 5); x.lineTo(28 + d * 4, 14); x.fill(); x.fillStyle = '#d87a98'; x.beginPath(); x.moveTo(28 + d * 12, 16); x.lineTo(28 + d * 11.5, 9); x.lineTo(28 + d * 7, 14); x.fill(); }
      for (const d of [-1, 1]) { ellipse(x, 28 + d * 6.5, 24, 4.5, 5, '#7ad850'); ellipse(x, 28 + d * 6.5, 24.5, 1.6, 4, '#0a0a0a'); circle(x, 28 + d * 6.5 - 1.5, 22, 1.2, '#ffffff'); }
      x.fillStyle = '#d87a98'; x.beginPath(); x.moveTo(26, 30); x.lineTo(30, 30); x.lineTo(28, 32.5); x.fill();
      x.strokeStyle = '#c8c8d0'; x.lineWidth = 0.8; for (const d of [-1, 1]) for (const k of [-1, 0, 1]) { x.beginPath(); x.moveTo(28 + d * 4, 31 + k); x.lineTo(28 + d * 15, 29 + k * 2.5); x.stroke(); }
      ellipse(x, 21, 52, 4.5, 3, '#1c1c22'); ellipse(x, 35, 52, 4.5, 3, '#1c1c22');
      x.strokeStyle = '#000'; x.lineWidth = 1;
    }), 1);
  }
  function cadavreFront(s = 1) {
    return pixelize(drawCanvas(56 * s, 56 * s, (x) => {
      x.scale(s, s);
      x.save(); x.beginPath(); x.arc(28, 34, 19, 0, 7); x.clip();
      x.fillStyle = '#7a2a8a'; x.fillRect(0, 0, 56, 56); x.fillStyle = '#e8c030'; x.fillRect(0, 31, 56, 6); x.fillRect(25, 15, 6, 40);
      circle(x, 28, 34, 5, '#e8c030'); x.fillStyle = '#7a2a8a'; x.font = 'bold 7px sans-serif'; x.textAlign = 'center'; x.fillText('B', 28, 37);
      x.restore();
      x.strokeStyle = '#1a0a1a'; x.lineWidth = 1.5; x.beginPath(); x.arc(28, 34, 19, 0, 7); x.stroke();
      // couronne
      x.fillStyle = '#f0c838'; x.beginPath(); x.moveTo(16, 17); x.lineTo(16, 7); x.lineTo(21, 12); x.lineTo(28, 4); x.lineTo(35, 12); x.lineTo(40, 7); x.lineTo(40, 17); x.closePath(); x.fill();
      x.strokeStyle = '#8a6010'; x.stroke(); circle(x, 28, 12, 2, '#d03040'); circle(x, 21, 15, 1.3, '#3060d0'); circle(x, 35, 15, 1.3, '#3060d0');
      // yeux de countryball (blancs, sans pupille) + traces de brûlure
      for (const d of [-1, 1]) { ellipse(x, 28 + d * 7, 29, 4, 4.5, '#ffffff'); x.strokeStyle = '#000'; x.lineWidth = 1; x.beginPath(); x.ellipse(28 + d * 7, 29, 4, 4.5, 0, 0, 7); x.stroke(); }
      x.fillStyle = 'rgba(30,10,0,0.55)'; for (const [a, b, r] of [[16, 42, 4], [38, 45, 3.5], [31, 49, 2.5], [20, 24, 2]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }
      x.fillStyle = 'rgba(160,160,160,0.6)'; for (const [a, b] of [[44, 12], [47, 8], [11, 20]]) { x.beginPath(); x.arc(a, b, 2, 0, 7); x.fill(); }
    }), 1);
  }
  function iconFrom(front) {
    const t = trimCanvas(front), k = Math.min(22 / t.width, 22 / t.height);
    const i0 = mk(24, 24), x = i0.getContext('2d'); x.imageSmoothingEnabled = false;
    const w = Math.round(t.width * k), h = Math.round(t.height * k); x.drawImage(t, Math.round((24 - w) / 2), 24 - h - 1, w, h);
    const i1 = mk(24, 24); i1.getContext('2d').drawImage(i0, 0, -1); return [i0, i1];
  }
  function customMonSprites() {
    for (const [sp, fn] of [['chattemoustache', chatteFront], ['cadavreroti', cadavreFront]]) {
      const f = fn(), big = scaled(f, 1);
      SPR.mon[sp] = { front: [big], back: [flipCanvas(big)], backSc: 2, icon: iconFrom(f), speed: 8, drawn: true };
    }
  }
  const heroSet = () => (SPR.av && (SPR.av[ST.avatar] || SPR.av.h1)) || SPR.ch.hero;
  // sprite de DEXTRO (fourni par Rigodrolax) : 45x50 + icône 24x24
  const DEX_IMG = new Image(); DEX_IMG.src = 'data:image/png;base64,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';
  const DEX_ICON = new Image(); DEX_ICON.src = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAYAAADgdz34AAAD80lEQVR42r2VfUzUdRzHX1+O+3HHidwRCAKTqXiACiJm5TJ8WM1SyZX9kcvV8KH1h3+1bGuW079yPSz/aK7UqetBLayt2lqaCxDUFCUgOu7wQLkn7jiOgzu58x6//dHG5kQ9aPX59/P5ft7f9+f9eYD/2EQqQQd3viDn5OuRUjIairD9k1MiVYD0hwU07quXq1dVQzz+z3fU6awo1ssT5zr54OylhwKlPch57PU6uXpNNdFgiGQsAQnw9TnodQeIZOlTYvBAgLXLywGJolHwDo3gsDl5xKAjKSXRWIytj1fJaWuwvW6dXJ6fQUWhHk9gnN9MHhY8uZYa4eSXaxa0M2ayeekcKnd/JqalQUZmNjkFuVj9Y9y8NcjzVYWgjNJlC7Lt6WVccMa50mP/d130/ZuvyJJsNSUl+TR0DJKrz6IsM0JxzRr+jOpxWsyUGUtZtmGTmJYGhWs20xZUONrUS3uvm4vWIUxphcj5j1FgyCJHl0F55WKS/iE5LYCubjNrX64nHodN2VCbp2HJqmfRajQ4rFYWLVuOBAI+H3fcdjklDd7YslWmySROu5PdBz7CY2qjuGwRYcWAuceEa9BNeUUFjv5+FiyuJCnBa+qSeQurxH0ZfLzjRRlp2C9P7HhOvrVuAa9t2cwtqxWrzYmu/Ak8ETWXW1s4800DJaVGrDf6ERkaAn4/f11uwVA4m46m83cxUU2sg/oNcmlhNjaXl3nFBfgdfSREJld6bFxtu8qSciPXr1+jp6ub2kdriHv6abv6O+1/mJgVsrEw5zaW1kbUefOQd6L72rq7999VoiytBo2SgS5nBp19HhxDId55f9sE3QOfH+HVjRvlrp31RIN+PDfaWG/MJzgWxsAocjwBrhv82Onm0OnT4h4Nth/6TuxaXytnGbTs/frspG1XU70ERVFIaLKIG0rwRyNkzpqNTqfmaLMddWYxvsjY/bvo058viMmSH3h7t7RfuyQHzO2YLGbmGssICYXcFS9hGbxNhy+BvrSajoFBPjx+XExpXR98b49cUbOI1sZzuG7dJKzSEU/T0tdr5uTJr7Baejh87AsSwWHuRGOcudIpprSuF88v4syXxwiGwozcjvFta/NEgj3v7pVjYwHytQlmFuWhqFSINJVsuNwuUho0gKOHj5BEoNFo8Y747/b98JNoaGoW47EkKiFwDY8SSSRTn2QAs30Y84CbZDxO5byiSWOOn78k/IEw4VicSDQ69ZNZV7tSekf8qBUFl9dHn912z7uVxlKZrqQTjCXRpAku9lhESgyeeWq1HJdqRqNw0+2dNDlAa69ViOw8iuYaCSRVqYv8a0tTygc+M0ODf2SYSDjM/2Z/A4Wkr1KJSSxFAAAAAElFTkSuQmCC';
  function applyDextroSprite() {
    const f = mk(64, 64); f.getContext('2d').drawImage(DEX_IMG, Math.floor((64 - DEX_IMG.width) / 2), 64 - DEX_IMG.height); SPR.dextroF = f;
    SPR.dextroB = flipCanvas(DEX_IMG);
    const i0 = mk(24, 24), i1 = mk(24, 24); i0.getContext('2d').drawImage(DEX_ICON, 0, 0); i1.getContext('2d').drawImage(DEX_ICON, 0, -1);
    SPR.icon = [i0, i1];
  }
  // BALADE (fourni par Rigodrolax) : 8 images d'animation 73x80 + icône 24x24
  const BAL_IMG = new Image(); BAL_IMG.src = 'data:image/png;base64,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';
  const BAL_ICON = new Image(); BAL_ICON.src = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAYAAADgdz34AAADs0lEQVR42rWVW2zTVRzHP6ddL2u3taOBXVwgbrHbCjgmwgZhKEHlRTRmQTBBfCLxlsADIg8uXoZBzTQ8+KAxXpI9EBKMGqIYmegSGdvsbk0Ym919Y93Yevt3bf9t/+vxzcTLLt3i7/H8fjmf8/ue3/ke+J9DrKboQP1ZqU3exhidoSTXxmZLLo03vhPrBlQdekOatAUYayGeiFNss5FGj5ZOs8WYw1d9rStCspZNxiWRgAczWTSdOEjVQ+WMDflIayliSSPe8ai8GXIvC9EtKUt5vQwFvSQSKV49vAtbSSXh3ydxuirQ7itDF4nQ0Hh8RYmWBPwy+LUozDawSUTpHZvmnZ+TLCSsGLJz6e4P4L3RxaGKorXfwQa7S547sJ+tTgMxnYarrJTLUw6MbS2Ul4LMtjP4Ux8Nt28uK5H+nwu7X/pWljtK39LFxphXfKhJaB1UKMlJstceZFJdIKHTwSK40xqeYe/bGXVQd+IjGZn3o5vqp9vzjQCo2Fov4/NezMYsdt7vwLXFQTQU4cLV78WaJCp9+IjcIM24u5pF7aOn5ORwBy/XbULq7fzm8dIxNEyZYzPuCbdY1zvYtv9FKZQ5AmqCR4oUXnhyH19e+RX3vIV8sxFTWs/jOWW82XFRZAyofvpDGf+jBVPhdpAxImM9GEQ2YTWIs2IP8xPdxLQEOxyVlKStfNz7qVjVmEauNMlLZ07L5MCPKP5RRErFHJxASJVkbIr84goWgQJhwZaE7sAdBlP3eL36Fbki4FrjaalGNZTZSartQabvDQh7+V5MuQWEgjOoiQRJkw41FcOeV0Cfr0tYzRvxpxSC6fTKVtF83c0X8QSeaT+Dd0cEgKpXicyPoS0myLU6UIbaMZTVEtEv8pzzpLzQ8ABToQhNn3ficlTKfv8dkZGbPvjEWZkcasWUZcUf9mHWZ7FotmE1mEAJcO5oFcceq+Vaey+Hz38iMjI7AFdhIUpiOyPj/SSTMcz5pRTk2chzOHCKXRy/+J64OxeTt/pHMx/Tp468K5VhNzPBWQZG2/6qrd55VBbl2hB6wbaYjfdvfSAyNrsdz38mff4AM7OjmMTfG+3puiwC4Qhp9KQtBhprXpMZA3qbT4qkyYLZXowz79+u2d5zSWgmB4MGhQH9QuZ2DaCNdxJUfIwEp/4zf/2HRjEd8tMz4+EZV71cNaDu4Cm5r+aYVMOzqLEw48HRJQ8RmZsmf2MJwmLhfM0ZuaZPf7nYs/tZqUUVwtEQdk1H51TbuvfMKP4Es3mXLVbUp50AAAAASUVORK5CYII=';
  function buildMonSprites() {
    SPR.mon = { dextro: { front: [SPR.dextroF], back: [SPR.dextroB], backSc: 2, icon: SPR.icon, speed: 8 } };
    if (BAL_IMG.naturalWidth) {
      const fw = 73, fh = 80, n = Math.round(BAL_IMG.naturalWidth / fw), front = [];
      for (let i = 0; i < n; i++) { const c = mk(fw, fh); c.getContext('2d').drawImage(BAL_IMG, i * fw, 0, fw, fh, 0, 0, fw, fh); front.push(c); }
      const i0 = mk(24, 24), i1 = mk(24, 24); i0.getContext('2d').drawImage(BAL_ICON, 0, 0); i1.getContext('2d').drawImage(BAL_ICON, 0, -1);
      SPR.mon.balade = { front, back: front.map(flipCanvas), backSc: 1.25, icon: [i0, i1], speed: 7 };
    }
  }
  function placeholderSet(sp) {
    const c = TYPEC[SPECIES[sp].type] || TYPEC.NORMAL, f = mk(56, 64), x = f.getContext('2d');
    x.fillStyle = c[1];
    x.beginPath(); x.arc(28, 15, 11, 0, 7); x.fill(); x.fillRect(15, 27, 26, 25); x.fillRect(8, 29, 8, 20); x.fillRect(40, 29, 8, 20); x.fillRect(16, 50, 10, 14); x.fillRect(30, 50, 10, 14);
    x.fillStyle = c[2]; x.font = 'bold 16px sans-serif'; x.textAlign = 'center'; x.fillText('?', 28, 46);
    const ic = mk(24, 24), y = ic.getContext('2d'); y.fillStyle = c[1]; y.beginPath(); y.arc(12, 7, 5, 0, 7); y.fill(); y.fillRect(6, 12, 12, 11);
    y.fillStyle = '#fff'; y.font = 'bold 9px sans-serif'; y.textAlign = 'center'; y.fillText(SPECIES[sp].n[0], 12, 21);
    const ic2 = mk(24, 24); ic2.getContext('2d').drawImage(ic, 0, -1);
    return { front: [f], back: [f], backSc: 1.25, icon: [ic, ic2], speed: 8, provisional: true };
  }
  const monSet = (sp) => { if (!SPR.mon) return null; if (!SPR.mon[sp] && SPECIES[sp]) SPR.mon[sp] = placeholderSet(sp); return SPR.mon[sp] || SPR.mon.dextro; };
  const monFront = (sp) => { const m = monSet(sp); return m.front[Math.floor(frame / m.speed) % m.front.length]; };
  const monBack = (sp) => { const m = monSet(sp); return m.back[Math.floor(frame / m.speed) % m.back.length]; };
  const monIcon = (sp, on) => monSet(sp).icon[on ? (frame >> 3) & 1 : 0];
  // dessine un sprite de face centré dans une boîte
  function drawMonIn(sp, x, y, w, h) { const im = monFront(sp); ctx.drawImage(im, Math.round(x + (w - im.width) / 2), Math.round(y + h - im.height)); }
  // socle de combat (fourni par Rigodrolax)
  const BASE_IMG = 'data:image/png;base64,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';
  const SPR = {};
  function buildSprites() {
    SPR.base = new Image(); SPR.base.src = BASE_IMG;
    SPR.ch = {}; for (const k in CHARS) SPR.ch[k] = buildChar(CHARS[k]);
    const fr = rowsCanvas(FRUS, { O: 'ol', Y: 'fy', y: 'fy2', E: 'black', D: 'pole', K: 'fk', R: 'fr' });
    SPR.ch.frus = { down: [fr, fr, fr, fr], up: [fr, fr, fr, fr], left: [fr, fr, fr, fr], right: [fr, fr, fr, fr] };
    SPR.dextroF = toCanvas(dextroFront());
    SPR.dextroB = toCanvas(dextroBack());
    SPR.heroB = toCanvas(heroBack());
    SPR.celestin = toCanvas(celestinBig());
    SPR.icon = [toCanvas(dextroIcon(0)), toCanvas(dextroIcon(1))];
    SPR.ball = toCanvas(ballImg(12)); SPR.ballS = toCanvas(ballImg(10)); SPR.ballBig = toCanvas(ballImg(16));
    SPR.platE = toCanvas(platform(128, 32)); SPR.platP = toCanvas(platform(160, 36));
    SPR.shadow = toCanvas(shadowImg());
    const bang = G(10, 12); boxOn(bang, 0, 0, 9, 10, 'white', 'ol'); rect(bang, 4, 2, 2, 5, 'red'); rect(bang, 4, 8, 2, 1, 'red'); gs(bang, 4, 11, 'ol'); gs(bang, 5, 11, 'ol'); SPR.bang = toCanvas(bang);
  }

  /* =====================================================================
     SON (chiptune maison)
     ===================================================================== */
  const AU = { ctx: null, on: localStorage.getItem('pokheymon_sound') !== '0', song: null, timer: null, pulse: null, noise: null };
  function ac() {
    if (!AU.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      AU.ctx = new AC(); AU.master = AU.ctx.createGain(); AU.master.gain.value = AU.on ? 0.12 : 0; AU.master.connect(AU.ctx.destination);
      const n = 32, re = new Float32Array(n), im = new Float32Array(n);
      for (let k = 1; k < n; k++) im[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * 0.25);
      AU.pulse = AU.ctx.createPeriodicWave(re, im);
      const b = AU.ctx.createBuffer(1, AU.ctx.sampleRate * 0.5, AU.ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      AU.noise = b;
    }
    if (AU.ctx.state === 'suspended') AU.ctx.resume();
    return AU.ctx;
  }
  function setSound(on) { AU.on = on; localStorage.setItem('pokheymon_sound', on ? '1' : '0'); if (AU.master) AU.master.gain.value = on ? 0.12 : 0; }
  function nf(n) {
    const m = /^([A-G])(#?)(\d)$/.exec(n); if (!m) return 0;
    const i = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] ? 1 : 0);
    return 440 * 2 ** ((12 * (+m[3] + 1) + i - 69) / 12);
  }
  const parse = (s) => s.trim().split(/\s+/).filter((t) => t !== '|').map((t) => { const [n, d] = t.split('.'); return { f: n === '-' ? 0 : nf(n), d: +d }; });
  function tone(f, t, dur, type, vol, slide) {
    const c = AU.ctx; if (!c || !f) return;
    const o = c.createOscillator(), g = c.createGain();
    if (type === 'pulse') o.setPeriodicWave(AU.pulse); else o.type = type;
    o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.setValueAtTime(vol, t + dur * 0.7); g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(g); g.connect(AU.master); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(t, dur, vol) {
    const c = AU.ctx; if (!c) return;
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = AU.noise;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(g); g.connect(AU.master); s.start(t); s.stop(t + dur);
  }
  const SONGS = {
    town: { bpm: 108, loop: true, ch: [
      ['pulse', 0.45, 'E5.2 G5.2 C6.4 B5.2 A5.2 G5.4 E5.2 F5.2 G5.2 A5.2 G5.4 -.4 F5.2 A5.2 D6.4 C6.2 B5.2 A5.4 G5.2 E5.2 F5.2 D5.2 C5.8 ' +
        'E5.2 G5.2 C6.4 D6.2 C6.2 B5.4 A5.2 B5.2 C6.2 A5.2 G5.4 -.4 F5.2 E5.2 D5.4 G5.2 F5.2 E5.4 D5.2 E5.2 F5.2 B4.2 C5.8'],
      ['triangle', 0.3, 'C5.4 E5.4 G4.4 E5.4 C5.4 F5.4 E5.4 C5.4 A4.4 D5.4 F4.4 A4.4 G4.4 B4.4 E5.4 G4.4 ' +
        'C5.4 E5.4 G4.4 E5.4 F4.4 A4.4 C5.4 A4.4 D5.4 B4.4 G4.4 B4.4 G4.4 F4.4 E4.4 G4.4'],
      ['triangle', 0.55, 'C3.4 G3.4 C3.4 G3.4 F3.4 C4.4 G3.4 C4.4 D3.4 A3.4 F3.4 A3.4 G3.4 D3.4 C3.4 G3.4 ' +
        'C3.4 G3.4 C3.4 G3.4 F3.4 C4.4 F3.4 C4.4 G3.4 D4.4 G3.4 D4.4 G3.4 B3.4 C3.4 G3.4'],
    ] },
    battle: { bpm: 150, loop: true, ch: [
      ['pulse', 0.42, 'A4.2 A4.2 C5.2 A4.2 E5.2 A4.2 D5.2 C5.2 B4.2 B4.2 D5.2 B4.2 E5.4 G#4.4 A4.2 A4.2 C5.2 A4.2 F5.2 E5.2 D5.2 C5.2 B4.2 C5.2 D5.2 B4.2 A4.8 ' +
        'E5.2 E5.2 G5.2 E5.2 A5.4 E5.4 F5.2 E5.2 D5.2 C5.2 B4.4 E5.4 C5.2 C5.2 E5.2 C5.2 D5.2 C5.2 B4.2 A4.2 G#4.4 B4.4 E5.8'],
      ['triangle', 0.6, 'A2.2 A3.2 A2.2 A3.2 A2.2 A3.2 A2.2 A3.2 E2.2 E3.2 E2.2 E3.2 E2.2 E3.2 E2.2 E3.2 F2.2 F3.2 F2.2 F3.2 D2.2 D3.2 D2.2 D3.2 E2.2 E3.2 E2.2 E3.2 A2.2 A3.2 A2.2 A3.2 ' +
        'C3.2 C4.2 C3.2 C4.2 A2.2 A3.2 A2.2 A3.2 D3.2 D4.2 D3.2 D4.2 E2.2 E3.2 E2.2 E3.2 A2.2 A3.2 A2.2 A3.2 F2.2 F3.2 D2.2 D3.2 E2.2 E3.2 E2.2 E3.2 E2.2 E3.2 G#2.2 G#3.2'],
    ] },
    trainer: { bpm: 164, loop: true, ch: [
      ['pulse', 0.42, 'D5.2 D5.2 F5.2 D5.2 A5.2 D5.2 G5.2 F5.2 E5.2 E5.2 G5.2 E5.2 A5.4 C#5.4 D5.2 F5.2 A5.2 D6.2 C6.2 A5.2 G5.2 F5.2 E5.2 F5.2 G5.2 E5.2 D5.8 ' +
        'A5.2 A5.2 C6.2 A5.2 D6.4 A5.4 A#5.2 A5.2 G5.2 F5.2 E5.4 A5.4 F5.2 F5.2 A5.2 F5.2 G5.2 F5.2 E5.2 D5.2 C#5.4 E5.4 A5.8'],
      ['triangle', 0.6, 'D3.2 D4.2 D3.2 D4.2 D3.2 D4.2 D3.2 D4.2 A2.2 A3.2 A2.2 A3.2 A2.2 A3.2 A2.2 A3.2 A#2.2 A#3.2 A#2.2 A#3.2 G2.2 G3.2 G2.2 G3.2 A2.2 A3.2 A2.2 A3.2 D3.2 D4.2 D3.2 D4.2 ' +
        'F3.2 F4.2 F3.2 F4.2 D3.2 D4.2 D3.2 D4.2 G3.2 G4.2 G3.2 G4.2 A2.2 A3.2 A2.2 A3.2 D3.2 D4.2 D3.2 D4.2 A#2.2 A#3.2 G2.2 G3.2 A2.2 A3.2 A2.2 A3.2 A2.2 A3.2 C#3.2 C#4.2'],
    ] },
    victory: { bpm: 140, loop: false, ch: [['pulse', 0.5, 'C5.2 E5.2 G5.2 C6.6 A5.2 B5.2 C6.8'], ['triangle', 0.6, 'C3.2 G3.2 E3.2 C3.6 F3.2 G3.2 C3.8']] },
    heal: { bpm: 130, loop: false, ch: [['pulse', 0.5, 'C5.2 E5.2 G5.2 E5.2 C6.4 G5.2 C6.6'], ['triangle', 0.5, 'C4.4 G3.4 C4.4 C3.6']] },
    item: { bpm: 150, loop: false, ch: [['pulse', 0.5, 'G5.2 G5.2 G5.2 C6.6 -.4'], ['triangle', 0.5, 'C4.2 C4.2 C4.2 E4.6']] },
    level: { bpm: 170, loop: false, ch: [['pulse', 0.5, 'C5.1 E5.1 G5.1 C6.5'], ['triangle', 0.5, 'C4.8']] },
  };
  function playSong(name, onEnd) {
    const c = ac(); stopSong(); if (!c) { if (onEnd) setTimeout(onEnd, 800); return; }
    const sg = SONGS[name], spb = 60 / sg.bpm / 4;
    const chans = sg.ch.map(([type, vol, s]) => ({ type, vol, notes: parse(s), i: 0, t: c.currentTime + 0.05 }));
    const st = { name, chans };
    AU.song = st;
    const pump = () => {
      if (AU.song !== st) return;
      let alive = false;
      for (const ch of chans) {
        while (ch.t < c.currentTime + 0.25) {
          if (ch.i >= ch.notes.length) { if (sg.loop) ch.i = 0; else break; }
          const n = ch.notes[ch.i++]; tone(n.f, ch.t, n.d * spb * 0.92, ch.type, ch.vol); ch.t += n.d * spb;
        }
        if (sg.loop || ch.i < ch.notes.length) alive = true;
      }
      if (!alive) {
        const end = Math.max(...chans.map((ch) => ch.t));
        clearInterval(AU.timer); AU.timer = null; AU.song = null;
        if (onEnd) setTimeout(onEnd, Math.max(0, (end - c.currentTime) * 1000));
      }
    };
    AU.timer = setInterval(pump, 60); pump();
  }
  function stopSong() { if (AU.timer) clearInterval(AU.timer); AU.timer = null; AU.song = null; }
  function music(name) { ST.music = name; if (!AU.song || AU.song.name !== name) playSong(name); }
  let FAST = false;
  function jingle(name) { if (FAST) return Promise.resolve(); const back = ST.music; return new Promise((res) => playSong(name, () => { res(); if (back && overlayOpen()) playSong(back); })); }
  function sfx(k) {
    const c = ac(); if (!c) return; const t = c.currentTime;
    if (k === 'blip') tone(1320, t, 0.035, 'square', 0.3);
    else if (k === 'bump') tone(110, t, 0.09, 'square', 0.35, 80);
    else if (k === 'door') { noise(t, 0.12, 0.35); tone(300, t, 0.1, 'square', 0.2, 150); }
    else if (k === 'hit') { noise(t, 0.2, 0.7); tone(160, t, 0.12, 'square', 0.35, 60); }
    else if (k === 'ball') tone(400, t, 0.25, 'square', 0.3, 1400);
    else if (k === 'pop') { tone(900, t, 0.06, 'square', 0.3, 300); noise(t, 0.08, 0.3); }
    else if (k === 'shake') tone(250, t, 0.06, 'square', 0.35, 200);
    else if (k === 'cry') { tone(700, t, 0.12, 'pulse', 0.4, 1100); tone(1000, t + 0.12, 0.22, 'pulse', 0.4, 500); tone(360, t + 0.05, 0.25, 'square', 0.15, 250); }
    else if (k === 'faint') tone(800, t, 0.6, 'pulse', 0.35, 90);
    else if (k === 'alert') { tone(1600, t, 0.07, 'square', 0.3); tone(1600, t + 0.1, 0.07, 'square', 0.3); }
    else if (k === 'zap') tone(1200, t, 0.18, 'square', 0.18, 300);
    else if (k === 'gasp') { for (let i = 0; i < 5; i++) tone(520 + i * 70, t + i * 0.03, 0.35, 'triangle', 0.25, 260 + i * 40); noise(t, 0.4, 0.15); }
    else if (k === 'cock') { noise(t, 0.04, 0.6); tone(2200, t, 0.03, 'square', 0.2); noise(t + 0.12, 0.05, 0.7); tone(1600, t + 0.12, 0.04, 'square', 0.25); }
    else if (k === 'slurp') { for (let i = 0; i < 3; i++) tone(180 + i * 30, t + i * 0.16, 0.14, 'triangle', 0.4, 420 + i * 40); }
    else if (k === 'phone') { for (let i = 0; i < 6; i++) tone(i % 2 ? 1300 : 1600, t + i * 0.06, 0.05, 'square', 0.22); }
    else if (k === 'exhib') { [392, 330, 262, 196].forEach((f, i) => tone(f, t + i * 0.22, 0.2, 'square', 0.3)); tone(150, t + 0.9, 0.5, 'pulse', 0.35, 70); }
    else if (k === 'stat') { for (let i = 0; i < 4; i++) tone(900 - i * 120, t + i * 0.05, 0.05, 'square', 0.25); }
  }

  /* =====================================================================
     DONNÉES DU JEU
     ===================================================================== */
  /* ---------- types (provisoires pour les clefs dont le type est « ??? ») ---------- */
  const TYPEC = {
    NORMAL: ['#a8a878', '#6d6d4e', '#e8e8d0'], FEU: ['#f08030', '#a04818', '#ffc090'], PLANTE: ['#78c850', '#3e7a28', '#c8f0a8'], EAU: ['#6890f0', '#2c56b0', '#c0d4ff'],
    COOM: ['#c8c0b0', '#7a7262', '#f4f0e8'], PREDATEUR: ['#b03848', '#6c1c28', '#f4b0b8'], BIFFLE: ['#d070a8', '#863a68', '#f8c8e4'], DDB: ['#5060b8', '#283878', '#c0caf2'],
    CHIASSE: ['#8a5a2a', '#523214', '#e0c4a0'], PISSE: ['#d8c030', '#7c6c10', '#fff2a8'], FEETS: ['#e0a080', '#9a5a3a', '#ffdcc8'],
  };
  const TYPEN = { NORMAL: 'SANS TYPE', FEU: 'FEU', PLANTE: 'PLANTE', EAU: 'EAU', COOM: 'COOM', PREDATEUR: 'PRÉDATEUR', BIFFLE: 'BIFFLE', DDB: 'DDB', CHIASSE: 'CHIASSE', PISSE: 'PISSE', FEETS: 'FEETS' };
  const STATN = { atk: "L'Attaque", spa: "L'Attaque Spé.", def: 'La Défense', spf: 'La Défense Spé.', spe: 'La Vitesse' };
  const STSHORT = { hp: 'PV', atk: 'ATQ', spa: 'ATQ SPÉ', def: 'DÉF', spf: 'DÉF SPÉ', spe: 'VIT' };
  // Formule : stat = référence(niveau) × coefficient, coefficient = stat N.5 du clef ÷ référence N.5
  const REF5 = { hp: 20, atk: 10, spa: 10, def: 10, spf: 10, spe: 10 };
  const refAt = (k, lv) => (k === 'hp' ? 10 + 2 * lv : 5 + lv);

  /* ---------- capacités ----------
     cat : P = physique, S = spécial, X = statut. foe/self : variations en % des stats.
     Les capacités « Viol », « Agression sexuelle » et « DDB pédopornographie » du document ont été remplacées
     par « Assaut Prédateur », « Prédation » et « Signalement Modo » (même puissance, mêmes effets). */
  const mv = (n, t, cat, p, x = {}) => Object.assign({ n, t, cat, p, acc: 100, pp: cat === 'X' ? 20 : p >= 90 ? 10 : p >= 60 ? 15 : p >= 40 ? 25 : 30 }, x);
  const MOVES = {
    // Dextro
    biffle: mv('Biffle', 'BIFFLE', 'P', 40),
    horny: mv('Horny', 'PREDATEUR', 'X', 0, { self: { atk: 0.6 } }),
    coom: mv('Coom', 'COOM', 'S', 40),
    enculage: mv('Enculage à sec', 'PREDATEUR', 'P', 50, { self: { atk: 0.1 } }),
    lickage: mv('Lickage de feets', 'FEETS', 'X', 0, { foe: { atk: -0.4, spa: -0.4 } }),
    cochon: mv('Reste là mon cochon', 'PREDATEUR', 'X', 0, { trap: true }),
    croquage: mv('Croquage de bite', 'PREDATEUR', 'P', 60, { foe: { def: -0.1 } }),
    chibrax: mv('Chibrax colossale', 'PREDATEUR', 'P', 100, { self: { atk: -0.4 } }),
    dhiarree: mv('Dhiarrée explosive', 'CHIASSE', 'S', 70),
    // Ent_La_Paz
    shneck: mv('Bouffage de Shneck', 'NORMAL', 'X', 0, { foe: { atk: -0.2, spa: -0.2 } }),
    chibre: mv('Chibre maléfique', 'BIFFLE', 'P', 40, { foe: { def: -0.1 } }),
    aspire: mv('Aspire queu', 'PREDATEUR', 'P', 35, { drain: 0.5 }),
    foutre: mv('Foutre obscur', 'COOM', 'S', 50),
    avale: mv('Avale couilles', 'PREDATEUR', 'P', 70, { vsMale: true }),
    assaut: mv('Assaut Prédateur', 'PREDATEUR', 'P', 90),
    inversion: mv('Inversion', 'NORMAL', 'X', 0, { swap: true }),
    biffleult: mv('Biffle Ultimate', 'BIFFLE', 'P', 110, { once: 'battle' }),
    // Isssoufle
    coomgluant: mv('Coom gluant', 'COOM', 'S', 30, { foe: { spe: -0.1 } }),
    ddb: mv('DDB', 'DDB', 'S', 40),
    pissetiede: mv('Pisse tiède', 'PISSE', 'S', 50),
    agrippe: mv('Agrippe couilles', 'PREDATEUR', 'P', 70),
    mp6: mv('MP de 6/10', 'NORMAL', 'X', 0, { healAlly: 7 }),
    signal: mv('Signal Gouv', 'DDB', 'S', 90, { once: 'foe' }),
    mp8: mv('MP de 8/10', 'NORMAL', 'X', 0, { healAlly: 14 }),
    zizi: mv('Zizi festif', 'PREDATEUR', 'P', 60, { self: { atk: 0.1 } }),
    // Nisara
    branlette: mv('Branlette', 'NORMAL', 'X', 0, { self: { atk: 0.1, spa: 0.1 }, heal: 0.1 }),
    coomsucre: mv('Coom sucré', 'COOM', 'S', 40),
    relax: mv('Relax', 'NORMAL', 'X', 0, { cure: true }),
    branleforce: mv('Branlette forcée', 'PREDATEUR', 'P', 40, { foe: { atk: -0.1, spa: -0.1 } }),
    ghosting: mv('Ghosting', 'NORMAL', 'X', 0, { ghost: 3 }),
    pissebrul: mv('Pisse brûlante', 'PISSE', 'S', 80, { burn: true }),
    devorage: mv('Dévorage de couilles', 'PREDATEUR', 'P', 110, { once: 'battle' }),
    // Moderna
    fart: mv('Saiyajin fart', 'CHIASSE', 'X', 0, { dot: 3 }),
    pisseglacee: mv('Pisse glacée', 'PISSE', 'S', 50),
    reniflage: mv('Reniflage de feets', 'FEETS', 'X', 0, { heal: 0.1 }),
    kikohas: mv('Kikohas de pisse', 'PISSE', 'S', 20, { hits: 3 }),
    sechia: mv('Sechia Sword', 'CHIASSE', 'P', 70, { lowHp: 20 }),
    escort: mv('Go Escort', 'NORMAL', 'X', 0, { self: { atk: 0.1, spa: 0.1, def: 0.1, spf: 0.1, spe: 0.1 }, heal: 0.1 }),
    slayer: mv('Porno Slayer', 'NORMAL', 'P', 100, { recoil: 12 }),
    // Rigodrolax
    lancemerde: mv('Lance merde', 'CHIASSE', 'S', 35),
    chiottard: mv('Chiottard', 'CHIASSE', 'X', 0, { nextBoost: 2.3 }),
    virus: mv('Virus informatique', 'NORMAL', 'X', 0, { virus: true }),
    bifflemerde: mv('Biffle de merde', 'BIFFLE', 'P', 60, { t2: 'CHIASSE' }),
    predation: mv('Prédation', 'PREDATEUR', 'P', 65),
    multiclonage: mv('Multiclonage de chiasse', 'CHIASSE', 'S', 25, { hits: 3 }),
    signalement: mv('Signalement Modo', 'DDB', 'S', 110, { onlyType: 'PREDATEUR' }),
    goldenrain: mv('Golden Rain', 'PISSE', 'S', 0, { teamFixed: 15, pp: 10 }),
    chiasseall: mv('Chiasse for all', 'CHIASSE', 'S', 130, { once: 'battle', recoil: 40 }),
    // Balade
    abstinence: mv('Abstinence', 'COOM', 'X', 0, { abst: 3 }),
    fellation: mv('Fellation', 'PREDATEUR', 'P', 20, { foe: { atk: -0.1 } }),
    vocaroo: mv('Vocaroo', 'NORMAL', 'X', 0, { teamBuff: 0.1 }),
    doublebiffle: mv('Double Biffle', 'BIFFLE', 'P', 100, { duoOnly: true }),
    deferlante: mv('Déferlante de sperme', 'COOM', 'S', 60, { splash: 0.15 }),
    raffale: mv('Raffale coom', 'COOM', 'S', 20, { hits: 4 }),
    showcase: mv('Showcase', 'NORMAL', 'X', 0, { self: { atk: 0.8, spa: 0.8 } }),
    paves: mv('Pavés déviants', 'NORMAL', 'P', 60, { grow: 10, powMalus: 10 }),
    spray: mv('Chie en spray', 'CHIASSE', 'S', 20, { teamHit: true }),
    // Au DD
    pression: mv('Coup de pression', 'NORMAL', 'S', 10, { foe: { spa: -0.4 } }),
    bifflemus: mv('Biffle musicale', 'BIFFLE', 'P', 40),
    lancebite: mv('Lance bite', 'BIFFLE', 'P', 60),
    apologie: mv('DDB Apologie du terrorisme', 'DDB', 'S', 90),
    multicoomer: mv('Multicoomer', 'COOM', 'X', 0, { coomBonus: 10 }),
  };
  const TALENTS = {
    fiorino: ['Fiorino', "Si Moderna est dans l'équipe, l'Attaque de Dextro augmente de 25 %."],
    menace: ['Menace Silencieuse', 'Ne peut pas subir de baisse de stats ni de problème de statut.'],
    leader: ['Leader', "Toute l'équipe gagne 20 % d'EXP en plus à chaque combat."],
    ghostfag: ['Ghostfag', 'Attaque toujours en premier.'],
    zenkai: ['Zenkaï', "Gagne 5 % d'Attaque à chaque fois qu'il subit des dégâts."],
    chieur: ['Chieur fou', "Les attaques Chiasse de l'équipe rendent 10 % des PV max au lanceur."],
    qlf: ['QLF', "Immunisé aux dégâts le tour où il est envoyé, et +10 % d'Attaque."],
    cuisto: ['Chef Cuisto', 'Les paniers de fruits soignent 40 PV de plus.'],
  };
  const sp_ = (no, n, type, talent, base, learn, dex, extra = {}) => Object.assign({ no, n, type, talent, base, learn, dex, cat: 'Pokheymon', taille: '?', poids: '?', xp: 62, rate: 1 }, extra);
  const SPECIES = {
    dextro: sp_(1, 'DEXTRO', 'PREDATEUR', 'fiorino', { hp: 22, atk: 12, spa: 6, def: 13, spf: 11, spe: 8 },
      [[1, 'biffle'], [1, 'horny'], [4, 'coom'], [8, 'enculage'], [13, 'lickage'], [17, 'cochon'], [21, 'croquage'], [26, 'chibrax'], [30, 'dhiarree']],
      "Un vieux khey à lunettes à l'air inoffensif. Ne vous y fiez pas : quand il devient Horny, plus rien ne l'arrête.", { cat: 'Pokheymon Papy', taille: '1,68 m', poids: '82 kg' }),
    balade: sp_(2, 'BALADE', 'COOM', 'qlf', { hp: 16, atk: 9, spa: 14, def: 7, spf: 9, spe: 15 },
      [[1, 'abstinence'], [1, 'fellation'], [5, 'biffle'], [10, 'vocaroo'], [13, 'doublebiffle'], [16, 'deferlante'], [18, 'raffale'], [19, 'showcase'], [23, 'paves'], [29, 'spray']],
      "Il arpente les rues la nuit, lunettes néon sur le nez. Rien ne le perturbe : quoi qu'il arrive, il continue sa balade.", { cat: 'Pokheymon Néon', taille: '1,78 m', poids: '74 kg', xp: 70 }),
    entlapaz: sp_(3, 'ENT_LA_PAZ', 'BIFFLE', 'menace', { hp: 21, atk: 11, spa: 6, def: 13, spf: 12, spe: 7 },
      [[1, 'shneck'], [1, 'chibre'], [5, 'aspire'], [9, 'foutre'], [14, 'avale'], [19, 'assaut'], [23, 'inversion'], [28, 'biffleult']],
      "Silencieux et imperturbable. Ni les insultes ni les baisses de stats ne semblent pouvoir l'atteindre."),
    isssoufle: sp_(4, 'ISSSOUFLE', 'DDB', 'leader', { hp: 18, atk: 10, spa: 13, def: 8, spf: 11, spe: 12 },
      [[1, 'coomgluant'], [2, 'ddb'], [5, 'pissetiede'], [9, 'agrippe'], [13, 'mp6'], [17, 'signal'], [22, 'croquage'], [24, 'mp8'], [30, 'zizi']],
      "Un meneur né. Toute l'équipe progresse plus vite à ses côtés."),
    nisara: sp_(5, 'NISARA', 'COOM', 'ghostfag', { hp: 16, atk: 11, spa: 14, def: 8, spf: 10, spe: 10 },
      [[1, 'branlette'], [1, 'coomsucre'], [3, 'pissetiede'], [6, 'relax'], [10, 'branleforce'], [16, 'ghosting'], [23, 'pissebrul'], [29, 'devorage']],
      "Il apparaît puis disparaît sans prévenir. Toujours le premier à agir, toujours le premier à ghoster."),
    moderna: sp_(6, 'MODERNA', 'PISSE', 'zenkai', { hp: 21, atk: 12, spa: 10, def: 10, spf: 10, spe: 6 },
      [[1, 'fart'], [2, 'pisseglacee'], [6, 'reniflage'], [10, 'kikohas'], [15, 'sechia'], [21, 'escort'], [28, 'slayer']],
      "Plus on le frappe, plus il devient fort. Un vrai Saiyajin du topic."),
    rigodrolax: sp_(7, 'RIGODROLAX', 'CHIASSE', 'chieur', { hp: 18, atk: 7, spa: 16, def: 9, spf: 9, spe: 9 },
      [[1, 'branlette'], [1, 'lancemerde'], [4, 'chiottard'], [9, 'virus'], [11, 'bifflemerde'], [13, 'predation'], [16, 'multiclonage'], [19, 'dhiarree'], [23, 'signalement'], [27, 'goldenrain'], [29, 'chiasseall']],
      "Il maîtrise la chiasse comme personne. Ses attaques les plus sales semblent même le requinquer."),
    audd: sp_(8, 'AU_DD', 'DDB', 'cuisto', { hp: 19, atk: 10, spa: 12, def: 10, spf: 10, spe: 9 },
      [[1, 'ddb'], [2, 'pression'], [3, 'bifflemus'], [7, 'lancebite'], [11, 'vocaroo'], [17, 'signal'], [22, 'apologie'], [26, 'multicoomer']],
      "Chef cuisinier à ses heures, il sublime les paniers de fruits. Ses signalements font trembler les modos."),
  };
  const DEX_ORDER = Object.keys(SPECIES).sort((a, b) => SPECIES[a].no - SPECIES[b].no);
  const ITEMS = {
    ball: { n: 'Pokheyball', price: 5, ball: true, d: '99 % de chances sur un clef N.1 à 1 PV. -1 % par PV restant, -3 % par niveau au-dessus de 1.' },
    rsa: { n: 'RSAball', price: 0, ball: true, d: 'Offerte pour 10 Pokheyballs achetées. Mêmes effets qu\'une Pokheyball.' },
    potion: { n: 'Potion', price: 4, heal: 20, d: 'Soigne 20 PV à un clef.' },
    panier: { n: 'Panier de fruits', price: 0, heal: 40, d: 'Soigne 40 PV perdus à un clef.' },
    glace: { n: 'Glace', price: 2, once: true, d: 'Une bonne glace. Elle fera peut-être plaisir à quelqu\'un...' },
  };
  /* ---------- extension du document n°2 ---------- */
  TYPEC.SECHIA = ['#a07850', '#5a4028', '#e8d4b8']; TYPEN.SECHIA = 'SECHIA';
  Object.assign(MOVES, {
    // Risipknot
    expat: mv('Expat', 'NORMAL', 'P', 30, { switchOut: true }),
    marmotte: mv('Marmotte Gang', 'NORMAL', 'X', 0, { self: { spe: 0.15, spa: 0.15 } }),
    bouffecaca: mv('Bouffe caca', 'CHIASSE', 'X', 0, { self: { atk: 0.8, spa: 0.8 }, selfCost: 0.2 }),
    pisseacide: mv('Pisse acide', 'PISSE', 'S', 50, { grow: 10 }),
    glados: mv('Glados', 'NORMAL', 'X', 0, { glados: 2, once: 'battle' }),
    empire: mv('Comprendre l\'Empire', 'NORMAL', 'X', 0, { teamBuff: 0.15 }),
    multiddb: mv('Multiclonage de DDB', 'DDB', 'S', 80),
    // Korochiku
    fartagain: mv('Fart Again', 'CHIASSE', 'X', 0, { dot: 3 }),
    slashcoom: mv('Slash coom', 'COOM', 'P', 30, { prio: 1 }),
    chibraxgun: mv('Chibrax Gun', 'COOM', 'S', 70, { grow: -10 }),
    lamebite: mv('Lame Bite du Samouraï', 'BIFFLE', 'P', 60, { grow: 10 }),
    flaque: mv('Flaque de pisse', 'PISSE', 'S', 0, { permDot: 10 }),
    etranglement: mv('Étranglement Génital', 'BIFFLE', 'S', 20, { permDot: 10 }),
    sangfroid: mv('Sang froid du Samouraï', 'NORMAL', 'X', 0, { lockStats: true, self: { def: 0.1, spf: 0.1 } }),
    envol: mv('Envol du dragon chibrax', 'BIFFLE', 'P', 120, { once: 'battle', othersFixed: 20, selfCost: 0.6 }),
    // ChatteMoustache
    griffe: mv('Griffe couilles', 'NORMAL', 'P', 50, { vsMale: true }),
    tousunis: mv('Tous unis', 'NORMAL', 'X', 0, { teamMaxHp: 0.15, once: 'battle' }),
    cyprine: mv('Cyprine Glaciale', 'EAU', 'S', 60, { mixed: true }),
    shnecksacree: mv('Shneck sacrée', 'NORMAL', 'P', 100, { minTurn: 3 }),
    coomerslayeuse: mv('Coomer Slayeuse', 'NORMAL', 'P', 95, { onlyType: 'COOM' }),
    // Cheuns
    avalechibrax: mv('Avale Chibrax', 'PREDATEUR', 'P', 40, { drain: 0.6 }),
    rasencoom: mv('Rasencoom', 'COOM', 'S', 60, { grow: 10 }),
    uzuhiko: mv('Rasencoom Uzuhiko', 'COOM', 'S', 70, { once: 'battle', curse: 20 }),
    // RouteANuage
    islam: mv('Islam', 'NORMAL', 'X', 0, { self: { spa: 0.2 } }),
    pissefroide: mv('Pisse froide', 'PISSE', 'S', 30),
    flood: mv('Flood', 'NORMAL', 'S', 30, { allyBonus: ['nisara', 20] }),
    pastouche: mv('Pas touche', 'NORMAL', 'X', 0, { noItems: true }),
    releve: mv('Relève', 'NORMAL', 'X', 0, { relay: true }),
    pisseceleste: mv('Pisse céleste', 'PISSE', 'S', 80, { othersFixed: 10 }),
    // Fry AuraFarmer
    makanko: mv('Makankosacoom', 'COOM', 'S', 90, { charge: true }),
    abstmax: mv('Abstinence Max', 'COOM', 'X', 0, { abst: 5, abstMul: 2.75 }),
    mansencoom: mv('Mansencoom', 'COOM', 'S', 60, { allyBonus: ['cheuns', 10] }),
    // CacaDeTeen
    scatoaura: mv('Scato aura', 'CHIASSE', 'X', 0, { scatoAura: true }),
    vomi: mv('Vomi', 'NORMAL', 'S', 25),
    sechiasnipe: mv('Sechia Snipe', 'SECHIA', 'S', 70, { minTurn: 3 }),
    coomsword: mv('Coom Sword', 'COOM', 'P', 65),
    lanceetronc: mv('Lance étronc', 'CHIASSE', 'S', 50),
    souratgun: mv('Sourate Gun', 'NORMAL', 'S', 40, { growIf: ['balade', 20], marked: true }),
    meteores: mv('DDB météores', 'DDB', 'S', 60, { grow: -20, othersFixed: 10 }),
    scatoexplo: mv('Scato Explosion', 'SECHIA', 'S', 120, { selfKO: true }),
    // Lemmancheur
    justice: mv('Justice', 'DDB', 'S', 50, { vsTypeMod: ['PREDATEUR', { spf: -0.1 }] }),
    galaxie: mv('Galaxie Impact', 'NORMAL', 'P', 110, { once: 'battle', othersFixed: 10 }),
    // Advent-Force
    determination: mv('Détermination', 'NORMAL', 'X', 0, { determination: true }),
    slibard: mv('Slibard sec', 'NORMAL', 'X', 0, { immuneCoom: 3, once: 'battle' }),
    gigavomi: mv('Giga-Vomi', 'NORMAL', 'S', 60),
    bazoocoom: mv('Bazoocoom', 'COOM', 'S', 90, { recoil: 15, once: 'battle' }),
    chiasserocket: mv('Chiasse rockette', 'CHIASSE', 'S', 100, { othersFixed: 15, once: 'battle' }),
    effort: mv('Effort collectif', 'NORMAL', 'P', 130, { grow: 10, teamCost: 50 }),
    // Cinossonic
    cumtribute: mv('Cum Tribute', 'COOM', 'S', 0, { teamFixed: 10 }),
    mitrapisse: mv('Mitra-pisse', 'PISSE', 'S', 20, { hits: 3 }),
    ejaculat: mv('Éjaculat Spatiale', 'COOM', 'S', 55, { mixed: true }),
    spermoblaste: mv('Spermoblaste', 'COOM', 'S', 100, { mixed: true, minTurn: 3 }),
    extension: mv('Grande Extension', 'NORMAL', 'X', 0, { mark: true }),
    cashputain: mv('Cash putain', 'COOM', 'S', 20, { grow: 40, minTurn: 5 }),
    // Broxo
    videcouilles: mv('Vide couilles', 'NORMAL', 'X', 0, { buffAlly: ['dextro', { atk: 0.2, spa: 0.2 }] }),
    victime: mv('Victime', 'DDB', 'X', 0, { ddbBonus: 20 }),
    triocoomant: mv('Trio Coomant', 'COOM', 'S', 75, { needs: ['broxo', 'dextro', 'moderna'] }),
    wepm: mv('WEPM piégé', 'NORMAL', 'S', 80, { grow: -10 }),
    flambeau: mv('Flambeau', 'NORMAL', 'X', 0, { flambeau: true, once: 'battle' }),
    monsterpoint: mv('Monster Point', 'NORMAL', 'X', 0, { monster: 3 }),
    // Haut de Forme
    harem: mv('Harem', 'NORMAL', 'X', 0, { regen: 10 }),
    pisseenigme: mv('Pisse énigmatique', 'PISSE', 'S', 50),
    biscotte: mv('Jeu de la biscotte', 'NORMAL', 'X', 0, { self: { spa: 0.15 }, maxHpUp: 0.2 }),
    jvarchive: mv('JVarchive', 'NORMAL', 'S', 30, { foe: { atk: -0.2, spa: -0.2 } }),
    imam: mv('Imam Summon', 'NORMAL', 'X', 0, { summon: true, once: 'battle' }),
    bangceleste: mv('Bang Céleste', 'NORMAL', 'S', 75, { allyBonus: ['balade', 20], marked: true }),
    // Kenshiroow, CadavreRoti (provisoires)
    hokuto: mv('Poing du Nord', 'BIFFLE', 'P', 55),
    chaleur: mv('Chaleur suprême', 'FEU', 'S', 60),
    chiassebrul: mv('Chiasse brûlante', 'CHIASSE', 'S', 60, { burnChance: 30 }),
    biffleroyale: mv('Biffle royale', 'BIFFLE', 'P', 60),
    // CT
    anusmaxxing: mv('Anus Maxxing', 'NORMAL', 'X', 0, { self: { atk: 0.2, def: 0.2 } }),
    pucellerie: mv('Pucellerie', 'NORMAL', 'X', 0, { immunePred: true }),
    rageux: mv('Rageux', 'DDB', 'X', 0, { ddbTeam: 0.1 }),
    seductrice: mv('Séductrice', 'NORMAL', 'X', 0, { foe: { atk: -0.25, spa: -0.25 }, vsMale: true }),
    tempete: mv('Tempête de sperme', 'COOM', 'S', 70, { othersFixed: 10 }),
  });
  Object.assign(TALENTS, {
    thailande: ['Thaïlande dream', 'Regagne 10 % de ses PV perdus au début de chaque tour.'],
    biffledraco: ['Biffle Draconique', 'Chaque attaque Biffle augmente de 10 la puissance de ses attaques Biffle.'],
    secondechance: ['Seconde chance', 'Le premier objet utilisé n\'est pas consommé (une fois par partie).'],
    ascension: ['Ascension', 'Attaque et Attaque Spé. +10 % à chaque tour.'],
    nonutfamily: ['No Nut Family', 'Aucune attaque ennemie ne peut retirer plus de 100 PV d\'un coup à l\'équipe.'],
    elite: ['L\'élite', 'Les dégâts ennemis sont réduits de 7 PV pour toute l\'équipe.'],
    scatopower: ['Scatopower', '+10 % d\'Attaque Spé. par autre clef Chiasse ou Sechia de l\'équipe (max 50 %).'],
    deuxsucres: ['2 sucres', 'Les attaques DDB de l\'équipe infligent 25 % de dégâts en plus.'],
    bravoure: ['Bravoure', 'Dernier clef en vie : toutes ses stats +15 %.'],
    precoce: ['Éjaculateur Précoce', 'Ses attaques Coom à charger ou à attendre sont utilisables tout de suite.'],
    jete: ['Je te :)', 'S\'il perd 40 % de ses PV en une attaque, son Attaque double (une fois).'],
    aucun: ['Talent inconnu', 'Son talent sera révélé dans une prochaine version.'],
    sangfroidhdf: ['Sang-froid', 'Ne peut jamais perdre plus de 50 % de ses PV max d\'un coup.'],
  });
  Object.assign(SPECIES, {
    risipknot: sp_(9, 'RISIPKNOT', 'PISSE', 'thailande', { hp: 21, atk: 9, spa: 9, def: 10, spf: 10, spe: 11 },
      [[1, 'expat'], [2, 'pissetiede'], [4, 'marmotte'], [8, 'bouffecaca'], [12, 'pisseacide'], [19, 'glados'], [24, 'empire'], [27, 'multiddb']],
      'Expatrié de longue date, il revient toujours plus en forme d\'un séjour au soleil.'),
    korochiku: sp_(10, 'KOROCHIKU', 'BIFFLE', 'biffledraco', { hp: 18, atk: 14, spa: 9, def: 8, spf: 8, spe: 13 },
      [[1, 'fartagain'], [1, 'biffle'], [4, 'slashcoom'], [7, 'chibraxgun'], [11, 'lamebite'], [12, 'flaque'], [14, 'mp6'], [17, 'etranglement'], [20, 'sangfroid'], [24, 'envol']],
      'Un samouraï du stream. Chaque coup de biffle aiguise un peu plus sa lame.'),
    chattemoustache: sp_(11, 'CHATTEMOUSTACHE', 'EAU', 'secondechance', { hp: 21, atk: 11, spa: 4, def: 11, spf: 11, spe: 12 },
      [[1, 'griffe'], [2, 'ddb'], [5, 'tousunis'], [6, 'cyprine'], [9, 'flaque'], [12, 'mp6'], [14, 'shnecksacree'], [18, 'croquage'], [23, 'coomerslayeuse'], [30, 'spray']],
      'Un petit chat tout noir aux yeux verts. Mignon, mais redoutable.', { g: 'f' }),
    cheuns: sp_(12, 'CHEUNS', 'COOM', 'ascension', { hp: 21, atk: 11, spa: 11, def: 10, spf: 10, spe: 11 },
      [[1, 'slashcoom'], [2, 'biffle'], [6, 'abstinence'], [11, 'avalechibrax'], [13, 'pisseacide'], [17, 'rasencoom'], [24, 'multiddb'], [29, 'uzuhiko']],
      'Très rare. Plus le combat dure, plus il devient puissant.'),
    routeanuage: sp_(13, 'ROUTEANUAGE', 'PISSE', 'nonutfamily', { hp: 19, atk: 9, spa: 12, def: 9, spf: 9, spe: 9 },
      [[1, 'islam'], [1, 'pissefroide'], [3, 'ddb'], [5, 'flood'], [8, 'pastouche'], [11, 'releve'], [15, 'flaque'], [22, 'pissebrul'], [26, 'pisseceleste']],
      'Le pilier de la No Nut Family. Elle protège toute l\'équipe des coups les plus violents.', { g: 'f' }),
    fry: sp_(14, 'FRY', 'COOM', 'elite', { hp: 19, atk: 8, spa: 13, def: 10, spf: 11, spe: 9 },
      [[1, 'makanko'], [3, 'abstinence'], [4, 'biffle'], [8, 'releve'], [10, 'avalechibrax'], [12, 'pisseacide'], [13, 'flaque'], [17, 'cochon'], [21, 'abstmax'], [26, 'mansencoom']],
      'Fry AuraFarmer. Il farme son aura en silence avant de tout lâcher d\'un coup.'),
    cacadeteen: sp_(15, 'CACADETEEN', 'CHIASSE', 'scatopower', { hp: 17, atk: 4, spa: 15, def: 10, spf: 11, spe: 12 },
      [[1, 'scatoaura'], [1, 'vomi'], [3, 'sechiasnipe'], [5, 'coomsword'], [7, 'lanceetronc'], [11, 'lickage'], [14, 'mp6'], [18, 'souratgun'], [23, 'meteores'], [27, 'scatoexplo']],
      'Uniquement affrontable en duel. Il porte la scato à un niveau artistique.'),
    lemmancheur: sp_(16, 'LEMMANCHEUR', 'DDB', 'deuxsucres', { hp: 21, atk: 2, spa: 12, def: 11, spf: 11, spe: 7 },
      [[1, 'ddb'], [4, 'justice'], [13, 'multiddb'], [17, 'glados'], [17, 'signal'], [21, 'meteores'], [24, 'galaxie']],
      'Une grosse tête, deux pieds, deux mains. Et deux sucres dans son café.'),
    adventforce: sp_(17, 'ADVENT-FORCE', 'NORMAL', 'bravoure', { hp: 24, atk: 9, spa: 9, def: 13, spf: 10, spe: 5 },
      [[1, 'determination'], [1, 'biffle'], [3, 'slibard'], [6, 'gigavomi'], [10, 'bazoocoom'], [14, 'tousunis'], [17, 'croquage'], [22, 'chiasserocket'], [27, 'effort']],
      'Plus il est seul, plus il est dangereux.'),
    cinossonic: sp_(18, 'CINOSSONIC', 'COOM', 'precoce', { hp: 18, atk: 12, spa: 8, def: 9, spf: 8, spe: 16 },
      [[1, 'biffle'], [3, 'cumtribute'], [6, 'coomsword'], [9, 'mitrapisse'], [13, 'ejaculat'], [16, 'souratgun'], [19, 'spermoblaste'], [22, 'meteores'], [27, 'extension'], [30, 'cashputain']],
      'Le plus rapide du topic. Il n\'a jamais eu besoin d\'attendre.'),
    broxo: sp_(19, 'BROXO', 'DDB', 'jete', { hp: 21, atk: 8, spa: 8, def: 13, spf: 11, spe: 8 },
      [[1, 'videcouilles'], [1, 'ddb'], [3, 'victime'], [6, 'pissetiede'], [9, 'triocoomant'], [13, 'wepm'], [17, 'flambeau'], [22, 'monsterpoint'], [27, 'scatoexplo']],
      'Le fidèle compagnon de Dextro. Sourire en coin, il encaisse... jusqu\'à ce qu\'il ne sourie plus.'),
    hautdeforme: sp_(20, 'HAUT_DE_FORME', 'DDB', 'sangfroidhdf', { hp: 8, atk: 10, spa: 16, def: 1, spf: 1, spe: 16 },
      [[1, 'ddb'], [3, 'harem'], [5, 'pisseenigme'], [8, 'biscotte'], [11, 'jvarchive'], [14, 'imam'], [18, 'assaut'], [23, 'inversion'], [28, 'bangceleste']],
      'Chapeau haut de forme brun, mocassins verts. Fragile, mais impossible à abattre d\'un seul coup.'),
    kenshiroow: sp_(21, 'KENSHIROOW', 'BIFFLE', 'aucun', { hp: 20, atk: 12, spa: 8, def: 10, spf: 10, spe: 10 },
      [[1, 'biffle'], [2, 'ddb'], [5, 'hokuto'], [9, 'croquage']],
      'Stats provisoires en attendant sa fiche. Il frappe d\'abord et pose les questions ensuite.'),
    cadavreroti: sp_(22, 'CADAVREROTI', 'FEU', 'aucun', { hp: 20, atk: 10, spa: 12, def: 11, spf: 10, spe: 8 },
      [[1, 'ddb'], [3, 'chaleur'], [6, 'chiassebrul'], [9, 'biffleroyale']],
      'Une boule couronnée aux couleurs de Byzance. Stats provisoires en attendant sa fiche.'),
  });
  DEX_ORDER.length = 0; Object.keys(SPECIES).sort((a, b) => SPECIES[a].no - SPECIES[b].no).forEach((k) => DEX_ORDER.push(k));
  Object.assign(ITEMS, {
    capote: { n: 'Capote', price: 0, held: true, d: 'Empêche le porteur de choper une MST.' },
    collector: { n: 'Compte Collector', price: 0, held: true, d: 'Ce précieux compte de 2002 impressionne l\'adversaire : +30 % d\'argent après un combat gagné (porteur dans l\'équipe).' },
    mariokart: { n: 'Mario Kart DS', price: 40, once: true, d: 'Une cartouche de Mario Kart DS en parfait état. Quelqu\'un serait sûrement content de l\'avoir.' },
    ct_anus: { n: 'CT Anus Maxxing', price: 0, ct: 'anusmaxxing', d: 'Apprend Anus Maxxing : Attaque et Défense +20 %.' },
    ct_pucellerie: { n: 'CT Pucellerie', price: 0, ct: 'pucellerie', d: 'Apprend Pucellerie : immunisé aux attaques Prédateur.' },
    ct_rageux: { n: 'CT Rageux', price: 0, ct: 'rageux', d: 'Apprend Rageux : attaques DDB de l\'équipe +10 %.' },
    ct_seductrice: { n: 'CT Séductrice', price: 0, ct: 'seductrice', onlyF: true, d: 'Apprend Séductrice (femmes uniquement).' },
    ct_tempete: { n: 'CT Tempête de sperme', price: 0, ct: 'tempete', onlySp: 'cheuns', d: 'Apprend Tempête de sperme (Cheuns uniquement).' },
  });
  // genre par espèce (tous des hommes sauf indication)
  const genderOf = (sp) => SPECIES[sp].g || 'm';
  function calc(m) {
    const b = SPECIES[m.sp].base;
    for (const k of STATS6) { const v = Math.max(1, Math.round(refAt(k, m.lv) * (b[k] / REF5[k]))); if (k === 'hp') m.max = v; else m[k] = v; }
  }
  const STATS6 = ['hp', 'atk', 'spa', 'def', 'spf', 'spe'];
  function learnsetAt(sp, lv) { return SPECIES[sp].learn.filter(([l]) => l <= lv).slice(-4).map(([, id]) => ({ id, pp: MOVES[id].pp })); }
  function makeMon(sp, lv) {
    const m = { sp, name: SPECIES[sp].n, lv, exp: lv ** 3, moves: learnsetAt(sp, lv), g: genderOf(sp), status: null };
    calc(m); m.hp = m.max; return m;
  }
  const healAll = () => ST.party.forEach((m) => { m.hp = m.max; m.status = null; m.moves.forEach((x) => (x.pp = MOVES[x.id].pp)); });
  // anciennes sauvegardes : on recalcule stats et capacités avec le nouveau système
  function migrateMon(m) {
    if (!SPECIES[m.sp]) m.sp = 'dextro';
    m.name = SPECIES[m.sp].n; m.g = genderOf(m.sp); m.status = null; delete m.iv; delete m.spd;
    if (!m.moves || m.moves.some((x) => !MOVES[x.id])) m.moves = learnsetAt(m.sp, m.lv);
    const ratio = m.max ? m.hp / m.max : 1; calc(m); m.hp = Math.round(m.max * ratio);
    return m;
  }

  /* =====================================================================
     CARTES
     ===================================================================== */
  function grid(w, h, ch) { return Array.from({ length: h }, () => Array(w).fill(ch)); }
  function paint(gd, ch, x, y, w, h) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (gd[j] && gd[j][i] != null) gd[j][i] = ch; }
  // tables de rencontres (doc n°2, dernière modification)
  const ZONES = {
    z1: [['kenshiroow', 20, 2, 3], ['dextro', 20, 2, 3], ['moderna', 20, 2, 3], ['balade', 20, 2, 3], ['broxo', 20, 2, 3]],
    z2: [['kenshiroow', 1, 3, 5], ['dextro', 1, 3, 5], ['moderna', 1, 3, 5], ['balade', 1, 3, 5], ['rigodrolax', 1, 3, 5], ['broxo', 1, 3, 5]],
    z3: [['rigodrolax', 19, 6, 8], ['audd', 19, 6, 8], ['risipknot', 19, 6, 8], ['cadavreroti', 19, 6, 8], ['entlapaz', 19, 6, 8], ['fry', 19, 6, 8], ['cheuns', 5, 6, 8]],
    z4: [['audd', 30, 8, 10], ['risipknot', 30, 8, 10], ['cadavreroti', 30, 8, 10], ['chattemoustache', 10, 8, 10]],
  };
  // bordure d'arbres (1x2) avec trous pour les sorties
  function border(objs, w, h, gaps = []) {
    const gap = (x, y) => gaps.some(([gx, gy]) => gx === x && (gy === y || gy === y + 1));
    for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x++) if ((x < 2 || x >= w - 2 || y < 2 || y >= h - 2) && !gap(x, y)) objs.push({ t: 'tree', x, y });
  }
  function makeTown() {
    const w = 28, h = 24, gd = grid(w, h, '.');
    paint(gd, '=', 12, 0, 2, 19);
    paint(gd, '=', 4, 9, 20, 2);
    paint(gd, '=', 6, 8, 1, 1); paint(gd, '=', 21, 8, 1, 1); paint(gd, '=', 16, 8, 1, 1);
    paint(gd, '=', 6, 16, 1, 1); paint(gd, '=', 6, 17, 14, 2); paint(gd, '=', 19, 16, 1, 1);
    paint(gd, '#', 14, 19, 10, 3); paint(gd, '#', 7, 20, 4, 2);
    paint(gd, '~', 2, 19, 4, 3);
    for (const [x, y] of [[9, 5], [10, 5], [10, 6], [24, 5], [25, 5], [25, 6], [2, 12], [3, 12], [2, 13], [24, 11], [25, 11]]) gd[y][x] = 'f';
    const objs = [];
    border(objs, w, h, [[12, 0], [13, 0]]);
    objs.push({ t: 'treeBig', x: 2, y: 15 }, { t: 'treeBig', x: 24, y: 15 }, { t: 'treeBig', x: 24, y: 17 });
    objs.push({ t: 'houseR', x: 5, y: 4 }, { t: 'houseG', x: 20, y: 4 }, { t: 'houseB', x: 15, y: 4 }, { t: 'lab', x: 5, y: 12 }, { t: 'centre', x: 18, y: 12 });
    objs.push({ t: 'lamp', x: 13, y: 3 });
    objs.push({ t: 'sign', x: 9, y: 7, read: () => `MAISON DE ${ST.name}` });
    objs.push({ t: 'sign', x: 24, y: 7, read: () => 'MAISON DE CÉLESTIN\nDémarcheurs et kheys pas sérieux s\'abstenir.' });
    objs.push({ t: 'sign', x: 11, y: 11, read: () => 'BOURG-NONUT\nIci, personne ne craque.' });
    objs.push({ t: 'sign', x: 9, y: 16, read: () => 'LABO POKHEYMON\nPROF. HARDMOINE' });
    objs.push({ t: 'sign', x: 14, y: 2, read: () => 'Nord : ROUTE 1, vers ABSTINENCE-VILLE.' });
    return { id: 'town', name: 'BOURG-NONUT', w, h, gd, objs, outdoor: true, wild: ZONES.z1,
      warps: { '16,7': ['caro', 4, 6, 'up'], '6,7': ['house', 4, 6, 'up'], '6,15': ['lab', 5, 9, 'up'], '19,15': ['centre', 5, 7, 'up'] },
      exits: { '12,0': ['route1', 9, 38, 'up'], '13,0': ['route1', 10, 38, 'up'] },
      locked: { '16,7': () => (CARO_HOME() ? null : ST.flags.caro === 'locked' ? 'La porte est verrouillée. Caroline reste cloîtrée chez elle.' : 'C\'est la maison de Caroline. Personne ne répond.'), '21,7': 'C\'est fermé à clé. CÉLESTIN n\'aime pas les visiteurs.' } };
  }
  function makeRoute1() {
    const w = 20, h = 40, gd = grid(w, h, '.');
    paint(gd, '=', 9, 0, 2, 40);
    paint(gd, '#', 3, 31, 5, 5); paint(gd, '#', 12, 26, 5, 4); paint(gd, '#', 3, 15, 5, 5); paint(gd, '#', 12, 8, 5, 5); paint(gd, '#', 3, 4, 4, 3);
    for (const [x, y] of [[12, 34], [13, 34], [14, 21], [5, 24], [6, 24], [15, 3]]) gd[y][x] = 'f';
    const objs = [];
    border(objs, w, h, [[9, 0], [10, 0], [9, 38], [10, 38]]);
    objs.push({ t: 'tree', x: 6, y: 22 }, { t: 'tree', x: 13, y: 18 }, { t: 'tree', x: 14, y: 18 }, { t: 'treeBig', x: 4, y: 9 }, { t: 'tree', x: 15, y: 32 }, { t: 'tree', x: 5, y: 27 });
    objs.push({ t: 'sign', x: 11, y: 36, read: () => 'ROUTE 1\nNord : ABSTINENCE-VILLE — Sud : BOURG-NONUT' });
    return { id: 'route1', name: 'ROUTE 1', w, h, gd, objs, outdoor: true, wild: ZONES.z2, warps: {},
      exits: { '9,39': ['town', 12, 1, 'down'], '10,39': ['town', 13, 1, 'down'], '9,0': ['arena', 17, 28, 'up'], '10,0': ['arena', 18, 28, 'up'] } };
  }
  function makeArena() {
    const w = 36, h = 30, gd = grid(w, h, '.');
    paint(gd, '=', 17, 7, 2, 23);
    paint(gd, '=', 3, 14, 33, 2);
    paint(gd, '=', 4, 23, 26, 1);
    for (const x of [8, 26]) paint(gd, '=', x, 12, 1, 2);
    for (const x of [5, 11, 23, 28]) paint(gd, '=', x, 22, 1, 1);
    paint(gd, '~', 29, 3, 4, 3);
    for (const [x, y] of [[13, 9], [14, 9], [13, 10], [21, 9], [22, 9], [22, 10], [3, 11], [4, 11], [31, 11], [32, 11], [14, 25], [15, 25], [20, 26], [21, 26], [8, 26], [26, 26]]) gd[y][x] = 'f';
    const objs = [];
    border(objs, w, h, [[17, 28], [18, 28], [34, 14], [35, 14]]);
    objs.push({ t: 'gym', x: 16, y: 3 }, { t: 'centre', x: 7, y: 8 }, { t: 'mart', x: 25, y: 8 }, { t: 'prison', x: 4, y: 18 },
      { t: 'houseB', x: 10, y: 18 }, { t: 'houseR', x: 22, y: 18 }, { t: 'houseG', x: 27, y: 18 });
    objs.push({ t: 'treeBig', x: 3, y: 4 }, { t: 'treeBig', x: 10, y: 4 }, { t: 'treeBig', x: 23, y: 4 }, { t: 'treeBig', x: 31, y: 24 }, { t: 'treeBig', x: 2, y: 25 }, { t: 'tree', x: 12, y: 25 }, { t: 'tree', x: 24, y: 25 });
    objs.push({ t: 'sign', x: 15, y: 7, read: () => 'ARÈNE D\'ABSTINENCE-VILLE\nCHAMPION : ZÉPHYR, « le Mur des Frontières »' });
    objs.push({ t: 'sign', x: 20, y: 13, read: () => 'ABSTINENCE-VILLE\nLa ville où l\'on se retient.' });
    objs.push({ t: 'sign', x: 7, y: 22, read: () => 'POSTE DE POLICE ET PRISON D\'ABSTINENCE-VILLE' });
    objs.push({ t: 'sign', x: 33, y: 13, read: () => 'Est : ROUTE 2' });
    objs.push({ t: 'lamp', x: 16, y: 13 }, { t: 'lamp', x: 19, y: 16 });
    return { id: 'arena', name: 'ABSTINENCE-VILLE', w, h, gd, objs, outdoor: true,
      warps: { '17,6': ['gym', 4, 13, 'up'], '8,11': ['centre2', 5, 7, 'up'], '26,11': ['mart', 4, 6, 'up'], '5,21': ['prison', 9, 7, 'up'], '23,21': ['melchior', 4, 6, 'up'], '28,21': ['fleurisse', 4, 6, 'up'] },
      exits: { '17,29': ['route1', 9, 1, 'down'], '18,29': ['route1', 10, 1, 'down'], '35,14': ['route2', 1, 8, 'right'], '35,15': ['route2', 1, 9, 'right'] },
      locked: { '11,21': 'Personne ne répond. Un mot sur la porte : « Parti au topic, je reviens en décembre. »',
        '35,14': () => (ST.flags.badge1 ? null : 'Un écriteau : « ROUTE 2 réservée aux dresseurs ayant au moins un badge. »'),
        '35,15': () => (ST.flags.badge1 ? null : 'Un écriteau : « ROUTE 2 réservée aux dresseurs ayant au moins un badge. »') } };
  }
  function makeRoute2() {
    const w = 40, h = 18, gd = grid(w, h, '.');
    paint(gd, '=', 0, 8, 40, 2);
    paint(gd, '#', 5, 3, 9, 4); paint(gd, '#', 6, 11, 8, 4); paint(gd, '#', 23, 3, 9, 4); paint(gd, '#', 24, 11, 8, 4);
    for (const [x, y] of [[17, 4], [18, 4], [18, 5], [19, 13], [20, 13], [35, 4], [36, 12]]) gd[y][x] = 'f';
    const objs = [];
    border(objs, w, h, [[0, 8], [1, 8]]);
    objs.push({ t: 'treeBig', x: 16, y: 11 }, { t: 'tree', x: 20, y: 4 }, { t: 'tree', x: 34, y: 12 });
    objs.push({ t: 'barrier', x: 36, y: 8 }, { t: 'barrier', x: 36, y: 9, read: () => 'ROUTE 2 — Éboulement !\nLa suite de l\'aventure arrive dans la prochaine version.' });
    objs[objs.length - 2].read = objs[objs.length - 1].read;
    objs.push({ t: 'sign', x: 3, y: 7, read: () => 'ROUTE 2\nOuest : ABSTINENCE-VILLE' });
    return { id: 'route2', name: 'ROUTE 2', w, h, gd, objs, outdoor: true, wild: (x) => (x < 20 ? ZONES.z3 : ZONES.z4), warps: {},
      exits: { '0,8': ['arena', 34, 14, 'left'], '0,9': ['arena', 34, 15, 'left'] } };
  }
  function makeRoom(id, name, w, h, floor, mats, exit) {
    const gd = grid(w, h, floor);
    paint(gd, 'w', 0, 0, w, 1); paint(gd, 'W', 0, 1, w, 1);
    const exits = {}; for (const [x, y] of mats) { gd[y][x] = 'X'; exits[`${x},${y}`] = exit; }
    return { id, name, w, h, gd, objs: [], exits, warps: {} };
  }
  const MAPS = {};
  const CARO_DOOR = [16, 7];
  function buildMaps() {
    MAPS.town = makeTown(); MAPS.route1 = makeRoute1(); MAPS.arena = makeArena(); MAPS.route2 = makeRoute2();
    const house = makeRoom('house', 'MAISON', 10, 8, 'o', [[4, 7]], ['town', 6, 8, 'down']);
    const manga = () => 'Plein de mangas et de vieux magazines de jeux vidéo.';
    house.objs.push({ t: 'shelf', x: 1, y: 1, read: manga }, { t: 'tv', x: 7, y: 2, read: () => tvText() }, { t: 'plant', x: 9, y: 2 },
      { t: 'table', x: 4, y: 4 }, { t: 'bed', x: 0, y: 5, read: () => 'Ton lit. Il a l\'air confortable.' });
    MAPS.house = house;
    const caro = makeRoom('caro', 'CHEZ CAROLINE', 10, 8, 'o', [[4, 7]], ['town', 16, 8, 'down']);
    caro.objs.push({ t: 'shelf', x: 1, y: 1, read: () => 'Des romans à l\'eau de rose et des magazines de déco.' }, { t: 'tv', x: 7, y: 2, read: () => 'Une émission de cuisine passe en sourdine.' }, { t: 'plant', x: 9, y: 2 },
      { t: 'table', x: 4, y: 4, read: () => 'Deux tasses de tisane encore tièdes.' }, { t: 'bed', x: 0, y: 5 });
    MAPS.caro = caro;
    const lab = makeRoom('lab', 'LABO', 12, 11, 'o', [[5, 10], [6, 10]], ['town', 6, 16, 'down']);
    const books = () => 'Des livres très sérieux sur les Pokheymon.';
    const pc = () => `Un ordinateur. L'écran affiche : « POKHEYDEX v0.2 — ${DEX_ORDER.length} espèces recensées ».`;
    lab.objs.push({ t: 'pc', x: 1, y: 1, read: pc }, { t: 'pc', x: 2, y: 1, read: pc }, { t: 'shelf', x: 8, y: 1, read: books }, { t: 'shelf', x: 10, y: 1, read: books },
      { t: 'labtable', x: 7, y: 4, read: () => (ST.flags.starter ? 'Des Pokheyballs bien rangées. Le PROF. les garde pour les nouveaux dresseurs.' : 'Trois Pokheyballs : NISARA, ISSSOUFLE et KOROCHIKU attendent un dresseur. Parle au PROF.') },
      { t: 'shelf', x: 0, y: 6, read: books }, { t: 'shelf', x: 2, y: 6, read: books }, { t: 'shelf', x: 8, y: 6, read: books }, { t: 'shelf', x: 10, y: 6, read: books },
      { t: 'plant', x: 0, y: 9 }, { t: 'plant', x: 11, y: 9 });
    MAPS.lab = lab;
    const centre = makeRoom('centre', 'CENTRE POKHEYMON', 12, 9, 'c', [[5, 8], [6, 8]], ['town', 19, 16, 'down']);
    centre.objs.push({ t: 'counter', x: 3, y: 3 }, { t: 'plant', x: 0, y: 2 }, { t: 'plant', x: 11, y: 2 }, { t: 'pc', x: 10, y: 1, read: () => 'Le PC de stockage. (Bientôt disponible !)' },
      { t: 'table', x: 1, y: 6, read: () => 'Des magazines : « 10 astuces pour tenir le NNN ».' }, { t: 'table', x: 9, y: 6, read: () => 'Des magazines : « Spécial Pokheymon de BOURG-NONUT ».' });
    MAPS.centre = centre;
    const centre2 = makeRoom('centre2', 'CENTRE POKHEYMON', 12, 9, 'c', [[5, 8], [6, 8]], ['arena', 8, 12, 'down']);
    centre2.objs.push({ t: 'counter', x: 3, y: 3 }, { t: 'plant', x: 0, y: 2 }, { t: 'plant', x: 11, y: 2 }, { t: 'pc', x: 10, y: 1, read: () => 'Le PC de stockage. (Bientôt disponible !)' },
      { t: 'table', x: 1, y: 6, read: () => 'Un magazine : « ZÉPHYR, champion depuis 12 ans : le règne du mur ».' }, { t: 'table', x: 9, y: 6, read: () => 'Un magazine : « Majora\'s Mask : le remake enfin confirmé ? »' });
    MAPS.centre2 = centre2;
    const mart = makeRoom('mart', 'BOUTIQUE', 10, 8, 'c', [[4, 7], [5, 7]], ['arena', 26, 12, 'down']);
    mart.objs.push({ t: 'counter', x: 0, y: 3 }, { t: 'shelf', x: 6, y: 1, read: () => 'Des Pokheyballs, des Potions... et des jeux vidéo d\'occasion.' }, { t: 'shelf', x: 8, y: 1, read: () => 'Un rayon entier de cartouches DS.' },
      { t: 'shelf', x: 6, y: 5, read: () => 'Des magazines de jeux vidéo.' }, { t: 'shelf', x: 8, y: 5, read: () => 'Des boîtes de mouchoirs. En rupture de stock depuis le 1er novembre.' });
    MAPS.mart = mart;
    const gym = makeRoom('gym', 'ARÈNE', 9, 15, 'c', [[4, 14]], ['arena', 17, 7, 'down']);
    for (let x = 0; x < 9; x++) { if (x !== 4) gym.objs.push({ t: 'plant', x, y: 10 }, { t: 'plant', x, y: 6 }); }
    gym.objs.push({ t: 'sign', x: 2, y: 12, read: () => 'ARÈNE D\'ABSTINENCE-VILLE\n« Ici, on ne laisse passer personne. »' });
    MAPS.gym = gym;
    const prison = makeRoom('prison', 'PRISON', 12, 9, 'o', [[9, 8], [10, 8]], ['arena', 5, 22, 'down']);
    for (let x = 0; x <= 6; x++) if (x !== 3) prison.objs.push({ t: 'bars', x, y: 5 });
    prison.objs.push({ t: 'bed', x: 0, y: 2, read: () => 'Un matelas qui sent le renfermé.' }, { t: 'table', x: 9, y: 3, read: () => 'Des dossiers : « Affaire de l\'exhibitionniste d\'Abstinence-Ville ».' }, { t: 'plant', x: 11, y: 6 });
    MAPS.prison = prison;
    const melchior = makeRoom('melchior', 'MAISON', 10, 8, 'o', [[4, 7]], ['arena', 23, 22, 'down']);
    melchior.objs.push({ t: 'shelf', x: 1, y: 1, read: () => 'Des livres d\'histoire et des essais politiques. Beaucoup de surlignage.' }, { t: 'tv', x: 7, y: 2, read: () => 'Un débat télévisé. Tout le monde crie.' }, { t: 'table', x: 4, y: 4 }, { t: 'plant', x: 9, y: 2 });
    MAPS.melchior = melchior;
    const fleur = makeRoom('fleurisse', 'MAISON', 10, 8, 'o', [[4, 7]], ['arena', 28, 22, 'down']);
    fleur.objs.push({ t: 'shelf', x: 1, y: 1, read: () => 'Des albums photo. Une petite fille souriante sur presque toutes les pages.' }, { t: 'plant', x: 8, y: 2 }, { t: 'plant', x: 9, y: 2 }, { t: 'table', x: 4, y: 4, read: () => 'Une tasse de thé et un magazine people : « PANDORA KAAKI, la star du moment ».' }, { t: 'bed', x: 0, y: 5 });
    MAPS.fleurisse = fleur;
    for (const k in MAPS) prepMap(MAPS[k]);
  }
  function prepMap(m) {
    m.solid = new Set(); m.reads = {}; m.over = new Set();
    for (const o of m.objs) {
      const d = OBJ[o.t];
      for (let j = 0; j < d.th; j++) for (let i = 0; i < d.tw; i++) {
        const k = `${o.x + i},${o.y + j}`;
        if (d.door && d.door[0] === i && d.door[1] === j) continue;
        m.solid.add(k); if (o.read) m.reads[k] = o.read; if (d.over) m.over.add(k);
      }
    }
  }
  function tvText() {
    const d = new Date();
    if (d.getMonth() === 10) { const left = 30 - d.getDate(); return left > 0 ? `La télé diffuse le topic NNN en direct. Plus que ${left} jour${left > 1 ? 's' : ''} avant la fin de novembre !` : 'La télé diffuse le topic NNN. C\'est le dernier jour, tiens bon !'; }
    return 'La télé rediffuse les meilleurs moments du dernier NNN.';
  }
  // sol pré-calculé par carte
  function bakeGround(m) {
    if (m.baked) return m.baked;
    const c = mk(m.w * 16, m.h * 16), x = c.getContext('2d');
    const at = (i, j) => (m.gd[j] && m.gd[j][i]) || null;
    for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) {
      const t = m.gd[j][i], px = i * 16, py = j * 16;
      if (m.outdoor && T.sand9 && (t === '=' || t === '~')) {
        const same = (a, b) => { const q = at(a, b); return q === t || q === null; };
        const n = same(i, j - 1), sN = same(i, j + 1), w_ = same(i - 1, j), e = same(i + 1, j);
        const col = !w_ && e ? 0 : w_ && !e ? 2 : 1, row = !n && sN ? 0 : n && !sN ? 2 : 1;
        x.drawImage((t === '=' ? T.sand9 : T.pond9)[row * 3 + col], px, py);
      } else if (m.outdoor && T.flowerTS && t === 'f') x.drawImage(T.flowerTS, px, py);
      else if (t === '=') {
        x.drawImage(T.path, px, py);
        x.fillStyle = hex('p3');
        const isP = (a, b) => ['=', 'X'].includes(at(a, b)) || (m.outdoor && at(a, b) === null);
        if (!isP(i, j - 1)) x.fillRect(px, py, 16, 1);
        if (!isP(i, j + 1)) x.fillRect(px, py + 15, 16, 1);
        if (!isP(i - 1, j)) x.fillRect(px, py, 1, 16);
        if (!isP(i + 1, j)) x.fillRect(px + 15, py, 1, 16);
      } else if (t === 'L' && T.lava) x.drawImage(T.lava, px, py);
      else if (t === '#') x.drawImage(T.tall, px, py);
      else if (t === 'o') x.drawImage(T.floor, px, py);
      else if (t === 'c') x.drawImage(T.ctile, px, py);
      else if (t === 'w') x.drawImage(T.wallTop, px, py);
      else if (t === 'W') x.drawImage(T.wallLow, px, py);
      else if (t === 'X') x.drawImage(T.mat, px, py);
      else x.drawImage(T.grass, px, py);
    }
    m.baked = c; return c;
  }

  /* =====================================================================
     ÉTAT
     ===================================================================== */
  const ST = { avatar: 'h1', name: 'KHEY', map: 'house', x: 2, y: 5, dir: 'up', party: [], box: [], bag: { ball: 0, potion: 0 }, money: 30, flags: {}, dex: { seen: {}, caught: {} }, time: 0, music: null };
  const P = { mx: 0, my: 0, moving: 0, step: 0, turn: 0 };
  let NPCS = [], busy = 0, frame = 0, fade = 0, flash = 0, scene = 'title';
  const UI = [], TICK = [];
  function save() {
    const d = { v: 2, lastCentre: ST.lastCentre, avatar: ST.avatar, name: ST.name, map: ST.map, x: ST.x, y: ST.y, dir: ST.dir, party: ST.party, box: ST.box, bag: ST.bag, money: ST.money, flags: ST.flags, dex: ST.dex, time: ST.time };
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(d)); return true; } catch (e) { return false; }
  }
  function loadSave() { try { const d = JSON.parse(localStorage.getItem(SAVE_KEY)); return d && (d.v === 1 || d.v === 2) ? d : null; } catch (e) { return null; } }

  /* =====================================================================
     DESSIN : primitives
     ===================================================================== */
  let root, cvTop, cvBot, cTop, cBot, ctx;
  const fill = (c, x, y, w, h) => { ctx.fillStyle = hex(c); ctx.fillRect(x, y, w, h); };
  // police pixel façon HeartGold (fournie par Rigodrolax)
  const PIXFONT = {"chars": "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzÀÁÂÄÇÈÉÊËÌÍÎÏÑÒÓÔÖ×ÙÚÛÜßàáâäåçèéêëìíîïñòóôö÷ùúûüŒœªº\u0001\u0002\u0003₽¡¿!?,.…·/‘’“”„«»()♂♀+-*#=&~:;€%_", "w": [5, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 4, 5, 5, 1, 3, 5, 2, 5, 5, 5, 5, 5, 5, 5, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 3, 3, 3, 3, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 6, 7, 5, 5, 7, 7, 4, 6, 2, 5, 3, 5, 3, 3, 5, 3, 5, 3, 3, 5, 5, 5, 5, 5, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 6, 3, 3, 6, 5, 5]};
  const PIXFONT_PNG = 'data:image/png;base64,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';
  const FIMG = new Image(); FIMG.src = PIXFONT_PNG;
  const GMAP = {}; [...PIXFONT.chars].forEach((ch, i) => (GMAP[ch] = { sx: (i % 49) * 16, sy: Math.floor(i / 49) * 14, w: PIXFONT.w[i] }));
  const ALIAS = { "'": '’', '"': '”', '—': '-', '–': '-', 'É': 'É', 'Ù': 'Ù', 'ÿ': 'y', 'Ÿ': 'Y' };
  const tintCache = {};
  const fontReady = () => FIMG.complete && FIMG.naturalWidth > 0;
  function tinted(col) {
    col = hex(col);
    if (!tintCache[col]) { const c = mk(FIMG.naturalWidth, FIMG.naturalHeight), x = c.getContext('2d'); x.drawImage(FIMG, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); tintCache[col] = c; }
    return tintCache[col];
  }
  const glyph = (ch) => GMAP[ch] || GMAP[ALIAS[ch]] || (ch === ' ' ? null : GMAP['?']);
  function pixW(s, sc) { let w = 0; for (const ch of s) { const g = ch === ' ' ? null : glyph(ch); w += (g ? g.w + 1 : 4) * sc; } return Math.max(0, w - sc); }
  function pixDraw(img, s, x, y, sc) {
    for (const ch of s) {
      const g = ch === ' ' ? null : glyph(ch);
      if (!g) { x += 4 * sc; continue; }
      ctx.drawImage(img, g.sx, g.sy, 16, 14, x, y, 16 * sc, 14 * sc); x += (g.w + 1) * sc;
    }
  }
  function txt(s, x, y, o = {}) {
    s = String(s);
    if (fontReady() && !o.ttf) {
      const sc = (o.size || 11) >= 14 ? 2 : 1, w = pixW(s, sc);
      if (o.align === 'center') x -= w / 2; else if (o.align === 'right') x -= w;
      x = Math.round(x); y = Math.round(y) - 2 * sc + ((o.size || 11) >= 14 ? 0 : 0);
      if (o.stroke) { const d = tinted(o.sc || 'ol'); for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1], [2, 1], [1, 2], [2, 2]]) pixDraw(d, s, x + a * sc, y + b * sc, sc); }
      else if (o.sh !== false) { const d = tinted(o.sh || 'txs'); pixDraw(d, s, x + sc, y, sc); pixDraw(d, s, x, y + sc, sc); pixDraw(d, s, x + sc, y + sc, sc); }
      pixDraw(tinted(o.c || 'txt'), s, x, y, sc);
      return;
    }
    const size = o.size || 11;
    ctx.font = `${o.bold === false ? '' : 'bold '}${size}px ${FONT}`;
    ctx.textAlign = o.align || 'left';
    if (o.stroke) { ctx.lineWidth = o.stroke; ctx.strokeStyle = hex(o.sc || 'ol'); ctx.lineJoin = 'round'; ctx.strokeText(s, x, y); }
    else if (o.sh !== false) { ctx.fillStyle = hex(o.sh || 'txs'); ctx.fillText(s, x + 1, y + 1); }
    ctx.fillStyle = hex(o.c || 'txt'); ctx.fillText(s, x, y);
    ctx.textAlign = 'left';
  }
  function tw(s, size = 11) { if (fontReady()) return pixW(String(s), size >= 14 ? 2 : 1); ctx.font = `bold ${size}px ${FONT}`; return ctx.measureText(s).width; }
  function rr(x, y, w, h, r, c, stroke, lw = 1.5) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    if (c) { ctx.fillStyle = hex(c); ctx.fill(); }
    if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = hex(stroke); ctx.stroke(); }
  }
  // boîte de dialogue façon DS
  function dsBox(x, y, w, h) {
    rr(x, y, w, h, 4, 'ui2');
    rr(x + 2, y + 2, w - 4, h - 4, 3, 'ui1');
    fill('ui3', x + 3, y + 4, 4, h - 8); fill('ui3', x + w - 7, y + 4, 4, h - 8);
    fill('yel', x + 7, y + 4, 2, h - 8); fill('yel', x + w - 9, y + 4, 2, h - 8);
  }
  function menuBox(x, y, w, h) { rr(x, y, w, h, 4, 'ui2'); rr(x + 2, y + 2, w - 4, h - 4, 3, 'ui1'); }
  function cursor(x, y) { ctx.fillStyle = hex('red'); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 6, y + 4.5); ctx.lineTo(x, y + 9); ctx.closePath(); ctx.fill(); }
  function wrap(text, maxW, size = 11) {
    const out = [];
    for (const para of text.split('\n')) {
      let line = '';
      for (const w of para.split(' ')) {
        const t = line ? line + ' ' + w : w;
        if (!line || tw(t, size) <= maxW) line = t; else { out.push(line); line = w; }
      }
      out.push(line);
    }
    return out;
  }
  const sub = (s) => s.replace(/\{P\}/g, ST.name);
  function hpBar(x, y, w, hp, max) {
    rr(x - 19, y - 3, w + 23, 10, 3, 'gy4');
    txt('PV', x - 16, y - 2, { size: 7, c: 'yel', sh: false });
    fill('gy4', x, y, w, 4); fill('white', x + 1, y + 1, w - 2, 2);
    const r = clamp(hp, 0, max) / max, f = Math.ceil((w - 2) * r);
    if (f > 0) { fill(r > 0.5 ? '#58d058' : r > 0.2 ? '#f8c030' : '#f05040', x + 1, y + 1, f, 2); fill(r > 0.5 ? '#88f088' : r > 0.2 ? '#ffe070' : '#ff8870', x + 1, y + 1, f, 1); }
  }

  /* =====================================================================
     DESSIN : monde
     ===================================================================== */
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const curMap = () => MAPS[ST.map];
  const gAt = (m, x, y) => (x < 0 || y < 0 || x >= m.w || y >= m.h ? null : m.gd[y][x]);
  function drawWorld() {
    const m = curMap(), mw = m.w * 16, mh = m.h * 16;
    const px = ST.x * 16 + P.mx, py = ST.y * 16 + P.my;
    const fx_ = CUT.cam ? CUT.cam[0] - 8 : px, fy_ = CUT.cam ? CUT.cam[1] - 8 : py;
    let cx = Math.round(mw <= W ? (mw - W) / 2 : clamp(fx_ + 8 - W / 2, 0, mw - W));
    let cy = Math.round(mh <= H ? (mh - H) / 2 : clamp(fy_ + 8 - H / 2, 0, mh - H));
    if (CUT.shake > 0) { CUT.shake--; cx += (CUT.shake % 4 < 2 ? 2 : -2); }
    fill('black', 0, 0, W, H);
    ctx.save();
    if (VIEW.tilt || VIEW.zoom !== 1) {
      const ox = CUT.cam ? CUT.cam[0] - cx : W / 2, oy = CUT.cam ? CUT.cam[1] - cy : H / 2;
      ctx.translate(W / 2, H / 2); ctx.rotate(VIEW.tilt); ctx.scale(VIEW.zoom, VIEW.zoom); ctx.translate(-ox, -oy);
    }
    ctx.drawImage(bakeGround(m), -cx, -cy);
    const fr = (frame >> 5) & 1;
    const x0 = Math.max(0, Math.floor(cx / 16)), x1 = Math.min(m.w - 1, Math.floor((cx + W) / 16)), y0 = Math.max(0, Math.floor(cy / 16)), y1 = Math.min(m.h - 1, Math.floor((cy + H) / 16));
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      const t = m.gd[ty][tx], X = tx * 16 - cx, Y = ty * 16 - cy;
      if (m.outdoor && T.sand9) continue;
      if (t === '~') {
        ctx.drawImage(T.water[fr], X, Y);
        const land = (a, b) => { const q = gAt(m, a, b); return q && q !== '~'; };
        if (land(tx, ty - 1)) { fill('w3', X, Y, 16, 2); fill('p2', X, Y, 16, 1); }
        if (land(tx - 1, ty)) { fill('w3', X, Y, 2, 16); fill('p2', X, Y, 1, 16); }
        if (land(tx + 1, ty)) { fill('w4', X + 14, Y, 2, 16); }
        if (land(tx, ty + 1)) { fill('w4', X, Y + 14, 16, 2); }
      } else if (t === 'f') ctx.drawImage(T.flower[fr], X, Y);
    }
    // entités triées par profondeur
    const ents = [];
    for (const o of m.objs) {
      const d = OBJ[o.t]; const bx = o.x * 16 - cx, by = (o.y + d.th) * 16 - cy;
      if (bx > W + 48 || bx + d.img.width < -48 || by < -48 || by - d.img.height > H + 48) continue;
      ents.push({ z: (o.y + d.th) * 16 - 1, draw: () => ctx.drawImage(d.img, bx + Math.round((d.tw * 16 - d.img.width) / 2), by - d.img.height) });
    }
    const charE = (sprSet, dir, fr_, x, y, extra) => ents.push({ z: y + 15, draw: () => {
      ctx.globalAlpha = 0.25; ctx.drawImage(SPR.shadow, x - cx + 1, y - cy + 12); ctx.globalAlpha = 1;
      const im_ = sprSet[dir][fr_], fy = im_.footY || 21;
      ctx.drawImage(im_, x - cx - Math.round((im_.width - 16) / 2), y - cy + 12 - fy - (extra && extra.bob ? 1 : 0));
      const tx = Math.round(x / 16), ty = Math.round(y / 16);
      if (gAt(m, tx, ty) === '#' && !(extra && extra.moving)) ctx.drawImage(T.tallFront, 0, 6, 16, 10, tx * 16 - cx, ty * 16 - cy + 6, 16, 10);
      if (extra && extra.gun) { const l = dir === 'left'; ctx.save(); ctx.translate(x - cx + (l ? -3 : 15), y - cy - 4); if (l) ctx.scale(-1, 1); ctx.drawImage(SPR.gun, 0, 0); ctx.restore(); }
      if (extra && extra.phone) ctx.drawImage(SPR.phone, x - cx + 11, y - cy - 10);
      if (extra && extra.bang) ctx.drawImage(SPR.bang, x - cx + 3, y - cy - 30);
    } });
    for (const n of NPCS) if (!n.hidden && SPR.ch[n.spr]) charE(SPR.ch[n.spr], n.dir, n.walkF || 0, n.x * 16 + (n.ox || 0), n.y * 16 + (n.oy || 0), { bang: n.bang, gun: n.gun, phone: n.phone });
    for (const o of CUT.mons) ents.push({ z: o.y * 16 + 14, draw: () => {
      if (o.blink && (frame >> 2) & 1) return;
      const ic = monIcon(o.sp, true), s = o.a, w = Math.round(24 * s), h = Math.round(24 * s);
      if (w > 0) { ctx.globalAlpha = 0.25; ctx.drawImage(SPR.shadow, o.x * 16 - cx + 1, o.y * 16 - cy + 12); ctx.globalAlpha = 1; ctx.drawImage(ic, o.x * 16 - cx + 8 - w / 2, o.y * 16 - cy + 15 - h, w, h); }
    } });
    const walking = P.moving >= 6;
    if (!ST.heroHidden) charE(heroSet(), ST.dir, walking ? (P.step % 2 ? 1 : 3) : 0, px, py, { bob: walking, moving: P.moving > 0 });
    ents.sort((a, b) => a.z - b.z);
    for (const e of ents) e.draw();
    for (const s of CUT.shots) { ctx.fillStyle = s.c; ctx.beginPath(); ctx.arc(s.x - cx, s.y - cy, s.r, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(s.x - cx - 1, s.y - cy - 1, s.r / 2.5, 0, 7); ctx.fill(); }
    ctx.restore();
    // panneau du nom de lieu
    if (ST.signT > 0) {
      const a = Math.min(1, ST.signT / 20), yy = Math.round(-30 + 34 * a);
      rr(4, yy, 120, 22, 3, 'd2'); rr(6, yy + 2, 116, 18, 2, 'wl1'); txt(m.name, 64, yy + 6, { align: 'center', size: 10 });
    }
  }

  /* ---------- écran du bas ---------- */
  let regions = [];
  const region = (x, y, w, h, fn) => regions.push({ x, y, w, h, fn });
  function bgPattern(c1, c2) {
    fill(c1, 0, 0, W, H);
    ctx.fillStyle = hex(c2);
    for (let y = -H; y < H; y += 8) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y + W); ctx.lineTo(W, y + W + 3); ctx.lineTo(0, y + 3); ctx.fill(); }
  }
  function bigBtn(x, y, w, h, label, base, dark, light, fn, sz = 13) {
    rr(x, y + 3, w, h, 8, dark);
    rr(x, y, w, h, 8, base, 'ol', 1.5);
    rr(x + 4, y + 3, w - 8, h / 2 - 3, 6, light);
    txt(label, x + w / 2, y + h / 2 - sz / 2 + 1, { align: 'center', size: sz, c: 'white', stroke: 3, sc: dark });
    if (fn) region(x, y, w, h, fn);
  }
  function drawBottomWorld() {
    bgPattern('#e8eef8', '#dbe4f2');
    fill('ui2', 0, 0, W, 22); txt(curMap().name, 8, 5, { c: 'white', sh: 'blu2', size: 11 });
    const d = new Date(); txt(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`, W - 8, 5, { c: 'white', sh: 'blu2', align: 'right', size: 11 });
    const can = scene === 'world' && !busy && !UI.length;
    const B = [
      ['POKHEYDEX', '#e05050', '#a02c2c', '#f88a8a', () => run(dexScreen)],
      ['POKHEYMON', '#4cb050', '#2a7a30', '#90e090', () => run(async () => { if (ST.party.length) await partyScreen('view'); else await say('Tu n\'as aucun Pokheymon.'); })],
      ['SAC', '#f0a030', '#b06a10', '#ffd070', () => run(() => bagScreen(false))],
      [ST.name, '#4a80e0', '#2a50a0', '#90b8ff', () => run(cardScreen)],
      ['SAUVER', '#9a6ad8', '#6a40a0', '#c8a8ff', () => run(saveFlow)],
      [`SON : ${AU.on ? 'OUI' : 'NON'}`, '#7a8898', '#4a5664', '#b8c4d0', () => setSound(!AU.on)],
    ];
    B.forEach(([l, a, b, c, fn], i) => bigBtn(10 + (i % 2) * 122, 30 + Math.floor(i / 2) * 52, 114, 42, l.length > 11 ? l.slice(0, 11) : l, a, b, c, can ? fn : null, 12));
    if (!can) { ctx.globalAlpha = 0.35; fill('black', 0, 22, W, H - 22); ctx.globalAlpha = 1; }
  }
  function drawBottomBattle() {
    bgPattern('#dfe7d8', '#d2dccb');
    drawPartyBalls(16, 12);
  }
  function drawPartyBalls(x, y) {
    rr(6, y - 4, W - 12, 20, 10, '#c8d0c0');
    for (let i = 0; i < 6; i++) {
      const m = ST.party[i], X = x + i * 18;
      if (!m) { fill('gy2', X + 4, y + 4, 4, 4); continue; }
      ctx.globalAlpha = m.hp > 0 ? 1 : 0.35; ctx.drawImage(SPR.ball, X, y); ctx.globalAlpha = 1;
    }
    if (B && B.trainer) for (let i = 0; i < B.foe.length; i++) { const m = B.foe[i]; ctx.globalAlpha = m.hp > 0 ? 1 : 0.35; ctx.drawImage(SPR.ballS, W - 22 - i * 14, y + 1); ctx.globalAlpha = 1; }
  }

  /* =====================================================================
     UI : dialogues, menus, animations
     ===================================================================== */
  function push(o) { UI.push(o); return o; }
  function pop(o) { const i = UI.indexOf(o); if (i >= 0) UI.splice(i, 1); }
  function anim(n, fn) { return new Promise((res) => TICK.push({ n, i: 0, fn, res })); }
  const wait = (n) => anim(n, () => {});
  async function fadeTo(v, n = 10) { const a = fade; await anim(n, (t) => (fade = a + (v - a) * t)); fade = v; }

  function say(text, opts = {}) {
    text = sub(text);
    ctx = cTop;
    const lines = wrap(text, 220), pages = [];
    for (let i = 0; i < lines.length; i += 2) pages.push(lines.slice(i, i + 2));
    return new Promise((res) => {
      const o = {
        kind: 'say', pages, page: 0, chars: 0, done: false, hold: !!opts.hold, wait: opts.wait,
        total() { return this.pages[this.page].join('').length; },
        draw() {
          dsBox(0, 144, 256, 48);
          const ln = this.pages[this.page] || []; let left = this.chars;
          for (let i = 0; i < ln.length; i++) { txt(ln[i].slice(0, Math.max(0, left)), 16, 152 + i * 17, { size: 11 }); left -= ln[i].length; }
          if (this.done && !this.hold && this.wait == null && (frame >> 4) & 1) { ctx.fillStyle = hex('red'); ctx.beginPath(); ctx.moveTo(234, 178); ctx.lineTo(244, 178); ctx.lineTo(239, 184); ctx.fill(); }
        },
        tap() { pressed.a = true; },
        update() {
          if (!this.done) {
            this.chars += btn('a') || btn('b') ? 4 : 1;
            if (this.chars >= this.total()) { this.chars = this.total(); this.done = true; this.t = 0; if (this.hold && this.page === this.pages.length - 1) res(this); }
            return;
          }
          this.t++;
          if (this.hold && this.page === this.pages.length - 1) return;
          if (this.wait != null && this.page === this.pages.length - 1) { if (this.t >= this.wait) { pop(this); res(); } return; }
          if (hit('a') || hit('b')) {
            sfx('blip');
            if (this.page < this.pages.length - 1) { this.page++; this.chars = 0; this.done = false; } else { pop(this); res(); }
          }
        },
      };
      push(o);
    });
  }
  function menu(items, opts = {}) {
    const gap = opts.gap || 16;
    const lab = (it) => String(typeof it === 'function' ? it() : it);
    ctx = cTop;
    const w = opts.w || Math.ceil(Math.max(...items.map((s) => tw(lab(s))))) + 30;
    const h = opts.h || items.length * gap + 12;
    const x = opts.x != null ? opts.x : W - w - 2, y = opts.y != null ? opts.y : 142 - h;
    return new Promise((res) => {
      const o = {
        kind: 'menu', sel: opts.sel || 0,
        draw() {
          if (opts.under) opts.under(this.sel);
          menuBox(x, y, w, h);
          items.forEach((it, i) => txt(lab(it), x + 18, y + 7 + i * gap));
          cursor(x + 8, y + 8 + this.sel * gap);
        },
        tap(px, py) {
          if (px < x || px > x + w || py < y || py > y + h) { if (opts.cancel !== false) { sfx('blip'); pop(this); res(-1); } return; }
          const i = clamp(Math.floor((py - y - 6) / gap), 0, items.length - 1); this.sel = i; sfx('blip'); pop(this); res(i);
        },
        update() {
          if (hit('up')) { this.sel = (this.sel + items.length - 1) % items.length; sfx('blip'); }
          if (hit('down')) { this.sel = (this.sel + 1) % items.length; sfx('blip'); }
          if (hit('a')) { sfx('blip'); pop(this); res(this.sel); }
          else if (hit('b') && opts.cancel !== false) { sfx('blip'); pop(this); res(-1); }
        },
      };
      push(o);
    });
  }
  async function ask(text) {
    const b = await say(text, { hold: true });
    const r = await menu(['OUI', 'NON'], { x: 190, y: 98, w: 62 });
    pop(b); return r === 0;
  }
  function fullScreen(drawFn) {
    return new Promise((res) => {
      const o = { kind: 'full', draw: drawFn, tap() { pressed.a = true; },
        drawBottom() { bgPattern('#e8eef8', '#dbe4f2'); bigBtn(60, 70, 136, 50, 'RETOUR', '#4a80e0', '#2a50a0', '#90b8ff', () => { pressed.b = true; }); },
        update() { if (hit('a') || hit('b')) { sfx('blip'); pop(this); res(); } } };
      push(o);
    });
  }

  /* =====================================================================
     ENTRÉES
     ===================================================================== */
  const KEYS = { arrowup: 'up', arrowdown: 'down', arrowleft: 'left', arrowright: 'right', z: 'up', w: 'up', s: 'down', q: 'left', a: 'left', d: 'right',
    ' ': 'a', x: 'a', k: 'a', enter: 'start', c: 'b', l: 'b', backspace: 'b', shift: 'b', p: 'start' };
  const held = {}, pressed = {};
  const btn = (k) => !!held[k];
  const hit = (k) => !!pressed[k];
  function keyEv(e, down) {
    if (!overlayOpen()) return;
    if (e.key === 'Escape') { if (down) closeOverlay(); e.preventDefault(); return; }
    const k = KEYS[e.key.toLowerCase()]; if (!k) return;
    e.preventDefault(); e.stopPropagation();
    if (down && !e.repeat && !held[k]) pressed[k] = true;
    held[k] = down; ac();
  }
  function canvasPos(cv, e) { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]; }
  function onTapTop(e) {
    e.preventDefault(); ac();
    const [x, y] = canvasPos(cvTop, e); const o = UI[UI.length - 1];
    if (o && o.tap) { ctx = cTop; o.tap(x, y); }
  }
  function onTapBot(e) {
    e.preventDefault(); ac();
    const [x, y] = canvasPos(cvBot, e);
    for (let i = regions.length - 1; i >= 0; i--) { const r = regions[i]; if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) { sfx('blip'); r.fn(); return; } }
    const o = UI[UI.length - 1];
    if (o && o.kind === 'say') pressed.a = true;
  }

  /* =====================================================================
     BOUCLE
     ===================================================================== */
  function loop() {
    let last = performance.now(), acc = 0;
    const step = (now) => {
      requestAnimationFrame(step);
      if (!overlayOpen()) { last = now; return; }
      acc += Math.min(100, now - last); last = now;
      let n = 0;
      while (acc >= 1000 / 60 && n < 4) { update(); acc -= 1000 / 60; n++; }
      if (n) render();
    };
    requestAnimationFrame(step);
  }
  function update() {
    frame++; if (scene === 'world') ST.time++;
    if (ST.signT > 0) ST.signT--;
    for (let i = TICK.length - 1; i >= 0; i--) { const t = TICK[i]; t.i++; t.fn(Math.min(1, t.i / t.n), t.i); if (t.i >= t.n) { TICK.splice(i, 1); t.res(); } }
    ctx = cTop;
    if (UI.length) UI[UI.length - 1].update();
    else if (scene === 'world') worldUpdate();
    for (const k in pressed) delete pressed[k];
  }
  function setup(c) { ctx = c; ctx.setTransform(S, 0, 0, S, 0, 0); ctx.imageSmoothingEnabled = false; ctx.textBaseline = 'top'; }
  function render() {
    setup(cTop);
    if (scene === 'world') drawWorld(); else if (scene === 'title') drawTitle(frame); else fill('black', 0, 0, W, H);
    for (const o of UI) o.draw();
    if (fade > 0) { ctx.globalAlpha = Math.round(fade * 8) / 8; fill('black', 0, 0, W, H); ctx.globalAlpha = 1; }
    if (flash) { ctx.globalAlpha = flash; fill('white', 0, 0, W, H); ctx.globalAlpha = 1; }
    // écran du bas
    setup(cBot); regions = [];
    const ob = [...UI].reverse().find((o) => o.drawBottom);
    if (ob) ob.drawBottom();
    else if (scene === 'battle') drawBottomBattle();
    else if (scene === 'world') drawBottomWorld();
    else drawBottomTitle();
    if (fade > 0) { ctx.globalAlpha = Math.round(fade * 8) / 8; fill('black', 0, 0, W, H); ctx.globalAlpha = 1; }
    ctx = cTop;
  }

  /* =====================================================================
     MONDE : déplacement et interactions
     ===================================================================== */
  function blocked(x, y) {
    const m = curMap(), t = gAt(m, x, y);
    if (t == null || t === '~' || t === 'L' || t === 'w' || t === 'W') return true;
    if (m.solid.has(`${x},${y}`)) return true;
    if (lockMsg(m, x, y)) return true;
    return NPCS.some((n) => !n.hidden && ((n.x === x && n.y === y) || (n.mv && n.x + n.mv.dx === x && n.y + n.mv.dy === y)));
  }
  function lockMsg(m, x, y) { const v = m.locked && m.locked[`${x},${y}`]; return typeof v === 'function' ? v() : v; }
  function loadMap(map, x, y, dir) {
    CUT.cam = null; CUT.mons.length = 0; VIEW.tilt = 0; VIEW.zoom = 1;
    if (map === 'town' && ST.flags.caro === 'B' && ST.flags.caroB2) ST.flags.caro = 'gone';
    ST.map = map; ST.x = x; ST.y = y; if (dir) ST.dir = dir;
    NPCS = npcsFor(map); P.mx = P.my = P.moving = 0;
    if (MAPS[map].outdoor && map !== ST.lastSign) { ST.signT = 150; ST.lastSign = map; } else if (!MAPS[map].outdoor) ST.lastSign = null;
  }
  function run(fn) { busy++; Promise.resolve().then(fn).catch((e) => console.error('[Pokheymon]', e)).finally(() => busy--); }
  let bumpCd = 0;
  function worldUpdate() {
    if (busy) return;
    agentTick(); wanderTick();
    if (bumpCd) bumpCd--;
    if (P.moving) {
      const sp = btn('b') ? 4 : 2, [dx, dy] = DIRS[ST.dir];
      P.mx += dx * sp; P.my += dy * sp; P.moving -= sp;
      if (P.moving <= 0) { ST.x += dx; ST.y += dy; P.mx = P.my = 0; P.moving = 0; P.step++; onStep(); }
      return;
    }
    if (hit('start')) { run(startMenu); return; }
    if (hit('a')) { interact(); return; }
    const d = ['up', 'down', 'left', 'right'].find((k) => btn(k));
    if (!d) { P.turn = 0; return; }
    if (d !== ST.dir && !P.turn) { ST.dir = d; P.turn = 5; return; }
    if (P.turn > 1) { P.turn--; return; }
    ST.dir = d;
    const [dx, dy] = DIRS[d], nx = ST.x + dx, ny = ST.y + dy, m = curMap();
    if (gAt(m, nx, ny) === '#' && !ST.party.length) { run(() => say('Hé, attends ! Les hautes herbes sont pleines de Pokheymon sauvages. Va d\'abord voir le PROF. HARDMOINE au labo !')); return; }
    if (blocked(nx, ny)) {
      if (lockMsg(m, nx, ny)) { const t_ = lockMsg(m, nx, ny); run(() => say(t_)); return; }
      if (!bumpCd) { sfx('bump'); bumpCd = 16; }
      return;
    }
    P.moving = 16;
  }
  function onStep() {
    const m = curMap(), key = `${ST.x},${ST.y}`;
    if (m.warps[key]) { const w = m.warps[key]; run(() => warp(...w)); return; }
    if (m.exits && m.exits[key]) { const e = m.exits[key]; run(() => warp(...e)); return; }
    for (const n of NPCS) if (n.trainer && !n.hidden && spots(n)) { run(() => trainerSpot(n)); return; }
    if (ST.map === 'route2' && ST.flags.badge1 && !ST.flags.ambush && ST.x >= 4) { run(suumasAmbush); return; }
    if (gAt(m, ST.x, ST.y) === '#' && ST.party.some((p) => p.hp > 0) && rnd(100) < 12) run(() => wildBattle());
  }
  function spots(n) {
    if (!ST.party.length) return false;
    const [dx, dy] = DIRS[n.dir];
    for (let i = 1; i <= 4; i++) {
      const x = n.x + dx * i, y = n.y + dy * i;
      if (x === ST.x && y === ST.y) return true;
      const m = curMap(); if (m.solid.has(`${x},${y}`) || gAt(m, x, y) == null) return false;
    }
    return false;
  }
  const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
  function interact() {
    const [dx, dy] = DIRS[ST.dir]; let x = ST.x + dx, y = ST.y + dy;
    const m = curMap();
    if (m.over.has(`${x},${y}`)) { x += dx; y += dy; }
    const n = NPCS.find((q) => q.x === x && q.y === y && !q.hidden);
    if (n) { run(async () => { if (!n.fixed) n.dir = OPP[ST.dir]; await n.talk(n); }); return; }
    const r = m.reads[`${ST.x + dx},${ST.y + dy}`];
    if (r) run(() => say(r()));
  }
  async function warp(map, x, y, dir) {
    const from = ST.map, F = ST.flags;
    if (ST.map === 'caro' && F.caro === 'friend') F.caroLeft = true;
    if (ST.map === 'caro' && F.caro === 'sex') F.caroSexOut = true;
    sfx('door'); await fadeTo(1, 10); loadMap(map, x, y, dir); await wait(4); await fadeTo(0, 10);
    if (map === 'house' && !ST.flags.intro) await introMom();
    if (map === 'town' && from === 'house' && !F.opening) await openingScene();
    if (map === 'caro' && F.caro === 'sex' && F.caroSexOut) { F.caroSexOut = false; const c = NPCS.find((o) => o.id === 'caro'); if (c) c.dir = 'down'; await carolineRepeat(); }
  }
  /* =====================================================================
     PNJ PAR CARTE
     ===================================================================== */
  const item = (id, qty, x, y, label) => (ST.flags['item_' + id + x + y] ? null : { id: 'ball_' + id, spr: 'itemball', x, y, dir: 'down', fixed: true, talk: async (n) => {
    n.hidden = true; ST.flags['item_' + id + x + y] = true; ST.bag[id] = (ST.bag[id] || 0) + qty; sfx('pop');
    const b = say(`{P} trouve ${label || (qty > 1 ? qty + ' × ' : '') + ITEMS[id].n} !`, { hold: true }); await jingle('item'); pop(await b);
    if (ITEMS[id].held) await say('C\'est un objet à tenir : donne-le à un Pokheymon depuis le SAC.');
  } });
  function npcsFor(map) {
    const F = ST.flags, L = [];
    if (map === 'town') {
      L.push({ id: 'celestin', spr: 'celestin', x: F.celestin ? 11 : 12, y: 3, dir: 'down', trainer: !F.celestin, talk: talkCelestin });
      if (!['gone', 'friend', 'sex', 'locked'].includes(F.caro)) L.push({ id: 'caro', spr: 'caroline', x: 24, y: 9, dir: 'left', talk: talkCaroline });
      L.push({ id: 'frus', spr: 'frus', x: 16, y: 11, dir: 'down', fixed: true, talk: async () => {
        if (!ST.party.length) await say('FRUSCHTUKK : Salut ! T\'as pas encore de Pokheymon ? Le PROF. HARDMOINE en distribue au labo !');
        else await say('FRUSCHTUKK : Les Pokheymon sauvages vivent dans les hautes herbes. Affaiblis-les avant de lancer une Pokheyball !');
      } });
      L.push({ id: 'mohammed', spr: 'mohammed', x: 10, y: 13, dir: 'down', talk: talkMohammed });
      L.push({ id: 'vil1', spr: 'vil1', x: 23, y: 13, dir: 'left', talk: async () => say(ST.flags.opening ? 'HABITANTE : T\'as vu la bagarre de tout à l\'heure ? Ce SUUMAS me fait froid dans le dos...' : 'HABITANTE : Il fait beau aujourd\'hui, non ?') });
      L.push({ id: 'vil2', spr: 'vil2', x: 3, y: 17, dir: 'right', talk: async () => say('PAPY : De mon temps, on tenait le NNN sans Pokheymon ! Bon... je mens, j\'ai craqué le 3.') });
      L.push(item('capote', 1, 3, 9));
    }
    if (map === 'caro' && CARO_HOME()) L.push({ id: 'caro', spr: 'caroline', x: 5, y: 3, dir: 'down', talk: talkCaroline });
    if (map === 'house') L.push({ id: 'mom', spr: 'mom', x: 6, y: 4, dir: 'left', talk: talkMom });
    if (map === 'lab') L.push({ id: 'prof', spr: 'prof', x: 5, y: 3, dir: 'down', talk: talkProf },
      { id: 'aide', spr: 'aide', x: 2, y: 9, dir: 'right', talk: async () => say('ASSISTANT : Le PROF. médite six heures par jour. C\'est pour ça qu\'elle est toujours si calme.') });
    if (map === 'centre') L.push({ id: 'nurse', spr: 'nurse', x: 5, y: 2, dir: 'down', talk: talkNurse }, { id: 'clerk', spr: 'clerk', x: 8, y: 2, dir: 'down', talk: () => talkShop(['ball', 'potion', 'glace']) });
    if (map === 'route1') {
      L.push({ id: 'pcoomer', spr: 'petitcoomer', x: 8, y: 28, dir: 'right', talk: talkPetitCoomer });
      L.push({ id: 'olr', spr: 'olr', x: 11, y: 18, dir: 'left', talk: talkOLR });
    }
    if (map === 'arena') {
      L.push({ id: 'bonnasse', spr: 'bonnasse', x: 21, y: 16, dir: 'down', talk: talkBonnasse });
      if (!F.js || ['A', 'B', 'free'].includes(F.js)) L.push({ id: 'js', spr: 'jeanspring', x: 24, y: 16, dir: 'down', wander: [20, 12, 27, 17], talk: talkJeanSpring });
      L.push({ id: 'vil3', spr: 'vil3', x: 12, y: 16, dir: 'up', talk: async () => say(F.badge1 ? 'HABITANT : Tu as battu ZÉPHYR ?! Toute la ville en parle !' : 'HABITANT : Le champion ZÉPHYR ne laisse entrer personne dans son arène. Enfin... il dit ça, mais la porte est ouverte.') });
      L.push({ id: 'vil1b', spr: 'vil1', x: 30, y: 16, dir: 'left', talk: async () => say('HABITANTE : La ROUTE 2 est à l\'est. On dit qu\'un type aux cheveux rouges y traîne...') });
      if (F.caroGift) L.push(item('panier', 3, 16, 7, '3 Paniers de fruits avec un petit mot de Caroline : « Bonne chance pour ton arène ! »'));
    }
    if (map === 'centre2') {
      L.push({ id: 'nurse', spr: 'nurse', x: 5, y: 2, dir: 'down', talk: talkNurse });
      L.push({ id: 'noug', spr: 'nougatine', x: 2, y: 5, dir: 'right', talk: talkNougatine });
      if (F.js === 'centre') L.push({ id: 'js', spr: 'jeanspring', x: 10, y: 4, dir: 'up', talk: async (n) => { n.dir = ST.dir; } });
    }
    if (map === 'mart') L.push({ id: 'clerk', spr: 'clerk', x: 2, y: 2, dir: 'down', talk: () => talkShop(['ball', 'potion', 'mariokart']) });
    if (map === 'gym') {
      L.push({ id: 'sbire1', spr: 'sbire', x: F.sbire1 ? 3 : 4, y: F.sbire1 ? 9 : 10, dir: 'down', trainer: !F.sbire1, talk: talkSbire1 });
      L.push({ id: 'sbire2', spr: 'sbire2', x: F.sbire2 ? 5 : 4, y: F.sbire2 ? 5 : 6, dir: 'down', trainer: !F.sbire2, talk: talkSbire2 });
      L.push({ id: 'champ', spr: 'champ', x: 4, y: 2, dir: 'down', talk: talkChamp });
    }
    if (map === 'prison') {
      L.push({ id: 'gilbert', spr: 'gilbert', x: 11, y: 3, dir: 'left', talk: async () => say(F.gilbert ? 'GILBERT : Du balai.' : 'GILBERT : Circulez, il n\'y a rien à voir.') });
      if (!(F.prison === 'done' && ST.y <= 4 && ST.x <= 6)) L.push({ id: 'door', spr: 'celldoor', x: 3, y: 5, dir: 'down', fixed: true, talk: async () => say('La porte de la cellule est verrouillée.') });
    }
    if (map === 'melchior') L.push({ id: 'melchior', spr: 'melenchon', x: 6, y: 3, dir: 'down', talk: talkMelchior });
    if (map === 'fleurisse') L.push({ id: 'fleurisse', spr: 'fleurisse', x: 3, y: 3, dir: 'right', talk: talkFleurisse });
    const ag = agentNpc(); if (ag && ST.flags.ast.map === map) L.push(ag);
    return L.filter(Boolean);
  }

  /* =====================================================================
     DÉPLACEMENTS DES PNJ (balades, PROF. ASTERION, cinématiques)
     ===================================================================== */
  const CUT = { cam: null, mons: [], shots: [], shake: 0 };
  const VIEW = { tilt: 0, zoom: 1 };
  const freeTile = (m, x, y, self) => {
    const t = gAt(m, x, y); if (t == null || t === '~' || t === 'L' || t === 'w' || t === 'W' || m.solid.has(`${x},${y}`)) return false;
    if (m !== curMap()) return true;
    if (x === ST.x && y === ST.y) return false;
    if (P.moving) { const [dx, dy] = DIRS[ST.dir]; if (x === ST.x + dx && y === ST.y + dy) return false; }
    return !NPCS.some((o) => o !== self && !o.hidden && ((o.x === x && o.y === y) || (o.mv && o.x + o.mv.dx === x && o.y + o.mv.dy === y)));
  };
  // prochain pas vers une case (BFS sur la carte, sans tenir compte des PNJ)
  function nextDir(m, sx, sy, tx, ty) {
    const key = (x, y) => y * 100 + x, prev = new Map([[key(sx, sy), null]]), q = [[sx, sy]];
    while (q.length) {
      const [x, y] = q.shift(); if (x === tx && y === ty) break;
      for (const d of ['up', 'down', 'left', 'right']) {
        const [dx, dy] = DIRS[d], nx = x + dx, ny = y + dy, k = key(nx, ny); if (prev.has(k)) continue;
        const t = gAt(m, nx, ny);
        if (!(nx === tx && ny === ty) && (t == null || t === '~' || t === 'L' || t === 'w' || t === 'W' || m.solid.has(`${nx},${ny}`))) continue;
        prev.set(k, [x, y, d]); q.push([nx, ny]);
      }
    }
    let k = key(tx, ty); if (!prev.has(k)) return null;
    let d = null; while (prev.get(k)) { const [x, y, dd] = prev.get(k); d = dd; k = key(x, y); }
    return d;
  }
  function startStep(n, d, speed = 16) { const [dx, dy] = DIRS[d]; n.dir = d; n.mv = { dx, dy, t: 0, sp: speed }; }
  function tickStep(n) {
    const mv = n.mv; mv.t++;
    const t = mv.t / mv.sp; n.ox = mv.dx * 16 * t; n.oy = mv.dy * 16 * t; n.walkF = t > 0.25 && t < 0.85 ? (n.stepN = n.stepN || 0) % 2 ? 1 : 3 : 0;
    if (mv.t >= mv.sp) { n.x += mv.dx; n.y += mv.dy; n.ox = n.oy = 0; n.walkF = 0; n.mv = null; n.stepN = (n.stepN || 0) + 1; return true; }
    return false;
  }
  // PROF. ASTERION : traverse BOURG-NONUT (centre → vendeur → labo → prof) puis part au centre d'ABSTINENCE-VILLE
  const AST_PLAN = [
    ['go', 19, 15], ['enter', 'centre', 5, 7], ['go', 8, 4], ['face', 'up'], ['wait', 600], ['go', 5, 8], ['enter', 'town', 19, 16],
    ['go', 6, 15], ['enter', 'lab', 5, 9], ['go', 5, 4], ['face', 'up'], ['wait', 600], ['go', 5, 10], ['enter', 'town', 6, 16],
    ['go', 12, 0], ['enter', 'route1', 9, 38], ['go', 9, 0], ['enter', 'arena', 17, 28], ['go', 8, 11], ['enter', 'centre2', 5, 7], ['go', 7, 4], ['face', 'up'], ['stay'],
  ];
  let AG = null;
  function agentNpc() {
    const s = ST.flags.ast; if (!s) return null;
    if (!AG) AG = { id: 'asterion', spr: 'asterion', talk: talkAsterion, agent: true };
    if (!AG.mv) { AG.x = s.x; AG.y = s.y; } AG.dir = s.dir || 'down';
    return AG;
  }
  function startAsterion() { if (!ST.flags.ast) { ST.flags.ast = { i: 0, map: 'town', x: 12, y: 1, dir: 'down', w: 0 }; AG = null; syncAgent(); } }
  function syncAgent() {
    const s = ST.flags.ast; if (!s) return; const n = agentNpc(), here = s.map === ST.map, inList = NPCS.includes(n);
    if (here && !inList) NPCS.push(n); else if (!here && inList) NPCS.splice(NPCS.indexOf(n), 1);
  }
  function agentTick() {
    const s = ST.flags.ast; if (!s || s.done) return;
    const n = agentNpc(), m = MAPS[s.map];
    if (n.mv) { if (tickStep(n)) { s.x = n.x; s.y = n.y; } s.dir = n.dir; celestinRestore(); return; }
    const step = AST_PLAN[s.i]; if (!step) { s.done = true; return; }
    const [k, a, b, c] = step;
    if (k === 'face') { s.dir = n.dir = a; s.i++; return; }
    if (k === 'wait') { if (++s.w >= a) { s.w = 0; s.i++; } return; }
    if (k === 'stay') { s.done = true; return; }
    if (k === 'enter') { if (a === ST.map && ST.x === b && ST.y === c) return; s.map = a; s.x = b; s.y = c; s.dir = 'up'; n.x = b; n.y = c; s.i++; syncAgent(); return; }
    if (k === 'go') {
      if (s.x === a && s.y === b) { s.i++; return; }
      const d = nextDir(m, s.x, s.y, a, b); if (!d) { s.i++; return; }
      const [dx, dy] = DIRS[d], nx = s.x + dx, ny = s.y + dy;
      if (s.map === ST.map) {
        const cel = NPCS.find((o) => o.id === 'celestin' && o.x === nx && o.y === ny && !ST.flags.celestin);
        if (cel) { cel.x = 11; cel.sidestep = true; }
        if (!freeTile(m, nx, ny, n) && !(nx === a && ny === b && (m.warps[`${nx},${ny}`] || (m.exits && m.exits[`${nx},${ny}`])) && !(ST.x === nx && ST.y === ny))) { s.dir = n.dir = d; return; }
      }
      startStep(n, d); s.dir = d;
    }
  }
  function celestinRestore() {
    const cel = NPCS.find((o) => o.id === 'celestin' && o.sidestep); if (!cel || !AG) return;
    if ((AG.y <= 1 || AG.y >= 5 || ST.flags.ast.map !== 'town') && !(ST.x === 12 && ST.y === 3) && !AG.mv) { cel.x = 12; cel.sidestep = false; }
  }
  // balades aléatoires (JEAN-SPRING)
  function wanderTick() {
    const m = curMap();
    for (const n of NPCS) {
      if (!n.wander || n.hidden) continue;
      if (n.mv) { tickStep(n); continue; }
      n.wt = (n.wt || 60 + rnd(120)) - 1; if (n.wt > 0) continue; n.wt = 60 + rnd(140);
      const d = ['up', 'down', 'left', 'right'][rnd(4)], [dx, dy] = DIRS[d], nx = n.x + dx, ny = n.y + dy, [x0, y0, x1, y1] = n.wander;
      if (nx < x0 || nx > x1 || ny < y0 || ny > y1 || !freeTile(m, nx, ny, n) || m.warps[`${nx},${ny}`]) { n.dir = d; continue; }
      startStep(n, d, 18);
    }
  }
  // marche scriptée vers une case (recalcule le chemin à chaque pas)
  async function walkTo(n, tx, ty, speed = 8, max = 60) {
    for (let i = 0; i < max && !(n.x === tx && n.y === ty); i++) {
      const p = pathTo(n, tx, ty); if (!p.length) { await wait(speed); continue; }
      await npcWalk(n, p[0], 1, speed);
    }
  }
  async function npcWalk(n, dir, steps, speed = 8) {
    n.dir = dir; const [dx, dy] = DIRS[dir];
    for (let i = 0; i < steps; i++) { await anim(speed, (t) => { n.ox = dx * 16 * t; n.oy = dy * 16 * t; n.walkF = t > 0.3 && t < 0.9 ? (i % 2 ? 1 : 3) : 0; }); n.x += dx; n.y += dy; n.ox = n.oy = 0; n.walkF = 0; }
  }
  const faceTo = (n, x, y) => { const dx = x - n.x, dy = y - n.y; n.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'; };
  const heroFace = (x, y) => { const dx = x - ST.x, dy = y - ST.y; ST.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'; };
  async function panCam(x, y, n = 30) {
    const from = CUT.cam || [ST.x * 16 + 8, ST.y * 16 + 8];
    await anim(n, (t) => { const e = t * t * (3 - 2 * t); CUT.cam = [from[0] + (x - from[0]) * e, from[1] + (y - from[1]) * e]; });
  }
  async function camBack(n = 30) { await panCam(ST.x * 16 + 8, ST.y * 16 + 8, n); CUT.cam = null; }
  function spawn(id, spr, x, y, dir, extra = {}) { const n = Object.assign({ id, spr, x, y, dir, talk: async () => {} }, extra); NPCS.push(n); return n; }
  const despawn = (n) => { const i = NPCS.indexOf(n); if (i >= 0) NPCS.splice(i, 1); };
  // Pokheymon sur la carte pendant les cinématiques
  async function monOut(sp, x, y) { const o = { sp, x, y, a: 0 }; CUT.mons.push(o); sfx('pop'); flash = 0.5; await wait(4); flash = 0; await anim(10, (t) => (o.a = t)); sfx('cry'); return o; }
  async function monIn(o) { sfx('pop'); await anim(8, (t) => (o.a = 1 - t)); CUT.mons.splice(CUT.mons.indexOf(o), 1); }
  async function shoot(from, to, col, n = 2) {
    for (let k = 0; k < n; k++) {
      const s = { x: 0, y: 0, c: col, r: 3 }; CUT.shots.push(s); sfx('zap');
      await anim(16, (t) => { s.x = from.x * 16 + 8 + (to.x - from.x) * 16 * t; s.y = from.y * 16 + 2 + (to.y - from.y) * 16 * t - Math.sin(t * Math.PI) * 10; s.r = 3 + t * 2; });
      CUT.shots.splice(CUT.shots.indexOf(s), 1);
    }
    sfx('hit'); CUT.shake = 12; to.blink = true; await wait(16); to.blink = false;
  }

  /* =====================================================================
     DIALOGUES ET ÉVÉNEMENTS
     ===================================================================== */
  async function introMom() {
    ST.flags.intro = true;
    await say('MAMAN : {P} ! Le PROF. HARDMOINE te cherche. Elle t\'attend au labo, en bas du bourg.');
    await say('Et n\'oublie pas : on est en plein NNN. Reste concentré, mon grand !');
  }
  async function talkMom() {
    if (!ST.flags.intro) return introMom();
    if (await ask('MAMAN : Tu veux changer de look avant de sortir ?')) { ST.avatar = await avatarChoice(ST.avatar); await say('MAMAN : Ça te va très bien !'); return; }
    if (!ST.party.length) return say('MAMAN : Le labo du PROF. HARDMOINE est en bas du bourg, à gauche.');
    await say('MAMAN : Tu as l\'air crevé, {P}. Repose-toi un peu.');
    await fadeTo(1, 12); healAll(); await jingle('heal'); await fadeTo(0, 12);
    await say('MAMAN : Voilà, tes Pokheymon sont en pleine forme ! Fais attention à toi.');
  }
  const STARTERS = ['nisara', 'isssoufle', 'korochiku'];
  function starterPick() {
    return new Promise((res) => {
      const o = {
        kind: 'starter', sel: 0,
        draw() {
          const sp = SPECIES[STARTERS[this.sel]], tl = TALENTS[sp.talent];
          panelBg(null, '#e8eef8', '#dbe4f2');
          rr(8, 8, 104, 120, 8, '#e0f0d0', 'ol'); drawMonIn(STARTERS[this.sel], 10, 10, 100, 116);
          rr(118, 8, 132, 120, 8, 'ui1', 'ol');
          txt(sp.n, 126, 14, { size: 12 }); typeTag(sp.type, 126, 32);
          txt(tl[0], 126, 52, { size: 9 }); wrap(tl[1], 118, 9).slice(0, 5).forEach((l, i) => txt(l, 126, 66 + i * 11, { size: 9, c: 'gy3' }));
          dsBox(0, 144, 256, 48); wrap(sp.dex, 222, 10).slice(0, 2).forEach((l, i) => txt(l, 16, 152 + i * 16, { size: 10 }));
        },
        drawBottom() {
          bgPattern('#1c3a6a', '#22426f');
          txt('Choisis ton premier Pokheymon', 128, 8, { align: 'center', c: 'white', sh: 'black' });
          STARTERS.forEach((sp, i) => {
            const x = 8 + i * 82, on = i === this.sel;
            rr(x, 28, 76, 110, 10, on ? '#f8f0c8' : '#d8e0ee', on ? 'yel' : 'ol', on ? 3 : 1.5);
            ctx.drawImage(SPR.ballBig, x + 30, 40);
            const ic = monIcon(sp, on); ctx.drawImage(ic, x + 38 - 24, 62, 48, 48);
            txt(SPECIES[sp].n, x + 38, 118, { align: 'center', size: 9 });
            region(x, 28, 76, 110, () => { if (this.sel === i) { pop(this); res(sp); } else this.sel = i; });
          });
          bigBtn(68, 150, 120, 30, 'CHOISIR', '#4cb050', '#2a7a30', '#90e090', () => { pop(this); res(STARTERS[this.sel]); }, 12);
        },
        update() {
          if (hit('left')) { this.sel = (this.sel + 2) % 3; sfx('blip'); } if (hit('right')) { this.sel = (this.sel + 1) % 3; sfx('blip'); }
          if (hit('a')) { sfx('blip'); pop(this); res(STARTERS[this.sel]); }
        },
      };
      push(o);
    });
  }
  async function givePokheymon(m, text) {
    ST.dex.seen[m.sp] = ST.dex.caught[m.sp] = true;
    const b = say(text || `{P} reçoit ${m.name} !`, { hold: true }); await jingle('item'); pop(await b);
    if (ST.party.length < 6) ST.party.push(m); else { ST.box.push(m); await say(`Ton équipe est pleine. ${m.name} est envoyé au PC.`); }
  }
  async function talkProf() {
    const F = ST.flags;
    if (!F.starter) {
      await say('HARDMOINE : Ah, {P} ! Te voilà enfin. Désolée pour tout à l\'heure... je n\'aime pas qu\'on se batte dans mon bourg.');
      await say('Bienvenue dans le monde des POKHEYMON ! Ces créatures vivent partout autour de nous.');
      await say('Pendant le NNN, les kheys les plus déterminés font équipe avec elles pour rester forts.');
      await say('J\'ai trois Pokheymon ici. Choisis celui qui t\'accompagnera !');
      let sp;
      for (;;) { sp = await starterPick(); if (await ask(`Tu choisis ${SPECIES[sp].n} ?`)) break; }
      F.starter = sp;
      await givePokheymon(makeMon(sp, 5), `{P} reçoit ${SPECIES[sp].n} !`);
      await say('Prends aussi ces 5 Pokheyballs. Affaiblis un Pokheymon sauvage, puis lance une balle pour l\'attraper.');
      ST.bag.ball += 5;
      const b2 = say('{P} reçoit 5 Pokheyballs et le POKHEYDEX !', { hold: true }); await jingle('item'); pop(await b2);
      await say('CÉLESTIN garde la sortie nord du bourg. Bats-le, et la ROUTE 1 te mènera à ABSTINENCE-VILLE et à sa première arène.');
      await say('Si ton Pokheymon est K.O., le CENTRE POKHEYMON, à droite du labo, le soignera gratuitement.');
      startAsterion();
      return;
    }
    if (ST.bag.mariokart > 0 && !F.hdf) {
      await say('HARDMOINE : Oh mais c\'est une belle cartouche que tu as là !');
      const r = await choice(['Le lui donner', 'Ne pas lui donner']);
      if (r === 1) return say('HARDMOINE : Pas de problème !');
      ST.bag.mariokart--; F.hdf = true;
      await say('HARDMOINE : Tu veux me la donner ? Tu en es sûr ? C\'est vraiment sympa de ta part ! Tiens, pour te remercier, je t\'offre ce Pokheymon que l\'on m\'a donné récemment !');
      await givePokheymon(makeMon('hautdeforme', 10), '{P} reçoit HAUT_DE_FORME (N.10) !');
      return;
    }
    if (!F.celestin) return say('HARDMOINE : Respire... La concentration est la clé. Entraîne-toi dans les hautes herbes avant d\'affronter CÉLESTIN.');
    if (!F.badge1) return say('HARDMOINE : La ROUTE 1 mène à ABSTINENCE-VILLE. Son champion, ZÉPHYR, est... particulier. Sois prêt.');
    await say('HARDMOINE : Un badge ! Je suis fière de toi, {P}. Mais méfie-toi de ce SUUMAS. Il n\'en a pas fini avec nous.');
  }
  async function talkNurse() {
    const F = ST.flags;
    if (ST.map === 'centre2' && F.badge1 && !F.nurseBadge) {
      F.nurseBadge = true;
      await say('INFIRMIÈRE : Je vois que vous avez gagné le badge de notre ville, félicitations !');
      await say('INFIRMIÈRE : De toute façon, je ne l\'ai jamais aimé, ce ZÉPHYR...');
      await say('INFIRMIÈRE : Enfin bref !');
    }
    const yes = await ask('Bienvenue au CENTRE POKHEYMON ! Veux-tu que je soigne tes Pokheymon ?');
    if (!yes) return say('À bientôt !');
    if (!ST.party.length) return say('Mais... tu n\'as aucun Pokheymon ! Reviens quand tu en auras un.');
    const b = say('Je prends tes Pokheymon un instant...', { hold: true });
    healAll(); ST.lastCentre = [ST.map, 5, 4]; await jingle('heal'); pop(await b);
    await say('Et voilà ! Tes Pokheymon sont en pleine forme. À bientôt !');
  }
  async function talkMohammed() {
    await say('MOHAMMED : J\'ai 103 ans et ma femme en a 49.');
    await say('MOHAMMED : On est heureux ensemble depuis déjà 43 ans.');
    await say('{P} : Espèce de tarax.');
  }
  async function talkAsterion(n) {
    const F = ST.flags; faceTo(n, ST.x, ST.y); ST.flags.ast.dir = n.dir;
    if (F.routeanuage) return say('ASTERION : Comment va ROUTEANUAGE ?');
    await say('ASTERION : Je suis désolé, je suis vraiment pressé.');
    while (!(await ask('ASTERION : Accepterais-tu de récupérer mon Pokheymon ROUTEANUAGE ?'))) await say('ASTERION : ...');
    if (ST.party.length >= 6) return say('ASTERION : Oh, tu n\'as plus de place dans ton équipe... Fais le tri et reviens me voir.');
    F.routeanuage = true;
    await givePokheymon(makeMon('routeanuage', 1), '{P} reçoit ROUTEANUAGE (N.1) !');
    await say('ASTERION : Prends-en soin, elle le mérite.');
  }
  async function talkCelestin(n) {
    if (ST.flags.celestin) return say('CÉLESTIN : Hmpf. Tu m\'as battu à la régulière, gamin. La ROUTE 1 est au nord, file.');
    if (!ST.party.length) return say('CÉLESTIN : Hm ? Un gamin sans Pokheymon. Personne ne quitte BOURG-NONUT sans m\'avoir battu. File voir HARDMOINE.');
    await say('CÉLESTIN : Tiens, tiens... Un nouveau dresseur. Moi c\'est CÉLESTIN.');
    await say('Ça fait trente ans que je garde la sortie du bourg. Et trente NNN que je ne craque pas.');
    await say('Montre-moi ce que tu vaux, gamin !');
    const r = await duel('CÉLESTIN', 'celestin', [['dextro', 4], ['balade', 5]], { prize: 50, lose: 'Pff... Pas mal, gamin. T\'as du cran.' });
    if (r === 'win') {
      ST.flags.celestin = true; n.trainer = false;
      await say('CÉLESTIN : Bon. Je te laisse passer. La ROUTE 1 mène à ABSTINENCE-VILLE.');
      const side = !blocked(n.x - 1, n.y) ? 'left' : 'right';
      await npcWalk(n, side, 1); n.dir = 'down';
    }
  }
  async function trainerSpot(n) {
    sfx('alert'); n.bang = true; await wait(40); n.bang = false;
    const [dx, dy] = DIRS[n.dir];
    let steps = 0; while (!(n.x + dx * (steps + 1) === ST.x && n.y + dy * (steps + 1) === ST.y)) steps++;
    await npcWalk(n, n.dir, steps);
    ST.dir = OPP[n.dir];
    await n.talk(n);
  }
  function duel(title, pic, team, opts = {}) {
    return battle({ trainer: Object.assign({ name: title, spr: trainerPic(pic), team: team.map(([s, l]) => makeMon(s, l)) }, opts) });
  }
  async function talkPetitCoomer() {
    if (ST.flags.ctAnus) return say('PETIT COOMER : Il faut être courageux pour être dresseur.');
    await say('PETIT COOMER : Tu es un vrai dresseur ? Tiens, j\'ai ramassé ça par terre, ça pourrait te servir.');
    ST.flags.ctAnus = true; ST.bag.ct_anus = (ST.bag.ct_anus || 0) + 1;
    const b = say('{P} reçoit la CT ANUS MAXXING !', { hold: true }); await jingle('item'); pop(await b);
  }
  async function talkOLR() {
    if (ST.flags.olr) return say('OLR : Bismillah, c\'est les ténèbres.');
    await say('OLR : Rien de tel qu\'une bonne randonnée. Dis-moi, tu as déjà eu envie d\'escalader une montagne, toi ?');
    const r = await choice(['Oui, je suis curieux de savoir ce que ça fait !', 'Non, pas vraiment.']);
    if (r === 0) await say('OLR : Je me sens moins seul, ça fait plaisir !'); else await say('OLR : Ça marche !');
    await say('OLR : Rien à voir, mais ça te dirait de faire un petit combat ?');
    const res = await duel('OLR', 'olr', [['moderna', 4], ['rigodrolax', 5]], { prize: 60, win: 'C\'est pas grave. Ce sont des choses qui arrivent !' });
    if (res === 'win') { ST.flags.olr = true; await say('OLR : Wow, t\'es drôlement balèze, toi !'); await say('OLR : Bismillah, c\'est les ténèbres.'); }
  }
  async function talkBonnasse() {
    const F = ST.flags;
    if (F.bonnasse === 'won') return say('BONNASSE : Grrr, j\'adore les hommes puissants.');
    if (!F.badge1) {
      await say('BONNASSE : Salut, on se connaît ?');
      await say('BONNASSE : Ah, tu veux vaincre les champions, la Ligue et devenir le maître Pokheymon ?');
      await say('BONNASSE : Je te souhaite bon courage.');
      return say('{P} : Merci.');
    }
    if (F.bonnasse === 'no') await say('BONNASSE : Alors, t\'as changé d\'avis ?');
    else { await say('BONNASSE : Attends, c\'est le badge d\'arène que je vois là ? T\'es plutôt balèze, toi.'); await say('BONNASSE : Ça te dirait, un petit combat Pokheymon ?'); }
    if (!(await ask('Affronter BONNASSE ?'))) { F.bonnasse = 'no'; return say('BONNASSE : Pas de soucis, mon chou.'); }
    await say('BONNASSE : Super ! KENSHIROOW, à toi de jouer !');
    const r = await duel('BONNASSE', 'bonnasse', [['kenshiroow', 10]], { prize: 150, win: 'C\'est pas grave, mon beau, une prochaine fois peut-être.' });
    if (r === 'win') { F.bonnasse = 'won'; await say('BONNASSE : Grrr, j\'adore les hommes puissants.'); } else F.bonnasse = 'no';
  }
  async function talkMelchior() {
    await say('MELCHIOR : J\'avais autrefois défié ZÉPHYR en duel, mais il m\'a hélas battu.');
    await say('MELCHIOR : Évidemment, j\'accepte ma défaite, mais c\'est une honte pour la ville d\'avoir un champion d\'arène pareil !');
    if (ST.flags.badge1) await say('MELCHIOR : Oh, mais tu as obtenu son badge, bravo !');
  }
  async function talkFleurisse() {
    if (!ST.flags.fleur) {
      ST.flags.fleur = true;
      await say('FLEURISSE : Ma petite-fille a quitté la ville après être devenue célèbre.');
      await say('FLEURISSE : Je ne sais pas si tu as déjà entendu parler d\'elle, elle s\'appelle PANDORA KAAKI.');
    }
    await say('FLEURISSE : Ma petite Pandora me manque parfois...');
    await say('FLEURISSE : Souvent, même.');
  }
  async function talkNougatine() {
    const F = ST.flags; F.noug = F.noug || 0;
    if (F.noug === 0) { F.noug = 1; return say('NOUGATINE : J\'étais censée retrouver mon mari dans la ville, mais à coup sûr il a dû se perdre !'); }
    if (F.noug === 1) { F.noug = 2; await say('NOUGATINE : Pour faire des blagues scato et parler de la bite de son père, y a du monde.'); return say('NOUGATINE : Mais pour être sérieux deux minutes, il n\'y a plus personne !'); }
    return say('NOUGATINE : Les garçons, je vous jure...');
  }
  /* ---------- ARÈNE : sbires et champion ZÉPHYR ---------- */
  async function talkSbire1(n) {
    if (ST.flags.sbire1) return say('SBIRE : J\'ai honte d\'avoir perdu, putain.');
    await say('SBIRE : Hein ? Comment tu as réussi à passer les frontières, toi ? Dégage d\'ici !');
    const r = await duel('SBIRE DE L\'ARÈNE', 'sbire', [['adventforce', 6]], { prize: 70 });
    if (r !== 'win') return;
    ST.flags.sbire1 = true; n.trainer = false;
    await say('SBIRE : J\'ai honte d\'avoir perdu, putain.');
    await walkTo(n, 3, 9); n.dir = 'right';
  }
  async function talkSbire2(n) {
    if (ST.flags.sbire2) return say('SBIRE : Der Champion ZÉPHYR wird sich darum kümmern !!');
    await say('SBIRE : Ich habe Fremde wie dich noch nie gemocht.');
    await say('SBIRE : Verschwinde !');
    const r = await duel('SBIRE DE L\'ARÈNE', 'sbire2', [['kenshiroow', 6], ['adventforce', 7]], { prize: 80 });
    if (r !== 'win') return;
    ST.flags.sbire2 = true; n.trainer = false;
    await say('SBIRE : Der Champion ZÉPHYR wird sich darum kümmern !!');
    await walkTo(n, 5, 5); n.dir = 'left';
  }
  async function talkChamp(n) {
    const F = ST.flags;
    if (F.badge1) return say('ZÉPHYR : Je n\'ai rien à te dire.');
    await say('ZÉPHYR : C\'est toi qui as tabassé mes sbires ?');
    const r = await choice(['Heuu... non...', 'Ouais, et alors ? Qu\'est-ce que tu vas faire ?']);
    if (r === 0) { await say('ZÉPHYR : Décidément, tu es aussi courageux que bienveillant.'); await say('ZÉPHYR : Je vais me faire une joie de t\'écraser.'); }
    else { await say('ZÉPHYR : Les étrangers, je vous jure...'); await say('ZÉPHYR : ...'); await say('ZÉPHYR : Prépare-toi à payer pour ce que tu as fait à mes confrères !'); }
    const res = await duel('CHAMPION ZÉPHYR', 'champ', [['adventforce', 8], ['kenshiroow', 9]], { prize: 300,
      onLose: async () => { await say('ZÉPHYR : Haha, je crois bien que c\'est l\'heure de la remigration.'); await say('ZÉPHYR : Dommage...'); await say('ZÉPHYR : Hahahahahahahahahahahagahahahaha'); } });
    if (res !== 'win') return;
    await say('ZÉPHYR : Pfff...');
    await say('{P} : MÉRITAX.');
    F.badge1 = true; sfx('stat');
    const b = say('ZÉPHYR : Prends ce badge et trace ton chemin...', { hold: true }); await jingle('item'); pop(await b);
    await say('{P} reçoit le BADGE FRONTIÈRE !');
    await say('{P} : Je reste ici autant que je veux, le loser.');
    await say('ZÉPHYR : Oh non, pas vos anglicismes à la con.');
    const r2 = await choice(['Lui mettre une claque humiliante.', 'Bon courage pour la suite.']);
    if (r2 === 0) { sfx('hit'); CUT.shake = 10; n.dir = 'left'; await wait(20); n.dir = 'down'; await say('ZÉPHYR : Putain, l\'enfoiré...'); }
    else await say('ZÉPHYR : Merci...');
  }
  /* ---------- JEAN-SPRING, GILBERT et la prison ---------- */
  async function talkJeanSpring(n) {
    const F = ST.flags;
    if (F.js === 'free') {
      await say('JEAN-SPRING : Hein ! Mais qu\'est-ce que tu fais là !');
      F.js = 'centre'; n.wander = null;
      await walkTo(n, 8, 12, 5); await npcWalk(n, 'up', 1, 5); sfx('door'); n.hidden = true;
      return;
    }
    if (F.js === 'A' || F.js === 'B') return say('JEAN-SPRING : J\'ai hâte que le remake arrive, bordelent.');
    await say('JEAN-SPRING : Salut à toi ! Dis-moi, t\'as pas hâte que le remake de Majora\'s Mask arrive ?');
    const r = await choice(['Oui, c\'est le meilleur jeu du monde !', 'Ouais, ça a l\'air cool.', 'Sortir sa queue devant lui.']);
    if (r === 0) {
      F.js = 'A';
      await say('JEAN-SPRING : Attends, tu adores ce jeu toi aussi ?! Trop bien !');
      ST.bag.collector = (ST.bag.collector || 0) + 1;
      const b = say('{P} reçoit un COMPTE COLLECTOR !', { hold: true }); await jingle('item'); pop(await b);
      await say('JEAN-SPRING : C\'est la famille qui offre !');
      return say('C\'est un objet à tenir : donne-le à un Pokheymon depuis le SAC.');
    }
    if (r === 1) { F.js = 'B'; return say('JEAN-SPRING : Ouais, et pas qu\'un peu !'); }
    // option C
    F.js = 'C'; n.wander = null; n.mv = null; n.ox = n.oy = 0; n.dir = OPP[ST.dir];
    await fadeTo(1, 16); sfx('exhib'); await wait(70);
    await say('JEAN-SPRING : Putain, espèce de gros dégueulasse, j\'appelle les flics !');
    await wait(30);
    const g = spawn('gilbert', 'gilbert', 5, 22, 'down');
    await fadeTo(0, 16);
    await walkTo(g, ...nearHero(), 7); faceTo(g, ST.x, ST.y); heroFace(g.x, g.y);
    await say('GILBERT : Monsieur, je vous arrête pour exhibitionnisme.');
    await say('{P} : Tu vas surtout arrêter de me casser les couilles.');
    const res = await duel('AGENT GILBERT', 'gilbert', [['adventforce', 6], ['lemmancheur', 7]], { prize: 120, noPenalty: true });
    F.gilbert = true;
    if (res === 'win') {
      faceTo(g, n.x, n.y);
      await say('GILBERT : Je suis désolé, monsieur, j\'ai été vaincu...');
      await say('JEAN-SPRING : Vous me décevez.');
      await say('GILBERT : Je suis désolé... Bon courage.');
      await walkTo(g, 5, 22, 7); despawn(g);
      await say('JEAN-SPRING : Quelle vie de merde, bordelent.');
      F.js = 'centre'; await walkTo(n, 8, 12, 8); await npcWalk(n, 'up', 1); sfx('door'); n.hidden = true;
      return;
    }
    await say('GILBERT : C\'est ça, de ne pas respecter la loi.');
    await say('GILBERT : Et accessoirement, d\'être un gros crasseux.');
    await say('JEAN-SPRING : Embarquez-le !');
    await say('GILBERT : Tout de suite !');
    await prisonScene();
  }
  function nearHero() {
    for (const d of ['down', 'left', 'right', 'up']) { const [dx, dy] = DIRS[d], x = ST.x + dx, y = ST.y + dy; if (!blocked(x, y)) return [x, y]; }
    return [ST.x, ST.y + 1];
  }
  async function prisonScene() {
    const F = ST.flags;
    await fadeTo(1, 20); stopSong(); await wait(30);
    loadMap('prison', 2, 3, 'right');
    const gil = NPCS.find((o) => o.id === 'gilbert'), door = NPCS.find((o) => o.id === 'door');
    gil.hidden = true;
    const pablo = spawn('pablo', 'pablo', 5, 3, 'left');
    VIEW.tilt = -0.14; VIEW.zoom = 1.35; CUT.cam = [3.5 * 16 + 8, 3 * 16 + 8];
    ST.signT = 0;
    await wait(20); await fadeTo(0, 24);
    CUT.pace = true;
    const pacing = (async () => { let k = 0; while (CUT.pace) { await npcWalk(pablo, k % 2 ? 'right' : 'left', 2, 14); k++; if (CUT.pace) { pablo.dir = 'down'; await wait(24); } } })();
    await say('PABLO : T\'as fini ici comment, toi ?');
    await say('{P} : Je me suis exhibé devant un mec dans la rue.');
    await say('PABLO : Putain de taré.');
    await say('PABLO : Perso, j\'ai passé une sale journée, le patron a passé son temps à me crier dessus.');
    await say('PABLO : Je suis rentré agacé et j\'ai croisé un type aux cheveux rouges qui m\'a parlé d\'un projet de censure.');
    await say('PABLO : Je lui ai dit que j\'en avais rien à battre et c\'est vite parti en combat Pokheymon.');
    await say('PABLO : Il n\'a fait qu\'une bouchée de mon équipe.');
    await say('{P} : Mais en quoi ça justifie que tu aies fini ici ?');
    await say('PABLO : Il a dit que son organisation est en contact direct avec le service de police.');
    await say('PABLO : Il a appelé la police et, sans Pokheymon pour me défendre, j\'étais déjà foutu.');
    await say('{P} : Je vois... J\'espère qu\'on sortira vite.');
    await say('PABLO : Je sais pas si c\'est une bonne chose qu\'un fou comme toi se retrouve en liberté.');
    await say('PABLO : Mais t\'as l\'air sympa malgré tout, même si t\'es carrément zinzin.');
    CUT.pace = false; await pacing;
    await fadeTo(1, 24);
    VIEW.tilt = 0; VIEW.zoom = 1; CUT.cam = null;
    pablo.x = 4; pablo.y = 3; pablo.dir = 'left'; ST.dir = 'right';
    gil.hidden = false; gil.x = 3; gil.y = 6; gil.dir = 'up';
    healAll();
    await wait(30);
    await say('Plusieurs nuits plus tard...');
    music('town'); await fadeTo(0, 20);
    sfx('door'); door.hidden = true;
    await say('GILBERT : Vous deux, vous êtes libres. Alors tenez-vous à carreau.');
    await walkTo(gil, 11, 3, 8); gil.dir = 'left';
    await say('Ton équipe a été soignée pendant les nuits en prison.');
    faceTo(pablo, ST.x, ST.y); heroFace(pablo.x, pablo.y);
    await say('PABLO : Enfin ! Avant de partir, un petit combat pour fêter ça ?');
    const r = await choice(['Oui, pourquoi pas !', 'Non.']);
    if (r === 0) {
      await say('PABLO : T\'as du cran, j\'aime bien !');
      const res = await duel('PABLO', 'pablo', [['broxo', 7], ['cacadeteen', 8]], { prize: 120, noPenalty: true });
      if (res !== 'win') healAll();
      await say(res === 'win' ? 'PABLO : Waouh, t\'es vachement balèze comme type ! T\'es aussi fort que fou, on dirait.' : 'PABLO : C\'était un beau match !');
      await say('PABLO : Merci de m\'avoir tenu compagnie.');
    } else await say('PABLO : Pas de soucis, mec ! Merci de m\'avoir tenu compagnie.');
    await say('PABLO : Avant de partir, prends ça :');
    ST.bag.ct_rageux = (ST.bag.ct_rageux || 0) + 1;
    const b = say('{P} reçoit la CT RAGEUX !', { hold: true }); await jingle('item'); pop(await b);
    await say('PABLO : À la prochaine, peut-être !');
    await walkTo(pablo, 9, 8, 7); sfx('door'); despawn(pablo);
    F.prison = 'done'; F.js = 'free';
  }
  /* ---------- cinématique d'ouverture : SUUMAS contre JESUS ---------- */
  async function openingScene() {
    const F = ST.flags; F.opening = true;
    stopSong();
    const suumas = spawn('suumas', 'suumas', 13, 10, 'right'), jesus = spawn('jesus', 'jesus', 17, 10, 'left');
    await wait(20);
    await panCam(15 * 16 + 8, 10 * 16, 40);
    await say('SUUMAS : Vous avez obtenu bien trop de libertés...');
    await say('SUUMAS : Votre présence est une véritable nuisance pour le pays, et nous allons changer ça.');
    await say('JESUS : Ah oui ? On va voir ça, mon grand !');
    music('trainer');
    const cad = await monOut('cadavreroti', 14, 10), chat = await monOut('chattemoustache', 16, 10);
    await say('SUUMAS : CADAVREROTI, utilise Chaleur suprême !', { wait: 30 });
    await shoot(cad, chat, '#ff8020');
    await say('JESUS : CHATTEMOUSTACHE, attaque Cyprine glaciale !', { wait: 30 });
    await shoot(chat, cad, '#a0e8ff');
    // les habitants se rassemblent
    const spots = [[14, 8], [16, 8], [12, 12], [14, 12], [18, 12]];
    const crowd = ['celestin', 'caro', 'mohammed', 'vil1', 'vil2'].map((id) => NPCS.find((o) => o.id === id)).filter(Boolean);
    const home = crowd.map((n) => [n.x, n.y, n.dir]);
    await Promise.all(crowd.map((n, i) => walkTo(n, spots[i][0], spots[i][1], 7).then(() => faceTo(n, 15, 10))));
    await say('SUUMAS : Vous avez fait bien trop de dégâts ! La censure sera entièrement méritée !');
    await say('SUUMAS : CADAVRE, utilise Chiasse brûlante !', { wait: 30 });
    await shoot(cad, chat, '#8a5a2a', 3);
    await say('JESUS : MOUSTACHE, lance Cyprine glaciale à nouveau !', { wait: 30 });
    await shoot(chat, cad, '#a0e8ff', 3);
    sfx('gasp'); for (const n of crowd) n.bang = true; await wait(40); for (const n of crowd) n.bang = false;
    // le professeur s'interpose
    stopSong();
    await say('??? : ARRÊTEZ !');
    const prof = spawn('profc', 'prof', 6, 15, 'down');
    await walkTo(prof, 15, 10, 6); prof.dir = 'left';
    await say('HARDMOINE : Si vous avez des différends, allez régler ça autre part !');
    await say('SUUMAS : Pff, ici ou ailleurs ça ne change rien, bande de minables.');
    await say('JESUS : C\'est l\'une des rares fois où je suis d\'accord avec toi, Suumas. Profite bien.');
    await say('JESUS : Que ce soit ici ou autre part, je suis toujours prêt à te mettre la misère.');
    await say('SUUMAS : Alors ce sera ici !');
    prof.gun = true; sfx('cock'); CUT.shake = 6;
    await wait(30);
    await say('JESUS : Oula, doucement...');
    await say('SUUMAS : ...');
    await say('HARDMOINE : Encore une seule attaque et j\'appuie sur la gâchette, enculé. T\'as bien compris ou t\'as besoin de la mise en pratique ?');
    await say('SUUMAS : Je me casse.');
    await monIn(cad);
    await walkTo(suumas, 12, 0, 7); despawn(suumas);
    prof.gun = false; prof.dir = 'right';
    await say('JESUS : T\'y es allé un peu fort, le vieux. Cela dit, c\'était mérité.');
    await say('HARDMOINE : La prochaine fois, je lui apprends les bonnes manières directement.');
    await say('HARDMOINE : Les balles dans la tête feront office de leçon.');
    await walkTo(prof, 6, 15, 7); sfx('door'); despawn(prof);
    await say('JESUS : ...');
    await Promise.all(crowd.map((n, i) => (n.id === 'celestin' ? Promise.resolve() : walkTo(n, home[i][0], home[i][1], 7).then(() => (n.dir = home[i][2])))));
    await say('JESUS : On vit vraiment dans une drôle d\'époque...');
    await monIn(chat);
    await walkTo(jesus, 12, 0, 7); despawn(jesus);
    const cel = crowd.find((n) => n.id === 'celestin'); if (cel) { await walkTo(cel, 12, 3, 7); cel.dir = 'down'; }
    await camBack(30);
    music('town');
  }
  /* ---------- ROUTE 2 : embuscade de SUUMAS puis BUFALIKA ---------- */
  async function suumasAmbush() {
    const F = ST.flags; F.ambush = 'started';
    stopSong(); ST.dir = 'right';
    const hx = ST.x, hy = ST.y;
    const s = spawn('suumas', 'suumas', hx + 12, hy, 'left');
    sfx('alert'); await npcWalk(s, 'left', 11, 8);
    await say('SUUMAS : Qu\'est-ce que tu veux, toi ?');
    await say('SUUMAS : Tu as pour projet de devenir le maître Pokheymon ?');
    await say('SUUMAS : Pff... tu fais bien de me le dire. Je vais tuer le projet dans l\'œuf et te faire censurer !');
    const nis = makeMon('nisara', 50); nis.moves = ['pissebrul', 'branleforce', 'branlette'].map((id) => ({ id, pp: 99 }));
    await battle({ trainer: { name: 'SUUMAS', spr: trainerPic('suumas'), team: [nis], rigged: true, hideLv: true, noPenalty: true } });
    stopSong();
    await say('SUUMAS : C\'est toujours un plaisir d\'écraser un minable dans ton genre.');
    await say('SUUMAS : Parfois, quand je vois vos gueules d\'ahuris, je suis bien content que vous n\'ayez bientôt plus le droit de parole.');
    s.phone = true; sfx('phone'); await wait(40);
    await say('SUUMAS : Oui, j\'ai besoin d\'une intervention poli...');
    const bu = spawn('bufalika', 'bufalika', hx + 13, hy, 'left');
    await npcWalk(bu, 'left', 8, 4);
    await say('BUFALIKA : Arrête-toi !');
    s.dir = 'right';
    await say('SUUMAS : ...');
    await say('BUFALIKA : Alors comme ça, on joue au jeu du chat et de la souris ?');
    await say('GILBERT (au téléphone) : Suumas, tout va bien ?');
    await say('SUUMAS : Je semble être tombé sur un gros morceau, mais je devrais pouvoir me débrouiller seul.');
    s.phone = false;
    await say('BUFALIKA : C\'est bien honorable de ta part, Suumas.');
    const cad = await monOut('cadavreroti', hx + 2, hy), cino = await monOut('cinossonic', hx + 4, hy);
    music('trainer');
    s.phone = true;
    await say('GILBERT (au téléphone) : Suumas, ne tente pas le diable ! Attends notre intervention, nous arrivons bientôt !');
    s.phone = false;
    await say('BUFALIKA : CINOSSONIC, Cash Putain !');
    await say('CINOSSONIC : CASH CASH DANS LE CALLEBAR !', { wait: 30 });
    await shoot(cino, cad, '#f0f0e0', 4);
    await say('SUUMAS : CADAVREROTI, utilise Biffle royale !');
    await say('CADAVREROTI : Gngngngngn...', { wait: 30 });
    await shoot(cad, cino, '#d070a8', 2);
    await say('BUFALIKA : Tu n\'en as pas marre d\'être le petit toutou de Webedia, Suumas ?');
    await say('SUUMAS : DE GRÉ OU DE FORCE, LA CENSURE VAINCRA !!!');
    await say('SUUMAS : CADAVRE ! Chaleur suprême !', { wait: 30 });
    await shoot(cad, cino, '#ff8020', 3);
    await say('{P} : (Décidément, ils sont vachement forts... Comment ont-ils pu atteindre ce niveau-là ??!)');
    await fadeTo(1, 30);
    CUT.mons.length = 0; despawn(s); despawn(bu); F.ambush = true;
    await wait(40); stopSong(); music('town'); await fadeTo(0, 20);
    await say('Suumas et Bufalika ont disparu... Ton équipe est K.O. Mieux vaut retourner au CENTRE POKHEYMON.');
  }
  /* ---------- CAROLINE : scénario Sexfriend (à chaque retour chez elle) ---------- */
  async function carolineRepeat() {
    await say('CAROLINE : Salut, mon beau, t\'as besoin de te détendre ?');
    await say('CAROLINE : Laisse tomber la pression, je vais m\'occuper de toi.');
    await fadeTo(1, 30); sfx('slurp'); await wait(60); sfx('slurp'); await wait(50);
    const b = say('Un peu plus tard...', { hold: true }); await wait(60); pop(await b);
    await fadeTo(0, 30);
    await say('CAROLINE : Je suis contente que tu aies apprécié.');
  }
  /* ---------- objets à tenir et CT ---------- */
  async function equipItem(id) {
    const i = await partyScreen('item', `Donner ${ITEMS[id].n} à quel Pokheymon ?`); if (i < 0) return;
    const m = ST.party[i];
    if (m.held) { ST.bag[m.held] = (ST.bag[m.held] || 0) + 1; await say(`${m.name} rend ${ITEMS[m.held].n}.`); }
    m.held = id; ST.bag[id]--; sfx('stat'); await say(`${m.name} tient maintenant : ${ITEMS[id].n}.`);
  }
  async function teachCT(id) {
    const it = ITEMS[id], i = await partyScreen('item', `Apprendre ${MOVES[it.ct].n} à qui ?`); if (i < 0) return;
    const m = ST.party[i];
    if ((it.onlyF && m.g !== 'f') || (it.onlySp && m.sp !== it.onlySp)) return say(`${m.name} ne peut pas apprendre cette capacité.`);
    await learnMove(m, it.ct);
  }
  // sélecteur de quantité (boutique)
  function qtyPicker(it) {
    return new Promise((res) => {
      const max = Math.max(1, Math.min(99, Math.floor(ST.money / it.price)));
      const o = {
        kind: 'qty', q: 1,
        draw() {
          menuBox(120, 70, 132, 70);
          txt(it.n, 186, 78, { align: 'center' });
          txt(`x ${String(this.q).padStart(2, '0')}`, 186, 98, { align: 'center', size: 14 });
          txt(`Total : ${this.q * it.price} €`, 186, 124, { align: 'center', size: 10, c: 'gy3' });
          dsBox(0, 144, 256, 48); txt(`Argent : ${ST.money} €`, 16, 152);
          txt(it.ball ? '1 RSAball offerte toutes les 10 Pokheyballs !' : 'Haut/Bas : ±1   Gauche/Droite : ±10', 16, 169, { size: 10, c: 'gy3' });
        },
        drawBottom() {
          bgPattern('#e8eef8', '#dbe4f2');
          const btn_ = (x, y, w, l, fn, c = ['#4a80e0', '#2a50a0', '#90b8ff']) => bigBtn(x, y, w, 40, l, c[0], c[1], c[2], fn, 12);
          btn_(8, 20, 56, '-10', () => (this.q = clamp(this.q - 10, 1, max))); btn_(70, 20, 56, '-1', () => (this.q = clamp(this.q - 1, 1, max)));
          btn_(132, 20, 56, '+1', () => (this.q = clamp(this.q + 1, 1, max))); btn_(194, 20, 56, '+10', () => (this.q = clamp(this.q + 10, 1, max)));
          btn_(28, 90, 200, 'ACHETER', () => { pop(this); res(this.q); }, ['#4cb050', '#2a7a30', '#90e090']);
          btn_(68, 142, 120, 'ANNULER', () => { pop(this); res(0); }, ['#e05050', '#a02c2c', '#f88a8a']);
        },
        update() {
          if (hit('up')) this.q = clamp(this.q + 1, 1, max); if (hit('down')) this.q = clamp(this.q - 1, 1, max);
          if (hit('right')) this.q = clamp(this.q + 10, 1, max); if (hit('left')) this.q = clamp(this.q - 10, 1, max);
          if (hit('a')) { sfx('blip'); pop(this); res(this.q); } else if (hit('b')) { sfx('blip'); pop(this); res(0); }
        },
      };
      push(o);
    });
  }
  async function talkShop(ids) {
    await say('VENDEUR : Bienvenue ! Qu\'est-ce qu\'il te faut ?');
    for (;;) {
      const label = (id) => (ITEMS[id].once && ST.flags['bought_' + id] ? `${ITEMS[id].n} — épuisé` : `${ITEMS[id].n} — ${ITEMS[id].price} €`);
      const r = await menu([...ids.map((id) => () => label(id)), 'RETOUR'], {
        x: 96, y: 6, w: 156, cancel: true,
        under: (s) => { menuBox(4, 6, 88, 24); txt(`${ST.money} €`, 48, 13, { align: 'center' }); dsBox(0, 144, 256, 48); wrap(ids[s] ? ITEMS[ids[s]].d : 'Quitter la boutique.', 222, 10).slice(0, 2).forEach((l, i) => txt(l, 16, 152 + i * 16, { size: 10 })); },
      });
      if (r < 0 || r === ids.length) break;
      const id = ids[r], it = ITEMS[id];
      if (it.once && ST.flags['bought_' + id]) { await say('VENDEUR : Désolé, c\'était la dernière !'); continue; }
      if (ST.money < it.price) { await say('Tu n\'as pas assez d\'argent !'); continue; }
      const q = it.once ? 1 : await qtyPicker(it);
      if (!q) continue;
      ST.money -= q * it.price; ST.bag[id] = (ST.bag[id] || 0) + q; sfx('stat');
      if (it.once) ST.flags['bought_' + id] = true;
      await say(`Tu achètes ${q} ${it.n}${q > 1 && !it.n.endsWith('s') ? 's' : ''} pour ${q * it.price} €.`);
      if (id === 'ball' && q >= 10) { const g = Math.floor(q / 10); ST.bag.rsa = (ST.bag.rsa || 0) + g; await say(`VENDEUR : Et voilà ${g > 1 ? g + ' RSAballs offertes' : 'une RSAball offerte'} en cadeau !`); }
    }
    await say('Merci, et bon NNN !');
  }
  // choix de réponses (dialogues longs)
  function choice(opts) {
    return new Promise((res) => {
      ctx = cTop;
      const L = opts.map((o) => wrap(o, 214, 10));
      const H_ = L.reduce((s, l) => s + l.length * 12 + 8, 8);
      const y0 = Math.max(2, 140 - H_);
      const o = {
        kind: 'choice', sel: 0,
        rows() { let y = y0 + 6; return L.map((l) => { const r = [y, l.length * 12 + 4]; y += l.length * 12 + 8; return r; }); },
        draw() {
          menuBox(4, y0, 248, H_);
          const R = this.rows();
          L.forEach((l, i) => { if (i === this.sel) rr(10, R[i][0] - 2, 236, R[i][1], 3, '#dfe9ff'); l.forEach((s, j) => txt(s, 26, R[i][0] + j * 12, { size: 10 })); });
          cursor(14, R[this.sel][0] + 1);
        },
        tap(x, y) { const R = this.rows(); R.forEach(([ry, rh], i) => { if (y >= ry - 3 && y <= ry + rh) { this.sel = i; pressed.a = true; } }); },
        update() {
          if (hit('up')) { this.sel = (this.sel + opts.length - 1) % opts.length; sfx('blip'); }
          if (hit('down')) { this.sel = (this.sel + 1) % opts.length; sfx('blip'); }
          if (hit('a')) { sfx('blip'); pop(this); res(this.sel); }
        },
      };
      push(o);
    });
  }
  /* =====================================================================
     CAROLINE (PNJ à embranchements)
     états : undefined → 'A' (gentil) | 'B' (méchant → 'gone')
             'A' + glace → 'invite1' → 'hello' | maison : 'friend' | 'sex' | 'locked'
     ===================================================================== */
  const CARO_HOME = () => ['friend', 'sex'].includes(ST.flags.caro);
  async function talkCaroline(n) {
    const F = ST.flags, c = F.caro;
    if (!c) {
      await say('CAROLINE : Je ne suis qu\'une femme sans importance.');
      const r = await choice(['Ne dites pas ça, j\'espère que ça ira pour vous.', 'Oui et en plus walled ahiii']);
      if (r === 0) { F.caro = 'A'; return say('CAROLINE : Mouais...'); }
      F.caro = 'B'; F.caroB2 = true; return say('CAROLINE : Dégage de là, pauvre tâche.');
    }
    if (c === 'B') return say('CAROLINE : Va-t\'en.');
    if (c === 'A') {
      if (!(ST.bag.glace > 0)) return say('CAROLINE : ...');
      if (!(await ask('Lui donner la glace ?'))) return say('CAROLINE : ...');
      ST.bag.glace--;
      await say('CAROLINE : C\'est pour moi ? C\'est vraiment sympa, merci ! Tu t\'appelles comment ?');
      await say('{P} : {P}.');
      await say('CAROLINE : Enchantée, {P} ! Moi c\'est Caroline ! Je ne m\'y attendais pas, mais tu m\'as mise de bonne humeur.');
      await say('CAROLINE : Tu veux venir chez moi ?');
      return carolineInvite(n, false);
    }
    if (c === 'invite1') { await say('CAROLINE : Salut, ça va ? Ça te plairait de venir chez moi ?'); return carolineInvite(n, true); }
    if (c === 'hello') return say('CAROLINE : Salut, ça va ?');
    if (c === 'friend') return say(F.caroLeft ? 'CAROLINE : Coucou ! Ça fait plaisir de te voir.' : 'CAROLINE : Ça me fait super plaisir de t\'avoir vu.');
    if (c === 'sex') return say('CAROLINE : Je suis contente que tu aies apprécié.');
  }
  async function carolineInvite(n, second) {
    const r = await choice(['Je suis un peu pressé, mais une prochaine fois peut-être !', 'Oui, pourquoi pas !']);
    if (r === 0) { ST.flags.caro = second ? 'hello' : 'invite1'; return say('CAROLINE : Pas de soucis.'); }
    await say('CAROLINE : Super ! Suis-moi, c\'est juste à côté.');
    await walkTogether(n, pathTo(n, CARO_DOOR[0], CARO_DOOR[1]));
    sfx('door'); await fadeTo(1, 12);
    loadMap('caro', 4, 5, 'up');
    NPCS.push({ id: 'caro', spr: 'caroline', x: 5, y: 3, dir: 'down', talk: talkCaroline });
    await wait(6); await fadeTo(0, 12);
    await carolineHouseScene(NPCS.find((q) => q.id === 'caro'));
  }
  // chemin de Caroline jusqu'à sa porte (le joueur la suit)
  function pathTo(n, tx, ty) {
    const m = curMap(), key = (x, y) => `${x},${y}`, prev = { [key(n.x, n.y)]: null }, q = [[n.x, n.y]];
    while (q.length) {
      const [x, y] = q.shift(); if (x === tx && y === ty) break;
      for (const d of ['up', 'down', 'left', 'right']) {
        const [dx, dy] = DIRS[d], nx = x + dx, ny = y + dy, k = key(nx, ny);
        if (k in prev) continue;
        const t = gAt(m, nx, ny), door = nx === tx && ny === ty;
        if (!door && (t == null || t === '~' || m.solid.has(k) || (nx === ST.x && ny === ST.y) || NPCS.some((o) => o !== n && !o.hidden && o.x === nx && o.y === ny))) continue;
        prev[k] = [x, y, d]; q.push([nx, ny]);
      }
    }
    const path = []; let k = key(tx, ty); if (!(k in prev)) return [];
    while (prev[k]) { const [x, y, d] = prev[k]; path.unshift(d); k = key(x, y); }
    return path;
  }
  async function walkTogether(n, path) {
    for (const d of path) {
      const ox = n.x, oy = n.y, [dx, dy] = DIRS[d];
      const pdx = Math.sign(ox - ST.x), pdy = pdx ? 0 : Math.sign(oy - ST.y);
      ST.dir = pdx ? (pdx > 0 ? 'right' : 'left') : pdy > 0 ? 'down' : 'up'; n.dir = d;
      await anim(8, (t) => { n.ox = dx * 16 * t; n.oy = dy * 16 * t; n.walkF = t > 0.3 && t < 0.9 ? 1 : 0; P.mx = pdx * 16 * t; P.my = pdy * 16 * t; P.moving = t < 1 ? 8 : 0; });
      n.x += dx; n.y += dy; n.ox = n.oy = 0; n.walkF = 0; ST.x += pdx; ST.y += pdy; P.mx = P.my = 0; P.moving = 0; P.step++;
    }
  }
  async function carolineKickOut() {
    await say('Caroline te met dehors et claque la porte.');
    sfx('door'); await fadeTo(1, 12);
    ST.flags.caro = 'locked'; loadMap('town', CARO_DOOR[0], CARO_DOOR[1] + 1, 'down');
    await wait(6); await fadeTo(0, 12);
    await say('La porte est verrouillée. Caroline restera cloîtrée chez elle.');
  }
  async function carolineHouseScene(n) {
    const F = ST.flags;
    await say('CAROLINE : Dis-moi, t\'as des objectifs ou des passions dans la vie ?');
    const r = await choice(['Oui, prendre soin de jolies femmes comme vous.', 'J\'ai pour ambition de vaincre tous les champions, la Ligue, et devenir le plus puissant dresseur de kheys.', 'Si chier par terre représentait une musique, ton parquet manquerait un peu de symphonie.']);
    if (r === 0) {
      await say('CAROLINE : *rougit*...'); await say('...');
      await say('CAROLINE : C\'est flatteur, mais je ne suis qu\'une vieille de 46 ans.');
      const r2 = await choice(['Une belle fleur de 46 ans qui n\'est pas prête de faner, on dirait ;)', 'Ah non mais moi j\'adorerais avoir ma granny de poche.']);
      if (r2 === 0) {
        await say('CAROLINE : *rougit*'); await say('...'); await say('...');
        await say('Caroline s\'approche de toi...');
        await fadeTo(1, 30); sfx('slurp'); await wait(50); sfx('slurp');
        const b = say('Un peu plus tard...', { hold: true }); await wait(80); pop(await b);
        await fadeTo(0, 30);
        await say('CAROLINE : Ça t\'a fait du bien, {P} ?');
        await say('{P} : Oui, beaucoup ! Tu t\'y prends très bien.');
        await say('CAROLINE : Merci, je suis contente. Ça m\'a fait plaisir de le faire, tu le mérites, tu sais.');
        F.caro = 'sex'; sfx('stat');
        await say('Scénario « Sexfriend » débloqué !');
        await say('CAROLINE : Super ! Ça m\'a vraiment fait plaisir, merci à toi ! Repasse quand tu veux, mon chou ;)');
        return;
      }
      await say('CAROLINE : Ah... sympa...');
      await say('{P} : Les mamies, ça m\'a toujours donné une trique des enfers.');
      await say('CAROLINE : Pff...');
      return carolineKickOut();
    }
    if (r === 2) {
      await say('CAROLINE : Attends, quoi ??');
      await say('{P} : Je te chie à la gueule, connasse.');
      await say('CAROLINE : Pff...');
      return carolineKickOut();
    }
    await say('CAROLINE : Trop bien ! Je te souhaite d\'y arriver !');
    await say('{P} : Merci !');
    await say('CAROLINE : Tu veux une tisane, {P} ?');
    await say('{P} : Oui, pourquoi pas !');
    await npcWalk(n, 'right', 2); await wait(30); await npcWalk(n, 'left', 2); n.dir = 'down';
    await say('CAROLINE : Voilà, attention c\'est chaud.');
    await say('{P} : Merci, c\'est gentil ! Tu vois que t\'as des qualités ! Tu veux me parler un peu de ta vie ?');
    await say('CAROLINE : J\'ai une vie assez triste dans l\'ensemble. Je n\'ai jamais vraiment eu d\'amis, et je regardais les autres vivre à ma place.');
    await say('CAROLINE : J\'espère que je ne plombe pas l\'ambiance...');
    await say('{P} : Oh non, ne t\'en fais pas ! Tu sais que tu n\'es plus seule maintenant.');
    await say('CAROLINE : Merci beaucoup, {P}. Je ne sais pas si tu étais seul, mais désormais tu as une nouvelle amie !');
    F.caro = 'friend'; sfx('stat');
    await say('Scénario « Amitié » débloqué !');
    await say('CAROLINE : Dis-moi, {P}... tu es heureux dans la vie ?');
    const r3 = await choice(['Plutôt oui, je me sens globalement chanceux et j\'aime ma vie.', 'Non. Un peu comme toi, je vois la vie défiler sans réellement avoir la sensation d\'en profiter.']);
    if (r3 === 0) {
      await say('CAROLINE : Trop bien alors ! Je me sens déjà un peu plus heureuse maintenant. Merci d\'avoir passé du temps avec moi.');
      await say('{P} : Merci à toi, Caroline, c\'était pas mal du tout !');
    } else {
      await say('CAROLINE : Au moins, on se comprend entre compagnons d\'infortune. J\'espère que ta présence ici t\'aura quelque peu réconforté.');
      await say('{P} : Oui, c\'était sympa ! J\'ai beaucoup aimé !');
      await say('CAROLINE : Tu peux repasser quand tu veux !');
      await say('{P} : Ça sera avec plaisir !');
    }
    F.caroGift = true; // panier de fruits devant la première arène (quand elle existera)
  }
  /* =====================================================================
     MENUS ET ÉCRANS
     ===================================================================== */
  async function saveFlow() { if (await ask('Sauvegarder la partie ?')) { save(); sfx('stat'); await say('{P} a sauvegardé la partie.'); } }
  async function startMenu() {
    let sel = 0;
    for (;;) {
      const items = ['POKHEYDEX', 'POKHEYMON', 'SAC', ST.name, 'SAUVER', () => `SON : ${AU.on ? 'OUI' : 'NON'}`, 'QUITTER'];
      const r = await menu(items, { x: 150, y: 2, w: 104, sel, gap: 18 });
      if (r < 0) return;
      sel = r;
      if (r === 0) await dexScreen();
      else if (r === 1) { if (ST.party.length) await partyScreen('view'); else await say('Tu n\'as aucun Pokheymon.'); }
      else if (r === 2) await bagScreen(false);
      else if (r === 3) await cardScreen();
      else if (r === 4) await saveFlow();
      else if (r === 5) setSound(!AU.on);
      else if (r === 6) { if (await ask('Sauvegarder avant de quitter ?')) save(); closeOverlay(); return; }
    }
  }
  function panelBg(title, c1 = '#5a8ad8', c2 = '#4a7ac8') {
    fill(c1, 0, 0, W, H); ctx.fillStyle = hex(c2); for (let x = -H; x < W; x += 12) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + H, H); ctx.lineTo(x + H + 5, H); ctx.lineTo(x + 5, 0); ctx.fill(); }
    if (title) { fill('ol', 0, 0, W, 20); txt(title, 8, 4, { c: 'white', sh: 'gy4' }); }
  }
  async function dexScreen() {
    let sel = 0;
    for (;;) {
      const items = DEX_ORDER.map((k) => { const sp = SPECIES[k]; return `No.${String(sp.no).padStart(3, '0')}  ${ST.dex.seen[k] ? sp.n : '?????'}`; });
      const r = await menu([...items, 'RETOUR'], { x: 120, y: 26, w: 132, sel, under: (s_) => {
        panelBg('POKHEYDEX', '#d84848', '#c83c3c');
        txt(`Vus ${Object.keys(ST.dex.seen).length}   Pris ${Object.keys(ST.dex.caught).length}`, W - 8, 4, { c: 'white', sh: 'gy4', align: 'right', size: 10 });
        rr(6, 26, 108, 112, 8, '#e0f0d0', 'ol');
        DEX_ORDER.forEach((k2, i) => { if (ST.dex.caught[k2]) ctx.drawImage(SPR.ballS, 236, 33 + i * 16); });
        const k = DEX_ORDER[s_];
        if (k && ST.dex.seen[k]) drawMonIn(k, 8, 28, 104, 104); else if (k) txt('?', 60, 70, { align: 'center', size: 18, c: 'gy3' });
      } });
      if (r < 0 || r === DEX_ORDER.length) return;
      sel = r; const k = DEX_ORDER[r];
      if (!ST.dex.seen[k]) { await say('Ce Pokheymon n\'a pas encore été rencontré.'); continue; }
      await dexEntry(k);
    }
  }
  async function dexEntry(k) {
    const sp = SPECIES[k], caught = ST.dex.caught[k];
    await fullScreen(() => {
      panelBg('POKHEYDEX', '#d84848', '#c83c3c');
      rr(8, 26, 240, 160, 6, 'ui1', 'ol');
      rr(14, 32, 84, 84, 6, '#e0f0d0', 'gy2'); drawMonIn(k, 15, 33, 82, 82);
      txt(`No.${String(sp.no).padStart(3, '0')}  ${sp.n}`, 106, 38, { size: 12 }); txt(sp.cat, 106, 56, { c: 'gy3', size: 10 });
      typeTag(sp.type, 106, 72);
      txt(`Taille ${sp.taille}    Poids ${sp.poids}`, 106, 92, { size: 10 });
      if (caught) ctx.drawImage(SPR.ball, 226, 38);
      wrap(caught ? sp.dex : 'Attrape-le pour en savoir plus.', 220, 10).forEach((l, i) => txt(l, 18, 124 + i * 14, { size: 10 }));
    });
  }
  // logos des types, maison futuriste et lave (dessinés par Rigodrolax)
  const TYPE_ICON_ORDER = ['PLANTE', 'DDB', 'CHIASSE', 'COOM', 'PISSE', 'FEETS', 'EAU', 'NORMAL', 'PREDATEUR', 'BIFFLE', 'FEU'];
  const TYPEICON_IMG = new Image(); TYPEICON_IMG.src = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAALAAAAAQCAMAAACBdQWCAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAABsUExURaCgoAAAAOCTdTIASeY5QX8zANaelbyKgrxnWgCU//8AAMYAAAB/DqgAAFYsEP///69fVP/YAL+nM62Aee/4/xRbHd10bpNNSfaLSoJwI/+dNf/skX9/fyEAMP7eUqNqVgB+2MSAaOLi4gAAALsIaw0AAAAkdFJOU///////////////////////////////////////////////AFgsDQ0AAAAJcEhZcwAADsMAAA7DAcdvqGQAAAL9SURBVEhLrZWLdtpADEQZHoE4EGqnphBDSOL//8fOSNr12uR1TjuAs9I+dBlkZ9Z/rxl+supGmM/niPEXGi35bP2Q/zkK90zIQdnl4zIj4MmaYRMWGkTswa2wzPkJQQxGQxdWN5nZbIb+7m692XzIXALj/r5YAW2d+R4sFty9oOwPqorJh76vHnhJwlLEtr4ABrb5UOx2RQEKq8dxgrz7/R79er3e/KqbZjJLfQpsuJKlDDYJfUVa/xQyYLc5AxN3WwBXVYy9DYDHCbDxCvhJPyfqW+ICmLwDMXllsX0sXgSzNUQld3nR36wbYFYUbgbGDnxHQGG14pIIKCG6wf3Tk+VRF9OuEfDvEjgs5sDiReUtURkwM8lhlbEVBF7qwsiAsW3bbUvmfGYFviOgZHDhMAvKXvFyylO0OI4PiTeAyUvgIBZvOGzEhK0qAes6OgCHwx8lSHo8LrHkJwNvydtmYOwEXFjMOw7FXUd3RTfMU2jq0+lUpMbAQ098BPws4OcRMLj/cDhoAe0lsEE7MNq2hXgzMDs4d7GOXUmy2H9EI7ZBEumbuuvqTKx6Cdg6WPLo7A1hYgYX0YZ8u8yw7Qn4+HKkXkRswGpf9kRhsAFni60jRnedeTMINLcmcQKOepTib4HLlsiw8+v1aj8ie8GAXwpgIquJdZ7iKhQJawiqeBKPLcapJi5fnQMn3A2f0AqD99W3iFgt4byMjZjlzGDfS1jSxnoaTFi+M7D1cNnB7nBY7A1BZYt5VAkMnLqm45ttrGzw5v8nAfyagUUs3rNPX0Qs3gtj2yxYX0w5sJgDWJPq37QiGxwW41GwQ1OI1p8QLvZD3TVNV9fBu5+/8UVcn3fgVyoSRpx5GZNYEq8BX9NOF9QOBsz8jPWVG76QfYEkTzht4iVumjHh5Pdb8BLYeW3SBNFmXsZEPp+HM0Dky8VjWO9aOgsBrDSBPfmVHD4VyIOQ7jg90fJDDe/79/FTpNxumoRlPJ2SYMCWVg//q1SCRYY6Fv5XeYW+7/u/Jsv0mYToL5UAAAAASUVORK5CYII=';
  const HOUSEF_IMG = new Image(); HOUSEF_IMG.src = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAMAAACdt4HsAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAzUExURQAAAOjo6KCgoAAJPRwvm+LSUZCHh4eHh0lJSeBZWeCRkdgeHmCo6LjI4Njg6Jiw2AAAAHvNAFQAAAARdFJOU/////////////////////8AJa2ZYgAAAAlwSFlzAAAOwwAADsMBx2+oZAAAATtJREFUWEfdlm1vwjAMhEsLa4DC8v9/7fxyrRrH21rnC8ojYYGru/iSSGVo59IEG4wtiME0XacpWD/E4MoEay970EIve6AnGqu97EELveyBnmis9rIHLfSyB3qisfoREVrJw3gbv/B34RQzCUkOA9wLgh5RwY+/KA0Suof1yRigfXx9OwGaJ/RuBNanAml7uBFEf38Qd/BUB7jt8SLI/OlZIAZpWV7vhdAqlBPMHAH5sQJgPRns9VqtwaZ38PTkYAxWPVbeYANPbw3Suj7l3SMGnt4abPN7BvzF6iuDNb9jwL1aX52C6n8x2ClBdQrQuwb/XySJoLgGLjYCOGpQXyQQnQDNPiJ8FwQiQAkCEV4FBybIQ9yA1Zk+HGEG6V2w9S30gNZXgzzMF7TpgQFtD9VyyXhPnkSlUsPk/ANevkMJlmV/dAAAAABJRU5ErkJggg==';
  const LAVA_IMG = new Image(); LAVA_IMG.src = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQBAMAAADt3eJSAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAASUExURV4gAMgwAPAYGPCQAIkgAO/Sp99jB+4AAAAJcEhZcwAADsMAAA7DAcdvqGQAAABqSURBVBjTHY3BDcQgEAO9HZwPKGDdASD+i0QDiZT+WwnEr3lYMzDxx16JSUa53cBx5SIH0q1M90CSuBegPD3XChg55BsY1uSTqNn+TnYo4zMd2L8ieA7joMC1rMu/1mwH+FQ2bXNqJ8H1AqbcEI6MOUfIAAAAAElFTkSuQmCC';
  function applyUserArt() {
    SPR.typeIcon = {};
    if (TYPEICON_IMG.naturalWidth) TYPE_ICON_ORDER.forEach((t, i) => { const c = mk(16, 16); c.getContext('2d').drawImage(TYPEICON_IMG, i * 16, 0, 16, 16, 0, 0, 16, 16); SPR.typeIcon[t] = c; });
    if (HOUSEF_IMG.naturalWidth) { const c = mk(64, 64); c.getContext('2d').drawImage(HOUSEF_IMG, 0, 0); OBJ.houseF = { img: c, tw: 4, th: 4, solid: 'all', door: [1, 3] }; }
    if (LAVA_IMG.naturalWidth) { const c = mk(16, 16); c.getContext('2d').drawImage(LAVA_IMG, 0, 0); T.lava = c; }
  }
  const typeIcon = (t) => SPR.typeIcon && SPR.typeIcon[t];
  function typeTag(t, x, y) { const ic = typeIcon(t), o = ic ? 17 : 0; if (ic) ctx.drawImage(ic, x, y - 2); const c = TYPEC[t] || TYPEC.NORMAL, n = TYPEN[t] || t, w = Math.max(44, tw(n, 9) + 10); rr(x + o, y, w, 13, 3, c[0], c[1]); txt(n, x + o + w / 2, y + 1, { align: 'center', size: 9, c: 'white', sh: c[1] }); return w + o; }
  async function cardScreen() {
    const t = Math.floor(ST.time / 60), h = Math.floor(t / 3600), mn = Math.floor((t % 3600) / 60);
    await fullScreen(() => {
      panelBg('CARTE DE DRESSEUR', '#e0a840', '#d09830');
      rr(10, 28, 236, 150, 8, '#fff6dc', 'd2');
      { const im_ = heroSet().down[0]; ctx.drawImage(im_, 176, 36, im_.width * 2, im_.height * 2); }
      const L = [['NOM', ST.name], ['ARGENT', `${ST.money} €`], ['POKHEYDEX', `${Object.keys(ST.dex.caught).length}`], ['TEMPS DE JEU', `${h}:${String(mn).padStart(2, '0')}`]];
      L.forEach(([a, b], i) => { txt(a, 22, 42 + i * 22, { c: 'gy3', size: 10 }); txt(b, 120, 42 + i * 22); fill('wl2', 20, 56 + i * 22, 160, 1); });
      txt('BADGES', 22, 136, { c: 'gy3', size: 10 }); for (let i = 0; i < 8; i++) { ctx.globalAlpha = i === 0 && ST.flags.badge1 ? 1 : 0.25; ctx.drawImage(SPR.ballS, 22 + i * 18, 152); ctx.globalAlpha = 1; }
      txt(`Pokheymon Version NNN — ${VERSION}`, 128, 164, { align: 'center', size: 8, c: 'gy3' });
    });
  }
  function partyScreen(mode, msg) {
    return new Promise((res) => {
      let swapFrom = -1;
      const slot = (i) => [6 + (i % 2) * 124, 24 + Math.floor(i / 2) * 40];
      const o = {
        kind: 'party', sel: 0,
        draw() {
          panelBg(null, '#4aa860', '#3e9a54');
          for (let i = 0; i < 6; i++) {
            const [x, y] = slot(i), m = ST.party[i];
            if (!m) { rr(x, y, 120, 36, 8, '#3a8a4c'); continue; }
            const on = i === this.sel, ko = m.hp <= 0;
            rr(x, y, 120, 36, 8, i === swapFrom ? '#f8e070' : ko ? '#e8a0a0' : on ? '#d8f4ff' : '#f4f8f0', on ? 'red' : 'ol', on ? 2.5 : 1.5);
            ctx.drawImage(monIcon(m.sp, on), x + 4, y + 5);
            txt(m.name, x + 30, y + 4, { size: 10 }); txt(`N.${m.lv}`, x + 114, y + 4, { size: 9, align: 'right' });
            hpBar(x + 48, y + 18, 66, m.hp, m.max); txt(`${m.hp}/${m.max}`, x + 114, y + 25, { size: 8, align: 'right', c: 'gy4' });
          }
          dsBox(0, 148, 256, 44); txt(swapFrom >= 0 ? 'Échanger avec qui ?' : msg || 'Choisis un Pokheymon.', 18, 163);
        },
        drawBottom() { bgPattern('#e8eef8', '#dbe4f2'); if (mode !== 'forced') bigBtn(60, 70, 136, 50, 'RETOUR', '#4a80e0', '#2a50a0', '#90b8ff', () => { pressed.b = true; }); else txt('Choisis un Pokheymon en haut.', 128, 90, { align: 'center' }); },
        tap(x, y) { for (let i = 0; i < ST.party.length; i++) { const [sx, sy] = slot(i); if (x >= sx && x <= sx + 120 && y >= sy && y <= sy + 36) { this.sel = i; pressed.a = true; return; } } },
        update() {
          const n = ST.party.length;
          if (hit('up')) { this.sel = (this.sel + n - 2 + n) % n; sfx('blip'); }
          if (hit('down')) { this.sel = (this.sel + 2) % n; sfx('blip'); }
          if (hit('left') || hit('right')) { this.sel = this.sel ^ 1; if (this.sel >= n) this.sel = n - 1; sfx('blip'); }
          if (hit('b')) { sfx('blip'); if (swapFrom >= 0) { swapFrom = -1; return; } if (mode !== 'forced') { pop(this); res(-1); } return; }
          if (!hit('a')) return;
          sfx('blip');
          if (swapFrom >= 0) { const p = ST.party; [p[swapFrom], p[this.sel]] = [p[this.sel], p[swapFrom]]; swapFrom = -1; return; }
          if (mode === 'view') {
            const self = this;
            run(async () => { const r = await menu(['RÉSUMÉ', 'ORDRE', 'OBJET', 'RETOUR'], { x: 170, y: 52, w: 82 }); const m = ST.party[self.sel]; if (r === 0) await summary(m); else if (r === 1) swapFrom = self.sel; else if (r === 2) { if (!m.held) await say(`${m.name} ne tient aucun objet.`); else if (await ask(`Reprendre ${ITEMS[m.held].n} ?`)) { ST.bag[m.held] = (ST.bag[m.held] || 0) + 1; await say(`Tu reprends ${ITEMS[m.held].n}.`); m.held = null; } } });
            return;
          }
          pop(this); res(this.sel);
        },
      };
      push(o);
    });
  }
  function statusTag(st, x, y) {
    if (!st) return;
    const d = { burn: ['BRÛ', '#e05030'], virus: ['VIR', '#7a40c0'] }[st]; if (!d) return;
    rr(x, y, 24, 11, 3, d[1]); txt(d[0], x + 12, y + 1, { align: 'center', size: 8, c: 'white', sh: false });
  }
  async function summary(m) {
    const sp = SPECIES[m.sp], tl = TALENTS[sp.talent];
    await new Promise((res) => {
      const o = {
        kind: 'full',
        draw() {
          panelBg('RÉSUMÉ', '#5a8ad8', '#4a7ac8');
          rr(6, 24, 96, 112, 8, '#e0f0d0', 'ol'); drawMonIn(m.sp, 8, 26, 92, 108);
          rr(106, 24, 146, 162, 8, 'ui1', 'ol');
          txt(m.name, 114, 30, { size: 12 }); txt(`N.${m.lv}`, 244, 31, { align: 'right' });
          const w_ = typeTag(sp.type, 114, 48); statusTag(m.status, 118 + w_, 49);
          hpBar(136, 70, 104, m.hp, m.max); txt(`${m.hp} / ${m.max}`, 244, 77, { size: 10, align: 'right' });
          ['atk', 'def', 'spa', 'spf', 'spe'].forEach((k, i) => { const y = 94 + i * 14; txt(STSHORT[k], 114, y, { size: 10, c: 'gy3' }); txt(String(m[k]), 244, y, { size: 10, align: 'right' }); fill('#e4e8f0', 114, y + 12, 130, 1); });
          const next = m.lv >= 100 ? 0 : (m.lv + 1) ** 3 - m.exp; txt('EXP. niveau suivant', 12, 146, { size: 9, c: 'white', sh: 'blu2' }); txt(String(next), 98, 160, { size: 11, c: 'white', sh: 'blu2', align: 'right' });
          txt(`Objet : ${m.held ? ITEMS[m.held].n : 'aucun'}`, 12, 174, { size: 9, c: 'white', sh: 'blu2' }); txt(m.g === 'f' ? '♀' : '♂', 236, 48, { size: 10, c: m.g === 'f' ? '#f05888' : '#4888f0', sh: false });
        },
        drawBottom() {
          bgPattern('#e8eef8', '#dbe4f2');
          rr(6, 6, 244, 44, 6, '#fff6dc', 'd2'); txt(tl[0], 14, 10, { size: 11 });
          wrap(tl[1], 228, 10).slice(0, 2).forEach((l, i) => txt(l, 14, 24 + i * 12, { size: 10, c: 'gy3' }));
          m.moves.forEach((x_, i) => {
            const M = MOVES[x_.id], x = 6 + (i % 2) * 124, y = 56 + Math.floor(i / 2) * 46, c = TYPEC[M.t];
            rr(x, y, 120, 42, 7, c[0], 'ol'); rr(x + 4, y + 3, 112, 18, 5, c[2]);
            txt(tw(M.n, 10) > 106 ? M.n.slice(0, 17) + '.' : M.n, x + 60, y + 6, { align: 'center', size: 10, sh: 'white' });
            const ic = typeIcon(M.t); if (ic) ctx.drawImage(ic, x + 4, y + 23); txt(`${{ P: 'PHY', S: 'SPÉ', X: 'STATUT' }[M.cat]}${M.p ? ' ' + M.p : ''}`, x + (ic ? 22 : 6), y + 27, { size: 9, c: 'white', sh: c[1] });
            txt(`PP ${x_.pp}/${M.pp}`, x + 114, y + 27, { size: 9, c: 'white', sh: c[1], align: 'right' });
          });
          bigBtn(68, 152, 120, 32, 'RETOUR', '#4a80e0', '#2a50a0', '#90b8ff', () => { pressed.b = true; }, 12);
        },
        tap() { pressed.a = true; },
        update() { if (hit('a') || hit('b')) { sfx('blip'); pop(this); res(); } },
      };
      push(o);
    });
  }
  async function bagScreen(inBattle) {
    const ids = Object.keys(ST.bag).filter((k) => ST.bag[k] > 0 && ITEMS[k]);
    if (!ids.length) { await say('Ton SAC est vide.'); return null; }
    const r = await menu([...ids.map((id) => `${ITEMS[id].n}   x${ST.bag[id]}`), 'RETOUR'], {
      x: 104, y: 6, w: 148, under: (s) => { panelBg('SAC', '#e09a40', '#d48c34'); ctx.drawImage(SPR.ballBig, 30, 50); dsBox(0, 144, 256, 48); const id = ids[s]; wrap(id ? ITEMS[id].d : 'Fermer le sac.', 220, 10).slice(0, 2).forEach((l, i) => txt(l, 16, 152 + i * 15, { size: 10 })); },
    });
    if (r < 0 || r === ids.length) return null;
    const id = ids[r];
    if (inBattle) return id;
    if (ITEMS[id].ball) { await say('Ce n\'est pas le moment de lancer ça !'); return null; }
    if (ITEMS[id].heal) await useHeal(id);
    else if (ITEMS[id].held) await equipItem(id);
    else if (ITEMS[id].ct) await teachCT(id);
    else await say('Ce n\'est pas le moment d\'utiliser ça.');
    return null;
  }
  async function useHeal(id) {
    const it = ITEMS[id];
    const i = await partyScreen('item', 'Soigner quel Pokheymon ?');
    if (i < 0) return false;
    const m = ST.party[i];
    if (m.hp <= 0 || m.hp >= m.max) { await say('Ça n\'aura aucun effet.'); return false; }
    let amt = it.heal;
    if (id === 'panier' && ST.party.some((p) => SPECIES[p.sp].talent === 'cuisto')) amt += 40;
    const h = Math.min(amt, m.max - m.hp); m.hp += h; const used = consumeItem(id); sfx('stat');
    if (B && i === B.pi) B.pdisp = m.hp;
    await say(`${m.name} récupère ${h} PV !`);
    if (!used) await say('Seconde chance ! L\'objet n\'a pas été consommé.');
    return true;
  }
  /* =====================================================================
     COMBAT
     ===================================================================== */
  let B = null;
  const pm = () => ST.party[B.pi];
  const OTHER = { p: 'e', e: 'p' };
  const monOf = (side) => (side === 'p' ? pm() : B.e);
  const teamOf = (side) => (side === 'p' ? ST.party : B.foe);
  const hasTalent = (m, t) => !!m && SPECIES[m.sp].talent === t;
  const teamHas = (side, sp) => teamOf(side).some((m) => m.sp === sp && m.hp > 0);
  const teamTalent = (side, t) => teamOf(side).some((m) => hasTalent(m, t) && m.hp > 0);
  function hudPanel(x, y, w, h, right) {
    ctx.fillStyle = hex('gy4'); ctx.beginPath();
    if (right) { ctx.moveTo(x, y + h); ctx.lineTo(x + 10, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + h); }
    else { ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w - 10, y + h); ctx.lineTo(x, y + h); }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f4f4f0'; ctx.beginPath();
    if (right) { ctx.moveTo(x + 2, y + h - 2); ctx.lineTo(x + 11, y + 2); ctx.lineTo(x + w, y + 2); ctx.lineTo(x + w, y + h - 2); }
    else { ctx.moveTo(x, y + 2); ctx.lineTo(x + w - 2, y + 2); ctx.lineTo(x + w - 11, y + h - 2); ctx.lineTo(x, y + h - 2); }
    ctx.closePath(); ctx.fill();
    fill('#d8d8d4', right ? x + 6 : x, y + h - 9, w - 16, 5);
  }
  function genderMark(g, x, y) { txt(g === 'f' ? '♀' : '♂', x, y, { size: 10, c: g === 'f' ? '#f05888' : '#4888f0', sh: false }); }
  function drawBattle() {
    const grd = ctx.createLinearGradient(0, 0, 0, 144); grd.addColorStop(0, '#fbfbec'); grd.addColorStop(0.45, '#e8f2d0'); grd.addColorStop(0.46, '#d0e8b0'); grd.addColorStop(1, '#b8dc98');
    ctx.fillStyle = grd; ctx.fillRect(0, 0, W, 144);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; for (let i = 0; i < 6; i++) ctx.fillRect(0, 70 + i * 13, W, 3);
    if (SPR.base.complete && SPR.base.naturalWidth) {
      ctx.drawImage(SPR.base, Math.round(B.eX + 32 - 63), 72);
      ctx.drawImage(SPR.base, Math.round(B.pX + 48 - 79), 124, 158, 40);
    } else { ctx.drawImage(SPR.platE, Math.round(B.eX - 32), 72); ctx.drawImage(SPR.platP, Math.round(B.pX - 32), 128); }
    const eImg = B.eSp ? monFront(B.eSp) : B.eImg;
    if (eImg && B.eShow && !(B.eBlink && (frame >> 2) & 1)) {
      const img = eImg, x = Math.round(B.eX + 32 - img.width / 2), y = 90 - img.height + 2;
      if (B.eDrop) { const h = Math.max(0, img.height - B.eDrop); if (h) ctx.drawImage(img, 0, 0, img.width, h, x, y + B.eDrop, img.width, h); }
      else ctx.drawImage(img, x, y);
    }
    for (const sd of ['p', 'e']) { const f = B.fx[sd]; if (f && f.imam && f.imam.hp > 0) { const x = sd === 'e' ? B.eX + 62 : B.pX + 90, y = sd === 'e' ? 70 : 110; rr(x, y, 18, 22, 4, '#2a7a40', 'ol'); txt('☪', x + 9, y + 5, { align: 'center', size: 10, c: 'white', sh: false }); txt(`${f.imam.hp}`, x + 9, y + 24, { align: 'center', size: 8 }); } }
    if (B.eHud) {
      const e = B.e; hudPanel(0, 18, 124, 34, false);
      { let n_ = e.name; while (tw(n_) > 82) n_ = n_.slice(0, -1); txt(n_, 6, 22, { size: 11 }); genderMark(e.g, Math.max(70, 9 + tw(n_)), 22); } txt(B.hideLv ? 'N.??' : `N.${e.lv}`, 112, 23, { size: 10, align: 'right' });
      hpBar(44, 40, 64, B.edisp, e.max);
      statusTag(e.status, 4, 54); if (B.wild && ST.dex.caught[e.sp]) ctx.drawImage(SPR.ballS, 4, 38);
    }
    const pImg = B.pSp ? monBack(B.pSp) : B.pImg;
    if (pImg && B.pShow && !(B.pBlink && (frame >> 2) & 1)) {
      const img = pImg, sc = img.footY ? 3 : B.pSp ? monSet(B.pSp).backSc : 2, h = Math.max(0, img.height - (B.pDrop || 0)), top = img.footY ? 150 - img.height * sc : 152 - img.height * sc;
      if (h) ctx.drawImage(img, 0, 0, img.width, h, Math.round(B.pX + (img.footY ? 8 : 48 - (img.width * sc) / 2)), Math.round(top + (B.pDrop || 0) * sc), Math.round(img.width * sc), Math.round(h * sc));
    }
    if (B.pHud) {
      const m = pm(); hudPanel(132, 98, 124, 44, true);
      { let n_ = m.name; while (tw(n_) > 80) n_ = n_.slice(0, -1); txt(n_, 146, 101, { size: 11 }); genderMark(m.g, Math.max(208, 149 + tw(n_)), 101); } txt(`N.${m.lv}`, 254, 102, { size: 10, align: 'right' });
      hpBar(184, 118, 64, B.pdisp, m.max); statusTag(m.status, 140, 124);
      txt(`${Math.round(B.pdisp)}/${m.max}`, 248, 124, { size: 9, align: 'right' });
      const base = m.lv ** 3, nx = (m.lv + 1) ** 3, r = clamp((m.exp - base) / (nx - base), 0, 1);
      fill('gy4', 150, 137, 100, 3); fill('#58a8f8', 150, 137, Math.round(100 * r), 3);
    }
    if (B.ball) ctx.drawImage(SPR.ball, Math.round(B.ball.x), Math.round(B.ball.y));
    if (!UI.some((o) => o.kind === 'say')) { dsBox(0, 144, 256, 48); if (B.prompt) txt(B.prompt, 16, 152); }
  }
  async function hpTo(side, v) {
    const k = side === 'p' ? 'pdisp' : 'edisp', a = B[k], n = Math.max(6, Math.min(40, Math.abs(a - v) * 2));
    await anim(n, (t) => (B[k] = a + (v - a) * t)); B[k] = v;
  }
  const nm = (side) => (side === 'p' ? pm().name : `${B.e.name} ${B.wild ? 'sauvage' : 'ennemi'}`);
  const freshFx = () => ({ mods: { atk: 0, spa: 0, def: 0, spf: 0, spe: 0 }, used: {}, uses: {}, powMalus: 0, trap: false, swap: false, next: 1, ghost: 0, abst: 0, abstMul: 1.75, entered: 0, dots: [],
    charging: null, glados: 0, immuneCoom: 0, immunePred: false, lockStats: false, monster: 0, determ: 0, scatoAura: false, ddbBonus: 0, biffle: 0, imam: null, jete: false, flat: { atk: 0 } });
  const turnsOnField = (side) => B.turn - B.fx[side].entered + 1;
  // Stats effectives. Les bonus s'additionnent toujours par rapport à la stat de base (+20 % +20 % = +40 %).
  function eff(side, k) {
    const m = monOf(side), f = B.fx[side], T_ = B.team[side];
    let key = k; if (f.swap) key = { atk: 'spa', spa: 'atk', def: 'spf', spf: 'def' }[k] || k;
    let add = f.mods[k] || 0;
    if (k === 'atk' || k === 'spa') add += T_[k] || 0;
    const ab = T_.allyBuff[m.sp]; if (ab && ab[k]) add += ab[k];
    if (k === 'atk' && hasTalent(m, 'fiorino') && teamHas(side, 'moderna')) add += 0.25;
    if (k === 'atk' && hasTalent(m, 'qlf')) add += 0.1;
    if (k === 'atk' && f.jete) add += 1;
    if (k === 'spa' && hasTalent(m, 'scatopower')) add += Math.min(0.5, 0.1 * teamOf(side).filter((o) => o !== m && o.hp > 0 && ['CHIASSE', 'SECHIA'].includes(SPECIES[o.sp].type)).length);
    if (hasTalent(m, 'bravoure') && teamOf(side).filter((o) => o.hp > 0).length === 1) add += 0.15;
    if (f.monster > 0 && ['atk', 'def', 'spf'].includes(k)) add += 0.6;
    return Math.max(1, (m[key] + (k === 'atk' ? f.flat.atk : 0)) * Math.max(0.1, 1 + add));
  }
  function movePower(side, M, id) {
    const f = B.fx[side], m = monOf(side), T_ = B.team[side], u = f.uses[id] || 0;
    let p = M.p;
    if (M.grow) p += M.grow * u;
    if (M.growIf && teamHas(side, M.growIf[0])) p += M.growIf[1] * u;
    if (M.allyBonus && teamHas(side, M.allyBonus[0])) p += M.allyBonus[1];
    if (M.t === 'COOM') p += T_.coom;
    if (M.t === 'DDB') p += f.ddbBonus;
    if (M.t === 'BIFFLE' && hasTalent(m, 'biffledraco')) p += f.biffle;
    if (M.lowHp && m.hp <= m.max * 0.2) p += M.lowHp;
    if (f.powMalus) p -= f.powMalus;
    return Math.max(10, p);
  }
  function calcDmg(side, M, p, noBuff) {
    const o = OTHER[side], a = monOf(side), d = monOf(o), f = B.fx[side];
    let phys = M.cat === 'P';
    if (M.mixed) phys = eff(side, 'atk') >= eff(side, 'spa');
    // noBuff : dégâts « de base » (les bonus de dégâts ne touchent que le clef ciblé, pas le reste de l'équipe)
    const A = noBuff ? a[phys ? 'atk' : 'spa'] : eff(side, phys ? 'atk' : 'spa'), D = noBuff ? d[phys ? 'def' : 'spf'] : eff(o, phys ? 'def' : 'spf');
    const crit = Math.random() < 1 / 16;
    let x = (Math.floor((2 * a.lv) / 5 + 2) * p * A) / D / 50 + 2;
    const sT = SPECIES[a.sp].type; if (M.t === sT || M.t2 === sT) x *= 1.5;
    if (crit) x *= 1.5;
    if (M.t === 'COOM' && f.abstReady && !noBuff) x *= f.abstMul;
    if (M.t === 'CHIASSE' && f.scatoAura) x *= 1.5;
    if (M.t === 'DDB') { if (teamTalent(side, 'deuxsucres')) x *= 1.25; x *= 1 + B.team[side].ddbMul; }
    if (M.marked && B.team[o].marked) x *= 2;
    if (a.status === 'virus') x *= 0.8;
    if (phys && B.fx[o].ghost > 0) x *= 0.4;
    x *= (217 + rnd(39)) / 255;
    return { x: Math.max(1, Math.floor(x)), crit };
  }
  // plafonds et réductions de dégâts côté défenseur
  function capDamage(side, m, x) {
    if (teamTalent(side, 'elite')) x = Math.max(1, x - 7);
    if (teamTalent(side, 'nonutfamily')) x = Math.min(100, x);
    if (hasTalent(m, 'sangfroidhdf')) x = Math.min(Math.ceil(m.max * 0.5), x);
    return x;
  }
  async function hurt(side, amount, opts = {}) {
    const m = monOf(side), f = B.fx[side];
    if (!opts.raw) amount = capDamage(side, m, amount);
    if (!opts.raw && f.imam && f.imam.hp > 0) {
      const a = Math.min(f.imam.hp, amount); f.imam.hp -= a; amount -= a; sfx('hit');
      await say(f.imam.hp > 0 ? `L'Imam encaisse le coup à la place de ${nm(side)} !` : 'L\'Imam encaisse le coup et disparaît !');
      if (amount <= 0) return 0;
    }
    const nhp = Math.max(0, m.hp - amount);
    if (!opts.silent) { sfx('hit'); B[side + 'Blink'] = true; await wait(16); B[side + 'Blink'] = false; }
    m.hp = nhp; await hpTo(side, nhp);
    if (nhp > 0 && amount > 0 && !opts.raw) {
      if (hasTalent(m, 'zenkai')) { f.mods.atk += 0.05; await say(`Zenkaï ! ${STATN.atk} de ${nm(side)} augmente un peu !`); }
      if (hasTalent(m, 'jete') && !f.jete && !m.jeteUsed && amount >= m.max * 0.4) { f.jete = true; m.jeteUsed = true; await say(`${nm(side)} ne sourit plus... Son Attaque double !`); }
    }
    return amount;
  }
  async function healSide(side, amount) {
    const m = monOf(side), h = Math.min(Math.round(amount), m.max - m.hp); if (h <= 0) return 0;
    m.hp += h; sfx('stat'); await hpTo(side, m.hp); return h;
  }
  async function applyMods(side, mods, fromFoe) {
    const m = monOf(side), f = B.fx[side];
    if (fromFoe && (hasTalent(m, 'menace') || f.lockStats)) { await say(`Les stats de ${nm(side)} ne peuvent pas baisser !`); return; }
    for (const k in mods) {
      const before = f.mods[k]; f.mods[k] = clamp(f.mods[k] + mods[k], -0.9, 5);
      if (f.mods[k] === before) { await say('Rien ne se passe...'); continue; }
      sfx('stat'); await say(`${STATN[k]} de ${nm(side)} ${mods[k] > 0 ? (mods[k] >= 0.5 ? 'augmente beaucoup' : 'augmente') : mods[k] <= -0.4 ? 'baisse beaucoup' : 'baisse'} !`);
    }
  }
  function usable(m, side, i) {
    const s = m.moves[i]; if (!s || s.pp <= 0) return false;
    const M = MOVES[s.id], f = B.fx[side];
    if (M.once === 'battle' && f.used[s.id]) return false;
    if (M.once === 'foe' && f.used[s.id + ':' + (side === 'p' ? B.fi : B.pi)]) return false;
    if (M.t === 'COOM' && f.abst > 0 && !M.abst) return false;
    if (M.minTurn && turnsOnField(side) < M.minTurn && !(M.t === 'COOM' && hasTalent(m, 'precoce'))) return false;
    return true;
  }
  // gonfle les PV max pour le combat (remis à la normale à la fin)
  function boostMax(m, pct) { const add = Math.round(m.max * pct); B.maxBoost.push([m, add]); m.max += add; m.hp += add; return add; }
  async function useMove(side, mi) {
    const o = OTHER[side], att = monOf(side), def = monOf(o), f = B.fx[side], T_ = B.team[side];
    const slot = att.moves[mi], M = MOVES[slot.id], id = slot.id;
    if (f.glados > 0) { await say(`${nm(side)} est gladosed et ne peut pas attaquer !`); return; }
    if (!usable(att, side, mi) && f.charging !== mi) { await say(`${nm(side)} ne peut pas utiliser ${M.n} !`); return; }
    if (M.charge && f.charging !== mi && !(M.t === 'COOM' && hasTalent(att, 'precoce'))) {
      slot.pp = Math.max(0, slot.pp - 1); f.charging = mi;
      await say(`${nm(side)} concentre son aura pour ${M.n}...`); return;
    }
    if (f.charging === mi) f.charging = null; else slot.pp = Math.max(0, slot.pp - 1);
    if (M.once === 'battle') f.used[id] = true;
    if (M.once === 'foe') f.used[id + ':' + (side === 'p' ? B.fi : B.pi)] = true;
    await say(`${nm(side)} utilise ${M.n} !`, { wait: 22 });
    // combat truqué (Suumas)
    if (B.rigged) {
      if (side === 'p') { await say('...Mais ça n\'a aucun effet !'); f.uses[id] = (f.uses[id] || 0) + 1; return; }
      await anim(8, (t) => (B.eX = 160 - 10 * Math.sin(t * Math.PI))); B.eX = 160;
      await hurt('p', def.hp, { raw: true }); await say('Coup critique !'); return;
    }
    if (M.duoOnly) { await say('Mais ça ne marche qu\'en combat duo !'); return; }
    if (M.needs && !M.needs.every((sp) => teamHas(side, sp))) { await say(`Il faut ${M.needs.map((s) => SPECIES[s].n).join(', ')} en vie dans l'équipe !`); return; }
    if (rnd(100) >= M.acc) { await say(`Mais ${nm(side)} rate son coup !`); return; }
    const sideKey = side === 'p' ? 'pX' : 'eX';
    let dealt = 0;
    if (M.p > 0) {
      if (M.onlyType && SPECIES[def.sp].type !== M.onlyType) { await say(`Ça n'affecte pas ${nm(o)}...`); return; }
      if (M.vsMale && def.g !== 'm') { await say(`Ça n'affecte pas ${nm(o)}...`); return; }
      if (M.t === 'COOM' && B.fx[o].immuneCoom > 0) { await say(`Slibard sec ! ${nm(o)} est immunisé aux attaques Coom !`); return; }
      if (M.t === 'PREDATEUR' && B.fx[o].immunePred) { await say(`Pucellerie ! ${nm(o)} est immunisé aux attaques Prédateur !`); return; }
      const base = B[sideKey], dir = side === 'p' ? 1 : -1;
      await anim(8, (t) => (B[sideKey] = base + dir * 10 * Math.sin(t * Math.PI))); B[sideKey] = base;
      if (hasTalent(def, 'qlf') && B.fx[o].entered === B.turn) await say(`QLF ! ${nm(o)} ne prend aucun dégât ce tour-ci !`);
      else {
        const p = movePower(side, M, id) * f.next; f.next = 1;
        const hits = M.hits || 1; let n = 0, crit = false;
        for (let h = 0; h < hits && def.hp > 0; h++) { const r = calcDmg(side, M, p); crit = crit || r.crit; dealt += await hurt(o, r.x); n++; }
        if (hits > 1) await say(`Touché ${n} fois !`);
        if (crit) await say('Coup critique !');
        if (M.drain && dealt) { const h = await healSide(side, dealt * M.drain); if (h) await say(`${nm(side)} récupère ${h} PV !`); }
        if (M.teamHit && dealt) { const d = calcDmg(side, M, M.p, true).x; let any = false; teamOf(o).forEach((m) => { if (m !== def && m.hp > 0) { m.hp = Math.max(0, m.hp - d); any = true; } }); if (any) await say('Toute l\'équipe adverse est touchée !'); }
        if (M.splash && dealt) { const d = Math.max(1, Math.floor(calcDmg(side, M, M.p, true).x * M.splash)); let any = false; teamOf(o).forEach((m) => { if (m !== def && m.hp > 0) { m.hp = Math.max(0, m.hp - d); any = true; } }); if (any) await say(`Les autres clefs de l'équipe adverse subissent ${d} dégâts !`); }
        if (M.vsTypeMod && SPECIES[def.sp].type === M.vsTypeMod[0] && def.hp > 0) await applyMods(o, M.vsTypeMod[1], true);
        if (M.burnChance && def.hp > 0 && !def.status && !hasTalent(def, 'menace') && rnd(100) < M.burnChance) { def.status = 'burn'; await say(`${nm(o)} est brûlé !`); }
      }
      f.uses[id] = (f.uses[id] || 0) + 1;
      if (M.t === 'BIFFLE' && hasTalent(att, 'biffledraco')) f.biffle += 10;
      if (M.powMalus) B.fx[o].powMalus += M.powMalus;
    } else f.uses[id] = (f.uses[id] || 0) + 1;
    if (M.othersFixed) { let any = false; teamOf(o).forEach((m) => { if (m !== def && m.hp > 0) { m.hp = Math.max(0, m.hp - M.othersFixed); any = true; } }); if (any) await say(`Le reste de l'équipe adverse perd ${M.othersFixed} PV !`); }
    if (M.teamFixed) {
      teamOf(o).forEach((m) => { if (m !== def && m.hp > 0) m.hp = Math.max(0, m.hp - M.teamFixed); });
      if (def.hp > 0) await hurt(o, M.teamFixed, { raw: true });
      await say(`Toute l'équipe adverse perd ${M.teamFixed} PV !`);
    }
    if (M.recoil && att.hp > 0) { await hurt(side, M.recoil, { silent: true, raw: true }); await say(`${nm(side)} perd ${M.recoil} PV !`); }
    if (M.selfCost && att.hp > 0) { const c = Math.round(att.max * M.selfCost); await hurt(side, c, { silent: true, raw: true }); await say(`${nm(side)} perd ${c} PV !`); }
    if (M.teamCost) { teamOf(side).forEach((m) => { if (m !== att && m.hp > 0) m.hp = Math.max(0, m.hp - M.teamCost); }); if (att.hp > 0) await hurt(side, M.teamCost, { silent: true, raw: true }); await say(`${nm(side)} et toute son équipe perdent ${M.teamCost} PV !`); }
    if (M.selfKO && att.hp > 0) { await hurt(side, att.hp, { silent: true, raw: true }); await say(`${nm(side)} s'effondre après son attaque !`); }
    if (M.t === 'CHIASSE' && att.hp > 0 && teamTalent(side, 'chieur')) { const h = await healSide(side, att.max * 0.1); if (h) await say(`Chieur fou ! ${nm(side)} récupère ${h} PV !`); }
    // effets
    const immune = () => hasTalent(def, 'menace');
    if (M.foe && def.hp > 0 && !(M.vsMale && def.g !== 'm')) await applyMods(o, M.foe, true);
    else if (M.foe && M.vsMale && def.g !== 'm') await say(`Ça n'affecte pas ${nm(o)}...`);
    if (M.self && att.hp > 0) await applyMods(side, M.self, false);
    if (M.heal && att.hp > 0) { const h = await healSide(side, att.max * M.heal); await say(h ? `${nm(side)} récupère ${h} PV !` : `Les PV de ${nm(side)} sont déjà au max.`); }
    if (M.maxHpUp && att.hp > 0) { const a = boostMax(att, M.maxHpUp); B[side + 'disp'] = att.hp; await say(`Les PV max de ${nm(side)} augmentent de ${a} !`); }
    if (M.teamMaxHp) { teamOf(side).forEach((m) => { if (m.hp > 0) boostMax(m, M.teamMaxHp); }); B[side + 'disp'] = att.hp; sfx('stat'); await say('Tous unis ! Les PV max de toute l\'équipe augmentent de 15 % !'); }
    if (M.healAlly) {
      const team = teamOf(side).filter((m) => m.hp > 0 && m.hp < m.max).sort((a, b) => a.hp / a.max - b.hp / b.max), t = team[0];
      if (!t) await say('Personne n\'a besoin de soins.');
      else if (t === att) { const h = await healSide(side, M.healAlly); await say(`${t.name} récupère ${h} PV !`); }
      else { const h = Math.min(M.healAlly, t.max - t.hp); t.hp += h; sfx('stat'); await say(`${t.name} récupère ${h} PV !`); }
    }
    if (M.dot && def.hp > 0) { if (immune()) await say(`Menace Silencieuse : ${nm(o)} n'est pas affecté !`); else { B.fx[o].dots.push(M.dot); await say(`Une odeur atroce entoure ${nm(o)} !`); } }
    if (M.permDot && def.hp > 0) { if (immune()) await say(`Menace Silencieuse : ${nm(o)} n'est pas affecté !`); else { def.permDot = (def.permDot || 0) + M.permDot; await say(`${nm(o)} perdra ${def.permDot} PV à chaque tour jusqu'à sa mort !`); } }
    if (M.curse && def.hp > 0) { def.permDot = (def.permDot || 0) + M.curse; await say(`${nm(o)} subira ${M.curse} dégâts par tour, même s'il est échangé !`); }
    if (M.burn && def.hp > 0) { if (immune()) await say(`Menace Silencieuse : ${nm(o)} n'est pas affecté !`); else if (!def.status) { def.status = 'burn'; await say(`${nm(o)} est brûlé !`); } }
    if (M.virus && def.hp > 0) { if (immune()) await say(`Menace Silencieuse : ${nm(o)} n'est pas affecté !`); else if (def.held === 'capote') await say(`La Capote protège ${nm(o)} du virus !`); else if (!def.status) { def.status = 'virus'; await say(`${nm(o)} est infecté par un virus ! Il inflige moins de dégâts.`); } else await say('Ça n\'a aucun effet...'); }
    if (M.glados && def.hp > 0) { if (immune()) await say(`Menace Silencieuse : ${nm(o)} n'est pas affecté !`); else { B.fx[o].glados = M.glados; await say(`${nm(o)} est gladosed ! Il ne pourra pas attaquer pendant ${M.glados} tours.`); } }
    if (M.cure) { if (att.status || f.dots.length || att.permDot) { att.status = null; f.dots = []; att.permDot = 0; await say(`${nm(side)} est soigné de ses problèmes de statut !`); } else await say('Mais il n\'avait aucun problème...'); }
    if (M.trap && def.hp > 0) { B.fx[o].trap = true; await say(`${nm(o)} ne peut plus s'enfuir ni être échangé !`); }
    if (M.swap && def.hp > 0) { B.fx[o].swap = !B.fx[o].swap; await say(`Les stats offensives et défensives de ${nm(o)} sont inversées !`); }
    if (M.nextBoost) { f.next = M.nextBoost; await say(`${nm(side)} se prépare... sa prochaine attaque sera dévastatrice !`); }
    if (M.ghost) { f.ghost = M.ghost; await say(`${nm(side)} ghoste ! Les attaques physiques le toucheront beaucoup moins.`); }
    if (M.abst) { f.abst = M.abst; f.abstMul = M.abstMul || 1.75; f.abstReady = false; await say(`${nm(side)} entre en abstinence ! Ses attaques Coom sont scellées pendant ${M.abst} tours.`); }
    if (M.teamBuff) { T_.atk += M.teamBuff; T_.spa += M.teamBuff; sfx('stat'); await say(`Toute l'équipe se sent plus forte ! (Attaque et Attaque Spé. +${Math.round(M.teamBuff * 100)} %)`); }
    if (M.coomBonus) { T_.coom += M.coomBonus; sfx('stat'); await say('Les attaques Coom de l\'équipe deviennent plus puissantes !'); }
    if (M.ddbTeam) { T_.ddbMul += M.ddbTeam; sfx('stat'); await say('Rageux ! Les attaques DDB de l\'équipe font plus mal !'); }
    if (M.ddbBonus) { f.ddbBonus += M.ddbBonus; sfx('stat'); await say(`Les attaques DDB de ${nm(side)} gagnent ${M.ddbBonus} de puissance !`); }
    if (M.noItems) { B.team[o].noItems = true; await say('Pas touche ! L\'adversaire ne peut plus utiliser d\'objets.'); }
    if (M.relay) { T_.relay = true; await say('Le prochain clef envoyé sera requinqué !'); }
    if (M.lockStats) { f.lockStats = true; await say(`${nm(side)} devient insensible aux baisses de stats !`); }
    if (M.immuneCoom) { f.immuneCoom = M.immuneCoom; await say(`${nm(side)} est immunisé aux attaques Coom pendant ${M.immuneCoom} tours !`); }
    if (M.immunePred) { f.immunePred = true; await say(`${nm(side)} est désormais immunisé aux attaques Prédateur !`); }
    if (M.scatoAura) { f.scatoAura = true; await say(`Les attaques Chiasse de ${nm(side)} infligent 50 % de dégâts en plus !`); }
    if (M.mark) { B.team[o].marked = true; await say('Toute l\'équipe adverse est marquée : elle subira deux fois plus de dégâts de Sourate Gun, Imam Summon et Bang Céleste !'); }
    if (M.determination) { f.determ++; await applyMods(side, { atk: 0.1 * f.determ, spa: 0.1 * f.determ }, false); }
    if (M.buffAlly) { const [sp, b] = M.buffAlly; const cur = T_.allyBuff[sp] || {}; for (const k in b) cur[k] = (cur[k] || 0) + b[k]; T_.allyBuff[sp] = cur; sfx('stat'); await say(`${SPECIES[sp].n} de l'équipe gagne ${Math.round(b.atk * 100)} % d'Attaque et d'Attaque Spé. !`); }
    if (M.flambeau) { T_.flambeau = true; await say(`Si ${nm(side)} tombe, DEXTRO héritera de ses bonus !`); }
    if (M.monster && !f.monster) { f.monster = M.monster; f.monsterHp = boostMax(att, 0.6); B[side + 'disp'] = att.hp; sfx('stat'); await say(`Monster Point ! ${nm(side)} devient énorme pendant 3 tours !`); }
    if (M.regen) { att.regen = (att.regen || 0) + M.regen; await say(`${nm(side)} regagnera ${att.regen} PV à chaque tour !`); }
    if (M.summon) { f.imam = { hp: 10, uses: 0 }; await say('Un Imam apparaît pour protéger son maître !'); }
    if (M.switchOut && att.hp > 0) await expatSwitch(side);
  }
  async function expatSwitch(side) {
    const team = teamOf(side), cur = side === 'p' ? B.pi : B.fi;
    const alt = team.findIndex((m, i) => i !== cur && m.hp > 0);
    if (alt < 0 || (side === 'e' && B.wild)) return;
    if (side === 'p') {
      await say(`${pm().name} s'expatrie !`);
      await anim(14, (t) => (B.pX = Math.round(30 - 140 * t))); B.pShow = false; B.pHud = false;
      const i = await partyScreen('forced', 'Qui prend le relais ?');
      B.pi = ST.party[i] && ST.party[i].hp > 0 && i !== cur ? i : alt; await sendOut('p', false);
    } else {
      await say(`${nm('e')} s'expatrie !`); B.eShow = false; B.eHud = false; B.fi = alt; B.e = B.foe[alt];
      await say(`${B.trainer.name} envoie ${B.e.name} !`); await sendOut('e', false);
    }
  }
  async function startOfTurn() {
    for (const side of ['p', 'e']) {
      const m = monOf(side); if (!m || m.hp <= 0) continue;
      if (hasTalent(m, 'thailande') && m.hp < m.max) { const h = await healSide(side, Math.max(1, (m.max - m.hp) * 0.1)); if (h) await say(`Thaïlande dream ! ${nm(side)} récupère ${h} PV.`); }
      if (m.regen && m.hp < m.max) { const h = await healSide(side, m.regen); if (h) await say(`Harem ! ${nm(side)} récupère ${h} PV.`); }
    }
  }
  async function endOfTurn() {
    for (const side of ['p', 'e']) {
      const m = monOf(side), f = B.fx[side];
      if (!m || m.hp <= 0) continue;
      if (f.imam && f.imam.hp > 0 && monOf(OTHER[side]).hp > 0) {
        const pw = 40 + (teamHas(side, 'balade') ? 20 * f.imam.uses : 0); f.imam.uses++;
        let x = (Math.floor((2 * m.lv) / 5 + 2) * pw * 20 * (1 + B.team[side].spa + Math.max(0, f.mods.spa))) / eff(OTHER[side], 'spf') / 50 + 2; if (B.team[OTHER[side]].marked) x *= 2;
        await say('L\'Imam lance Sourate Gun !'); await hurt(OTHER[side], Math.max(1, Math.floor(x)));
      }
      if (m.status === 'burn') { await say(`${nm(side)} souffre de sa brûlure !`); await hurt(side, 8, { silent: true, raw: true }); }
      if (m.hp > 0 && f.dots.length) { const n = f.dots.length; await say(`${nm(side)} subit l'odeur du fart !`); await hurt(side, 10 * n, { silent: true, raw: true }); f.dots = f.dots.map((t) => t - 1).filter((t) => t > 0); }
      if (m.hp > 0 && m.permDot) { await say(`${nm(side)} perd ${m.permDot} PV !`); await hurt(side, m.permDot, { silent: true, raw: true }); }
      if (m.hp > 0 && hasTalent(m, 'ascension')) { f.mods.atk += 0.1; f.mods.spa += 0.1; await say(`Ascension ! ${nm(side)} devient plus fort.`); }
      if (f.ghost > 0 && --f.ghost === 0) await say(`${nm(side)} arrête de ghoster.`);
      if (f.glados > 0) f.glados--;
      if (f.immuneCoom > 0) f.immuneCoom--;
      if (f.monster > 0 && --f.monster === 0) { const add = f.monsterHp || 0; m.max -= add; m.hp = Math.max(m.hp > 0 ? 1 : 0, Math.min(m.hp, m.max)); B.maxBoost = B.maxBoost.filter(([mm, a]) => !(mm === m && a === add)); B[side + 'disp'] = m.hp; await say(`${nm(side)} reprend sa taille normale.`); }
      if (f.abst > 0 && --f.abst === 0) { f.abstReady = true; await say(`L'abstinence de ${nm(side)} prend fin : ses attaques Coom sont surpuissantes !`); }
    }
  }
  function enemyMove() {
    const ok = B.e.moves.map((_, i) => i).filter((i) => usable(B.e, 'e', i) && !MOVES[B.e.moves[i].id].duoOnly);
    if (B.fx.e.charging != null) return B.fx.e.charging;
    if (!ok.length) return -1;
    if (B.rigged) return ok[rnd(ok.length)];
    if (!B.wild) { const dm = ok.filter((i) => MOVES[B.e.moves[i].id].p); if (dm.length && Math.random() < 0.7) return dm[rnd(dm.length)]; }
    return ok[rnd(ok.length)];
  }
  async function struggle(side) { await say(`${nm(side)} n'a plus de capacité utilisable ! Il se débat !`); await hurt(OTHER[side], Math.max(1, Math.floor(monOf(side).lv / 2) + 2)); }
  async function sendOut(side, nextTurn = true) {
    const fresh = () => { const f = freshFx(); f.entered = nextTurn ? B.turn + 1 : B.turn; return f; };
    const T_ = B.team[side];
    if (side === 'p') {
      await say(`En avant, ${pm().name} !`, { wait: 14 });
      B.pImg = null; B.pSp = pm().sp; B.pX = 30; B.pDrop = 0; B.pShow = true; B.pdisp = pm().hp; B.fx.p = fresh();
      sfx('pop'); B.pBlink = true; await wait(14); B.pBlink = false; B.pHud = true; B.part.add(B.pi); sfx('cry'); await wait(20);
    } else {
      B.eImg = null; B.eSp = B.e.sp; B.eX = 160; B.eDrop = 0; B.eShow = true; B.edisp = B.e.hp; B.fx.e = fresh();
      ST.dex.seen[B.e.sp] = true;
      sfx('pop'); B.eBlink = true; await wait(14); B.eBlink = false; B.eHud = true; sfx('cry'); await wait(20);
    }
    const m = monOf(side), f = B.fx[side];
    if (T_.relay) { T_.relay = false; const h = Math.min(15, m.max - m.hp); m.hp += h; f.flat.atk += 10; B[side + 'disp'] = m.hp; await say(`Relève ! ${nm(side)} gagne ${h} PV et 10 d'Attaque.`); }
    if (m.sp === 'dextro' && T_.inherit) { for (const k in T_.inherit) f.mods[k] += T_.inherit[k]; T_.inherit = null; await say('Flambeau ! DEXTRO hérite des bonus de BROXO !'); }
  }
  async function faintAnim(side) {
    sfx('faint');
    if (side === 'e') { await anim(20, (t) => (B.eDrop = Math.round(96 * t))); B.eShow = false; B.eHud = false; }
    else { await anim(20, (t) => (B.pDrop = Math.round(100 * t))); B.pShow = false; B.pHud = false; }
  }
  async function onFaint(side) {
    const m = monOf(side), T_ = B.team[side], f = B.fx[side];
    if (m.sp === 'broxo' && T_.flambeau) { const inh = {}; for (const k in f.mods) if (f.mods[k] > 0) inh[k] = f.mods[k]; T_.inherit = inh; }
    m.permDot = 0; m.regen = 0;
  }
  async function learnMove(m, id) {
    if (m.moves.some((x) => x.id === id)) { await say(`${m.name} connaît déjà ${MOVES[id].n}.`); return false; }
    const M = MOVES[id];
    if (m.moves.length < 4) { m.moves.push({ id, pp: M.pp }); sfx('stat'); await say(`${m.name} apprend ${M.n} !`); return true; }
    await say(`${m.name} veut apprendre ${M.n}, mais il connaît déjà 4 capacités.`);
    if (await ask(`Oublier une capacité pour apprendre ${M.n} ?`)) {
      const r = await menu([...m.moves.map((x) => MOVES[x.id].n), 'ANNULER'], { x: 70, y: 4, w: 182 });
      if (r >= 0 && r < 4) { const old = MOVES[m.moves[r].id].n; m.moves[r] = { id, pp: M.pp }; await say(`1, 2, 3... Tada ! ${m.name} oublie ${old} et apprend ${M.n} !`); return true; }
    }
    await say(`${m.name} n'apprend pas ${M.n}.`); return false;
  }
  // EXP : un clef de même niveau remplit 10 % de la barre, ±1 % par niveau d'écart (minimum 1 %)
  async function levelUps(m, i) {
    while (m.lv < 100 && m.exp >= (m.lv + 1) ** 3) {
      const oldMax = m.max; m.lv++; calc(m); m.hp += m.max - oldMax;
      if (B && i === B.pi) B.pdisp = m.hp;
      const jb = say(`${m.name} monte au N.${m.lv} !`, { hold: true }); await jingle('level'); await wait(10); pop(await jb);
      for (const [l, id] of SPECIES[m.sp].learn) if (l === m.lv) await learnMove(m, id);
    }
  }
  async function giveExp() {
    const e = B.e;
    const leader = ST.party.some((m) => hasTalent(m, 'leader'));
    const parts = [...B.part].filter((i) => ST.party[i] && ST.party[i].hp > 0);
    for (const i of parts) {
      const m = ST.party[i], bar = (m.lv + 1) ** 3 - m.lv ** 3;
      let pct = Math.max(1, 10 + (e.lv - m.lv)); if (leader) pct *= 1.2;
      const gain = Math.max(1, Math.round((bar * pct) / 100)); m.exp += gain;
      await say(`${m.name} gagne ${gain} points d'EXP.${leader ? ' (Leader +20 %)' : ''} !`);
      await levelUps(m, i);
    }
    B.part = new Set([B.pi]);
  }
  async function transition() {
    for (let i = 0; i < 3; i++) { flash = 0.9; await wait(4); flash = 0; await wait(4); }
    const bars = { kind: 'fx', draw() { for (let i = 0; i < 12; i++) { const w = Math.round(W * this.t); if (i % 2) fill('black', 0, i * 16, w, 16); else fill('black', W - w, i * 16, w, 16); } }, update() {}, t: 0 };
    push(bars); await anim(24, (t) => (bars.t = t)); pop(bars);
  }
  function wildBattle(table) {
    const w = curMap().wild, T_ = table || (typeof w === 'function' ? w(ST.x, ST.y) : w); if (!T_) return;
    let r = rnd(T_.reduce((s, w) => s + w[1], 0));
    for (const [sp, w, a, b] of T_) { if (r < w) return battle({ wild: makeMon(sp, a + rnd(b - a + 1)) }); r -= w; }
  }
  async function battle({ wild, trainer }) {
    busy++;
    const prevMusic = ST.music; music(trainer ? 'trainer' : 'battle');
    const newTeam = () => ({ atk: 0, spa: 0, coom: 0, ddbMul: 0, allyBuff: {}, relay: false, noItems: false, marked: false, flambeau: false, inherit: null });
    B = { wild: !!wild, trainer, foe: trainer ? trainer.team : [wild], fi: 0, pi: ST.party.findIndex((m) => m.hp > 0), part: new Set(), turn: 0,
      eX: -80, pX: 260, runs: 0, edisp: 0, pdisp: 0, team: { p: newTeam(), e: newTeam() }, maxBoost: [],
      rigged: !!(trainer && trainer.rigged), hideLv: !!(trainer && trainer.hideLv) };
    B.fx = { p: freshFx(), e: freshFx() };
    B.e = B.foe[0];
    await transition();
    const ov = { kind: 'battle', draw: drawBattle, update() {} };
    scene = 'battle'; push(ov);
    B.eImg = trainer ? trainer.spr : null; B.eSp = trainer ? null : wild.sp; B.eShow = true;
    B.pImg = SPR.av ? heroSet().back : SPR.heroB; B.pSp = null; B.pShow = true;
    await anim(40, (t) => { B.eX = Math.round(-80 + 240 * t); B.pX = Math.round(260 - 230 * t); });
    let result;
    if (wild) {
      ST.dex.seen[wild.sp] = true; B.eHud = true; B.edisp = wild.hp; sfx('cry');
      await say(`Un ${wild.name} sauvage apparaît !`);
    } else {
      await say(`${trainer.name} veut se battre !`);
      await anim(20, (t) => (B.eX = Math.round(160 + 120 * t)));
      B.eShow = false;
      await say(`${trainer.name} envoie ${B.e.name} !`, { wait: 16 });
      await sendOut('e');
    }
    await anim(20, (t) => (B.pX = Math.round(30 - 140 * t)));
    await sendOut('p');
    for (;;) { const act = await chooseAction(); const r = await doTurn(act); if (r) { result = r; break; } }
    // fin de combat : on rend les PV max boostés et on efface les effets de combat
    for (const [m, add] of B.maxBoost) { m.max -= add; m.hp = Math.min(m.hp, m.max); }
    [...ST.party, ...B.foe].forEach((m) => { m.permDot = 0; m.regen = 0; delete m.jeteUsed; });
    if (result === 'win' && trainer) {
      stopSong(); playSong('victory');
      B.eImg = trainer.spr; B.eSp = null; B.eDrop = 0; B.eShow = true; B.eHud = false;
      await anim(24, (t) => (B.eX = Math.round(280 - 120 * t)));
      await say(`Tu as battu ${trainer.name} !`);
      if (trainer.lose) await say(`${trainer.name} : ${trainer.lose}`);
      if (trainer.prize) {
        const coll = ST.party.some((m) => m.held === 'collector'), prize = Math.round(trainer.prize * (coll ? 1.3 : 1));
        ST.money += prize;
        await say(`Tu remportes ${prize} €${coll ? ' (Compte Collector +30 %)' : ''} !`);
      }
    }
    await fadeTo(1, 12);
    pop(ov); scene = 'world'; B = null;
    if (result === 'lose' && !(trainer && trainer.noPenalty)) {
      ST.money = Math.floor(ST.money / 2); healAll(); const c = ST.lastCentre || ['centre', 5, 4];
      loadMap(c[0], c[1], c[2], 'up');
      music('town'); await wait(6); await fadeTo(0, 12);
      await say('{P} n\'a plus de Pokheymon en forme... {P} court au CENTRE POKHEYMON et perd la moitié de son argent.');
      await say('INFIRMIÈRE : Tes Pokheymon sont soignés. Sois prudent, dehors !');
    } else { music(prevMusic || 'town'); await wait(4); if (!(trainer && trainer.keepFade)) await fadeTo(0, 12); }
    busy--;
    return result;
  }
  async function chooseAction() {
    if (B.fx.p.charging != null) return { k: 'move', i: B.fx.p.charging };
    for (;;) {
      const r = await battleMenu(B.lastSel || 0);
      B.lastSel = r;
      if (r === 0) {
        const m = pm();
        if (!m.moves.some((_, i) => usable(m, 'p', i) && !MOVES[m.moves[i].id].duoOnly)) return { k: 'struggle' };
        const mi = await moveMenu(m);
        if (mi < 0) continue;
        if (m.moves[mi].pp <= 0) { await say('Plus de PP pour cette capacité !'); continue; }
        if (!usable(m, 'p', mi)) {
          const M = MOVES[m.moves[mi].id];
          await say(M.t === 'COOM' && B.fx.p.abst > 0 ? 'Les attaques Coom sont scellées par l\'abstinence !' : M.minTurn && turnsOnField('p') < M.minTurn ? `Utilisable à partir du tour ${M.minTurn} sur le terrain !` : 'Cette capacité ne peut plus être utilisée ici !');
          continue;
        }
        return { k: 'move', i: mi };
      }
      if (r === 1) {
        if (B.fx.p.trap) { await say(`${pm().name} est retenu ! Impossible de l'échanger.`); continue; }
        const i = await partyScreen('battle');
        if (i < 0) continue;
        if (i === B.pi) { await say(`${pm().name} est déjà au combat !`); continue; }
        if (ST.party[i].hp <= 0) { await say('Ce Pokheymon est K.O. !'); continue; }
        return { k: 'switch', i };
      }
      if (r === 2) {
        if (B.team.p.noItems) { await say('Pas touche ! Impossible d\'utiliser un objet pendant ce combat.'); continue; }
        const id = await bagScreen(true);
        if (!id) continue;
        if (ITEMS[id].heal) { if (await useHeal(id)) return { k: 'item' }; continue; }
        if (ITEMS[id].ball) { if (!B.wild) { await say(`${B.trainer.name} dévie la balle ! Voler le Pokheymon d'un dresseur, c'est mal !`); continue; } return { k: 'ball', id }; }
        await say('Ce n\'est pas le moment d\'utiliser ça.'); continue;
      }
      if (r === 3) {
        if (!B.wild) { await say('Impossible de fuir un combat de dresseur !'); continue; }
        return { k: 'run' };
      }
    }
  }
  // écran tactile du bas : ATTAQUE / SAC / FUITE / POKHEYMON
  function battleMenu(sel) {
    const NAV = { 0: { down: 2, left: 2, right: 1 }, 2: { up: 0, left: 3, right: 1 }, 3: { up: 0, right: 2 }, 1: { up: 0, left: 2 } };
    B.prompt = `Que doit faire ${pm().name} ?`;
    return new Promise((res) => {
      const o = {
        kind: 'bmenu', sel,
        draw() {},
        drawBottom() {
          drawBottomBattle();
          const done = (k) => () => { pop(this); B.prompt = null; res(k); };
          bigBtn(28, 36, 200, 84, 'ATTAQUE', '#e04848', '#a02828', '#f89090', done(0), 18);
          bigBtn(6, 136, 78, 48, 'SAC', '#f0a030', '#b06a10', '#ffd070', done(2), 13);
          bigBtn(92, 140, 72, 44, 'FUITE', '#4a80e0', '#2a50a0', '#90b8ff', done(3), 13);
          bigBtn(172, 136, 78, 48, 'POKHEYMON', '#4cb050', '#2a7a30', '#90e090', done(1), 10);
          const R = { 0: [28, 36, 200, 84], 2: [6, 136, 78, 48], 3: [92, 140, 72, 44], 1: [172, 136, 78, 48] }[this.sel];
          rr(R[0] - 3, R[1] - 3, R[2] + 6, R[3] + 9, 10, null, 'yel', 3);
        },
        update() {
          for (const d of ['up', 'down', 'left', 'right']) if (hit(d) && NAV[this.sel][d] != null) { this.sel = NAV[this.sel][d]; sfx('blip'); }
          if (hit('a')) { sfx('blip'); pop(this); B.prompt = null; res(this.sel); }
        },
      };
      push(o);
    });
  }
  function moveMenu(m) {
    return new Promise((res) => {
      const pos = (i) => [6 + (i % 2) * 124, 6 + Math.floor(i / 2) * 64];
      const o = {
        kind: 'moves', sel: 0,
        draw() {
          dsBox(0, 144, 256, 48); const s = m.moves[this.sel]; if (!s) return; const M = MOVES[s.id];
          txt(M.n, 16, 150, { size: 10 }); txt(`${{ P: 'Physique', S: 'Spécial', X: 'Statut' }[M.cat]}${M.mixed ? ' (mixte)' : ''}${M.p ? ' · Puissance ' + movePower('p', M, s.id) : ''}`, 16, 165, { size: 9, c: 'gy3' });
          if (!usable(m, 'p', this.sel) && s.pp > 0) txt('Indisponible', 240, 165, { size: 9, c: 'red', align: 'right' });
        },
        drawBottom() {
          drawBottomBattle(); fill('#dfe7d8', 0, 0, W, 30);
          for (let i = 0; i < 4; i++) {
            const [x, y] = pos(i), s = m.moves[i];
            if (!s) { rr(x, y + 30, 120, 56, 8, '#c8d0c0'); continue; }
            const M = MOVES[s.id], c = TYPEC[M.t], ok = usable(m, 'p', i);
            ctx.globalAlpha = ok ? 1 : 0.5;
            rr(x, y + 33, 120, 56, 8, c[1]);
            rr(x, y + 30, 120, 56, 8, c[0], i === this.sel ? 'yel' : 'ol', i === this.sel ? 3 : 1.5);
            rr(x + 5, y + 34, 110, 24, 5, c[2]);
            const name = tw(M.n) > 106 ? M.n.slice(0, 15) + '.' : M.n;
            txt(name, x + 60, y + 40, { align: 'center', size: 11, c: 'txt', sh: 'white' });
            const tn = TYPEN[M.t], ic = typeIcon(M.t); if (ic) ctx.drawImage(ic, x + 5, y + 63); else { rr(x + 5, y + 64, Math.max(40, tw(tn, 8) + 8), 14, 4, c[1]); txt(tn, x + 5 + Math.max(40, tw(tn, 8) + 8) / 2, y + 66, { align: 'center', size: 8, c: 'white', sh: false }); }
            txt(`PP ${s.pp}/${M.pp}`, x + 114, y + 65, { align: 'right', size: 10, c: 'white', sh: c[1] });
            ctx.globalAlpha = 1;
            region(x, y + 30, 120, 56, () => { pop(this); res(i); });
          }
          bigBtn(6, 162, 244, 26, 'RETOUR', '#4a80e0', '#2a50a0', '#90b8ff', () => { pop(this); res(-1); }, 12);
        },
        update() {
          const n = m.moves.length;
          if (hit('left') || hit('right')) { const t = this.sel ^ 1; if (t < n) { this.sel = t; sfx('blip'); } }
          if (hit('up') || hit('down')) { const t = this.sel ^ 2; if (t < n) { this.sel = t; sfx('blip'); } }
          if (hit('a')) { sfx('blip'); pop(this); res(this.sel); } else if (hit('b')) { sfx('blip'); pop(this); res(-1); }
        },
      };
      push(o);
    });
  }
  async function doAction(side, act) {
    if (side === 'e') { if (act < 0) await struggle('e'); else await useMove('e', act); return; }
    if (act.k === 'struggle') await struggle('p'); else await useMove('p', act.i);
  }
  function prioOf(side, act) {
    const m = monOf(side); let p = hasTalent(m, 'ghostfag') ? 2 : 0;
    const mi = side === 'p' ? act && act.k === 'move' ? act.i : -1 : act;
    if (!p && mi >= 0 && m.moves[mi] && MOVES[m.moves[mi].id].prio) p = 1;
    return p;
  }
  async function doTurn(act) {
    B.turn++;
    B.faintedThisTurn = false;
    await startOfTurn();
    const eMi = enemyMove();
    if (act.k === 'run') {
      B.runs++;
      if (B.fx.p.trap) { await say('Tu es retenu ! Impossible de fuir !'); }
      else {
        const ps = eff('p', 'spe'), es = eff('e', 'spe');
        if (ps >= es || rnd(256) < (ps * 32) / Math.max(1, (es / 4) % 256) + 30 * B.runs) { sfx('door'); await say('Tu prends la fuite !'); return 'run'; }
        await say('Impossible de fuir !');
      }
    } else if (act.k === 'switch') {
      await say(`Reviens, ${pm().name} !`, { wait: 14 });
      await anim(14, (t) => (B.pX = Math.round(30 - 140 * t))); B.pShow = false; B.pHud = false;
      B.pi = act.i; await sendOut('p', false);
    } else if (act.k === 'ball') {
      if (await throwBall(act.id)) return 'caught';
    }
    if (act.k !== 'move' && act.k !== 'struggle') {
      await doAction('e', eMi);
      const f = await checkFaint(); if (f !== undefined) return f;
      if (!B.faintedThisTurn) { await endOfTurn(); return checkFaint(); }
      return;
    }
    const pp = prioOf('p', act), ep = prioOf('e', eMi), ps = eff('p', 'spe'), es = eff('e', 'spe');
    const pFirst = pp !== ep ? pp > ep : ps > es || (ps === es && Math.random() < 0.5);
    for (const side of pFirst ? ['p', 'e'] : ['e', 'p']) {
      if (monOf(side).hp <= 0) continue;
      await doAction(side, side === 'p' ? act : eMi);
      const f = await checkFaint(); if (f !== undefined) return f;
      if (B.faintedThisTurn) return;
    }
    await endOfTurn();
    return checkFaint();
  }
  async function checkFaint() {
    if (B.e.hp <= 0) {
      await onFaint('e'); await faintAnim('e');
      await say(`${nm('e')} est K.O. !`);
      await giveExp();
      if (B.wild) return 'win';
      while (B.fi < B.foe.length && B.foe[B.fi].hp <= 0) B.fi++;
      if (B.fi >= B.foe.length) { const alt = B.foe.findIndex((m) => m.hp > 0); if (alt < 0) return 'win'; B.fi = alt; }
      B.e = B.foe[B.fi];
      if (pm().hp > 0) { await say(`${B.trainer.name} va envoyer ${B.e.name} !`); await sendOut('e'); }
      B.faintedThisTurn = true;
      if (pm().hp > 0) return undefined;
      B.eDeferred = true;
    }
    if (pm().hp <= 0) {
      await onFaint('p'); await faintAnim('p');
      await say(`${pm().name} est K.O. !`);
      if (!ST.party.some((m) => m.hp > 0)) {
        await say('{P} n\'a plus de Pokheymon en forme !');
        if (B.trainer && B.trainer.win) await say(`${B.trainer.name} : ${B.trainer.win}`);
        if (B.trainer && B.trainer.onLose) await B.trainer.onLose();
        return 'lose';
      }
      if (B.wild && !(await ask('Envoyer un autre Pokheymon ?'))) { await say('Tu prends la fuite !'); return 'run'; }
      const i = await partyScreen('forced', 'Choisis le prochain Pokheymon.');
      B.pi = ST.party[i] && ST.party[i].hp > 0 ? i : ST.party.findIndex((m) => m.hp > 0);
      await sendOut('p');
      if (B.eDeferred) { B.eDeferred = false; await say(`${B.trainer.name} envoie ${B.e.name} !`); await sendOut('e'); }
      B.faintedThisTurn = true;
      return undefined;
    }
    return undefined;
  }
  // Talent Seconde chance (Chattemoustache) : le premier objet utilisé n'est pas consommé, une fois par partie
  function consumeItem(id) {
    if (!ST.flags.secondChance && ST.party.some((m) => hasTalent(m, 'secondechance'))) { ST.flags.secondChance = true; return false; }
    ST.bag[id]--; return true;
  }
  // Pokheyball : 100 % - 1 % par PV restant - 3 % par niveau au-dessus de 1
  async function throwBall(id) {
    const used = consumeItem(id);
    await say(`{P} lance une ${ITEMS[id].n} !`, { wait: 10 });
    if (!used) await say('Seconde chance ! La balle n\'est pas consommée.');
    sfx('ball');
    const tx = 186, ty = 52;
    await anim(26, (t) => (B.ball = { x: 50 + (tx - 50) * t, y: 140 - (140 - ty) * t - 50 * Math.sin(t * Math.PI) }));
    sfx('pop'); B.eBlink = true; await wait(12); B.eBlink = false; B.eShow = false;
    await anim(10, (t) => (B.ball = { x: tx, y: ty + 26 * t }));
    const e = B.e, chance = clamp(100 - e.hp - 3 * (e.lv - 1), 1, 99);
    const caught = rnd(100) < chance;
    const shakes = caught ? 3 : Math.min(2, Math.floor(Math.random() * 3 * (chance / 100) + Math.random()));
    for (let i = 0; i < shakes; i++) { await wait(16); sfx('shake'); await anim(12, (t) => (B.ball = { x: tx + Math.round(Math.sin(t * Math.PI * 2) * 3), y: ty + 26 })); }
    await wait(16);
    if (!caught) {
      B.ball = null; sfx('pop'); B.eShow = true; B.eBlink = true; await wait(10); B.eBlink = false;
      await say(['Oh non ! Le Pokheymon s\'est libéré !', 'Raah ! Presque !', 'Mince ! Il y était presque !'][shakes] || 'Oh non !');
      return false;
    }
    const jb = say(`Super ! ${e.name} est attrapé !`, { hold: true }); stopSong(); await jingle('victory'); pop(await jb);
    ST.dex.caught[e.sp] = true; e.permDot = 0;
    if (ST.party.length < 6) { ST.party.push(e); await say(`${e.name} rejoint ton équipe !`); }
    else { ST.box.push(e); await say(`Ton équipe est pleine. ${e.name} est envoyé au PC.`); }
    B.ball = null;
    return true;
  }

  /* =====================================================================
     ÉCRAN TITRE
     ===================================================================== */
  // logo du jeu (fourni par Rigodrolax)
  const LOGO_IMG = new Image(); LOGO_IMG.src = 'data:image/webp;base64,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';
  function drawTitle(t) {
    const grd = ctx.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, '#1c3a6a'); grd.addColorStop(0.6, '#3a78b8'); grd.addColorStop(1, '#8cc8e8');
    ctx.fillStyle = grd; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 30; i++) { const x = (hash(i, 1) * W + t * (0.2 + hash(i, 2) * 0.4)) % W, y = hash(i, 3) * 90; ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t / 30 + i)); fill('white', x, y, 1, 1); }
    ctx.globalAlpha = 1;
    fill('#3c8a3c', 0, 164, W, 28); fill('#5aa84a', 0, 162, W, 4);
    if (SPR.base && SPR.base.complete && SPR.base.naturalWidth) ctx.drawImage(SPR.base, 65, 150); else ctx.drawImage(SPR.platE, 64, 152);
    ctx.drawImage(SPR.dextroF, 96, 104 + Math.round(Math.sin(t / 25) * 2));
    if (LOGO_IMG.complete && LOGO_IMG.naturalWidth) {
      const lw = 236, lh = Math.round((LOGO_IMG.naturalHeight * lw) / LOGO_IMG.naturalWidth), bob = Math.round(Math.sin(t / 40) * 1.5);
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(LOGO_IMG, Math.round((W - lw) / 2), 4 + bob, lw, lh);
      ctx.imageSmoothingEnabled = false;
    } else {
      ctx.font = `bold 34px ${FONT}`; ctx.textAlign = 'center'; ctx.lineWidth = 8; ctx.strokeStyle = '#102030'; ctx.strokeText('POKHEYMON', 128, 18);
      ctx.fillStyle = '#f8d030'; ctx.fillText('POKHEYMON', 128, 18); ctx.textAlign = 'left';
    }
  }
  function drawBottomTitle() {
    bgPattern('#1c3a6a', '#22426f');
    if (!UI.length) { if ((frame >> 5) & 1) txt('Touche l\'écran ou appuie sur A', 128, 88, { align: 'center', c: 'white', sh: 'black' }); region(0, 0, W, H, () => { pressed.a = true; }); }
    txt(`${VERSION}  ·  Topic NNN jvc`, 128, 174, { align: 'center', size: 9, c: '#90a8d0', sh: false });
  }
  function titleScreen() {
    scene = 'title'; music('town');
    const o = { kind: 'titlewait', draw() {}, tap() { pressed.a = true; }, update() { if (hit('a') || hit('start')) { sfx('blip'); pop(this); run(titleMenu); } } };
    push(o);
  }
  function titleChoice(items) {
    return new Promise((res) => {
      const o = {
        kind: 'tmenu', sel: 0, draw() {},
        drawBottom() {
          bgPattern('#1c3a6a', '#22426f');
          items.forEach((l, i) => { bigBtn(28, 30 + i * 62, 200, 48, l, i === 0 ? '#4cb050' : '#4a80e0', i === 0 ? '#2a7a30' : '#2a50a0', i === 0 ? '#90e090' : '#90b8ff', () => { pop(this); res(i); }, 14); if (i === this.sel) rr(25, 27 + i * 62, 206, 57, 10, null, 'yel', 3); });
        },
        update() { if (hit('up') || hit('down')) { this.sel = (this.sel + 1) % items.length; sfx('blip'); } if (hit('a')) { sfx('blip'); pop(this); res(this.sel); } },
      };
      push(o);
    });
  }
  function avatarChoice(cur) {
    const keys = Object.keys(AVATARS);
    return new Promise((res) => {
      const o = {
        kind: 'avatar', sel: Math.max(0, keys.indexOf(cur)),
        draw() { dsBox(0, 144, 256, 48); txt('Choisis ton apparence sur l\'écran du bas.', 16, 152); txt('Gauche/Droite pour changer, A pour valider.', 16, 169, { c: 'gy3' }); },
        drawBottom() {
          bgPattern('#1c3a6a', '#22426f');
          txt('Choisis ton apparence', 128, 8, { align: 'center', c: 'white', sh: 'black' });
          keys.forEach((k, i) => {
            const x = 8 + i * 82, on = i === this.sel, set = SPR.av ? SPR.av[k] : SPR.ch.hero;
            rr(x, 26, 76, 130, 10, on ? '#f8f0c8' : '#d8e0ee', on ? 'yel' : 'ol', on ? 3 : 1.5);
            const im_ = set.down[(frame >> 4) % 4 === 1 ? 1 : (frame >> 4) % 4 === 3 ? 3 : 0];
            ctx.drawImage(im_, x + 38 - im_.width, 36, im_.width * 2, im_.height * 2);
            txt(AVATARS[k].label, x + 38, 136, { align: 'center', size: 10 });
            region(x, 26, 76, 130, () => { if (this.sel === i) { pop(this); res(k); } else this.sel = i; });
          });
          bigBtn(68, 162, 120, 26, 'VALIDER', '#4cb050', '#2a7a30', '#90e090', () => { pop(this); res(keys[this.sel]); }, 12);
        },
        update() {
          if (hit('left')) { this.sel = (this.sel + keys.length - 1) % keys.length; sfx('blip'); }
          if (hit('right')) { this.sel = (this.sel + 1) % keys.length; sfx('blip'); }
          if (hit('a')) { sfx('blip'); pop(this); res(keys[this.sel]); }
        },
      };
      push(o);
    });
  }
  async function titleMenu() {
    const sv = loadSave();
    const r = await titleChoice(sv ? ['CONTINUER', 'NOUVELLE PARTIE'] : ['NOUVELLE PARTIE']);
    if (sv && r === 0) {
      if (sv.v === 1) { sv.money = Math.max(30, Math.round(sv.money / 100)); }
      AG = null; (sv.party || []).forEach(migrateMon); (sv.box || []).forEach(migrateMon);
      if (sv.flags && sv.flags.starter) sv.flags.opening = true;
      Object.assign(ST, { lastCentre: sv.lastCentre, avatar: AV_OLD[sv.avatar] || sv.avatar || 'h1', name: sv.name, party: sv.party, box: sv.box || [], bag: sv.bag, money: sv.money, flags: sv.flags || {}, dex: sv.dex || { seen: {}, caught: {} }, time: sv.time || 0 });
      if (ST.flags.starter) startAsterion();
      return startWorld(sv.map, sv.x, sv.y, sv.dir);
    }
    if (sv && !(await ask('Effacer la partie sauvegardée et recommencer ?'))) return run(titleMenu);
    ST.name = detectPseudo();
    Object.assign(ST, { party: [], box: [], bag: { ball: 0, potion: 0 }, money: 30, flags: {}, dex: { seen: {}, caught: {} }, time: 0, lastCentre: null }); AG = null;
    await say('Salut, {P} ! Bienvenue dans le monde des POKHEYMON. D\'abord, à quoi tu ressembles ?');
    ST.avatar = await avatarChoice(ST.avatar);
    await say('Parfait ! Bienvenue à BOURG-NONUT, le bourg où personne ne craque.');
    await say('Flèches ou ZQSD pour bouger. A (Espace) = parler, B (C ou Maj) = retour et courir, START (Entrée) = menu.');
    startWorld('house', 2, 5, 'up');
  }
  function startWorld(map, x, y, dir) {
    loadMap(map, x, y, dir); scene = 'world'; music('town');
    fade = 1; run(async () => { await fadeTo(0, 16); if (map === 'house' && !ST.flags.intro) await introMom(); });
  }
  function detectPseudo() {
    const el = document.querySelector('.headerAccount__pseudo, .account-pseudo, [class*="headerAccount__pseudo"]');
    const s = el && el.textContent.trim();
    return s ? s.toUpperCase().slice(0, 12) : 'KHEY';
  }

  /* =====================================================================
     INTÉGRATION À LA PAGE
     ===================================================================== */
  let started = false;
  const overlayOpen = () => root && root.style.display !== 'none';
  function closeOverlay() { if (root) root.style.display = 'none'; stopSong(); for (const k in held) held[k] = false; }
  let buildP = null;
  async function openOverlay() {
    if (!root) buildP = build();
    root.style.display = 'flex'; resize(); ac();
    await buildP;
    if (!started) { started = true; titleScreen(); } else if (ST.music) playSong(ST.music);
  }
  async function build() {
    const css = document.createElement('style');
    css.textContent = `
      #pkh-root{position:fixed;inset:0;z-index:2147483000;background:radial-gradient(#3a3f4a,#16181d);display:flex;flex-direction:column;align-items:center;justify-content:center;touch-action:none;user-select:none;-webkit-user-select:none;font-family:sans-serif}
      #pkh-ds{display:flex;flex-direction:column;align-items:center;gap:0;background:#2b2e36;padding:8px 8px 10px;border-radius:14px;box-shadow:0 0 0 2px #50545e,0 14px 40px #000}
      #pkh-ds canvas{display:block;image-rendering:pixelated;background:#000}
      #pkh-hinge{width:100%;height:10px;background:linear-gradient(#1c1e24,#3a3d46,#1c1e24);margin:4px 0;border-radius:3px}
      #pkh-close{position:absolute;top:10px;right:12px;width:36px;height:36px;border-radius:50%;border:0;background:#2b2e36;color:#e0e6f0;font-size:18px;cursor:pointer;z-index:2}
      #pkh-pad{display:none;width:min(100vw,520px);height:150px;position:relative;flex:0 0 auto}
      #pkh-root.touch #pkh-pad{display:block}
      .pkh-b{position:absolute;border-radius:50%;background:#e8e8ee;color:#2b2e36;font:bold 18px sans-serif;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 0 #8a8e98}
      .pkh-b.on{transform:translateY(3px);box-shadow:0 1px 0 #8a8e98}
      .pkh-s{position:absolute;width:62px;height:22px;border-radius:11px;background:#50545e;color:#e0e6f0;font:bold 10px sans-serif;display:flex;align-items:center;justify-content:center}
      #pkh-dpad{position:absolute;left:16px;top:10px;width:126px;height:126px}
      #pkh-dpad i{position:absolute;background:#e8e8ee;box-shadow:0 3px 0 #8a8e98}
      #pkh-dpad .h{left:0;top:42px;width:126px;height:42px;border-radius:6px}
      #pkh-dpad .v{left:42px;top:0;width:42px;height:126px;border-radius:6px}
    `;
    document.head.appendChild(css);
    root = document.createElement('div'); root.id = 'pkh-root';
    if ('ontouchstart' in window || matchMedia('(pointer:coarse)').matches) root.classList.add('touch');
    const ds = document.createElement('div'); ds.id = 'pkh-ds';
    cvTop = document.createElement('canvas'); cvTop.width = W * S; cvTop.height = H * S; cTop = cvTop.getContext('2d');
    cvBot = document.createElement('canvas'); cvBot.width = W * S; cvBot.height = H * S; cBot = cvBot.getContext('2d');
    const hinge = document.createElement('div'); hinge.id = 'pkh-hinge';
    ds.append(cvTop, hinge, cvBot); root.appendChild(ds);
    cvTop.addEventListener('pointerdown', onTapTop); cvBot.addEventListener('pointerdown', onTapBot);
    const close = document.createElement('button'); close.id = 'pkh-close'; close.textContent = '✕'; close.onclick = closeOverlay; root.appendChild(close);
    const pad = document.createElement('div'); pad.id = 'pkh-pad';
    pad.innerHTML = `<div id="pkh-dpad"><i class="h"></i><i class="v"></i></div>
      <div class="pkh-b" data-k="b" style="right:92px;top:58px;width:58px;height:58px">B</div>
      <div class="pkh-b" data-k="a" style="right:18px;top:22px;width:58px;height:58px">A</div>
      <div class="pkh-s" data-k="start" style="left:calc(50% - 22px);top:112px">START</div>`;
    root.appendChild(pad);
    pad.querySelectorAll('[data-k]').forEach((el) => {
      const k = el.dataset.k;
      const on = (e) => { e.preventDefault(); ac(); if (!held[k]) pressed[k] = true; held[k] = true; el.classList.add('on'); };
      const off = (e) => { e.preventDefault(); held[k] = false; el.classList.remove('on'); };
      el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('pointerleave', off);
    });
    const dp = pad.querySelector('#pkh-dpad'); let dpId = null;
    const setDir = (d) => { for (const k of ['up', 'down', 'left', 'right']) { if (k === d) { if (!held[k]) pressed[k] = true; held[k] = true; } else held[k] = false; } };
    const dpMove = (e) => {
      const r = dp.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
      if (Math.hypot(x, y) < 10) return setDir(null);
      setDir(Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : y > 0 ? 'down' : 'up');
    };
    dp.addEventListener('pointerdown', (e) => { e.preventDefault(); ac(); dpId = e.pointerId; dp.setPointerCapture(e.pointerId); dpMove(e); });
    dp.addEventListener('pointermove', (e) => { if (e.pointerId === dpId) dpMove(e); });
    const dpEnd = (e) => { if (e.pointerId === dpId) { dpId = null; setDir(null); } };
    dp.addEventListener('pointerup', dpEnd); dp.addEventListener('pointercancel', dpEnd);
    document.body.appendChild(root);
    window.addEventListener('resize', resize);
    buildGround(); buildObjects(); buildSprites();
    try { await Promise.all([TSET_IMG.decode(), FIMG.decode(), SPR.base.decode(), NPC_IMG.decode(), NPC2_IMG.decode(), TYPEICON_IMG.decode(), HOUSEF_IMG.decode(), LAVA_IMG.decode(), LOGO_IMG.decode(), DEX_IMG.decode(), DEX_ICON.decode(), BAL_IMG.decode(), BAL_ICON.decode()]); } catch (e) { console.warn('[Pokheymon] image', e); }
    if (TSET_IMG.naturalWidth) applyTileset();
    if (NPC_IMG.naturalWidth) buildNpcAtlas();
    extraSprites(); barsObject(); applyUserArt();
    if (DEX_IMG.naturalWidth && DEX_ICON.naturalWidth) applyDextroSprite();
    buildMonSprites(); customMonSprites();
    buildMaps();
    loop();
  }
  function resize() {
    if (!root) return;
    const touch = root.classList.contains('touch'), padH = touch ? 150 : 0;
    const maxW = Math.min(window.innerWidth - 20, 768), maxH = window.innerHeight - padH - 40;
    const scale = Math.max(0.8, Math.min(maxW / W, maxH / (H * 2 + 10)));
    for (const c of [cvTop, cvBot]) { c.style.width = Math.floor(W * scale) + 'px'; c.style.height = Math.floor(H * scale) + 'px'; }
  }
  document.addEventListener('keydown', (e) => keyEv(e, true), true);
  document.addEventListener('keyup', (e) => keyEv(e, false), true);

  function addLauncher() {
    const b = document.createElement('button');
    b.textContent = '▶ POKHEYMON';
    b.title = 'Pokheymon — Version NNN';
    Object.assign(b.style, { position: 'fixed', right: '14px', bottom: '74px', zIndex: 2147482000, padding: '9px 14px', borderRadius: '18px', border: '2px solid #102030',
      background: 'linear-gradient(#d8ff98,#58c040)', color: '#102030', font: 'bold 13px sans-serif', cursor: 'pointer', boxShadow: '0 3px 0 #2a7a30' });
    b.onclick = openOverlay;
    document.body.appendChild(b);
  }
  addLauncher();
  window.__pokheymon = { open: openOverlay, G: ST, get B() { return B; }, get ui() { return UI.length; }, get busy() { return busy; }, get scene() { return scene; },
    get top() { const o = UI[UI.length - 1]; return o ? o.kind : null; }, get topInfo() { const o = UI[UI.length - 1]; return o ? JSON.stringify({ k: o.kind, p: o.pages, hold: o.hold, wait: o.wait, done: o.done, n: UI.length, kinds: UI.map((u) => u.kind) }) : null; }, P, blocked, makeMon, MOVES, SPECIES, get SPR() { return SPR; }, startWild: (sp, lv) => run(() => battle({ wild: makeMon(sp, lv) })), startDuel: (team) => run(() => duel('TEST', 'sbire', team)), async fuzz(n) { FAST = true; const K = ['a', 'a', 'a', 'a', 'right', 'down', 'left', 'up', 'b']; for (let i = 0; i < n; i++) { if (i % 3 === 0) pressed[K[rnd(K.length)]] = true; update(); for (let k = 0; k < 30; k++) await null; } }, CUT, get NPCS() { return NPCS; }, loadMap, healAll, ITEMS, get map() { const m = curMap(); return { w: m.w, h: m.h, warps: m.warps, exits: m.exits }; } };
})();
