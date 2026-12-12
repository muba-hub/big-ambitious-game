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

/* =================== CIDADE (Nova York) =================== */
const STYLE = {
  vila:   { h: [.1, .16], w: [.09, .13], cols: ['#b5523b', '#a0473a', '#c96f4a', '#d9a066', '#8f5a43', '#c9b08a', '#9c6b54'], kind: 'row', gap: [.006, .02] },
  jardim: { h: [.12, .17], w: [.075, .1], cols: ['#8a5a44', '#a0694e', '#7a4b3a', '#b07c5b', '#c79a74', '#94604a'], kind: 'brown', gap: [0, .004] },
  orla:   { h: [.06, .09], w: [.09, .12], cols: ['#ef476f', '#ffb703', '#06d6a0', '#118ab2', '#f78c6b', '#8338ec'], kind: 'stand', gap: [.03, .05], lim: .5, noBack: true },
  centro: { h: [.27, .44], w: [.11, .15], cols: ['#c9c1b2', '#a9b4c2', '#d8cfbf', '#8fa1b3', '#b8a68f', '#7d8ea3'], kind: 'mid', gap: [.01, .025], bk: .92 },
  fin:    { h: [.34, .52], w: [.1, .14], cols: ['#5a7fa6', '#3d5a80', '#7fa3c4', '#2f4f73', '#6c8fb3', '#4a6d8c'], kind: 'tower', gap: [.01, .025], bk: .85 },
};
/* prédios especiais na fileira da frente: [bairro, posição, tipo, largura, altura, cor] */
const SPECIAL = { centro: [2, 'deco', .15, .56, '#d9d2c3'], fin: [1, 'taper', .15, .64, '#6f95bd'] };
const SHORT = { vila: 'Queens', jardim: 'Brooklyn', centro: 'Midtown', orla: 'Coney', fin: 'Wall St' };
const BILL = ['#ff006e', '#3a86ff', '#ffbe0b', '#8338ec', '#fb5607', '#06d6a0', '#ff4d6d'];
const LEAF = { prim: ['#7cc46a', '#f7b2c8'], ver: ['#3f9b5f', '#4fb06e'], out: ['#d9822b', '#c0502b'], inv: null };
R.ORDER = ['vila', 'centro', 'fin', 'jardim', 'orla'];
R.genCity = () => {
  const out = {};
  DZ.DISTRICTS.forEach((d, i) => {
    const rnd = U.seeded(4242 + i * 97);
    const st = STYLE[d.id];
    const L = a => a[0] + rnd() * (a[1] - a[0]);
    const pick = () => st.cols[(rnd() * st.cols.length) | 0];
    const back = [], front = [];
    const lim = st.lim || 1;
    let x = -.04;
    if (!st.noBack) while (x < lim) { const w = L(st.w) * 1.05; back.push({ x, w, h: L(st.h) * (st.bk || 1.35), col: pick(), r: rnd(), seed: (rnd() * 1e6) | 0 }); x += w * .72; }
    x = .02;
    const sp = SPECIAL[d.id];
    while (x < lim - .06) {
      const b = { x, w: L(st.w), h: L(st.h), col: pick(), r: rnd(), seed: (rnd() * 1e6) | 0 };
      if (sp && front.length === sp[0]) Object.assign(b, { kind: sp[1], w: sp[2], h: sp[3], col: sp[4] });
      front.push(b);
      x += b.w + L(st.gap);
    }
    const extras = [];
    for (let k = 0; k < 6; k++) extras.push({ x: rnd(), s: .7 + rnd() * .6, r: rnd() });
    out[d.id] = { back, front, extras };
  });
  const rnd = U.seeded(777), far = [];
  for (let x = -.01; x < 1;) { const w = .012 + rnd() * .03; far.push({ x, w, h: .03 + rnd() * .09 + (rnd() < .12 ? .07 : 0) }); x += w; }
  out._far = far;
  return out;
};

