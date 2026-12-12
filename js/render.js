/* Desenho em canvas: panorama da cidade e interior das lojas */
(() => {
const DZ = window.DZ, U = DZ.U;
const R = DZ.R = { W: 0, H: 0, dpr: 1 };

/* ---------- cores ---------- */
const hex2rgb = h => {
  h = h.replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  const n = parseInt(h, 16);
  return [n >> 16 & 255, n >> 8 & 255, n & 255];
};
const toHex = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const shade = (h, k) => {
  const [r, g, b] = hex2rgb(h);
  return k >= 0 ? toHex(r + (255 - r) * k, g + (255 - g) * k, b + (255 - b) * k) : toHex(r * (1 + k), g * (1 + k), b * (1 + k));
};
const mix = (a, b, t) => {
  const A = hex2rgb(a), B = hex2rgb(b);
  return toHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
};
const rgba = (h, a) => { const [r, g, b] = hex2rgb(h); return `rgba(${r},${g},${b},${a})`; };
R.shade = shade; R.mix = mix;

/* ---------- primitivas ---------- */
const rr = (c, x, y, w, h, r, fill) => {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
};
const circ = (c, x, y, r, fill) => { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, Math.PI * 2); if (fill) { c.fillStyle = fill; c.fill(); } };
const ell = (c, x, y, rx, ry, fill) => { c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, Math.PI * 2); if (fill) { c.fillStyle = fill; c.fill(); } };
const FONT = '"Fredoka", "Nunito", system-ui, sans-serif';

/* ---------- canvas ---------- */
R.init = cv => {
  R.cv = cv;
  R.ctx = cv.getContext('2d');
  R.ro = new ResizeObserver(() => R.resize());
  R.ro.observe(cv.parentElement);
  R.resize();
};
R.resize = () => {
  const p = R.cv.parentElement;
  const w = p.clientWidth, h = p.clientHeight;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  R.cv.width = Math.max(1, Math.round(w * dpr));
  R.cv.height = Math.max(1, Math.round(h * dpr));
  R.W = w; R.H = h; R.dpr = dpr;
  R.cityGen = null;
};
R.draw = now => {
  const c = R.ctx, S = DZ.S;
  if (!R.W || !R.H) return;
  c.setTransform(R.dpr, 0, 0, R.dpr, 0, 0);
  if (S.view === 'store') {
    const s = DZ.store(S.sel);
    if (s) { R.store(c, s, now); return; }
  }
  R.city(c, now);
};

/* ---------- luz do dia ---------- */
const SKY = [
  [0, '#0b1230', '#1b2552'], [4.5, '#141c45', '#2f3470'], [6, '#f08a5d', '#5f7fc9'], [7.5, '#ffd6a5', '#77b7f0'],
  [9, '#bfe6ff', '#58aef0'], [16, '#c6e9ff', '#5aa9ea'], [17.8, '#ffc28a', '#6d8fd6'], [19, '#ff7f62', '#3c3f86'],
  [20.5, '#22265a', '#141b42'], [24, '#0b1230', '#1b2552'],
];
R.sky = h => {
  for (let i = 0; i < SKY.length - 1; i++) {
    const [a, b1, t1] = SKY[i], [b, b2, t2] = SKY[i + 1];
    if (h >= a && h <= b) { const k = (h - a) / (b - a); return [mix(t1, t2, k), mix(b1, b2, k)]; }
  }
  return [SKY[0][2], SKY[0][1]];
};
R.night = h => {
  if (h >= 7 && h <= 17.5) return 0;
  if (h > 17.5 && h < 20) return (h - 17.5) / 2.5;
  if (h > 5 && h < 7) return 1 - (h - 5) / 2;
  return 1;
};

/* =================== CIDADE =================== */
const STYLE = {
  vila:   { n: 8, h: [.1, .17], w: [.1, .15], cols: ['#f2c6a0', '#e8a87c', '#f6e3b4', '#c8d6b9', '#eab7b0', '#bcd4e6', '#f3d27a'], kind: 'house' },
  jardim: { n: 6, h: [.13, .21], w: [.13, .17], cols: ['#f4f1de', '#f2cc8f', '#e9a178', '#a8d5d8', '#d9c2e9'], kind: 'garden' },
  centro: { n: 6, h: [.16, .27], w: [.13, .17], cols: ['#e76f51', '#f4a261', '#3fa39a', '#e9c46a', '#f6efe3', '#ef8354', '#5d8bc4'], kind: 'colonial' },
  orla:   { n: 3, h: [.24, .36], w: [.14, .17], cols: ['#ffffff', '#f6f1ea', '#ffe8cc', '#e3f2f7'], kind: 'hotel' },
  fin:    { n: 6, h: [.32, .52], w: [.12, .17], cols: ['#5a7fa6', '#3d5a80', '#7fa3c4', '#2f4f73', '#6c8fb3'], kind: 'tower' },
};
const SHORT = { vila: 'Vila', jardim: 'Jardim', centro: 'Centro', orla: 'Orla', fin: 'Financeiro' };
R.ORDER = ['vila', 'jardim', 'centro', 'fin', 'orla'];
R.genCity = () => {
  const out = {};
  DZ.DISTRICTS.forEach((d, i) => {
    const rnd = U.seeded(4242 + i * 97);
    const st = STYLE[d.id];
    const L = (a) => a[0] + rnd() * (a[1] - a[0]);
    const back = [], front = [];
    const lim = d.id === 'orla' ? .55 : 1;
    let x = -.04;
    while (x < lim) { const w = L(st.w) * 1.05; back.push({ x, w, h: L(st.h) * 1.3, col: st.cols[(rnd() * st.cols.length) | 0], r: rnd(), seed: (rnd() * 1e6) | 0 }); x += w * .75; }
    x = .02;
    while (x < lim - .06) { const w = L(st.w); front.push({ x, w, h: L(st.h), col: st.cols[(rnd() * st.cols.length) | 0], r: rnd(), seed: (rnd() * 1e6) | 0 }); x += w + .015 + rnd() * .02; }
    if (d.id === 'centro') front.splice(2, 1, { x: front[2] ? front[2].x : .4, w: .16, h: .34, col: '#f6efe3', dome: true, r: .5, seed: 77 });
    const extras = [];
    for (let k = 0; k < 5; k++) extras.push({ x: rnd(), s: .7 + rnd() * .6, r: rnd() });
    out[d.id] = { back, front, extras };
  });
  return out;
};