R.city = (c, now) => {
  const S = DZ.S, W = R.W, H = R.H;
  const hr = U.hour(S.t);
  const nf = R.night(hr);
  const wx = S.weather, se = DZ.season().id, snow = wx === 'neve';
  if (!R.cityGen) R.cityGen = R.genCity();
  const G = R.cityGen;
  R._now = now; R._snow = snow;
  const gy = Math.round(H * .8), seg = W / 5, hz = H * .6;
  let [skyT, skyB] = R.sky(hr);
  const grey = ({ nublado: .3, chuva: .5, neve: .42 }[wx] || 0) * (1 - nf * .6);
  if (grey) { skyT = mix(skyT, '#8b95a1', grey); skyB = mix(skyB, '#aab3bd', grey); }
  let g = c.createLinearGradient(0, 0, 0, gy);
  g.addColorStop(0, skyT); g.addColorStop(1, skyB);
  c.fillStyle = g; c.fillRect(0, 0, W, H);

  // estrelas
  if (nf > .2 && grey < .3) {
    const rnd = U.seeded(9);
    c.fillStyle = `rgba(255,255,240,${.75 * nf})`;
    for (let i = 0; i < 70; i++) { const x = rnd() * W, y = rnd() * hz * .9, r = rnd() * 1.3 + .3; c.fillRect(x, y, r, r); }
  }
  // sol / lua (escondidos na chuva e na neve)
  const dayP = (hr - 6) / 13;
  c.globalAlpha = wx === 'chuva' || snow ? 0 : wx === 'nublado' ? .55 : 1;
  if (c.globalAlpha > 0) {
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
  }
  c.globalAlpha = 1;
  // nuvens
  let cloudCol = mix('#ffffff', skyB, .25 + nf * .5);
  if (grey) cloudCol = mix(cloudCol, '#7d8792', grey * 1.2);
  const nCl = grey ? 9 : 5;
  for (let i = 0; i < nCl; i++) {
    const sp = 6 + i * 2.3;
    const cx = ((now / 1000 * sp + i * W * .31) % (W + 260)) - 130;
    const cy = H * (.08 + (i % 3) * .08);
    const k = (H * .035) * (1 + (i % 2) * .4) * (grey ? 1.3 : 1);
    c.fillStyle = rgba(cloudCol, .88);
    ell(c, cx, cy, k * 2.2, k * .8); c.fill();
    circ(c, cx - k * .8, cy - k * .4, k * .8); c.fill();
    circ(c, cx + k * .5, cy - k * .6, k); c.fill();
  }
  // silhueta distante da cidade
  c.fillStyle = mix('#7d8aa0', skyB, .6);
  for (const f of G._far) c.fillRect(Math.floor(f.x * W), hz + H * .08 - f.h * H, Math.ceil(f.w * W) + 1, gy - hz);
  // Ponte do Brooklyn ao fundo, entre Wall Street e o Brooklyn
  R.bridge(c, seg * 2.72, seg * 4.1, gy, H, skyB);

  // mar de Coney Island
  const ox = seg * 4;
  g = c.createLinearGradient(0, hz + H * .06, 0, gy);
  g.addColorStop(0, mix(snow || se === 'inv' ? '#6f97ad' : '#4fb3d9', skyB, .25)); g.addColorStop(1, '#1f6f9a');
  c.fillStyle = g; c.fillRect(ox + seg * .45, hz + H * .07, W - ox - seg * .45, gy - hz - H * .07);
  c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.2;
  for (let i = 0; i < 6; i++) {
    const wy = hz + H * .1 + i * (gy - hz - H * .1) / 6;
    const off = Math.sin(now / 900 + i) * 6;
    c.beginPath(); c.moveTo(ox + seg * .5 + off, wy); c.quadraticCurveTo(ox + seg * .7 + off, wy - 3, ox + seg * .9 + off, wy); c.stroke();
  }
  R.liberty(c, W - seg * .17, hz + H * .085, Math.min(H * .11, seg * .35), skyB, nf);

  const lit = [], glow = [];
  R.ORDER.forEach((id, i) => R.district(c, DZ.dist(id), G[id], i * seg, seg, gy, H, nf, lit, now, skyB, glow, se));
  // metrô elevado no Queens
  R.el(c, R.ORDER.indexOf('vila') * seg, seg, gy, H, now, glow);

  // calçada e rua
  c.fillStyle = snow ? '#eef1f5' : '#cfc6b8'; c.fillRect(0, gy, W, H * .04);
  c.fillStyle = snow ? '#c9d0d8' : '#9a9184'; c.fillRect(0, gy + H * .04, W, 3);
  const ry = gy + H * .04 + 3;
  c.fillStyle = snow ? '#4d4d55' : '#3b3a40'; c.fillRect(0, ry, W, H - ry);
  c.fillStyle = 'rgba(255,214,90,.7)';
  const midY = ry + (H - ry) / 2;
  for (let x = ((now / 40) % 40) - 40; x < W; x += 40) c.fillRect(x, midY - 1, 20, 2);
  // areia da praia
  c.fillStyle = snow ? '#e9edf1' : '#f1d9a4';
  c.beginPath(); c.moveTo(ox + seg * .4, gy); c.quadraticCurveTo(ox + seg * .7, gy - H * .035, W, gy - H * .03); c.lineTo(W, gy); c.fill();
  if ((se === 'ver' || se === 'prim') && wx !== 'chuva' && !snow) R.beach(c, G.orla, ox, seg, gy, H, se === 'ver');

  // carros (muitos táxis amarelos) e pedestres
  const busy = DZ.DISTRICTS[0].curve[Math.floor(hr)] || .1;
  const nCars = 4 + Math.round(busy * 7);
  const carCols = ['#e63946', '#f1faee', '#219ebc', '#2a9d8f', '#adb5bd', '#1d1d1f', '#8d5fd3'];
  for (let i = 0; i < nCars; i++) {
    const dir = i % 2 ? 1 : -1, lane = dir > 0 ? midY + (H - ry) * .22 : midY - (H - ry) * .22;
    const sp = 45 + (i * 17) % 40;
    let x = ((now / 1000 * sp + i * 173) % (W + 120)) - 60;
    if (dir < 0) x = W - x;
    const cw = Math.max(22, W * .035), ch = Math.max(9, (H - ry) * .26);
    const taxi = i % 5 !== 1 && i % 5 !== 3;
    const col = taxi ? '#f7c531' : carCols[i % carCols.length];
    rr(c, x - cw / 2, lane - ch / 2, cw, ch, ch * .4, col);
    rr(c, x - cw * .2, lane - ch * .38, cw * .4, ch * .76, ch * .2, 'rgba(30,40,60,.65)');
    if (taxi) {
      c.fillStyle = '#1d1d1f'; c.fillRect(x - cw * .42, lane + ch * .26, cw * .84, Math.max(1, ch * .08));
      rr(c, x - cw * .08, lane - ch * .16, cw * .16, ch * .32, 2, '#fff3c4');
    }
    if (nf > .3) {
      const hx = x + dir * cw / 2;
      const hg = c.createRadialGradient(hx, lane, 1, hx + dir * cw, lane, cw * 1.2);
      hg.addColorStop(0, `rgba(255,240,180,${.6 * nf})`); hg.addColorStop(1, 'rgba(255,240,180,0)');
      c.fillStyle = hg; c.fillRect(hx - cw * 1.4, lane - cw, cw * 2.8, cw * 2);
    }
  }
  const nPed = Math.round((4 + busy * 14) * (snow || wx === 'chuva' ? .6 : 1));
  const coats = ['#2b2d42', '#6a4c93', '#8d2f2f', '#3d5a80', '#5c4033'];
  for (let i = 0; i < nPed; i++) {
    const sp = 10 + (i * 7) % 14, dir = i % 2 ? 1 : -1;
    let x = ((now / 1000 * sp + i * 97) % (W + 20)) - 10;
    if (dir < 0) x = W - x;
    const py = gy + H * .02 + (i % 3) * 2;
    const k = Math.max(3, H * .012);
    circ(c, x, py - k * 2.4, k * .7, ['#f1c7a5', '#c68863', '#6e4630', '#e0a77f'][i % 4]);
    rr(c, x - k * .7, py - k * 1.8, k * 1.4, k * 1.8, k * .5, se === 'inv' ? coats[i % 5] : ['#e63946', '#457b9d', '#ffb703', '#2a9d8f', '#8d5fd3'][i % 5]);
    if (wx === 'chuva' && i % 2 === 0) { c.fillStyle = ['#1d1d1f', '#e63946', '#3a86ff'][i % 3]; c.beginPath(); c.arc(x, py - k * 2.9, k * 1.5, Math.PI, 0); c.fill(); }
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
    // telões, luzes do parque e do trem
    c.globalAlpha = Math.min(1, nf * 1.2);
    for (const q of glow) {
      if (q.r) { circ(c, q.x, q.y, q.r * 2.2, rgba(q.col, .25)); circ(c, q.x, q.y, q.r, q.col); }
      else { c.fillStyle = rgba(q.col, .3); c.fillRect(q.x - 3, q.y - 3, q.w + 6, q.h + 6); c.fillStyle = q.col; c.fillRect(q.x, q.y, q.w, q.h); }
    }
    c.globalAlpha = 1;
  }
  // postes
  for (let x = seg * .25; x < W; x += seg / 2) {
    c.fillStyle = '#3d3d45'; c.fillRect(x - 1.5, gy - H * .05, 3, H * .05);
    circ(c, x, gy - H * .052, 3.5, nf > .15 ? '#ffe7a8' : '#d9d9d9');
  }
  R.precip(c, wx, now, W, H);

  // rótulos, cadeados, pins, seleção
  const lvl = DZ.level().n;
  R.ORDER.forEach((id, i) => {
    const d = DZ.dist(id);
    const x0 = i * seg;
    const locked = lvl < d.lvl;
    const sel = S.citySel === d.id, hov = R.hoverDist === d.id;
    if (locked) {
      const lg2 = c.createLinearGradient(0, gy - H * .6, 0, gy);
      lg2.addColorStop(0, 'rgba(20,18,30,0)'); lg2.addColorStop(1, 'rgba(20,18,30,.6)');
      c.fillStyle = lg2; c.fillRect(x0, gy - H * .6, seg, H * .6);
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
/* chuva e neve caindo; clip opcional para não cair dentro da loja */
R.precip = (c, wx, now, W, H, hole) => {
  if (wx !== 'chuva' && wx !== 'neve') return;
  const snow = wx === 'neve', t = now / 1000, rnd = U.seeded(31);
  const n = Math.round((snow ? 90 : 110) * Math.min(1.6, W * H / 500000 + .4));
  if (hole) {
    c.save(); c.beginPath(); c.rect(0, 0, W, H); c.rect(hole[0], hole[1], hole[2], hole[3]); c.clip('evenodd');
  }
  c.fillStyle = 'rgba(255,255,255,.9)'; c.strokeStyle = 'rgba(205,225,255,.5)'; c.lineWidth = 1;
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const bx = rnd() * W, sp = snow ? 18 + rnd() * 24 : 380 + rnd() * 220, ph = rnd() * H, r = 1 + rnd() * 1.6;
    const y = (ph + t * sp) % (H + 20) - 10;
    if (snow) { const x = (bx + Math.sin(t * .8 + i) * 12 + W) % W; c.moveTo(x + r, y); c.arc(x, y, r, 0, Math.PI * 2); }
    else { const x = (bx - y * .18 + W * 2) % W; c.moveTo(x, y); c.lineTo(x - 3, y + 12); }
  }
  if (snow) c.fill(); else c.stroke();
  if (hole) c.restore();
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
/* guarda-sóis na areia de Coney Island */
R.beach = (c, Gd, ox, seg, gy, H, summer) => {
  for (const e of Gd.extras) {
    if (!summer && e.r > .6) continue;
    const x = ox + seg * (.55 + e.x * .4);
    if (x > R.W - 6) continue;
    const k = H * .03 * e.s;
    c.strokeStyle = '#555'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, gy - 2); c.lineTo(x, gy - k * 1.4); c.stroke();
    c.beginPath(); c.moveTo(x - k, gy - k * 1.3); c.quadraticCurveTo(x, gy - k * 2.3, x + k, gy - k * 1.3); c.closePath();
    c.fillStyle = ['#ef476f', '#ffb703', '#118ab2', '#06d6a0'][Math.floor(e.r * 4)]; c.fill();
  }
};
/* ponte pênsil com torres de arcos góticos */
R.bridge = (c, xa, xb, gy, H, skyB) => {
  const stone = mix('#a08f7c', skyB, .5), cab = mix('#4f4d55', skyB, .5), hole = mix(skyB, '#ffffff', .08);
  const deck = gy - H * .19, top = gy - H * .4;
  const t1 = xa + (xb - xa) * .24, t2 = xa + (xb - xa) * .76, tw = Math.max(10, (xb - xa) * .07);
  c.fillStyle = cab; c.fillRect(xa, deck, xb - xa, Math.max(3, H * .012));
  const q = (p0, p1, p2, t) => (1 - t) * (1 - t) * p0 + 2 * (1 - t) * t * p1 + t * t * p2;
  const spans = [[xa, deck, (xa + t1) / 2, deck - (deck - top) * .3, t1, top + 6], [t1, top + 6, (t1 + t2) / 2, 2 * (deck - 6) - (top + 6), t2, top + 6], [t2, top + 6, (t2 + xb) / 2, deck - (deck - top) * .3, xb, deck]];
  c.strokeStyle = cab; c.lineWidth = 1.6;
  c.beginPath();
  for (const s of spans) { c.moveTo(s[0], s[1]); c.quadraticCurveTo(s[2], s[3], s[4], s[5]); }
  c.stroke();
  c.lineWidth = .8; c.beginPath();
  for (const s of spans) for (let t = .06; t < 1; t += .06) {
    const x = q(s[0], s[2], s[4], t), y = q(s[1], s[3], s[5], t);
    c.moveTo(x, y); c.lineTo(x, deck);
  }
  for (const tx of [t1, t2]) for (let k = 1; k <= 4; k++) { c.moveTo(tx, top + 10); c.lineTo(tx - k * tw * 1.1, deck); c.moveTo(tx, top + 10); c.lineTo(tx + k * tw * 1.1, deck); }
  c.stroke();
  for (const tx of [t1, t2]) {
    c.fillStyle = stone; c.fillRect(tx - tw / 2, top, tw, gy - top);
    c.fillStyle = shade(stone, -.12); c.fillRect(tx - tw / 2, top, tw, Math.max(2, H * .008));
    c.fillStyle = hole;
    for (const k of [-.22, .22]) {
      const ax = tx + k * tw - tw * .12, aw = tw * .24, ay = top + (deck - top) * .3, ah = (deck - top) * .55;
      c.beginPath(); c.moveTo(ax, ay + ah); c.lineTo(ax, ay + aw); c.quadraticCurveTo(ax, ay, ax + aw / 2, ay - aw * .3); c.quadraticCurveTo(ax + aw, ay, ax + aw, ay + aw); c.lineTo(ax + aw, ay + ah); c.fill();
    }
  }
};
/* silhueta pequena da estátua no horizonte do mar */
R.liberty = (c, x, base, k, skyB, nf) => {
  const col = mix('#6fae9b', skyB, .3), ped = mix('#b9a98f', skyB, .35);
  ell(c, x, base, k * .7, k * .09, mix('#5f7d58', skyB, .35));
  c.fillStyle = ped; c.fillRect(x - k * .11, base - k * .4, k * .22, k * .4); c.fillRect(x - k * .17, base - k * .14, k * .34, k * .14);
  c.fillStyle = col;
  c.beginPath(); c.moveTo(x - k * .1, base - k * .4); c.lineTo(x - k * .055, base - k * .8); c.lineTo(x + k * .055, base - k * .8); c.lineTo(x + k * .1, base - k * .4); c.fill();
  circ(c, x, base - k * .85, k * .055, col);
  c.strokeStyle = col; c.lineWidth = Math.max(1, k * .02);
  c.beginPath();
  for (let a = -2; a <= 2; a++) { const an = -Math.PI / 2 + a * .38; c.moveTo(x + Math.cos(an) * k * .05, base - k * .85 + Math.sin(an) * k * .05); c.lineTo(x + Math.cos(an) * k * .12, base - k * .85 + Math.sin(an) * k * .12); }
  c.stroke();
  c.lineWidth = Math.max(1.5, k * .045);
  c.beginPath(); c.moveTo(x + k * .045, base - k * .74); c.lineTo(x + k * .1, base - k * 1.04); c.stroke();
  if (nf > .2) circ(c, x + k * .1, base - k * 1.08, k * .08, `rgba(255,209,102,${.35 * nf})`);
  circ(c, x + k * .1, base - k * 1.08, k * .032, '#ffd166');
  c.fillStyle = shade(col, -.2); c.fillRect(x - k * .13, base - k * .68, k * .05, k * .1);
};
/* roda-gigante girando */
R.wheel = (c, cx, cy, r, gy, now, glow, skyB) => {
  const a0 = now / 7000;
  const steel = mix('#e9e9ef', skyB, .15);
  c.strokeStyle = mix('#c8434e', skyB, .15); c.lineWidth = Math.max(2, r * .06);
  c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx - r * .55, gy); c.moveTo(cx, cy); c.lineTo(cx + r * .55, gy); c.stroke();
  c.strokeStyle = steel; c.lineWidth = Math.max(1.5, r * .045);
  circ(c, cx, cy, r); c.stroke();
  c.lineWidth = 1; circ(c, cx, cy, r * .8); c.stroke();
  c.beginPath();
  for (let k = 0; k < 16; k++) { const a = a0 + k * Math.PI / 8; c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
  c.stroke();
  const cols = ['#ef476f', '#ffd166', '#06d6a0', '#118ab2'];
  for (let k = 0; k < 12; k++) {
    const a = a0 + k * Math.PI / 6, gx = cx + Math.cos(a) * r, gyy = cy + Math.sin(a) * r;
    const gw = Math.max(5, r * .17);
    rr(c, gx - gw / 2, gyy, gw, gw * .8, gw * .25, cols[k % 4]);
  }
  for (let k = 0; k < 24; k++) { const a = a0 + k * Math.PI / 12; glow.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, r: 1.4, col: k % 2 ? '#ffe27a' : '#ff7eb6' }); }
  circ(c, cx, cy, Math.max(2.5, r * .08), '#c8434e');
};
/* montanha-russa de madeira ao fundo */
R.coaster = (c, xa, xb, gy, H, skyB) => {
  const n = 36, pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push([xa + (xb - xa) * t, gy - H * (.04 + .13 * Math.abs(Math.sin(t * Math.PI * 2.2 + .25)) * (1 - t * .5))]);
  }
  c.strokeStyle = mix('#b9a58c', skyB, .35); c.lineWidth = 1;
  c.beginPath();
  for (let i = 0; i <= n; i += 2) { const [x, y] = pts[i]; c.moveTo(x, y); c.lineTo(x, gy); if (i + 2 <= n) { c.moveTo(x, y + (gy - y) * .5); c.lineTo(pts[i + 2][0], gy); } }
  c.stroke();
  c.strokeStyle = mix('#e24b4b', skyB, .2); c.lineWidth = Math.max(2, H * .006);
  c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
};
/* trilho elevado do metrô com o trem passando */
R.el = (c, x0, seg, gy, H, now, glow) => {
  const dy = gy - H * .1, th = Math.max(4, H * .016);
  const steel = '#56616b';
  c.fillStyle = shade(steel, -.15);
  for (let x = x0 + seg * .07; x < x0 + seg; x += seg / 5) c.fillRect(x - 2, dy, 4, gy - dy);
  c.strokeStyle = rgba(steel, .85); c.lineWidth = 1;
  c.beginPath();
  for (let x = x0; x < x0 + seg; x += th * 1.6) { c.moveTo(x, dy + th); c.lineTo(x + th * .8, dy + th * 1.9); c.lineTo(x + th * 1.6, dy + th); }
  c.stroke();
  c.fillStyle = steel; c.fillRect(x0, dy, seg, th);
  c.fillStyle = shade(steel, .3); c.fillRect(x0, dy, seg, 1.5);
  const cw = seg * .2, chh = Math.max(7, H * .028), cycle = seg * 2.8;
  const tx = (now / 1000 * seg * .3) % cycle - seg * .9;
  c.save(); c.beginPath(); c.rect(x0, 0, seg, gy); c.clip();
  for (let k = 0; k < 4; k++) {
    const x = x0 + tx + k * (cw + 2);
    if (x > x0 + seg || x + cw < x0) continue;
    const y = dy - chh;
    rr(c, x, y, cw, chh, 2, '#c9ced6');
    c.fillStyle = '#7a3fb0'; c.fillRect(x, y + chh * .64, cw, chh * .14);
    c.fillStyle = '#3c4b5c';
    for (let j = 0; j < 4; j++) {
      const wx = x + cw * (.08 + j * .23), wy = y + chh * .18;
      c.fillRect(wx, wy, cw * .15, chh * .32);
      if (wx > x0 && wx < x0 + seg) glow.push({ x: wx, y: wy, w: cw * .15, h: chh * .32, col: '#ffe7a8' });
    }
  }
  c.restore();
};
R.tank = (c, x, y, k, col) => {
  c.fillStyle = shade(col, -.35); c.fillRect(x - k * .4, y - k * .6, 1.5, k * .6); c.fillRect(x + k * .4 - 1.5, y - k * .6, 1.5, k * .6);
  c.fillStyle = col; c.fillRect(x - k * .45, y - k * 1.5, k * .9, k * .9);
  c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(x - k * .45, y - k * 1.2, k * .9, 1); c.fillRect(x - k * .45, y - k * .9, k * .9, 1);
  c.beginPath(); c.moveTo(x - k * .55, y - k * 1.5); c.lineTo(x, y - k * 1.95); c.lineTo(x + k * .55, y - k * 1.5); c.fillStyle = shade(col, -.4); c.fill();
};
R.district = (c, d, Gd, x0, seg, gy, H, nf, lit, now, skyB, glow, se) => {
  const st = STYLE[d.id];
  R._cut = d.id === 'vila' ? gy - H * .12 : 1e9;
  if (d.id === 'orla') {
    R.coaster(c, x0 + seg * .2, x0 + seg * .5, gy, H, skyB);
    const r = Math.min(H * .15, seg * .19);
    R.wheel(c, x0 + seg * .2, gy - r - H * .045, r, gy, now, glow, skyB);
  }
  for (const b of Gd.back) R.bld(c, st.kind, b, x0, seg, gy, H, mix(b.col, skyB, .45), false, lit, skyB, glow);
  for (const b of Gd.front) R.bld(c, b.kind || st.kind, b, x0, seg, gy, H, b.col, true, lit, skyB, glow);
  if (d.id === 'jardim') {
    const leaf = LEAF[se];
    for (let i = 0; i < 4; i++) {
      const x = x0 + seg * (.12 + i * .25), k = H * .035;
      c.fillStyle = '#6b4f2a'; c.fillRect(x - 2, gy - k * 1.2, 4, k * 1.2);
      if (leaf) {
        circ(c, x, gy - k * 1.6, k * .9, leaf[0]); circ(c, x - k * .4, gy - k * 1.4, k * .55, leaf[1]);
      } else {
        c.strokeStyle = '#6b4f2a'; c.lineWidth = 1.5; c.beginPath();
        c.moveTo(x, gy - k * 1.1); c.lineTo(x - k * .6, gy - k * 2.1); c.moveTo(x, gy - k * 1.3); c.lineTo(x + k * .5, gy - k * 2.2); c.moveTo(x, gy - k * 1.2); c.lineTo(x, gy - k * 2.4);
        c.stroke();
      }
    }
  }
  R._cut = 1e9;
};
R.bld = (c, kind, b, x0, seg, gy, H, col, front, lit, skyB, glow) => {
  const x = Math.round(x0 + b.x * seg), w = Math.round(b.w * seg), h = Math.round(b.h * H), y = gy - h;
  const rnd = U.seeded(b.seed || 1);
  const dark = shade(col, -.18);
  const glass = kind === 'tower' || kind === 'taper';
  const winC = glass ? '#bfe3ff' : '#6d8fb3';
  const back = c2 => front ? c2 : mix(c2, skyB, .45);
  const addWin = (wx, wy, ww, wh, arch) => {
    if (arch) { c.fillStyle = shade(winC, -.15); rr(c, wx, wy, ww, wh, ww / 2); c.fill(); }
    else { c.fillStyle = shade(winC, -.1); c.fillRect(wx, wy, ww, wh); }
    if (front && wy + wh < R._cut && rnd() < .55) lit.push([wx, wy, ww, wh]);
  };
  const cap = () => { if (R._snow) rr(c, x - 1, y - 2, w + 2, Math.max(3, h * .03), 2, '#f4f7fb'); };
  if (kind === 'row') {
    c.fillStyle = col; c.fillRect(x, y, w, h);
    c.fillStyle = dark; c.fillRect(x + w * .86, y, w * .14, h);
    c.fillStyle = shade(col, .25); c.fillRect(x - 1, y, w + 2, Math.max(2, h * .06));
    const fl = Math.max(2, Math.round(h / 16)), fh = h * .66 / fl;
    if (front) {
      for (let f = 0; f < fl; f++) for (let k = 0; k < 3; k++) addWin(x + w * (.1 + k * .26), y + h * .12 + f * fh, w * .15, fh * .55);
      const sc = ['#2a9d8f', '#e63946', '#ffb703', '#457b9d', '#6a4c93'][b.seed % 5];
      c.fillStyle = sc; c.fillRect(x + w * .04, gy - h * .2, w * .82, Math.max(2, h * .05));
      c.fillStyle = shade(col, -.45); c.fillRect(x + w * .08, gy - h * .15, w * .74, h * .15);
      if (b.r < .55) {
        c.strokeStyle = '#2b2b30'; c.lineWidth = 1; c.beginPath();
        for (let f = 0; f < fl; f++) {
          const py = y + h * .12 + f * fh + fh * .58;
          c.moveTo(x + w * .3, py); c.lineTo(x + w * .78, py);
          if (f < fl - 1) { c.moveTo(x + w * .36, py); c.lineTo(x + w * .7, py + fh); }
        }
        c.stroke();
      }
    }
    cap();
    if (b.r > .45) R.tank(c, x + w * .62, y, Math.max(6, w * .2), back('#7a5236'));
  } else if (kind === 'brown') {
    c.fillStyle = col; c.fillRect(x, y, w, h);
    c.fillStyle = shade(col, -.12); c.fillRect(x + w * .9, y, w * .1, h);
    c.fillStyle = shade(col, -.38); c.fillRect(x - 1, y, w + 2, Math.max(3, h * .07));
    if (front) {
      const top = y + h * .14, fh = h * .2;
      for (let f = 0; f < 3; f++) for (let k = 0; k < 2; k++) {
        if (f === 2 && k === 0) continue;
        addWin(x + w * (.2 + k * .4), top + f * fh, w * .2, fh * .68);
        c.fillStyle = shade(col, .2); c.fillRect(x + w * (.18 + k * .4), top + f * fh - 2, w * .24, 2);
      }
      const dy = top + 2 * fh + fh * .68;
      c.fillStyle = shade(col, -.5); rr(c, x + w * .18, dy - fh * .8, w * .24, fh * .8, 2); c.fill();
      c.fillStyle = shade(col, -.2);
      c.beginPath(); c.moveTo(x + w * .14, dy); c.lineTo(x + w * .46, dy); c.lineTo(x + w * .62, gy); c.lineTo(x + w * .1, gy); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1; c.beginPath();
      for (let i = 1; i < 4; i++) { const sy = dy + (gy - dy) * i / 4; c.moveTo(x + w * .13, sy); c.lineTo(x + w * (.46 + .16 * i / 4), sy); }
      c.stroke();
      c.strokeStyle = '#1d1d1f'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x + w * .46, dy - h * .06); c.lineTo(x + w * .64, gy - h * .05); c.stroke();
    }
    cap();
  } else if (kind === 'stand') {
    const body = mix('#f7f3ea', col, .08);
    c.fillStyle = body; c.fillRect(x, y, w, h);
    c.fillStyle = shade(body, -.12); c.fillRect(x + w * .88, y, w * .12, h);
    c.fillStyle = shade(col, -.4); c.fillRect(x + w * .1, y + h * .42, w * .76, h * .34);
    const n = 6, sw = w / n;
    for (let i = 0; i < n; i++) {
      c.fillStyle = i % 2 ? '#ffffff' : col;
      c.beginPath(); c.moveTo(x + i * sw, y + h * .22); c.lineTo(x + (i + 1) * sw, y + h * .22); c.lineTo(x + (i + 1) * sw, y + h * .38); c.quadraticCurveTo(x + (i + .5) * sw, y + h * .48, x + i * sw, y + h * .38); c.fill();
    }
    c.fillStyle = shade(col, -.1); rr(c, x + w * .08, y - h * .42, w * .84, h * .38, 3); c.fill();
    c.fillStyle = '#fff8e1';
    for (let i = 0; i < 7; i++) {
      const bx = x + w * (.14 + i * .12), by1 = y - h * .37, by2 = y - h * .1;
      circ(c, bx, by1, 1.4); c.fill(); circ(c, bx, by2, 1.4); c.fill();
      glow.push({ x: bx, y: by1, r: 1.2, col: '#ffe27a' }); glow.push({ x: bx, y: by2, r: 1.2, col: '#ffe27a' });
    }
    c.fillStyle = '#fff'; rr(c, x + w * .25, y - h * .3, w * .5, h * .1, 2); c.fill();
    cap();
  } else if (kind === 'mid' || kind === 'deco') {
    const tiers = kind === 'deco' ? [[1, .44], [.78, .22], [.58, .14], [.4, .09], [.24, .05]] : [[1, .6], [.8, .26], [.56, .14]];
    let yy = gy;
    tiers.forEach(([fw, fh], ti) => {
      const tw = w * fw, th = h * fh, tx = x + (w - tw) / 2;
      const g = c.createLinearGradient(tx, 0, tx + tw, 0);
      g.addColorStop(0, shade(col, .12)); g.addColorStop(.7, col); g.addColorStop(1, shade(col, -.2));
      c.fillStyle = g; c.fillRect(tx, yy - th, tw, th);
      if (front) {
        if (kind === 'deco') {
          c.fillStyle = shade(col, -.25);
          for (let k = 1; k < Math.max(3, tw / 6); k++) c.fillRect(tx + k * 6 - 1, yy - th + 3, 1.5, th - 6);
          const rows = Math.max(1, Math.round(th / 12));
          for (let r = 0; r < rows; r++) for (let k = 0; k < 3; k++) if (rnd() < .4) addWin(tx + tw * (.12 + k * .3), yy - th + 4 + r * (th - 6) / rows, tw * .14, (th - 6) / rows * .5);
        } else {
          const rows = Math.max(1, Math.round(th / 10)), cl = 4;
          for (let r = 0; r < rows; r++) for (let k = 0; k < cl; k++) if (rnd() < .6) addWin(tx + 3 + k * (tw - 6) / cl, yy - th + 3 + r * (th - 4) / rows, (tw - 6) / cl - 3, (th - 4) / rows - 4);
        }
      }
      yy -= th;
      if (ti === tiers.length - 1) {
        c.fillStyle = back('#d0d4da');
        if (kind === 'deco') { c.beginPath(); c.moveTo(tx + tw * .2, yy); c.lineTo(x + w / 2, yy - h * .05); c.lineTo(tx + tw * .8, yy); c.fill(); c.fillRect(x + w / 2 - 1, yy - h * .14, 2, h * .1); }
        else c.fillRect(x + w / 2 - 1, yy - h * .05, 2, h * .05);
      }
    });
    if (front && kind === 'mid') {
      const now = R._now || 0;
      for (let k = 0; k < 2; k++) {
        const bw = w * (k ? .5 : .78), bh = h * .09, bx = x + (k ? w * .42 : w * .11), by = gy - h * (k ? .3 : .48);
        const bc = BILL[(b.seed + k * 3 + Math.floor(now / 2600 + b.seed % 7)) % BILL.length];
        c.fillStyle = bc; c.fillRect(bx, by, bw, bh);
        c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(bx + bw * .1, by + bh * .3, bw * .5, Math.max(1.5, bh * .16)); c.fillRect(bx + bw * .1, by + bh * .6, bw * .3, Math.max(1.5, bh * .14));
        glow.push({ x: bx, y: by, w: bw, h: bh, col: bc });
      }
    }
  } else if (kind === 'taper') {
    const g = c.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, shade(col, .3)); g.addColorStop(1, shade(col, -.25));
    c.fillStyle = g;
    c.beginPath(); c.moveTo(x, gy); c.lineTo(x, gy - h * .12); c.lineTo(x + w * .22, y + h * .06); c.lineTo(x + w * .78, y + h * .06); c.lineTo(x + w, gy - h * .12); c.lineTo(x + w, gy); c.fill();
    c.fillStyle = 'rgba(255,255,255,.14)';
    c.beginPath(); c.moveTo(x + w * .5, y + h * .06); c.lineTo(x + w * .78, y + h * .06); c.lineTo(x + w, gy - h * .12); c.lineTo(x + w * .5, gy); c.fill();
    if (front) {
      const fl = Math.round(h / 12);
      for (let f = 2; f < fl; f++) {
        const fy = y + f * h / fl, k = (fy - y - h * .06) / (h * .82), inset = w * .22 * (1 - U.clamp(k, 0, 1));
        for (let j = 0; j < 4; j++) if (rnd() < .45) addWin(x + inset + 3 + j * (w - 2 * inset - 6) / 4, fy, (w - 2 * inset - 6) / 4 - 3, h / fl - 5);
      }
    }
    c.fillStyle = back('#d0d4da'); c.fillRect(x + w / 2 - 1, y - h * .1, 2, h * .16);
  } else {
    const g = c.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, shade(col, .25)); g.addColorStop(1, shade(col, -.25));
    c.fillStyle = g; c.fillRect(x, y, w, h);
    c.fillStyle = 'rgba(255,255,255,.12)';
    c.beginPath(); c.moveTo(x, y + h * .1); c.lineTo(x + w * .5, y); c.lineTo(x + w * .75, y); c.lineTo(x, y + h * .4); c.fill();
    if (front) {
      const fl = Math.round(h / 10), cl = 4;
      for (let f = 1; f < fl; f++) for (let k = 0; k < cl; k++) if (rnd() < .5) addWin(x + 3 + k * (w - 6) / cl, y + f * h / fl, (w - 6) / cl - 3, h / fl - 4);
    }
    if (b.r > .5) { c.fillStyle = back(shade(col, -.3)); c.fillRect(x + w * .15, y - h * .04, w * .7, h * .04); }
    c.fillStyle = back('#d0d4da'); c.fillRect(x + w / 2 - 1, y - h * .08, 2, h * .08);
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
R.thumb = (eq, biz, prod) => {
  const key = eq + biz + (prod || '');
  if (R.thumbs[key]) return R.thumbs[key];
  const e = DZ.EQUIP[eq], T = 44;
  const cv = document.createElement('canvas');
  cv.width = (e.w + .4) * T; cv.height = (e.h + .4) * T;
  const c = cv.getContext('2d');
  const B = DZ.BIZ[biz];
  c.fillStyle = B.floor[0]; c.fillRect(0, 0, cv.width, cv.height);
  const fake = { id: 7, eq, stock: e.cap || 0, prod: prod || (e.holds ? (e.holds.find(p => B.prods[p]) || e.holds[0]) : null) };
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
  const fy = oy + IH, snow = S.weather === 'neve';
  if (snow) { c.fillStyle = 'rgba(240,244,248,.18)'; c.fillRect(0, 0, W, fy); }
  c.fillStyle = snow ? '#eef1f5' : '#d8d1c5'; c.fillRect(0, fy, W, H - fy);
  c.strokeStyle = 'rgba(0,0,0,.07)'; c.lineWidth = 1;
  for (let x = (ox % T) - T; x < W; x += T) { c.beginPath(); c.moveTo(x, fy); c.lineTo(x, fy + T * 1.9); c.stroke(); }
  const ry = fy + T * 1.95;
  if (ry < H) {
    c.fillStyle = '#a59c8f'; c.fillRect(0, ry, W, 3);
    c.fillStyle = '#3b3a40'; c.fillRect(0, ry + 3, W, H - ry);
    c.fillStyle = 'rgba(255,214,90,.6)';
    for (let x = 0; x < W; x += T * 1.2) c.fillRect(x, ry + 3 + (H - ry) * .5, T * .6, 2);
    // táxis e carros passando
    const lh = H - ry - 3, cw = T * 1.6, ch = Math.min(T * .75, lh * .32);
    if (ch > 4) for (let i = 0; i < 3; i++) {
      const dir = i % 2 ? -1 : 1, sp = T * (1.6 + i * .5);
      let x = ((now / 1000 * sp + i * W * .45) % (W + cw * 3)) - cw * 1.5;
      if (dir < 0) x = W - x;
      const y = ry + 3 + (dir > 0 ? lh * .72 : lh * .28);
      const taxi = i !== 1;
      rr(c, x - cw / 2, y - ch / 2, cw, ch, ch * .3, taxi ? '#f7c531' : '#3d5a80');
      rr(c, x - cw * .28, y - ch * .36, cw * .56, ch * .72, ch * .2, 'rgba(30,40,60,.6)');
      if (taxi) rr(c, x - cw * .07, y - ch * .2, cw * .14, ch * .4, 2, '#fff3c4');
    }
  }
  // hidrante na calçada
  const hx = ox + IW + T * .9, hy = fy + T * 1.25;
  if (hx < W - T * .3) {
    ell(c, hx + T * .05, hy + T * .12, T * .2, T * .08, 'rgba(0,0,0,.18)');
    circ(c, hx, hy, T * .18, '#d62828'); circ(c, hx, hy, T * .1, '#f25c54');
    c.fillStyle = '#b71c1c'; c.fillRect(hx - T * .26, hy - T * .05, T * .52, T * .1);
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
  R.precip(c, S.weather, now, W, H, [ox - wt, oy - T * 1.2 - wt, IW + wt * 2, IH + T * 1.2 + wt * 2]);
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