R.city = (c, now) => {
  const S = DZ.S, W = R.W, H = R.H;
  const hr = U.hour(S.t);
  const nf = R.night(hr);
  if (!R.cityGen) R.cityGen = R.genCity();
  const G = R.cityGen;
  const gy = Math.round(H * .8), seg = W / 5, hz = H * .6;
  const [skyT, skyB] = R.sky(hr);
  let g = c.createLinearGradient(0, 0, 0, gy);
  g.addColorStop(0, skyT); g.addColorStop(1, skyB);
  c.fillStyle = g; c.fillRect(0, 0, W, H);

  // estrelas
  if (nf > .2) {
    const rnd = U.seeded(9);
    c.fillStyle = `rgba(255,255,240,${.75 * nf})`;
    for (let i = 0; i < 70; i++) { const x = rnd() * W, y = rnd() * hz * .9, r = rnd() * 1.3 + .3; c.fillRect(x, y, r, r); }
  }
  // sol / lua
  const dayP = (hr - 6) / 13;
  if (dayP > -.05 && dayP < 1.05) {
    const sx = W * (.08 + .84 * dayP), sy = hz - Math.sin(Math.PI * U.clamp(dayP, 0, 1)) * hz * .8 + 10;
    const sr = Math.max(14, H * .045);
    const gl = c.createRadialGradient(sx, sy, sr * .4, sx, sy, sr * 3);
    gl.addColorStop(0, 'rgba(255,236,160,.55)'); gl.addColorStop(1, 'rgba(255,236,160,0)');
    c.fillStyle = gl; c.fillRect(sx - sr * 3, sy - sr * 3, sr * 6, sr * 6);
    circ(c, sx, sy, sr, '#ffe27a');
  } else {
    const nP = ((hr + 24 - 19) % 24) / 11;
    const mx = W * (.1 + .8 * nP), my = hz - Math.sin(Math.PI * U.clamp(nP, 0, 1)) * hz * .7 + 14;
    const mr = Math.max(10, H * .03);
    circ(c, mx, my, mr, '#f4f1de');
    circ(c, mx + mr * .4, my - mr * .2, mr * .85, skyT);
  }
  // nuvens
  const cloudCol = mix('#ffffff', skyB, .25 + nf * .5);
  for (let i = 0; i < 5; i++) {
    const sp = 6 + i * 2.3;
    const cx = ((now / 1000 * sp + i * W * .31) % (W + 260)) - 130;
    const cy = H * (.1 + (i % 3) * .09);
    const k = (H * .035) * (1 + (i % 2) * .4);
    c.fillStyle = rgba(cloudCol, .85);
    ell(c, cx, cy, k * 2.2, k * .8); c.fill();
    circ(c, cx - k * .8, cy - k * .4, k * .8); c.fill();
    circ(c, cx + k * .5, cy - k * .6, k); c.fill();
  }
  // morros ao fundo
  const hill1 = mix('#9fb6c9', skyB, .45), hill2 = mix('#7f9a8a', skyB, .35);
  c.fillStyle = hill1;
  c.beginPath(); c.moveTo(0, hz + H * .06);
  for (let x = 0; x <= W; x += W / 8) c.quadraticCurveTo(x + W / 16, hz - H * (.05 + ((x * 7) % 5) / 60), x + W / 8, hz + H * .04);
  c.lineTo(W, gy); c.lineTo(0, gy); c.fill();
  c.fillStyle = hill2;
  c.beginPath(); c.moveTo(0, hz + H * .12);
  for (let x = 0; x <= W; x += W / 5) c.quadraticCurveTo(x + W / 10, hz + H * .01, x + W / 5, hz + H * .1);
  c.lineTo(W, gy); c.lineTo(0, gy); c.fill();

  // mar da orla
  const ox = seg * 4;
  g = c.createLinearGradient(0, hz + H * .06, 0, gy);
  g.addColorStop(0, mix('#4fb3d9', skyB, .2)); g.addColorStop(1, '#1f7fb0');
  c.fillStyle = g; c.fillRect(ox + seg * .45, hz + H * .07, W - ox - seg * .45, gy - hz - H * .07);
  c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.2;
  for (let i = 0; i < 6; i++) {
    const wy = hz + H * .1 + i * (gy - hz - H * .1) / 6;
    const off = Math.sin(now / 900 + i) * 6;
    c.beginPath(); c.moveTo(ox + seg * .5 + off, wy); c.quadraticCurveTo(ox + seg * .7 + off, wy - 3, ox + seg * .9 + off, wy); c.stroke();
  }

  const lit = [];
  R.ORDER.forEach((id, i) => R.district(c, DZ.dist(id), G[id], i * seg, seg, gy, H, nf, lit, now, skyB));

  // calçada e rua
  c.fillStyle = '#cfc6b8'; c.fillRect(0, gy, W, H * .04);
  c.fillStyle = '#9a9184'; c.fillRect(0, gy + H * .04, W, 3);
  const ry = gy + H * .04 + 3;
  c.fillStyle = '#3b3a40'; c.fillRect(0, ry, W, H - ry);
  c.fillStyle = 'rgba(255,255,255,.55)';
  const midY = ry + (H - ry) / 2;
  for (let x = ((now / 40) % 40) - 40; x < W; x += 40) c.fillRect(x, midY - 1, 20, 2);
  // areia da praia
  c.fillStyle = '#f1d9a4';
  c.beginPath(); c.moveTo(ox + seg * .4, gy); c.quadraticCurveTo(ox + seg * .7, gy - H * .035, W, gy - H * .03); c.lineTo(W, gy); c.fill();
  R.beach(c, G.orla, ox, seg, gy, H);

  // pedestres e carros
  const busy = DZ.DISTRICTS[0].curve[Math.floor(hr)] || .1;
  const nCars = 3 + Math.round(busy * 6);
  const carCols = ['#e63946', '#f1faee', '#ffb703', '#219ebc', '#2a9d8f', '#adb5bd', '#8d5fd3', '#fb8500'];
  for (let i = 0; i < nCars; i++) {
    const dir = i % 2 ? 1 : -1, lane = dir > 0 ? midY + (H - ry) * .22 : midY - (H - ry) * .22;
    const sp = 45 + (i * 17) % 40;
    let x = ((now / 1000 * sp + i * 173) % (W + 120)) - 60;
    if (dir < 0) x = W - x;
    const cw = Math.max(22, W * .035), ch = Math.max(9, (H - ry) * .26);
    const col = carCols[i % carCols.length];
    rr(c, x - cw / 2, lane - ch / 2, cw, ch, ch * .4, col);
    rr(c, x - cw * .2, lane - ch * .38, cw * .4, ch * .76, ch * .2, 'rgba(30,40,60,.65)');
    if (nf > .3) {
      const hx = x + dir * cw / 2;
      const hg = c.createRadialGradient(hx, lane, 1, hx + dir * cw, lane, cw * 1.2);
      hg.addColorStop(0, `rgba(255,240,180,${.6 * nf})`); hg.addColorStop(1, 'rgba(255,240,180,0)');
      c.fillStyle = hg; c.fillRect(hx - cw * 1.4, lane - cw, cw * 2.8, cw * 2);
    }
  }
  const nPed = Math.round(4 + busy * 12);
  for (let i = 0; i < nPed; i++) {
    const sp = 10 + (i * 7) % 14, dir = i % 2 ? 1 : -1;
    let x = ((now / 1000 * sp + i * 97) % (W + 20)) - 10;
    if (dir < 0) x = W - x;
    const py = gy + H * .02 + (i % 3) * 2;
    const k = Math.max(3, H * .012);
    circ(c, x, py - k * 2.4, k * .7, ['#f1c7a5', '#c68863', '#6e4630', '#e0a77f'][i % 4]);
    rr(c, x - k * .7, py - k * 1.8, k * 1.4, k * 1.8, k * .5, ['#e63946', '#457b9d', '#ffb703', '#2a9d8f', '#8d5fd3'][i % 5]);
  }

  // noite
  if (nf > 0) { c.fillStyle = `rgba(10,14,40,${.42 * nf})`; c.fillRect(0, hz * .2, W, H); }
  if (nf > .15) {
    for (const w of lit) { c.fillStyle = `rgba(255,214,120,${.95 * nf})`; c.fillRect(w[0], w[1], w[2], w[3]); }
    for (let x = seg * .25; x < W; x += seg / 2) {
      const lg = c.createRadialGradient(x, gy - H * .05, 1, x, gy - H * .05, H * .07);
      lg.addColorStop(0, `rgba(255,220,150,${.5 * nf})`); lg.addColorStop(1, 'rgba(255,220,150,0)');
      c.fillStyle = lg; c.fillRect(x - H * .07, gy - H * .12, H * .14, H * .14);
    }
  }
  // postes
  for (let x = seg * .25; x < W; x += seg / 2) {
    c.fillStyle = '#3d3d45'; c.fillRect(x - 1.5, gy - H * .05, 3, H * .05);
    circ(c, x, gy - H * .052, 3.5, nf > .15 ? '#ffe7a8' : '#d9d9d9');
  }

  // rótulos, cadeados, pins, seleção
  const lvl = DZ.level().n;
  R.ORDER.forEach((id, i) => {
    const d = DZ.dist(id);
    const x0 = i * seg;
    const locked = lvl < d.lvl;
    const sel = S.citySel === d.id, hov = R.hoverDist === d.id;
    if (locked) {
      const lg2 = c.createLinearGradient(0, gy - H * .55, 0, gy);
      lg2.addColorStop(0, 'rgba(20,18,30,0)'); lg2.addColorStop(1, 'rgba(20,18,30,.6)');
      c.fillStyle = lg2; c.fillRect(x0, gy - H * .55, seg, H * .55);
      R.lock(c, x0 + seg / 2, gy * .5, Math.max(12, Math.min(seg * .14, 26)));
      c.fillStyle = '#fff'; c.font = `600 ${Math.max(12, Math.min(16, seg * .1))}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'top';
      c.fillText(`Nível ${d.lvl}`, x0 + seg / 2, gy * .5 + Math.min(seg * .16, 30));
    }
    if (hov) {
      const hg = c.createRadialGradient(x0 + seg / 2, gy, 2, x0 + seg / 2, gy, seg * .6);
      hg.addColorStop(0, 'rgba(255,214,90,.45)'); hg.addColorStop(1, 'rgba(255,214,90,0)');
      c.fillStyle = hg; c.fillRect(x0 - seg * .1, gy - seg * .6, seg * 1.2, seg * .7);
    }
    const name = seg < 150 ? SHORT[d.id] : d.n;
    const fs = Math.max(12, Math.min(15, seg * .085));
    c.font = `600 ${fs}px ${FONT}`;
    const tw = c.measureText(name).width + 18;
    const py = gy + H * .04 + 8;
    rr(c, x0 + seg / 2 - tw / 2, py, tw, fs + 12, 8, sel ? '#ffc62e' : 'rgba(255,255,255,.92)');
    c.fillStyle = '#1c1a1d'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(name, x0 + seg / 2, py + (fs + 12) / 2 + 1);
    // pins das lojas
    const mine = S.stores.filter(s => s.district === d.id);
    mine.forEach((s, k) => {
      const blds = G[d.id].front;
      const b = blds[(k * 2 + 1) % blds.length];
      const px = x0 + (b.x + b.w / 2) * seg + (k >= blds.length ? 6 : 0);
      const py2 = gy - b.h * H - 16 - Math.sin(now / 400 + k) * 3;
      R.pin(c, px, py2, DZ.BIZ[s.biz].awn, Math.max(9, Math.min(14, seg * .07)));
    });
  });
};
R.lock = (c, x, y, k) => {
  c.strokeStyle = '#fff'; c.lineWidth = k * .22;
  c.beginPath(); c.arc(x, y - k * .35, k * .45, Math.PI, 0); c.stroke();
  rr(c, x - k * .7, y - k * .35, k * 1.4, k * 1.1, k * .2, '#ffc62e');
  circ(c, x, y + k * .15, k * .16, '#1c1a1d');
};
R.pin = (c, x, y, col, k) => {
  c.fillStyle = 'rgba(0,0,0,.25)'; ell(c, x, y + k * 2.1, k * .6, k * .22); c.fill();
  c.beginPath(); c.moveTo(x, y + k * 2); c.bezierCurveTo(x - k * 1.3, y + k * .4, x - k, y - k * 1.1, x, y - k * 1.1);
  c.bezierCurveTo(x + k, y - k * 1.1, x + k * 1.3, y + k * .4, x, y + k * 2); c.fillStyle = col; c.fill();
  c.lineWidth = 2; c.strokeStyle = '#fff'; c.stroke();
  circ(c, x, y, k * .42, '#fff');
};
R.beach = (c, Gd, ox, seg, gy, H) => {
  for (const e of Gd.extras) {
    const x = ox + seg * (.6 + e.x * .38);
    if (x > R.W - 6) continue;
    if (e.r > .5) {
      const k = H * .05 * e.s;
      c.strokeStyle = '#6b4f2a'; c.lineWidth = Math.max(2, k * .12);
      c.beginPath(); c.moveTo(x, gy - 2); c.quadraticCurveTo(x - k * .2, gy - k, x + k * .1, gy - k * 1.6); c.stroke();
      c.fillStyle = '#2f9e5b';
      for (let a = 0; a < 5; a++) { const an = -Math.PI + a * Math.PI / 4; ell(c, x + k * .1 + Math.cos(an) * k * .5, gy - k * 1.6 + Math.sin(an) * k * .2, k * .55, k * .16); c.fill(); }
    } else {
      const k = H * .03 * e.s;
      c.strokeStyle = '#555'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, gy - 2); c.lineTo(x, gy - k * 1.4); c.stroke();
      c.beginPath(); c.moveTo(x - k, gy - k * 1.3); c.quadraticCurveTo(x, gy - k * 2.3, x + k, gy - k * 1.3); c.closePath();
      c.fillStyle = e.x > .5 ? '#ef476f' : '#ffb703'; c.fill();
    }
  }
};
R.district = (c, d, Gd, x0, seg, gy, H, nf, lit, now, skyB) => {
  const st = STYLE[d.id];
  for (const b of Gd.back) R.bld(c, st.kind, b, x0, seg, gy, H, mix(b.col, skyB, .45), false, lit, skyB);
  for (const b of Gd.front) R.bld(c, b.dome ? 'church' : st.kind, b, x0, seg, gy, H, b.col, true, lit, skyB);
  if (d.id === 'jardim') {
    for (let i = 0; i < 4; i++) {
      const x = x0 + seg * (.12 + i * .25), k = H * .035;
      c.fillStyle = '#6b4f2a'; c.fillRect(x - 2, gy - k * 1.2, 4, k * 1.2);
      circ(c, x, gy - k * 1.6, k * .9, '#3f9b5f'); circ(c, x - k * .4, gy - k * 1.4, k * .55, '#4fb06e');
    }
  }
};
R.bld = (c, kind, b, x0, seg, gy, H, col, front, lit, skyB) => {
  const x = Math.round(x0 + b.x * seg), w = Math.round(b.w * seg), h = Math.round(b.h * H), y = gy - h;
  const rnd = U.seeded(b.seed || 1);
  const dark = shade(col, -.18);
  const winC = kind === 'tower' ? '#bfe3ff' : '#6d8fb3';
  const addWin = (wx, wy, ww, wh, arch) => {
    if (arch) { c.fillStyle = shade(winC, -.15); rr(c, wx, wy, ww, wh, ww / 2); c.fill(); }
    else { c.fillStyle = shade(winC, -.1); c.fillRect(wx, wy, ww, wh); }
    if (front && rnd() < .55) lit.push([wx, wy, ww, wh]);
  };
  if (kind === 'house' || kind === 'garden') {
    c.fillStyle = col; c.fillRect(x, y, w, h);
    c.fillStyle = dark; c.fillRect(x + w * .82, y, w * .18, h);
    const rh = h * .28;
    const roof = kind === 'house' ? '#b5533c' : '#8d5a3b';
    c.fillStyle = front ? roof : mix(roof, skyB || '#9fb6c9', .5);
    c.beginPath(); c.moveTo(x - w * .06, y + 2); c.quadraticCurveTo(x + w * .5, y - rh * 1.15, x + w * 1.06, y + 2); c.closePath(); c.fill();
    if (front) {
      const ww = w * .2, wh = h * .22;
      addWin(x + w * .14, y + h * .22, ww, wh);
      addWin(x + w * .58, y + h * .22, ww, wh);
      c.fillStyle = shade(col, -.4); rr(c, x + w * .38, y + h * .55, w * .22, h * .45, 3); c.fill();
      if (kind === 'garden') { c.fillStyle = '#fff'; for (let i = 0; i < 6; i++) c.fillRect(x - 2 + i * w / 5, gy - h * .18, 2, h * .18); c.fillRect(x - 2, gy - h * .14, w + 4, 2); }
    }
  } else if (kind === 'colonial' || kind === 'church') {
    c.fillStyle = col; c.fillRect(x, y, w, h);
    c.fillStyle = dark; c.fillRect(x + w * .86, y, w * .14, h);
    c.fillStyle = shade(col, .35); c.fillRect(x - 2, y, w + 4, Math.max(3, h * .05));
    c.fillRect(x - 1, y + h * .48, w + 2, Math.max(2, h * .025));
    if (kind === 'church') {
      const dr = w * .32;
      c.fillStyle = col; c.fillRect(x + w / 2 - dr * .8, y - dr * .9, dr * 1.6, dr * .9);
      c.fillStyle = '#e9b44c'; c.beginPath(); c.arc(x + w / 2, y - dr * .9, dr * .8, Math.PI, 0); c.fill();
      c.fillStyle = '#7a5a2a'; c.fillRect(x + w / 2 - 1, y - dr * 2.1, 2, dr * .5); c.fillRect(x + w / 2 - dr * .15, y - dr * 1.95, dr * .3, 2);
      if (front) addWin(x + w * .42, y + h * .12, w * .16, h * .22, true);
      c.fillStyle = shade(col, -.45); rr(c, x + w * .36, y + h * .6, w * .28, h * .4, w * .14); c.fill();
    } else if (front) {
      const cols = 3, ww = w * .16;
      for (let r = 0; r < 2; r++) for (let k = 0; k < cols; k++) addWin(x + w * (.12 + k * .27), y + h * (.12 + r * .45), ww, h * .25, true);
    }
  } else if (kind === 'hotel') {
    c.fillStyle = col; c.fillRect(x, y, w, h);
    c.fillStyle = shade(col, -.12); c.fillRect(x + w * .85, y, w * .15, h);
    const floors = Math.max(4, Math.round(h / 14));
    for (let f = 0; f < floors; f++) {
      const fy = y + 6 + f * (h - 10) / floors;
      c.fillStyle = 'rgba(80,120,150,.25)'; c.fillRect(x + 3, fy + (h - 10) / floors - 3, w - 6, 2);
      if (front) for (let k = 0; k < 3; k++) addWin(x + w * (.12 + k * .27), fy, w * .18, (h - 10) / floors * .55);
    }
    c.fillStyle = '#e76f51'; c.fillRect(x + w * .2, y - 6, w * .6, 6);
  } else if (kind === 'tower') {
    const g = c.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, shade(col, .25)); g.addColorStop(1, shade(col, -.25));
    c.fillStyle = g; c.fillRect(x, y, w, h);
    c.fillStyle = 'rgba(255,255,255,.12)';
    c.beginPath(); c.moveTo(x, y + h * .1); c.lineTo(x + w * .5, y); c.lineTo(x + w * .75, y); c.lineTo(x, y + h * .4); c.fill();
    if (front) {
      const fl = Math.round(h / 10), cl = 4;
      for (let f = 1; f < fl; f++) for (let k = 0; k < cl; k++) if (rnd() < .5) addWin(x + 3 + k * (w - 6) / cl, y + f * h / fl, (w - 6) / cl - 3, h / fl - 4);
    }
    c.fillStyle = '#d0d4da'; c.fillRect(x + w / 2 - 1, y - h * .08, 2, h * .08);
  }
};
R.cityHit = (x, y) => {
  if (y > R.H * .8 + R.H * .1) return null;
  const i = Math.floor(x / (R.W / 5));
  return R.ORDER[U.clamp(i, 0, 4)];
};

/* =================== LOJA =================== */
R.layout = s => {
  const W = R.W, H = R.H;
  const rows = s.h + 3.4, cols = s.w + 2;
  const T = Math.max(10, Math.min(W / cols, H / rows));
  const ox = Math.round((W - s.w * T) / 2);
  const oy = Math.round((H - rows * T) / 2 + 1.35 * T);
  return { T, ox, oy };
};
R.cellAt = (s, px, py) => {
  const { T, ox, oy } = R.layout(s);
  return [Math.floor((px - ox) / T), Math.floor((py - oy) / T)];
};

const block = (c, x, y, w, h, T, top, front, rad) => {
  const m = T * .06;
  const X = x + m, Y = y + m, Wd = w - 2 * m, Hd = h - 2 * m;
  rr(c, X + T * .06, Y + T * .1, Wd, Hd, (rad || T * .08), 'rgba(0,0,0,.16)');
  rr(c, X, Y, Wd, Hd, rad || T * .08, front);
  const th = Hd - Math.min(T * .26, Hd * .32);
  rr(c, X, Y, Wd, th, rad || T * .08, top);
  c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(X + (rad || T * .08), Y + 1, Wd - 2 * (rad || T * .08), Math.max(1, T * .03));
  return { x: X, y: Y, w: Wd, h: th };
};
const slots = (c, r, n, rows, filled, col, shape, T) => {
  const perRow = Math.ceil(n / rows);
  const gw = r.w / perRow, gh = r.h / rows;
  let k = 0;
  for (let j = 0; j < rows; j++) for (let i = 0; i < perRow; i++) {
    const cx = r.x + gw * (i + .5), cy = r.y + gh * (j + .5);
    const on = k < filled;
    k++;
    const s = Math.min(gw, gh);
    if (!on) { c.fillStyle = 'rgba(0,0,0,.08)'; c.fillRect(cx - s * .3, cy - s * .3, s * .6, s * .6); continue; }
    if (shape === 'bottle') { rr(c, cx - s * .18, cy - s * .38, s * .36, s * .76, s * .12, col); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(cx - s * .08, cy - s * .3, s * .06, s * .5); }
    else if (shape === 'round') { circ(c, cx, cy, s * .36, col); circ(c, cx - s * .1, cy - s * .1, s * .12, 'rgba(255,255,255,.45)'); }
    else if (shape === 'book') { c.fillStyle = col; c.fillRect(cx - gw * .42, cy - gh * .4, gw * .84, gh * .8); }
    else if (shape === 'cloth') { rr(c, cx - gw * .4, cy - gh * .45, gw * .8, gh * .9, gw * .25, col); }
    else if (shape === 'phone') { rr(c, cx - s * .22, cy - s * .36, s * .44, s * .72, s * .08, col); c.fillStyle = 'rgba(140,200,255,.7)'; c.fillRect(cx - s * .16, cy - s * .28, s * .32, s * .5); }
    else if (shape === 'flower') { for (let a = 0; a < 5; a++) circ(c, cx + Math.cos(a * 1.26) * s * .2, cy + Math.sin(a * 1.26) * s * .2, s * .17, col); circ(c, cx, cy, s * .12, '#ffe066'); }
    else { rr(c, cx - s * .34, cy - s * .3, s * .68, s * .6, s * .08, col); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(cx - s * .3, cy - s * .26, s * .6, s * .1); }
  }
};
const fillN = (it, n) => it.prod ? Math.ceil(it.stock / DZ.EQUIP[it.eq].cap * n) : 0;
const pcol = it => it.prod ? DZ.PRODUCTS[it.prod].col : '#ccc';

const DRAW = {
  caixa(c, it, x, y, w, h, T) {
    const t = block(c, x, y, w, h, T, '#c99464', '#8e5d36');
    rr(c, t.x + t.w * .55, t.y + t.h * .1, t.w * .36, t.h * .72, T * .06, '#3b3f46');
    c.fillStyle = '#7fe3c4'; c.fillRect(t.x + t.w * .59, t.y + t.h * .18, t.w * .28, t.h * .22);
    c.fillStyle = '#9aa0a8';
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) c.fillRect(t.x + t.w * (.6 + i * .09), t.y + t.h * (.5 + j * .15), t.w * .05, t.h * .08);
    rr(c, t.x + t.w * .08, t.y + t.h * .2, t.w * .32, t.h * .55, T * .04, '#e9e2d6');
  },
  prateleira(c, it, x, y, w, h, T) {
    const t = block(c, x, y, w, h, T, '#d9dee4', '#9aa3ad', T * .04);
    c.fillStyle = '#b8c0c9'; c.fillRect(t.x, t.y + t.h / 2 - 1, t.w, 2);
    const shape = it.prod === 'tenis' ? 'box' : 'box';
    slots(c, { x: t.x + 2, y: t.y + 2, w: t.w - 4, h: t.h - 4 }, 12, 2, fillN(it, 12), pcol(it), shape, T);
  },
  geladeira(c, it, x, y, w, h, T) {
    const t = block(c, x, y, w, h, T, '#eef3f7', '#aeb9c4', T * .1);
    const g = c.createLinearGradient(t.x, t.y, t.x + t.w, t.y + t.h);
    g.addColorStop(0, '#d8f1ff'); g.addColorStop(1, '#a8d8f0');
    rr(c, t.x + t.w * .1, t.y + t.h * .1, t.w * .8, t.h * .8, T * .05, g);
    slots(c, { x: t.x + t.w * .12, y: t.y + t.h * .12, w: t.w * .76, h: t.h * .76 }, 8, 2, fillN(it, 8), pcol(it), 'bottle', T);
    c.fillStyle = '#4cc9f0'; c.fillRect(t.x + t.w * .2, t.y + 1, t.w * .6, Math.max(1.5, T * .04));
  },
  freezer(c, it, x, y, w, h, T) {
    const t = block(c, x, y, w, h, T, '#f6f8fa', '#b7c2cc', T * .1);
    const g = c.createLinearGradient(t.x, t.y, t.x, t.y + t.h);
    g.addColorStop(0, '#e3f8ff'); g.addColorStop(1, '#b6e3f4');
    rr(c, t.x + t.w * .05, t.y + t.h * .12, t.w * .9, t.h * .76, T * .06, g);
    slots(c, { x: t.x + t.w * .07, y: t.y + t.h * .14, w: t.w * .86, h: t.h * .72 }, 10, 2, fillN(it, 10), pcol(it), 'round', T);
  },
  maquina_cafe(c, it, x, y, w, h, T) {
    const t = block(c, x, y, w, h, T, '#a8724a', '#6e4428');
    rr(c, t.x + t.w * .12, t.y + t.h * .05, t.w * .76, t.h * .62, T * .06, '#2f3237');
    c.fillStyle = '#c0c6cc'; c.fillRect(t.x + t.w * .2, t.y + t.h * .12, t.w * .6, t.h * .1);
    circ(c, t.x + t.w * .35, t.y + t.h * .45, t.w * .07, '#e63946');
    circ(c, t.x + t.w * .65, t.y + t.h * .45, t.w * .07, '#7fe3c4');
    const n = fillN(it, 4);
    for (let i = 0; i < 4; i++) circ(c, t.x + t.w * (.18 + i * .21), t.y + t.h * .85, t.w * .07, i < n ? '#ffffff' : 'rgba(0,0,0,.15)');
  },
  vitrine(c, it, x, y, w, h, T) {
    const t = block(c, x, y, w, h, T, '#b98559', '#7d5232');
    const g = c.createLinearGradient(t.x, t.y, t.x, t.y + t.h);
    g.addColorStop(0, 'rgba(230,248,255,.95)'); g.addColorStop(1, 'rgba(190,225,240,.95)');
    rr(c, t.x + t.w * .04, t.y + t.h * .08, t.w * .92, t.h * .84, T * .06, g);
    slots(c, { x: t.x + t.w * .06, y: t.y + t.h * .12, w: t.w * .88, h: t.h * .76 }, 10, 2, fillN(it, 10), pcol(it), 'round', T);
  },
  chapa(c, it, x, y, w, h, T) {
    const t = block(c, x, y, w, h, T, '#c9ced4', '#8a9098', T * .04);
    rr(c, t.x + t.w * .05, t.y + t.h * .1, t.w * .9, t.h * .8, T * .04, '#2b2b2e');
    c.fillStyle = '#444'; for (let i = 1; i < 8; i++) c.fillRect(t.x + t.w * .05 + i * t.w * .9 / 8, t.y + t.h * .1, 1, t.h * .8);
    slots(c, { x: t.x + t.w * .08, y: t.y + t.h * .14, w: t.w * .84, h: t.h * .72 }, 8, 2, fillN(it, 8), pcol(it), 'round', T);
  },
  fritadeira(c, it, x, y, w, h, T) {
    const t = block(c, x, y, w, h, T, '#c9ced4', '#8a9098', T * .05);
    const n = fillN(it, 2);
    for (let i = 0; i < 2; i++) {
      const bx = t.x + t.w * (.08 + i * .46), by = t.y + t.h * .12, bw = t.w * .38, bh = t.h * .76;
      rr(c, bx, by, bw, bh, T * .04, '#3a3a3e');
      if (i < n) { c.fillStyle = '#ffd23f'; for (let k = 0; k < 5; k++) c.fillRect(bx + bw * (.12 + k * .16), by + bh * .15, bw * .1, bh * .7); }
    }
  },
  cesto(c, it, x, y, w, h, T) {
    const cx = x + w / 2, cy = y + h / 2, r = Math.min(w, h) * .42;
    ell(c, cx + T * .05, cy + T * .1, r, r * .9, 'rgba(0,0,0,.16)');
    circ(c, cx, cy, r, '#a0703c');
    c.strokeStyle = '#7a5226'; c.lineWidth = 1;
    for (let k = 1; k < 4; k++) { c.beginPath(); c.arc(cx, cy, r * k / 4, 0, Math.PI * 2); c.stroke(); }
    const n = fillN(it, 7);
    const col = pcol(it);
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, d = i === 0 ? 0 : r * .5;
      if (it.prod === 'pao') { ell(c, cx + Math.cos(a) * d, cy + Math.sin(a) * d, r * .32, r * .2, col); }
      else { circ(c, cx + Math.cos(a) * d, cy + Math.sin(a) * d, r * .26, i % 3 === 1 ? '#ffb703' : i % 3 === 2 ? '#8ac926' : col); }
    }
  },
  floreira(c, it, x, y, w, h, T) {
    const t = block(c, x, y, w, h, T, '#6a8f5a', '#4a6a3e');
    const n = fillN(it, 8);
    if (it.prod === 'vaso') {
      for (let i = 0; i < 8; i++) {
        const cx = t.x + t.w * (.1 + (i % 4) * .27), cy = t.y + t.h * (i < 4 ? .3 : .72);
        if (i >= n) continue;
        rr(c, cx - T * .1, cy - T * .02, T * .2, T * .18, T * .04, '#c8673c');
        circ(c, cx, cy - T * .06, T * .13, '#3a9d5d');
      }
    } else {
      const cols = ['#ff5d8f', '#ffd166', '#ef476f', '#f78c6b', '#ffffff'];
      const perRow = 4;
      for (let i = 0; i < n; i++) {
        const cx = t.x + t.w * (.13 + (i % perRow) * .25), cy = t.y + t.h * (i < perRow ? .3 : .72), s = T * .3;
        for (let a = 0; a < 5; a++) circ(c, cx + Math.cos(a * 1.26) * s * .22, cy + Math.sin(a * 1.26) * s * .22, s * .17, cols[i % cols.length]);
        circ(c, cx, cy, s * .12, '#ffe066');
      }
    }
  },
  estante(c, it, x, y, w, h, T) {
    const t = block(c, x, y, w, h, T, '#7b5132', '#55371f', T * .04);
    const n = fillN(it, 16);
    const rnd = U.seeded(it.id);
    const cols = it.prod === 'revista' ? ['#f78c6b', '#ffd166', '#06d6a0', '#ef476f'] : ['#2b59c3', '#e63946', '#2a9d8f', '#f4a261', '#264653', '#8d5fd3'];
    for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) {
      const k = r * 8 + i, bx = t.x + t.w * (.04 + i * .115), by = t.y + t.h * (.08 + r * .47);
      const col = cols[(rnd() * cols.length) | 0];
      if (k < n) { c.fillStyle = col; c.fillRect(bx, by, t.w * .095, t.h * .4); }
    }
  },
  vitrine_vidro(c, it, x, y, w, h, T) {
    const t = block(c, x, y, w, h, T, '#e9eef3', '#9aa6b2', T * .04);
    const g = c.createLinearGradient(t.x, t.y, t.x + t.w, t.y + t.h);
    g.addColorStop(0, 'rgba(225,245,255,1)'); g.addColorStop(1, 'rgba(170,210,235,1)');
    rr(c, t.x + t.w * .04, t.y + t.h * .1, t.w * .92, t.h * .8, T * .04, g);
    slots(c, { x: t.x + t.w * .06, y: t.y + t.h * .12, w: t.w * .88, h: t.h * .76 }, 8, 2, fillN(it, 8), it.prod === 'fone' ? '#2a2a2a' : '#3d3d3d', 'phone', T);
  },
  arara(c, it, x, y, w, h, T) {
    c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(x + T * .15, y + h * .62, w - T * .2, T * .12);
    c.fillStyle = '#9aa0a8'; c.fillRect(x + T * .1, y + h * .2, w - T * .2, Math.max(2, T * .06));
    c.fillRect(x + T * .1, y + h * .2, 2, h * .55); c.fillRect(x + w - T * .1 - 2, y + h * .2, 2, h * .55);
    const n = fillN(it, 7), col = pcol(it);
    for (let i = 0; i < n; i++) {
      const cx = x + T * .2 + i * (w - T * .4) / 7;
      rr(c, cx, y + h * .24, (w - T * .4) / 7 - 1, h * .55, T * .08, i % 2 ? shade(col, -.15) : col);
    }
  },
  mesa(c, it, x, y, w, h, T, s) {
    const cx = x + w / 2, cy = y + h / 2;
    ell(c, cx + T * .05, cy + T * .1, T * .32, T * .28, 'rgba(0,0,0,.16)');
    circ(c, cx - T * .42, cy, T * .14, '#8e5d36'); circ(c, cx + T * .42, cy, T * .14, '#8e5d36');
    circ(c, cx, cy, T * .3, '#c99464');
    circ(c, cx, cy, T * .24, '#d6a878');
    if (it._occ && Object.keys(it._occ).length) { circ(c, cx - T * .08, cy - T * .02, T * .06, '#fff'); circ(c, cx + T * .1, cy + T * .05, T * .05, '#f1c75b'); }
  },
  planta(c, it, x, y, w, h, T) {
    const cx = x + w / 2, cy = y + h / 2;
    ell(c, cx + T * .05, cy + T * .18, T * .25, T * .12, 'rgba(0,0,0,.18)');
    rr(c, cx - T * .18, cy, T * .36, T * .3, T * .06, '#c8673c');
    for (let a = 0; a < 6; a++) { ell(c, cx + Math.cos(a) * T * .16, cy - T * .08 + Math.sin(a) * T * .1, T * .16, T * .09, a % 2 ? '#2f9e5b' : '#46b36d'); }
    circ(c, cx, cy - T * .14, T * .13, '#3a9d5d');
  },
  luminaria(c, it, x, y, w, h, T) {
    const cx = x + w / 2, cy = y + h / 2;
    const g = c.createRadialGradient(cx, cy, 1, cx, cy, T * .9);
    g.addColorStop(0, 'rgba(255,220,140,.55)'); g.addColorStop(1, 'rgba(255,220,140,0)');
    c.fillStyle = g; c.fillRect(cx - T, cy - T, T * 2, T * 2);
    circ(c, cx, cy + T * .1, T * .14, '#555');
    circ(c, cx, cy - T * .05, T * .24, '#ffe8b0');
    circ(c, cx, cy - T * .05, T * .14, '#fff6dc');
  },
  som(c, it, x, y, w, h, T) {
    const t = block(c, x + w * .15, y, w * .7, h, T, '#2d2d33', '#18181c');
    circ(c, t.x + t.w / 2, t.y + t.h * .35, t.w * .26, '#4a4a55');
    circ(c, t.x + t.w / 2, t.y + t.h * .35, t.w * .1, '#777');
    circ(c, t.x + t.w / 2, t.y + t.h * .8, t.w * .14, '#4a4a55');
  },
  ar(c, it, x, y, w, h, T) {
    const t = block(c, x + w * .08, y, w * .84, h, T, '#f1f4f7', '#b8c2cc');
    c.fillStyle = '#9aa5b1';
    for (let i = 0; i < 4; i++) c.fillRect(t.x + t.w * .15, t.y + t.h * (.2 + i * .17), t.w * .7, Math.max(1, T * .03));
    circ(c, t.x + t.w * .85, t.y + t.h * .12, T * .04, '#4cc9f0');
  },
  lixeira(c, it, x, y, w, h, T) {
    const cx = x + w / 2, cy = y + h / 2;
    ell(c, cx + T * .04, cy + T * .2, T * .2, T * .1, 'rgba(0,0,0,.18)');
    rr(c, cx - T * .17, cy - T * .12, T * .34, T * .36, T * .08, '#7d8a96');
    ell(c, cx, cy - T * .12, T * .19, T * .08, '#9aa6b2');
  },
  provador(c, it, x, y, w, h, T, s) {
    const col = DZ.BIZ[s.biz].awn;
    const t = block(c, x, y, w, h, T, '#e9e4dc', '#b9b1a5', T * .04);
    c.fillStyle = col; c.fillRect(t.x + t.w * .1, t.y + t.h * .6, t.w * .8, t.h * .4);
    c.fillStyle = shade(col, -.2); for (let i = 0; i < 4; i++) c.fillRect(t.x + t.w * (.14 + i * .2), t.y + t.h * .6, t.w * .05, t.h * .4);
    circ(c, t.x + t.w / 2, t.y + t.h * .3, t.w * .1, '#c0c6cc');
  },
};
R.drawItem = (c, s, it, x, y, T, ghost) => {
  const e = DZ.EQUIP[it.eq];
  const w = e.w * T, h = e.h * T;
  (DRAW[it.eq] || DRAW.prateleira)(c, it, x, y, w, h, T, s);
  if (it.broken && !ghost) {
    c.save(); c.globalAlpha = .7;
    c.strokeStyle = '#e63946'; c.lineWidth = Math.max(2, T * .06);
    c.beginPath(); c.moveTo(x + T * .2, y + T * .2); c.lineTo(x + w - T * .2, y + h - T * .2); c.moveTo(x + w - T * .2, y + T * .2); c.lineTo(x + T * .2, y + h - T * .2); c.stroke();
    c.restore();
    circ(c, x + w - T * .15, y + T * .15, T * .16, '#e63946');
    c.fillStyle = '#fff'; c.font = `700 ${T * .22}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', x + w - T * .15, y + T * .16);
  }
};
R.thumbs = {};
R.thumb = (eq, biz) => {
  const key = eq + biz;
  if (R.thumbs[key]) return R.thumbs[key];
  const e = DZ.EQUIP[eq], T = 44;
  const cv = document.createElement('canvas');
  cv.width = (e.w + .4) * T; cv.height = (e.h + .4) * T;
  const c = cv.getContext('2d');
  const B = DZ.BIZ[biz];
  c.fillStyle = B.floor[0]; c.fillRect(0, 0, cv.width, cv.height);
  const fake = { id: 7, eq, stock: e.cap || 0, prod: e.holds ? (e.holds.find(p => B.prods[p]) || e.holds[0]) : null };
  R.drawItem(c, { biz }, fake, .2 * T, .2 * T, T);
  try { R.thumbs[key] = cv.toDataURL('image/png'); } catch (err) { R.thumbs[key] = ''; }
  return R.thumbs[key];
};

/* ---------- pessoas ---------- */
R.person = (c, x, y, T, look, o) => {
  const k = T * .3;
  const bob = o.moving ? Math.abs(Math.sin(o.ph)) * k * .18 : 0;
  ell(c, x, y, k * .85, k * .34, 'rgba(0,0,0,.22)');
  if (!o.sit) {
    const step = o.moving ? Math.sin(o.ph) * k * .25 : 0;
    c.fillStyle = o.pants || '#3d405b';
    rr(c, x - k * .42 + step, y - k * .75, k * .34, k * .75, k * .12); c.fill();
    rr(c, x + k * .08 - step, y - k * .75, k * .34, k * .75, k * .12); c.fill();
  }
  const by = y - (o.sit ? k * .4 : k * .6) - bob;
  rr(c, x - k * .62, by - k * 1.05, k * 1.24, k * 1.15, k * .45, look.shirt);
  if (o.apron) { rr(c, x - k * .42, by - k * .7, k * .84, k * .8, k * .2, o.apron); c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(x - k * .25, by - k * .5, k * .5, k * .08); }
  circ(c, x - k * .68, by - k * .45, k * .22, look.skin);
  circ(c, x + k * .68, by - k * .45, k * .22, look.skin);
  const hy = by - k * 1.45;
  circ(c, x, hy, k * .55, look.skin);
  c.fillStyle = look.hair;
  c.beginPath();
  if (look.hs === 0) { c.arc(x, hy - k * .05, k * .58, Math.PI * 1.05, Math.PI * 1.95); c.fill(); }
  else if (look.hs === 1) { c.arc(x, hy, k * .6, Math.PI, 0); c.fill(); rr(c, x - k * .6, hy - k * .1, k * .25, k * .7, k * .12); c.fill(); rr(c, x + k * .35, hy - k * .1, k * .25, k * .7, k * .12); c.fill(); }
  else if (look.hs === 2) { c.arc(x, hy - k * .1, k * .5, Math.PI * 1.1, Math.PI * 1.9); c.fill(); circ(c, x, hy - k * .62, k * .25); c.fill(); }
  else { c.arc(x, hy - k * .02, k * .6, Math.PI * .95, Math.PI * 2.05); c.fill(); }
  if (o.cap) { c.fillStyle = o.cap; c.beginPath(); c.arc(x, hy - k * .12, k * .58, Math.PI, 0); c.fill(); c.fillRect(x - k * .1 + (o.face || 1) * k * .2, hy - k * .2, k * .5 * (o.face || 1), k * .14); }
  const f = o.face || 1;
  c.fillStyle = '#222'; c.fillRect(x + f * k * .12 - k * .05, hy - k * .02, k * .1, k * .12); c.fillRect(x + f * k * .34 - k * .05, hy - k * .02, k * .1, k * .12);
  if (o.bag) { rr(c, x + f * k * .7, by - k * .55, k * .45, k * .55, k * .08, '#d9b26f'); c.fillStyle = '#b08a4a'; c.fillRect(x + f * k * .78, by - k * .65, k * .3, k * .1); }
};
R.bubble = (c, x, y, T, kind) => {
  const r = T * .22;
  const by = y - T * 1.05;
  c.fillStyle = '#fff';
  circ(c, x, by, r); c.fill();
  c.beginPath(); c.moveTo(x - r * .3, by + r * .8); c.lineTo(x, by + r * 1.45); c.lineTo(x + r * .3, by + r * .8); c.fill();
  c.lineWidth = 1; c.strokeStyle = 'rgba(0,0,0,.15)'; circ(c, x, by, r); c.stroke();
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = `700 ${r * 1.2}px ${FONT}`;
  if (kind === 'pay') { circ(c, x, by, r * .62, '#ffc62e'); c.fillStyle = '#8a6100'; c.fillText('$', x, by + 1); }
  else if (kind === 'heart') {
    c.fillStyle = '#ef476f'; c.beginPath();
    c.moveTo(x, by + r * .5); c.bezierCurveTo(x - r * .9, by - r * .1, x - r * .4, by - r * .8, x, by - r * .25);
    c.bezierCurveTo(x + r * .4, by - r * .8, x + r * .9, by - r * .1, x, by + r * .5); c.fill();
  }
  else if (kind === 'miss') { c.fillStyle = '#f08c00'; c.fillText('?', x, by + 1); }
  else if (kind === 'pricey') { c.fillStyle = '#e63946'; c.fillText('$', x, by + 1); c.strokeStyle = '#e63946'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - r * .55, by + r * .55); c.lineTo(x + r * .55, by - r * .55); c.stroke(); }
  else if (kind === 'angry') { c.fillStyle = '#e63946'; c.fillText('!', x, by + 1); }
  else { c.fillStyle = '#666'; for (let i = -1; i <= 1; i++) circ(c, x + i * r * .4, by, r * .12); c.fill(); }
};

R.store = (c, s, now) => {
  const S = DZ.S, W = R.W, H = R.H, B = DZ.BIZ[s.biz];
  const { T, ox, oy } = R.layout(s);
  const IW = s.w * T, IH = s.h * T;
  const hr = U.hour(S.t), nf = R.night(hr);
  const open = DZ.sim.isOpen(s, S.t);
  const wt = Math.max(3, T * .28);

  // telhados vizinhos
  c.fillStyle = '#4f4a52'; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(255,255,255,.04)';
  for (let y = 0; y < oy + IH; y += T * .5) c.fillRect(0, y, W, 1);
  // calçada e rua
  const fy = oy + IH;
  c.fillStyle = '#d8d1c5'; c.fillRect(0, fy, W, H - fy);
  c.strokeStyle = 'rgba(0,0,0,.07)'; c.lineWidth = 1;
  for (let x = (ox % T) - T; x < W; x += T) { c.beginPath(); c.moveTo(x, fy); c.lineTo(x, fy + T * 1.9); c.stroke(); }
  const ry = fy + T * 1.95;
  if (ry < H) {
    c.fillStyle = '#a59c8f'; c.fillRect(0, ry, W, 3);
    c.fillStyle = '#3b3a40'; c.fillRect(0, ry + 3, W, H - ry);
    c.fillStyle = 'rgba(255,255,255,.5)';
    for (let x = 0; x < W; x += T * 1.2) c.fillRect(x, ry + 3 + (H - ry) * .5, T * .6, 2);
  }
  // paredes externas
  c.fillStyle = shade(B.wall, -.35);
  c.fillRect(ox - wt, oy - T * 1.2 - wt, IW + wt * 2, IH + T * 1.2 + wt);
  // parede do fundo (face)
  const g = c.createLinearGradient(0, oy - T * 1.2, 0, oy);
  g.addColorStop(0, shade(B.wall, -.05)); g.addColorStop(1, B.wall);
  c.fillStyle = g; c.fillRect(ox, oy - T * 1.2, IW, T * 1.2);
  c.fillStyle = shade(B.wall, -.25); c.fillRect(ox, oy - T * .12, IW, T * .12);
  // placa
  const fs = Math.max(12, Math.min(T * .42, 26));
  c.font = `600 ${fs}px ${FONT}`;
  const nw = Math.min(IW * .8, c.measureText(s.name).width + fs * 1.6);
  rr(c, ox + IW / 2 - nw / 2, oy - T * 1.02, nw, T * .72, T * .14, B.awn);
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(s.name, ox + IW / 2, oy - T * .65, nw - fs);
  // piso
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
    c.fillStyle = (x + y) % 2 ? B.floor[1] : B.floor[0];
    c.fillRect(ox + x * T, oy + y * T, T + .5, T + .5);
  }
  // sujeira
  const dirt = Math.round((100 - s.clean) / 7);
  if (dirt > 0) {
    const rnd = U.seeded(s.id * 31 + 5);
    for (let i = 0; i < Math.min(14, dirt); i++) {
      const dx = ox + rnd() * IW, dy = oy + rnd() * IH;
      ell(c, dx, dy, T * (.15 + rnd() * .15), T * (.08 + rnd() * .08), 'rgba(110,80,40,.28)');
      circ(c, dx + T * .12, dy + T * .04, T * .04, 'rgba(110,80,40,.35)');
    }
  }
  // vitrine frontal + porta
  const dx0 = ox + s.door * T;
  c.fillStyle = shade(B.wall, -.35); c.fillRect(ox - wt, fy, IW + wt * 2, wt);
  for (let x = 0; x < s.w; x++) {
    if (x === s.door) continue;
    c.fillStyle = 'rgba(170,215,240,.85)'; c.fillRect(ox + x * T + 3, fy + wt * .25, T - 6, wt * .5);
  }
  c.fillStyle = B.floor[0]; c.fillRect(dx0, fy - 1, T, wt + 2);
  c.fillStyle = '#7d6a55'; c.fillRect(dx0 + T * .1, fy + wt * .2, T * .8, wt * .6);
  // toldo
  const aw = fy + wt, ah = T * .42;
  const stripes = Math.ceil(IW / (T * .5));
  for (let i = 0; i < stripes; i++) {
    const sx = ox + i * T * .5, sw = Math.min(T * .5, ox + IW - sx);
    if (sx >= dx0 - 1 && sx < dx0 + T - 1) continue;
    c.fillStyle = i % 2 ? '#ffffff' : B.awn;
    c.beginPath(); c.moveTo(sx, aw); c.lineTo(sx + sw, aw); c.lineTo(sx + sw, aw + ah * .7);
    c.quadraticCurveTo(sx + sw / 2, aw + ah * 1.15, sx, aw + ah * .7); c.fill();
  }
  // itens
  const items = s.items.slice().sort((a, b) => a.y - b.y);
  const P = DZ.UI && DZ.UI.place;
  for (const it of items) {
    if (P && P.move === it.id) continue;
    R.drawItem(c, s, it, ox + it.x * T, oy + it.y * T, T);
  }
  // pessoas
  const ppl = [];
  for (const a of s._ag || []) ppl.push({ a, y: a.y });
  for (const id in s._wk || {}) ppl.push({ w: s._wk[id], y: s._wk[id].y });
  ppl.sort((p, q) => p.y - q.y);
  const tnow = now / 1000;
  for (const p of ppl) {
    if (p.a) {
      const a = p.a;
      let px = ox + a.x * T, py = oy + a.y * T + T * .32;
      if (a.st === 'sit' && a.seat) { px += (a.seat.tx - a.x) * T * .25; py -= T * .1; }
      R.person(c, px, py, T, a.look, { moving: a.moving, ph: tnow * 10 + a.ph, face: a.face, sit: a.st === 'sit', bag: a.cart.length > 0 && a.paid });
      if (a.bub) R.bubble(c, px, py - T * .2, T, a.bub.k);
      else if (a.st === 'leave' && a.paid && a.cart.length && (a.id % 3 === 0)) {/* sem balão */}
    } else {
      const w = p.w;
      const px = ox + w.x * T, py = oy + w.y * T + T * .32;
      const hue = w.hue < 0 ? 0 : w.hue;
      const look = w.me ? { skin: '#e0a77f', hair: '#2b1d14', shirt: '#ffc62e', hs: 2 } : { skin: ['#f1c7a5', '#c68863', '#9a6444', '#e0a77f'][hue % 4], hair: ['#2b1d14', '#8b5a2b', '#1d1d1d', '#d9b26f'][hue % 4], shirt: '#f4f4f4', hs: hue % 4 };
      R.person(c, px, py, T, look, { moving: w.moving, ph: tnow * 10, face: w.face, apron: w.me ? null : B.awn, cap: w.me ? '#e0382b' : (w.role === 'gerente' ? '#1d1d1f' : null), pants: w.me ? '#1d3557' : '#2b2d42' });
      if (w.me) { c.fillStyle = '#e0382b'; c.font = `700 ${Math.max(11, T * .26)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'bottom'; c.fillText('Você', px, py - T * .95); }
    }
  }
  // efeitos
  for (const f of s._fx || []) {
    const a = 1 - f.t / 2.5;
    c.globalAlpha = Math.max(0, a);
    c.font = `700 ${Math.max(12, T * .32)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    const fx = ox + f.x * T, fyy = oy + f.y * T - f.t * T * .5;
    c.lineWidth = 3; c.strokeStyle = '#fff'; c.strokeText(f.txt, fx, fyy);
    c.fillStyle = f.col; c.fillText(f.txt, fx, fyy);
    c.globalAlpha = 1;
  }
  // noite e loja fechada
  if (nf > 0) {
    c.fillStyle = `rgba(10,14,40,${.38 * nf})`;
    c.fillRect(0, fy + wt, W, H - fy - wt);
    c.fillRect(0, 0, ox - wt, fy + wt); c.fillRect(ox + IW + wt, 0, W - ox - IW - wt, fy + wt);
    c.fillRect(ox - wt, 0, IW + wt * 2, oy - T * 1.2 - wt);
  }
  if (!open && !(s._ag && s._ag.length)) {
    c.fillStyle = 'rgba(15,15,30,.32)'; c.fillRect(ox, oy - T * 1.2, IW, IH + T * 1.2);
    const tx = s.active ? 'Fechado' : 'Em montagem';
    c.font = `600 ${Math.max(12, T * .3)}px ${FONT}`;
    const tw = c.measureText(tx).width + T * .5;
    rr(c, dx0 + T / 2 - tw / 2, fy + T * .55, tw, T * .5, T * .1, '#1c1a1d');
    c.fillStyle = '#ffc62e'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(tx, dx0 + T / 2, fy + T * .81);
  }
  // construção
  const UI = DZ.UI;
  if (UI && UI.place && UI.hover) {
    const e = DZ.EQUIP[UI.place.eq];
    const [hx, hy] = UI.hover;
    const x = hx - Math.floor((e.w - 1) / 2), y = hy;
    const why = UI.placeCheck(s, x, y);
    c.globalAlpha = .75;
    R.drawItem(c, s, UI.place.move ? s.items.find(i => i.id === UI.place.move) || { id: 0, eq: UI.place.eq, stock: 0 } : { id: 0, eq: UI.place.eq, stock: 0, prod: null }, ox + x * T, oy + y * T, T, true);
    c.globalAlpha = 1;
    c.fillStyle = why ? 'rgba(230,57,70,.35)' : 'rgba(47,158,91,.3)';
    c.fillRect(ox + x * T, oy + y * T, e.w * T, e.h * T);
    c.strokeStyle = why ? '#e63946' : '#2f9e5b'; c.lineWidth = 2;
    c.strokeRect(ox + x * T + 1, oy + y * T + 1, e.w * T - 2, e.h * T - 2);
  }
  if (UI && UI.selItem) {
    const it = s.items.find(i => i.id === UI.selItem);
    if (it) {
      const e = DZ.EQUIP[it.eq];
      c.setLineDash([6, 4]); c.lineDashOffset = -now / 60;
      c.strokeStyle = '#ffc62e'; c.lineWidth = 3;
      c.strokeRect(ox + it.x * T + 1, oy + it.y * T + 1, e.w * T - 2, e.h * T - 2);
      c.setLineDash([]);
    }
  }
};
})();
