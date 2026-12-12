/* Simulação: tempo, clientes, funcionários, economia, eventos */
(() => {
const DZ = window.DZ, U = DZ.U;
const sim = DZ.sim = {};
const DIRS = [[0, 1], [-1, 0], [1, 0], [0, -1]];
const st = () => DZ.S;
const emit = (msg, kind) => { if (DZ.emit) DZ.emit(msg, kind || 'info'); };
/* despesas "outras" com nome, para o resumo do dia: da loja (sx) ou do grupo (gx) */
const sx = (s, k, v) => { const t = s.today; t.other = (t.other || 0) + v; t.ox = t.ox || {}; t.ox[k] = (t.ox[k] || 0) + v; };
const gx = (k, v) => { const d = st().day; d.gx = d.gx || {}; d.gx[k] = (d.gx[k] || 0) + v; };
const EQ = id => DZ.EQUIP[id];

/* ---------------- grade e caminhos ---------------- */
sim.dirty = s => {
  s._g = null; s._off = null; s._amb = null; s._ver = (s._ver || 0) + 1;
  for (const it of s.items) { it._spots = null; it._sc = undefined; }
  for (const a of s._ag || []) { a.repath = true; a.spot = null; }
  for (const id in s._wk || {}) { s._wk[id].path = null; s._wk[id].at = null; }
};
sim.grid = s => {
  if (s._g) return s._g;
  const occ = new Int32Array(s.w * s.h);
  for (const it of s.items) {
    const e = EQ(it.eq);
    for (let y = it.y; y < it.y + e.h; y++) for (let x = it.x; x < it.x + e.w; x++)
      if (x >= 0 && y >= 0 && x < s.w && y < s.h) occ[y * s.w + x] = it.id;
  }
  s._g = { occ };
  return s._g;
};
sim.free = (s, x, y) => x >= 0 && y >= 0 && x < s.w && y < s.h && !sim.grid(s).occ[y * s.w + x];
sim.itemAt = (s, x, y) => {
  if (x < 0 || y < 0 || x >= s.w || y >= s.h) return null;
  const id = sim.grid(s).occ[y * s.w + x];
  return id ? s.items.find(i => i.id === id) : null;
};
sim.adjCells = (s, it) => {
  const e = EQ(it.eq), out = [];
  for (let x = it.x; x < it.x + e.w; x++) out.push([x, it.y + e.h]);
  for (let y = it.y; y < it.y + e.h; y++) { out.push([it.x - 1, y]); out.push([it.x + e.w, y]); }
  for (let x = it.x; x < it.x + e.w; x++) out.push([x, it.y - 1]);
  return out.filter(([x, y]) => sim.free(s, x, y));
};
sim.goalFn = (s, g) => {
  if (!g) return null;
  if (g.type === 'item') {
    const it = s.items.find(i => i.id === g.id);
    if (!it) return null;
    const set = new Set(sim.adjCells(s, it).map(([x, y]) => y * s.w + x));
    return (x, y) => set.has(y * s.w + x);
  }
  if (g.type === 'cell') return (x, y) => x === g.x && y === g.y;
  if (g.type === 'door') return (x, y) => x === s.door && y === s.h - 1;
  return null;
};
sim.bfs = (s, sx, sy, goal) => {
  const W = s.w, H = s.h, occ = sim.grid(s).occ;
  const prev = new Int32Array(W * H).fill(-2);
  const start = sy * W + sx;
  const q = [start];
  prev[start] = -1;
  for (let qi = 0; qi < q.length; qi++) {
    const c = q[qi], cx = c % W, cy = (c / W) | 0;
    if (goal(cx, cy) && !occ[c]) {
      const path = [];
      let k = c;
      while (k !== -1) { path.push([k % W, (k / W) | 0]); k = prev[k]; }
      return path.reverse();
    }
    for (const [dx, dy] of DIRS) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const n = ny * W + nx;
      if (prev[n] !== -2 || occ[n]) continue;
      prev[n] = c;
      q.push(n);
    }
  }
  return null;
};
sim.route = (s, a, g) => {
  a.gk = g;
  const goal = sim.goalFn(s, g);
  if (!goal) return false;
  let sx = Math.floor(a.x), sy = Math.floor(a.y);
  const pre = [];
  if (sy >= s.h) { sx = s.door; sy = s.h - 1; pre.push([sx, sy]); }
  sx = U.clamp(sx, 0, s.w - 1); sy = U.clamp(sy, 0, s.h - 1);
  const p = sim.bfs(s, sx, sy, goal);
  if (!p) return false;
  a.path = pre.concat(p);
  return true;
};
sim.walk = (a, dt, spd) => {
  let move = (spd || a.spd) * dt;
  while (a.path && a.path.length && move > 0) {
    const [tx, ty] = a.path[0];
    const cx = tx + .5, cy = ty + .5;
    const dx = cx - a.x, dy = cy - a.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= move) { a.x = cx; a.y = cy; move -= dist; a.path.shift(); }
    else { a.x += dx / dist * move; a.y += dy / dist * move; a.face = dx < -0.01 ? -1 : dx > 0.01 ? 1 : a.face; move = 0; a.moving = true; return false; }
  }
  a.moving = false;
  return true;
};
sim.reachable = s => {
  const W = s.w, H = s.h, occ = sim.grid(s).occ;
  const d0 = (H - 1) * W + s.door;
  if (occ[d0]) return false;
  const seen = new Uint8Array(W * H);
  const q = [d0];
  seen[d0] = 1;
  for (let i = 0; i < q.length; i++) {
    const c = q[i], cx = c % W, cy = (c / W) | 0;
    for (const [dx, dy] of DIRS) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const n = ny * W + nx;
      if (seen[n] || occ[n]) continue;
      seen[n] = 1;
      q.push(n);
    }
  }
  for (const it of s.items) if (!sim.adjCells(s, it).some(([x, y]) => seen[y * W + x])) return false;
  return true;
};
sim.canPlace = (s, eq, x, y, ignore) => {
  const e = EQ(eq);
  if (x < 0 || y < 0 || x + e.w > s.w || y + e.h > s.h) return 'Fora da loja.';
  const occ = sim.grid(s).occ;
  for (let yy = y; yy < y + e.h; yy++) for (let xx = x; xx < x + e.w; xx++) {
    const o = occ[yy * s.w + xx];
    if (o && o !== ignore) return 'Espaço ocupado.';
    if (xx === s.door && yy === s.h - 1) return 'Não bloqueie a porta.';
  }
  const saved = s.items;
  s.items = saved.filter(i => i.id !== ignore).concat([{ id: -1, eq, x, y }]);
  s._g = null;
  const ok = sim.reachable(s);
  s.items = saved;
  s._g = null;
  return ok ? null : 'Isso bloquearia a passagem dos clientes.';
};

/* ---------------- loja: consultas ---------------- */
sim.offered = s => {
  if (s._off) return s._off;
  const set = new Set();
  for (const it of s.items) if (it.prod && EQ(it.eq).kind === 'display') set.add(it.prod);
  s._off = set;
  return set;
};
sim.registers = s => s.items.filter(it => EQ(it.eq).kind === 'register');
sim.isOpen = (s, t) => { const h = U.hour(t); return s.active && h >= s.open && h < s.close; };
sim.fair = (s, p) => DZ.PRODUCTS[p].r * (0.7 + 0.3 * DZ.dist(s.district).wealth);
sim.ambience = s => {
  if (s._amb != null) return s._amb;
  let a = 0;
  for (const it of s.items) a += EQ(it.eq).amb || 0;
  s._amb = a / (s.w * s.h / 24);
  return s._amb;
};
sim.dispCap = (s, p) => s.items.reduce((n, it) => n + (it.prod === p ? EQ(it.eq).cap : 0), 0);
sim.dispStock = (s, p) => s.items.reduce((n, it) => n + (it.prod === p ? it.stock : 0), 0);
/* Espaço vazio nos expositores (que funcionam) de um produto. */
sim.dispFree = (s, p) => s.items.reduce((n, it) => n + (it.prod === p && !it.broken ? Math.max(0, EQ(it.eq).cap - it.stock) : 0), 0);
sim.pendOf = (s, p) => s.pending.reduce((n, o) => n + (o.p === p ? o.q : 0), 0);
/* Ocupação do depósito: mercadoria guardada + a parte dos pedidos a caminho que não cabe nos
   expositores do produto (as entregas enchem primeiro os expositores, o resto vai para o depósito). */
sim.storageUsed = s => {
  let n = 0;
  for (const p in s.storage) n += s.storage[p];
  const pend = {};
  for (const o of s.pending) pend[o.p] = (pend[o.p] || 0) + o.q;
  for (const p in pend) n += Math.max(0, pend[p] - sim.dispFree(s, p));
  return n;
};
/* Quanto ainda dá para pedir de um produto: espaço livre no depósito + espaço vazio nos expositores dele. */
sim.roomFor = (s, p) => Math.max(0, DZ.SIZES[s.size].cap - sim.storageUsed(s)) + Math.max(0, sim.dispFree(s, p) - sim.pendOf(s, p));
/* Recebe mercadoria: enche primeiro os expositores do produto (os mais vazios antes), o resto vai para o depósito. */
sim.receive = (s, p, q) => {
  const its = s.items.filter(it => it.prod === p && !it.broken).sort((a, b) => a.stock / EQ(a.eq).cap - b.stock / EQ(b.eq).cap);
  for (const it of its) {
    if (q <= 0) break;
    const m = Math.min(q, EQ(it.eq).cap - it.stock);
    if (m > 0) { it.stock += m; q -= m; }
  }
  if (q > 0) s.storage[p] = (s.storage[p] || 0) + q;
  return q;
};
sim.peak = (b, h) => { for (const [a, z, m] of b.peaks) if (h >= a && h < z) return m; return 1; };
sim.mktMult = s => { let m = 1; for (const c of s.mkt) m *= DZ.MKT[c.k].m; return Math.min(2.6, m); };
sim.evMult = s => {
  const ev = st().event;
  if (!ev) return 1;
  if (ev.smult) return ev.store === s.id ? ev.smult : 1;
  if (ev.mult && (!ev.district || ev.district === s.district)) return ev.mult;
  return 1;
};
sim.distMult = did => {
  const ev = st().event;
  return ev && ev.mult && !ev.store && (!ev.district || ev.district === did) ? ev.mult : 1;
};
sim.prodMult = p => {
  const S = st(), ev = S.event;
  let m = 1;
  if (ev && ev.prods && ev.prods.includes(p)) m *= ev.pmult;
  if (DZ.COLD.includes(p)) m *= S.weather === 'calor' ? 1.5 : S.weather === 'chuva' ? .7 : S.weather === 'neve' ? .5 : 1;
  return m;
};
sim.traffic = (s, tAt) => {
  const S = st(), d = DZ.dist(s.district), b = DZ.BIZ[s.biz];
  const t = tAt == null ? S.t : tAt;
  const h = Math.floor(U.hour(t)), wd = U.wd(t);
  const base = d.traffic * DZ.SIZES[s.size].tf * s.tmod;
  const hour = d.curve[h] * sim.peak(b, h) * (wd >= 5 ? d.weekend : 1);
  const dem = d.demand[s.biz];
  const rep = .35 + 1.3 * s.rep / 100;
  const mkt = sim.mktMult(s);
  const se = DZ.season(t);
  const wx = DZ.WEATHER[S.weather].m * ((DZ.WEATHER_BIZ[s.biz] || {})[S.weather] || 1) * ((DZ.WEATHER_DIST[s.district] || {})[S.weather] || 1)
    * ((se.dist || {})[s.district] || 1) * ((se.biz || {})[s.biz] || 1);
  const ev = sim.evMult(s);
  const same = S.stores.filter(o => o !== s && o.biz === s.biz && o.district === s.district).length;
  const comp = 1 / (1 + .15 * S.districts[s.district].comp[s.biz] + .3 * same);
  const off = sim.offered(s);
  let tot = 0, ok = 0;
  for (const p in b.prods) { tot += b.prods[p]; if (off.has(p)) ok += b.prods[p]; }
  const variety = ok ? .35 + .65 * ok / tot : 0;
  return { rate: base * hour * dem * rep * mkt * wx * ev * comp * variety, base, hour, dem, rep, mkt, wx, ev, comp, variety };
};
/* Previsão de um dia típico desta estação (média dos 7 dias da semana, sem clima nem evento), hora a hora:
   clientes por hora e lucro das vendas (preço − mercadoria) por hora, mais o custo da equipe por hora aberta.
   Serve para o jogador escolher o horário: só vale abrir nas horas em que as vendas pagam a equipe. */
sim.hourForecast = s => {
  const S = st(), g = sim.mgrOf(s), home = g && sim.mgrHome(g);
  /* A reputação sobe e desce ao longo do dia; a previsão usa a média das horas abertas dos últimos 3 dias. */
  const R = (s.hist || []).slice(-3).filter(h => h.rep != null);
  const rep = R.length ? R.reduce((n, h) => n + h.rep, 0) / R.length : s.rep, repF = .35 + 1.3 * rep / 100;
  const key = [Math.floor(S.t / 60), s._ver || 0, s.staff.length, Math.round(rep), s.mkt.length, g ? g.id : 0, (s.hist || []).length, S.player.reg === s.id, JSON.stringify(s.prices)].join('|');
  if (s._hf && s._hf.key === key) return s._hf.v;
  const day0 = Math.floor(S.t / 1440) * 1440, cust = Array(24).fill(0);
  for (let d = 0; d < 7; d++) for (let h = 0; h < 24; h++) {
    const at = day0 + d * 1440 + h * 60 + 30, tr = sim.traffic(s, at), se = DZ.season(at);
    const seasonM = ((se.dist || {})[s.district] || 1) * ((se.biz || {})[s.biz] || 1);
    cust[h] += (tr.wx > 0 && tr.ev > 0 && tr.rep > 0 ? tr.rate / tr.wx / tr.ev / tr.rep * seasonM * repF : tr.rate) / 7;
  }
  // lucro das vendas por cliente que entra: pelo histórico da loja, ou estimado pelos preços se ainda não vendeu
  const H = (s.hist || []).slice(-7).filter(h => h.cust > 0 && h.cogs != null);
  let per, est = false;
  if (H.length) per = H.reduce((n, h) => n + h.rev - h.cogs, 0) / H.reduce((n, h) => n + h.cust, 0);
  else {
    const b = DZ.BIZ[s.biz];
    let w = 0, gp = 0;
    for (const p of sim.offered(s)) {
      const r = s.prices[p] / sim.fair(s, p), buy = r <= 1 ? 1 : U.clamp(1 - (r - 1) * 1.6, 0, 1);
      w += b.prods[p] || 1; gp += (b.prods[p] || 1) * (s.prices[p] - DZ.PRODUCTS[p].c) * buy;
    }
    per = w ? gp / w * b.conv * (1 + b.extra * 1.2) * (b.food ? 1.1 : 1) : 0;
    est = true;
  }
  let cost = 0;
  for (const e of s.staff) if (e.role !== 'gerente') cost += e.wage;
  if (g) cost += g.wage / sim.mgrStores(home, g).length;
  const gp = cust.map(c => c * per);
  // melhor horário possível com as opções do jogo (abre 5h–12h, fecha 14h–24h)
  const val = (o, c) => { let v = 0; for (let h = o; h < c; h++) v += gp[h] - cost; return v; };
  let best = null;
  if (cost > 0) for (let o = 5; o <= 12; o++) for (let c = 14; c <= 24; c++) { const v = val(o, c); if (!best || v > best.v + .01) best = { o, c, v }; }
  const v = { cust, gp, cost, per, est, best, cur: val(s.open, s.close) };
  s._hf = { key, v };
  return v;
};
sim.readiness = s => {
  const S = st();
  const regs = sim.registers(s);
  const disp = s.items.filter(i => i.prod);
  const stocked = disp.some(i => i.stock > 0);
  const cashier = s.staff.some(e => e.role === 'caixa') || S.player.reg === s.id;
  return [
    { ok: regs.length > 0, t: 'Balcão com caixa instalado' },
    { ok: disp.length > 0, t: 'Pelo menos um expositor com produto' },
    { ok: stocked, t: 'Produtos nos expositores (compre estoque e reponha)' },
    { ok: cashier, t: 'Alguém no caixa (contrate ou assuma você)' },
  ];
};

/* ---------------- clientes ---------------- */
const SKIN = ['#f1c7a5', '#e0a77f', '#c68863', '#9a6444', '#6e4630', '#f6d7bd'];
const HAIR = ['#2b1d14', '#4a3020', '#8b5a2b', '#d9b26f', '#1d1d1d', '#a33b20', '#7d7d7d'];
const SHIRT = ['#e63946', '#457b9d', '#2a9d8f', '#f4a261', '#8d5fd3', '#ffb703', '#ef476f', '#06d6a0', '#118ab2', '#f78c6b', '#6c757d', '#3d5a80'];
sim.look = () => ({ skin: U.pick(SKIN), hair: U.pick(HAIR), shirt: U.pick(SHIRT), hs: U.ri(0, 3) });

sim.spawn = s => {
  const b = DZ.BIZ[s.biz];
  const off = sim.offered(s);
  if (!off.size) return;
  s._ag = s._ag || [];
  if (s._ag.length >= 40) { s.today.lost++; st().day.lost++; return; }
  const wts = {};
  for (const p of off) wts[p] = (b.prods[p] || 1) * sim.prodMult(p);
  const want = [U.wpick(wts)];
  let ex = b.extra;
  while (want.length < Math.min(3, off.size) && Math.random() < ex) {
    const w2 = {};
    for (const p in wts) if (!want.includes(p)) w2[p] = wts[p];
    want.push(U.wpick(w2));
    ex *= .45;
  }
  s._aid = (s._aid || 0) + 1;
  const left = Math.random() < .5;
  s._ag.push({
    id: s._aid, x: left ? -1.2 : s.w + 1.2, y: s.h + 1.3, st: 'enter', want, cart: [], miss: 0, pricey: 0,
    wait: 0, waitQ: 0, pat: U.rand(6, 11), spd: U.rand(1.5, 2.1), look: sim.look(), face: left ? 1 : -1,
    browser: Math.random() > b.conv, ph: Math.random() * 6,
    path: [[s.door, s.h + .8], [s.door, s.h], [s.door, s.h - 1]],
  });
};
sim.next = (s, a) => {
  while (a.want.length) {
    const p = a.want[0];
    const items = s.items.filter(it => it.prod === p);
    if (!items.length) { a.want.shift(); a.miss++; continue; }
    const good = items.filter(it => it.stock > 0 && !it.broken);
    const cand = good.length ? good : items;
    let best = cand[0], bd = 1e9;
    for (const it of cand) { const d = Math.abs(it.x - a.x) + Math.abs(it.y - a.y); if (d < bd) { bd = d; best = it; } }
    a.target = best.id;
    if (sim.route(s, a, { type: 'item', id: best.id })) { a.st = 'toItem'; return; }
    a.want.shift(); a.miss++;
  }
  if (a.cart.length) sim.toQueue(s, a); else sim.leave(s, a);
};
sim.take = (s, a) => {
  const p = a.want.shift();
  const it = s.items.find(i => i.id === a.target);
  a.target = null;
  if (!it || it.prod !== p) { a.want.unshift(p); a.retries = (a.retries || 0) + 1; if (a.retries > 4) a.want.shift(); return; }
  if (a.browser) { if (Math.random() < .5) a.bub = { k: 'look', t: 1 }; return; }
  if (it.broken || it.stock <= 0) {
    a.miss++; a.bub = { k: 'miss', t: 1.6 }; s.today.out[p] = (s.today.out[p] || 0) + 1;
    if (it.broken) { s.today.brk = s.today.brk || {}; s.today.brk[p] = (s.today.brk[p] || 0) + 1; }
    else if (!(s.storage[p] > 0)) s.today.dry[p] = (s.today.dry[p] || 0) + 1;
    return;
  }
  const price = s.prices[p];
  const r = price / sim.fair(s, p);
  const pBuy = r <= 1 ? 1 : U.clamp(1 - (r - 1) * 1.6, 0, 1);
  if (Math.random() > pBuy) { a.pricey++; a.bub = { k: 'pricey', t: 1.6 }; return; }
  const q = (DZ.BIZ[s.biz].food && Math.random() < .2 && it.stock >= 2) ? 2 : 1;
  it.stock -= q;
  a.cart.push({ p, q, price, r });
};
sim.staffCell = (s, r) => {
  if (r._sc !== undefined) return r._sc;
  const e = EQ(r.eq);
  let c = null;
  for (let x = r.x; x < r.x + e.w && !c; x++) if (sim.free(s, x, r.y - 1)) c = [x, r.y - 1];
  if (!c) for (const x of [r.x - 1, r.x + e.w]) if (!c && sim.free(s, x, r.y)) c = [x, r.y];
  r._sc = c;
  return c;
};
sim.spots = (s, r) => {
  if (r._spots) return r._spots;
  const sc = sim.staffCell(s, r);
  const same = (c, d) => d && c[0] === d[0] && c[1] === d[1];
  const cells = sim.adjCells(s, r).filter(c => !same(c, sc));
  const front = cells[0];
  if (!front) return (r._spots = []);
  let best = [front];
  for (const [dx, dy] of DIRS) {
    const run = [front];
    let x = front[0], y = front[1];
    for (let i = 0; i < 9; i++) {
      x += dx; y += dy;
      if (!sim.free(s, x, y) || (x === s.door && y === s.h - 1) || same([x, y], sc)) break;
      run.push([x, y]);
    }
    if (run.length > best.length) best = run;
  }
  return (r._spots = best);
};
sim.queueMove = (s, r) => {
  const q = r._q || [];
  const spots = sim.spots(s, r);
  q.forEach((a, i) => {
    const sp = spots[Math.min(i, spots.length - 1)];
    if (!sp) return;
    if (!a.spot || a.spot[0] !== sp[0] || a.spot[1] !== sp[1]) {
      a.spot = sp;
      if (!sim.route(s, a, { type: 'cell', x: sp[0], y: sp[1] })) a.path = [[sp[0], sp[1]]];
    }
  });
};
sim.toQueue = (s, a) => {
  const regs = sim.registers(s);
  if (!regs.length) { sim.returnCart(s, a); a.noReg = true; a.bub = { k: 'angry', t: 2 }; sim.leave(s, a); return; }
  let best = null, bs = 1e9;
  for (const r of regs) {
    r._q = r._q || [];
    const score = r._q.length + (r._staff ? 0 : 50);
    if (score < bs) { bs = score; best = r; }
  }
  best._q.push(a);
  a.reg = best.id; a.st = 'queue'; a.wait = 0; a.spot = null;
  sim.queueMove(s, best);
};
sim.regTick = (s, r, dt) => {
  const q = r._q || (r._q = []);
  if (!r._spots) { sim.spots(s, r); for (const a of q) a.spot = null; sim.queueMove(s, r); }
  if (!q.length) { r._prog = 0; return; }
  const a = q[0];
  if (!r._staff) { a.serving = false; return; }
  if (a.path && a.path.length) return;
  a.serving = true;
  r._prog = (r._prog || 0) + dt * r._staff.speed;
  if (r._staff.emp) {
    const b = s.today.busy || (s.today.busy = {}), bh = s.today.busyH || (s.today.busyH = {}), h = Math.floor(U.hour(st().t));
    b[r._staff.emp] = (b[r._staff.emp] || 0) + dt; bh[h] = (bh[h] || 0) + dt;
  }
  const need = .9 + .3 * a.cart.reduce((n, c) => n + c.q, 0);
  if (r._prog >= need) {
    r._prog = 0;
    q.shift();
    a.serving = false;
    a.waitQ = a.wait;
    sim.pay(s, a, r);
    sim.queueMove(s, r);
  }
};
sim.pay = (s, a, r) => {
  const S = st();
  let rev = 0, cogs = 0;
  for (const c of a.cart) { rev += c.price * c.q; cogs += DZ.PRODUCTS[c.p].c * c.q; s.today.sold[c.p] = (s.today.sold[c.p] || 0) + c.q; }
  S.cash += rev; S.day.rev += rev; S.day.cogs += cogs;
  s.today.rev += rev; s.today.cogs += cogs; s.today.served++;
  S.stats.sales++; S.stats.revenue += rev;
  a.paid = true;
  a.friendly = r._staff && r._staff.trait === 'simpatico';
  if (r._staff && r._staff.emp) { const v = s.today.srv || (s.today.srv = {}); v[r._staff.emp] = (v[r._staff.emp] || 0) + 1; }
  sim.fx(s, r.x + EQ(r.eq).w / 2, r.y + .2, '+' + U.money(rev), '#1f9d55');
  a.bub = { k: 'pay', t: 1.2 };
  if (DZ.BIZ[s.biz].food && Math.random() < .55) {
    const seat = sim.findSeat(s, a);
    if (seat) {
      a.seat = seat; a.st = 'toSeat';
      if (sim.route(s, a, { type: 'cell', x: seat.x, y: seat.y })) return;
      sim.freeSeat(s, a);
    } else a.noSeat = true;
  }
  sim.leave(s, a);
};
sim.seatCells = (s, t) => {
  const c = sim.adjCells(s, t);
  return c.filter(([, y]) => y === t.y).concat(c.filter(([, y]) => y !== t.y)).slice(0, 2);
};
sim.findSeat = (s, a) => {
  for (const t of s.items) {
    if (t.eq !== 'mesa') continue;
    t._occ = t._occ || {};
    for (const [x, y] of sim.seatCells(s, t)) {
      const k = x + ',' + y;
      if (!t._occ[k]) { t._occ[k] = a.id; return { t: t.id, x, y, k, tx: t.x + .5, ty: t.y + .5 }; }
    }
  }
  return null;
};
sim.freeSeat = (s, a) => {
  if (!a.seat) return;
  const t = s.items.find(i => i.id === a.seat.t);
  if (t && t._occ) delete t._occ[a.seat.k];
  a.seat = null;
};
sim.leave = (s, a) => {
  a.st = 'leave';
  if (a.y >= s.h) { a.path = [[a.x < s.door ? -2 : s.w + 1, s.h + .8]]; return; }
  if (!sim.route(s, a, { type: 'door' })) a.path = [[s.door, s.h - 1]];
  const side = Math.random() < .5 ? -2 : s.w + 1;
  a.path.push([s.door, s.h], [s.door, s.h + .8], [side, s.h + .8]);
  a.gk = null;
};
sim.returnCart = (s, a) => {
  for (const c of a.cart) s.storage[c.p] = (s.storage[c.p] || 0) + c.q;
  a.cart = [];
};
sim.abandon = (s, a) => {
  const r = s.items.find(i => i.id === a.reg);
  if (r && r._q) { const i = r._q.indexOf(a); if (i >= 0) r._q.splice(i, 1); sim.queueMove(s, r); }
  sim.returnCart(s, a);
  a.abandon = true;
  s.today.aband++;
  a.bub = { k: 'angry', t: 2 };
  sim.leave(s, a);
};
sim.dropFromQueues = (s, a) => {
  for (const r of s.items) if (r._q) { const i = r._q.indexOf(a); if (i >= 0) { r._q.splice(i, 1); sim.queueMove(s, r); } }
};
sim.updAgent = (s, a, dt) => {
  if (a.bub) { a.bub.t -= dt; if (a.bub.t <= 0) a.bub = null; }
  if (a.repath) {
    a.repath = false;
    if (a.st === 'leave') { if (a.y < s.h) sim.leave(s, a); }
    else if (a.st === 'queue') { /* a fila recalcula as posições */ }
    else if (a.st === 'toSeat') { sim.freeSeat(s, a); sim.leave(s, a); }
    else if (a.st === 'toItem' || a.st === 'look') { a.st = 'toItem'; if (!sim.route(s, a, a.gk)) sim.next(s, a); }
  }
  switch (a.st) {
    case 'enter': if (sim.walk(a, dt)) sim.next(s, a); break;
    case 'toItem': if (sim.walk(a, dt)) { a.st = 'look'; a.timer = U.rand(.5, 1.4); } break;
    case 'look': a.timer -= dt; if (a.timer <= 0) { sim.take(s, a); sim.next(s, a); } break;
    case 'queue':
      if (sim.walk(a, dt)) a.wait += dt;
      if (a.wait > a.pat && !a.serving) sim.abandon(s, a);
      else if (a.wait > 3 && !a.bub && Math.random() < dt * .3) a.bub = { k: 'wait', t: 1.2 };
      break;
    case 'toSeat': if (sim.walk(a, dt)) { a.st = 'sit'; a.timer = U.rand(8, 20); a.seated = true; } break;
    case 'sit': a.timer -= dt; if (a.timer <= 0) { sim.freeSeat(s, a); sim.leave(s, a); } break;
    case 'leave': if (sim.walk(a, dt)) a.done = true; break;
  }
};
sim.finish = (s, a) => {
  const S = st();
  let sat = 74;
  if (a.browser && !a.paid) sat = 64;
  sat -= a.miss * 22 + a.pricey * 8;
  if (a.paid && a.cart.length) {
    let r = 0, n = 0;
    for (const c of a.cart) { r += c.r * c.q; n += c.q; }
    sat += U.clamp((1 - r / n) * 35, -20, 15);
  }
  if (a.waitQ > 2) sat -= Math.min(30, (a.waitQ - 2) * 5);
  sat -= (100 - s.clean) * .35;
  sat += Math.min(14, sim.ambience(s) * 2.5);
  if (a.seated) sat += 6;
  if (a.noSeat) sat -= 8;
  if (a.friendly) sat += 5;
  if (s.biz === 'boutique' && s.items.some(i => i.eq === 'provador')) sat += 6;
  if (S.weather === 'calor' && !s.items.some(i => i.eq === 'ar')) sat -= 8;
  if (a.abandon) sat -= 25;
  if (a.noReg) sat -= 20;
  sat = U.clamp(sat, 0, 100);
  s.rep = U.clamp(s.rep + (sat - s.rep) * .035, 0, 100);
  s.today.satSum += sat; s.today.satN++; s.today.cust++;
  S.day.cust++; S.stats.customers++;
  if (!a.paid && !a.browser) { s.today.lost++; S.day.lost++; }
  if (a.paid) { s.today.waitSum += a.waitQ; s.today.waitN++; }
  if (a.noSeat) s.today.noSeat++;
  const bins = s.items.filter(i => i.eq === 'lixeira').length;
  s.clean = Math.max(0, s.clean - .25 * (1 - Math.min(.6, bins * .2)));
};
sim.fx = (s, x, y, txt, col) => {
  s._fx = s._fx || [];
  if (s._fx.length > 24) s._fx.shift();
  s._fx.push({ x, y, txt, col, t: 0 });
};

/* ---------------- equipe ---------------- */
/* ---------------- gerente: cuida de várias lojas do mesmo bairro ----------------
   Cada gerente tem 6 pontos de capacidade. Loja pequena vale 2, média 3, grande e enorme 6:
   cabem 3 pequenas, 2 médias ou 1 média e 1 pequena; loja grande ou enorme tem gerente só dela. */
sim.MGR_CAP = 6;
sim.sizeF = s => ({ P: 'pequena', M: 'média', G: 'grande', X: 'enorme' })[s.size];
sim.mgrPts = s => ({ P: 2, M: 3, G: 6, X: 6 })[s.size] || 6;
sim.MGR_RULE = 'até 3 lojas pequenas, 2 médias ou 1 média e 1 pequena do mesmo bairro; loja grande ou enorme tem gerente só dela';
const ownMgr = s => s.staff.find(e => e.role === 'gerente');
/* O gerente de uma loja: o contratado nela, ou o de outra loja do mesmo bairro que cuida dela. */
sim.mgrOf = s => {
  const own = ownMgr(s);
  if (own) return own;
  for (const o of st().stores) {
    if (o === s || o.district !== s.district) continue;
    const g = ownMgr(o);
    if (g && sim.mgrStores(o, g).includes(s)) return g;
  }
  return null;
};
sim.mgrOn = s => { const g = sim.mgrOf(s); return !!(g && !g.absent); };
sim.mgrHome = g => st().stores.find(o => o.staff.includes(g)) || null;
/* Lojas de que o gerente cuida: a dele primeiro, depois as cobertas que ainda valem e cabem na capacidade. */
sim.mgrStores = (home, g) => {
  const out = [home];
  let load = sim.mgrPts(home);
  for (const id of g.cover || []) {
    const o = st().stores.find(x => x.id === id);
    if (!o || o === home || o.district !== home.district || ownMgr(o) || out.includes(o)) continue;
    if (load + sim.mgrPts(o) > sim.MGR_CAP) continue;
    out.push(o); load += sim.mgrPts(o);
  }
  return out;
};
sim.mgrLoad = (home, g) => sim.mgrStores(home, g).reduce((n, o) => n + sim.mgrPts(o), 0);
/* Por que o gerente não pode cuidar de uma loja (null se pode). */
sim.coverWhy = (home, g, o) => {
  if (o === home) return 'É a loja dele.';
  if (o.district !== home.district) return 'O gerente só cuida de lojas do mesmo bairro.';
  if (ownMgr(o)) return `${o.name} já tem gerente próprio.`;
  if (sim.mgrPts(o) >= sim.MGR_CAP) return `${o.name} é uma loja ${sim.sizeF(o)} e precisa de um gerente só para ela.`;
  if (sim.mgrPts(home) >= sim.MGR_CAP) return `O gerente de uma loja ${sim.sizeF(home)} cuida só dela.`;
  const other = sim.mgrOf(o);
  if (other && other !== g) return `${o.name} já está com outro gerente.`;
  if (sim.mgrStores(home, g).includes(o)) return null;
  if (sim.mgrLoad(home, g) + sim.mgrPts(o) > sim.MGR_CAP) return `Não cabe: um gerente cuida de ${sim.MGR_RULE}.`;
  return null;
};
/* Lojas do mesmo bairro, sem gerente, que ainda cabem para esse gerente. */
sim.coverable = (home, g) => st().stores.filter(o => o !== home && !sim.mgrStores(home, g).includes(o) && !sim.coverWhy(home, g, o));
const touch = o => { o._ver = (o._ver || 0) + 1; };
sim.setCover = (home, gid, sid, on) => {
  const g = home.staff.find(e => e.id === gid && e.role === 'gerente');
  const o = st().stores.find(x => x.id === sid);
  if (!g || !o) return 'Loja não encontrada.';
  g.cover = sim.mgrStores(home, g).slice(1).map(x => x.id);
  if (!on) { g.cover = g.cover.filter(id => id !== sid); touch(o); return null; }
  if (g.cover.includes(sid)) return null;
  const why = sim.coverWhy(home, g, o);
  if (why) return why;
  g.cover.push(sid); touch(o);
  return null;
};
/* Tira coberturas que não valem mais (loja fechada, ganhou gerente próprio, passou do limite) e deixa
   cada gerente assumir as lojas do bairro que estão sem gerente, enquanto couber.
   Devolve as mudanças para avisar o jogador. */
sim.autoCover = () => {
  const got = [], lost = [];
  for (const home of st().stores) {
    const g = ownMgr(home);
    if (!g) continue;
    const keep = sim.mgrStores(home, g).slice(1).map(x => x.id);
    for (const id of g.cover || []) {
      const o = st().stores.find(x => x.id === id);
      if (o && !keep.includes(id) && !ownMgr(o) && o.district === home.district) { lost.push([g, home, o]); touch(o); }
    }
    g.cover = keep;
  }
  for (const home of st().stores) {
    const g = ownMgr(home);
    if (!g) continue;
    for (const o of sim.coverable(home, g)) {
      if (sim.coverWhy(home, g, o)) continue;
      g.cover.push(o.id); touch(o); got.push([g, home, o]);
    }
  }
  return { got, lost: lost.filter(([, , o]) => !got.some(([, , x]) => x === o)), moved: lost.filter(([, , o]) => got.some(([, , x]) => x === o)) };
};
const coverNews = ({ got, lost }) => {
  for (const [g, home, o] of lost) {
    const why = sim.mgrPts(o) >= sim.MGR_CAP ? `${o.name} é uma loja ${sim.sizeF(o)} e precisa de gerente próprio`
      : sim.mgrPts(home) >= sim.MGR_CAP ? `o gerente de uma loja ${sim.sizeF(home)} cuida só dela`
      : `passaria do limite (${sim.MGR_RULE})`;
    emit(`${g.name}, gerente de ${home.name}, deixou de cuidar de ${o.name}: ${why}. ${o.name} está sem gerente.`, 'bad');
  }
  for (const [g, home, o] of got) emit(`${g.name}, gerente de ${home.name}, também vai cuidar de ${o.name} (mesmo bairro, sem salário a mais).`, 'good');
};
sim.recover = () => coverNews(sim.autoCover());
// e.sub: faltou e o RH pôs um temporário da agência no lugar (habilidade média, sem traço, um pouco mais lento)
sim.speed = (e, mgr) => (e.sub ? .9 : (.6 + .2 * e.skill) * (e.trait === 'rapido' ? 1.2 : e.trait === 'distraido' ? .85 : 1)) * (mgr ? 1.1 : 1);
sim.assign = (s, open) => {
  const S = st();
  const regs = sim.registers(s);
  const working = open || (s._ag && s._ag.length > 0);
  const mgr = sim.mgrOn(s);
  const pool = [];
  if (S.player.reg === s.id && !S.player.busy) pool.push({ player: true, speed: 1.2, trait: null });
  if (working) for (const e of s.staff) if (e.role === 'caixa' && !e.absent) pool.push({ emp: e.id, speed: sim.speed(e, mgr), trait: e.sub ? null : e.trait });
  regs.forEach((r, i) => { r._staff = pool[i] || null; });
  return working;
};
sim.restockUnits = (s, units) => {
  s._ru = Math.min(60, (s._ru || 0) + units);
  let n = Math.floor(s._ru);
  if (n <= 0) return;
  const disp = s.items.filter(i => i.prod && !i.broken && i.stock < EQ(i.eq).cap && (s.storage[i.prod] || 0) > 0);
  if (!disp.length) return;
  disp.sort((a, b) => a.stock / EQ(a.eq).cap - b.stock / EQ(b.eq).cap);
  for (const it of disp) {
    if (n <= 0) break;
    const m = Math.min(n, EQ(it.eq).cap - it.stock, s.storage[it.prod]);
    it.stock += m; s.storage[it.prod] -= m; n -= m; s._ru -= m;
  }
};
sim.fillAll = s => {
  let moved = 0;
  for (const it of s.items) {
    if (!it.prod) continue;
    const m = Math.min(EQ(it.eq).cap - it.stock, s.storage[it.prod] || 0);
    if (m > 0) { it.stock += m; s.storage[it.prod] -= m; moved += m; }
  }
  return moved;
};
sim.randomSpot = (s, role) => {
  let cells = [];
  if (role === 'repositor') {
    const d = s.items.filter(i => i.prod);
    if (d.length) cells = sim.adjCells(s, U.pick(d));
  }
  if (!cells.length) {
    for (let i = 0; i < 12; i++) {
      const x = U.ri(0, s.w - 1), y = U.ri(0, s.h - 1);
      if (sim.free(s, x, y) && !(x === s.door && y === s.h - 1)) { cells = [[x, y]]; break; }
    }
  }
  return cells.length ? U.pick(cells) : null;
};
sim.workers = (s, dt, working) => {
  const S = st();
  s._wk = s._wk || {};
  const want = {};
  if (working) for (const e of s.staff) if (!e.absent) want[e.id] = e;
  if (S.player.reg === s.id && !S.player.busy) want.me = { role: 'me', hue: -1 };
  for (const id in s._wk) if (!want[id]) delete s._wk[id];
  for (const id in want) {
    const e = want[id];
    let w = s._wk[id];
    if (!w) w = s._wk[id] = { x: s.door + .5, y: s.h - .5, path: null, timer: 0, role: e.role, hue: e.hue, face: 1, me: id === 'me' };
    const reg = s.items.find(r => r._staff && (w.me ? r._staff.player : r._staff.emp === e.id));
    if (reg) {
      const c = sim.staffCell(s, reg);
      if (c) {
        if (!w.at || w.at[0] !== c[0] || w.at[1] !== c[1]) {
          w.at = c;
          const p = sim.bfs(s, U.clamp(Math.floor(w.x), 0, s.w - 1), U.clamp(Math.floor(w.y), 0, s.h - 1), (x, y) => x === c[0] && y === c[1]);
          w.path = p || [c];
        }
      } else { w.x = reg.x + EQ(reg.eq).w / 2; w.y = reg.y + .1; w.path = null; w.at = null; }
      w.busy = true;
    } else {
      w.busy = false;
      w.timer -= dt;
      if (w.timer <= 0 && (!w.path || !w.path.length)) {
        w.timer = U.rand(2, 7);
        const c = sim.randomSpot(s, w.role);
        if (c) {
          w.at = c;
          w.path = sim.bfs(s, U.clamp(Math.floor(w.x), 0, s.w - 1), U.clamp(Math.floor(w.y), 0, s.h - 1), (x, y) => x === c[0] && y === c[1]) || null;
        }
      }
    }
    if (w.path && w.path.length) sim.walk(w, dt, 1.8);
    else w.moving = false;
  }
};
sim.staffWork = (s, dt, open) => {
  if (!open) return;
  const mgr = sim.mgrOn(s);
  for (const e of s.staff) {
    if (e.absent) continue;
    const sp = sim.speed(e, mgr);
    if (e.role === 'repositor') sim.restockUnits(s, (2 + 1.5 * e.skill) * sp * dt);
    else if (e.role === 'limpeza') s.clean = Math.min(100, s.clean + .3 * sp * dt);
  }
};

sim.storeTick = (s, dt) => {
  const S = st();
  const open = sim.isOpen(s, S.t);
  if (open) {
    s._acc = (s._acc || 0) + sim.traffic(s).rate / 60 * dt;
    while (s._acc >= 1) { s._acc -= 1; sim.spawn(s); }
  }
  const working = sim.assign(s, open);
  for (const r of s.items) if (EQ(r.eq).kind === 'register') sim.regTick(s, r, dt);
  const ag = s._ag || [];
  for (const a of ag) sim.updAgent(s, a, dt);
  if (ag.some(a => a.done)) {
    for (const a of ag) if (a.done) { sim.finish(s, a); sim.dropFromQueues(s, a); }
    s._ag = ag.filter(a => !a.done);
  }
  sim.staffWork(s, dt, open);
  sim.workers(s, dt, working);
  if (s._fx) { for (const f of s._fx) f.t += dt; s._fx = s._fx.filter(f => f.t < 2.5); }
};

/* ---------------- jogador ---------------- */
sim.player = dt => {
  const S = st(), P = S.player, H = DZ.home();
  if (P.busy) {
    if (P.busy.kind === 'sleep') S.energy = Math.min(H.maxE, S.energy + dt * H.maxE / 480);
    else S.energy -= dt * P.busy.drain;
    if (S.t >= P.busy.until) {
      const b = P.busy;
      P.busy = null;
      if (b.kind === 'gig') {
        S.cash += b.pay; S.day.gig += b.pay; S.stats.gigs++; S.stats.gigEarn += b.pay;
        emit(`${b.label} concluído: +${U.money(b.pay)}`, 'good');
      } else emit(b.label === 'Cochilando' ? 'Cochilo feito. Energia melhor.' : 'Bom dia! Energia recarregada.', 'note');
    }
  } else {
    let drain = 1.5 / 60;
    if (P.reg) {
      const s = DZ.store(P.reg);
      if (!s) P.reg = null;
      else if (sim.isOpen(s, S.t) || (s._ag && s._ag.length)) drain += 4.5 / 60;
    }
    S.energy -= dt * drain;
  }
  if (S.energy <= 0 && !(P.busy && P.busy.kind === 'sleep')) {
    S.energy = 0;
    S.cash -= 400; S.day.other += 400; gx('Conta do hospital', 400);
    P.reg = null;
    P.busy = { kind: 'sleep', until: S.t + 600, start: S.t, label: 'Desmaiado de cansaço' };
    emit('Você desmaiou de cansaço! Conta do hospital: US$ 400. Durma antes de zerar a energia.', 'bad');
  }
};

/* ---------------- relógio ---------------- */
sim.advance = dt => {
  const S = st();
  while (dt > 1e-9) {
    const step = Math.min(dt, .25);
    dt -= step;
    const h0 = Math.floor(S.t / 60);
    S.t += step;
    const h1 = Math.floor(S.t / 60);
    sim.player(step);
    for (const s of S.stores) sim.storeTick(s, step);
    if (h1 > h0) {
      const nh = h1 % 24;
      sim.onHour(nh);
      if (nh === 0) sim.onDay();
      sim.hourly();
    }
  }
};
sim.onHour = h => {
  const S = st(), ph = (h + 23) % 24;
  for (const s of S.stores) {
    if (!s.active || ph < s.open || ph >= s.close) continue;
    s.today.cleanSum += s.clean; s.today.cleanN++;
    s.today.repSum = (s.today.repSum || 0) + s.rep; s.today.repN = (s.today.repN || 0) + 1;
    let w = 0;
    for (const e of s.staff) if (!e.absent && e.role !== 'gerente') w += e.wage * (e.sub ? sim.TEMP_X : 1);
    if (w) { S.cash -= w; S.day.wages += w; s.today.wages += w; }
  }
  /* Gerente: um salário só, nas horas em que pelo menos uma das lojas dele está aberta,
     dividido entre as lojas abertas naquela hora. */
  for (const home of S.stores) for (const g of home.staff) {
    if (g.role !== 'gerente' || g.absent) continue;
    const open = sim.mgrStores(home, g).filter(o => o.active && ph >= o.open && ph < o.close);
    if (!open.length) continue;
    const gw = g.wage * (g.sub ? sim.TEMP_X : 1);
    S.cash -= gw; S.day.wages += gw;
    for (const o of open) o.today.wages += gw / open.length;
  }
  if (h === 6) sim.deliver();
  if (h === 21) sim.autoOrder();
  const ev = S.event;
  if (ev && ev.at === h && !ev.done) sim.fireEvent(ev);
};
sim.deliver = () => {
  const S = st();
  const names = [];
  for (const s of S.stores) {
    let left = 0;
    for (const o of s.pending) if (o.at <= S.t + 1) { left += sim.receive(s, o.p, o.q); o.q = 0; }
    s.pending = s.pending.filter(o => o.q > 0);
    if (left && !s.staff.some(e => e.role === 'repositor')) names.push(s.name);
  }
  if (names.length) emit(`Entregas chegaram em ${names.join(', ')}: os expositores foram abastecidos e o resto ficou no depósito. Reponha durante o dia.`, 'note');
};
/* ---------------- gerente: estoque automático ----------------
   Vendas médias dos últimos dias (até 5). null = ainda não há um dia completo de vendas. */
/* Média de vendas por dia nos últimos dias em que o produto esteve à venda (null: ainda sem dados). */
sim.avgSold = (s, p) => {
  const h = (s.hist || []).slice(-5).filter(x => x.sold && (p in x.sold || p in (x.out || {})));
  return h.length ? h.reduce((n, x) => n + (x.sold[p] || 0), 0) / h.length : null;
};
/* Clientes por dia que ficaram sem o produto porque também não havia nada no depósito. */
sim.avgDry = (s, p) => {
  const h = (s.hist || []).slice(-5).filter(x => x.sold && (p in x.sold || p in (x.out || {})));
  return h.length ? h.reduce((n, x) => n + ((x.dry || {})[p] || 0), 0) / h.length : 0;
};
/* Quanto o gerente quer ter de cada produto (expositor + depósito + a caminho): o expositor cheio
   mais um dia e meio de procura (vendas + clientes que ficaram sem porque o depósito também
   estava vazio). Se não couber tudo no depósito, divide o espaço entre os produtos. */
sim.targets = s => {
  const key = (s.hist || []).length + '|' + (s._ver || 0) + '|' + U.day(st().t);
  if (s._tg && s._tg.key === key) return s._tg.v;
  const v = {}, extra = {};
  let need = 0;
  for (const p of sim.offered(s)) {
    const disp = sim.dispCap(s, p), avg = sim.avgSold(s, p);
    extra[p] = avg == null ? Math.max(10, disp * .5) : Math.max(5, (avg + sim.avgDry(s, p)) * 1.5);
    v[p] = disp;
    need += extra[p];
  }
  const room = DZ.SIZES[s.size].cap * .95;
  const f = need > room ? room / need : 1;
  for (const p in v) v[p] = Math.max(10, Math.round((v[p] + extra[p] * f) / 5) * 5);
  s._tg = { key, v };
  return v;
};
sim.target = (s, p) => sim.targets(s)[p] || 0;

/* ---------------- gerente: sugestões de investimento ---------------- */
sim.eqFor = (s, p) => {
  const used = s.items.find(i => i.prod === p);
  if (used) return used.eq;
  let best = null;
  for (const k in DZ.EQUIP) {
    const e = DZ.EQUIP[k];
    if (!e.holds || !e.holds.includes(p) || (e.only && !e.only.includes(s.biz))) continue;
    if (!best || e.p < DZ.EQUIP[best].p) best = k;
  }
  return best;
};
/* melhor lugar livre para um equipamento: encostado nas paredes, longe da porta e da fila dos caixas */
sim.autoSpot = (s, eq) => {
  const e = EQ(eq), occ = sim.grid(s).occ, regs = sim.registers(s);
  let best = null, bs = -1e9;
  for (let y = 0; y + e.h <= s.h; y++) for (let x = 0; x + e.w <= s.w; x++) {
    let busy = false;
    for (let yy = y; yy < y + e.h && !busy; yy++) for (let xx = x; xx < x + e.w; xx++) if (occ[yy * s.w + xx]) { busy = true; break; }
    if (busy) continue;
    let sc;
    if (e.kind === 'table') sc = -Math.abs(y - Math.floor(s.h * .6)) * 2 - Math.abs(x + .5 - s.w / 2) * .3;
    else sc = -Math.min(y, x, s.w - x - e.w) * 3 - (e.kind === 'decor' ? Math.min(x, s.w - x - e.w) : 0);
    if (y + e.h >= s.h - 1) sc -= 6;
    if (Math.abs(x + e.w / 2 - s.door - .5) < 2) sc -= 10;
    for (const r of regs) {
      const re = EQ(r.eq);
      const dx = Math.max(r.x - (x + e.w - 1), x - (r.x + re.w - 1), 0), dy = y - (r.y + re.h - 1);
      if (dx <= 1 && dy >= 0 && dy <= 3) sc -= 12;
    }
    if (sc <= bs) continue;
    if (sim.canPlace(s, eq, x, y)) continue;
    bs = sc; best = [x, y];
  }
  return best;
};
sim.advice = s => {
  const S = st(), B = DZ.BIZ[s.biz];
  const key = Math.floor(S.t / 60) + '|' + (s._ver || 0) + '|' + s.staff.length + '|' + JSON.stringify(s.advOff || {}) + '|' + (S.player.reg === s.id);
  if (s._adv && s._adv.key === key) return s._adv.v;
  const out = [], day = U.day(S.t);
  const add = o => { if (!((s.advOff || {})[o.id] > day)) out.push(o); };
  const has = eq => s.items.filter(i => i.eq === eq).length;
  const room = {};
  const fits = eq => (room[eq] !== undefined ? room[eq] : (room[eq] = !!sim.autoSpot(s, eq)));
  const P = p => DZ.PRODUCTS[p].n;
  const hired = r => s.staff.some(e => e.role === r);
  for (const it of s.items) if (it.broken) add({ id: 'fix' + it.id, act: 'repair', item: it.id, cost: Math.round(EQ(it.eq).p * .15), t: `Consertar: ${EQ(it.eq).n}`, why: 'Está quebrado e os clientes não conseguem pegar nada ali.', pri: 100 });
  const H = (s.hist || []).slice(-3).filter(h => h.sold);
  const n = H.length;
  const avg = f => n ? H.reduce((a, h) => a + (f(h) || 0), 0) / n : 0;
  if (n) {
    /* Expositor vazio com mercadoria no depósito só acontece sem repositor trabalhando: o repositor
       repõe bem mais rápido do que qualquer produto vende. Equipamento quebrado não conta (pede conserto)
       e dias de falta do repositor também não. Só vale o que se repetiu em pelo menos 2 dos últimos
       3 dias, contados depois da última mudança nos expositores do produto. A solução é um repositor:
       expositor a mais não ajuda, porque ninguém leva a mercadoria do depósito até ele. */
    const all = (s.hist || []).slice(-3), base = day - all.length;
    const empty = [];
    if (!hired('repositor')) for (const p of sim.offered(s)) {
      const since = (s.pchg || {})[p] || 0;
      const Hp = all.filter((h, i) => h.sold && (h.d || base + i) > since);
      const miss = h => Math.max(0, (h.out[p] || 0) - ((h.dry || {})[p] || 0) - ((h.brk || {})[p] || 0));
      if (Hp.filter(h => miss(h) >= 2).length < 2) continue;
      const o = Hp.reduce((a, h) => a + miss(h), 0) / Hp.length;
      if (o >= 3) empty.push([p, o]);
    }
    if (empty.length) {
      empty.sort((a, b) => b[1] - a[1]);
      const names = empty.map(([p]) => P(p)), tot = empty.reduce((n, [, o]) => n + o, 0);
      const list = names.length > 1 ? names.slice(0, -1).join(', ') + ' e ' + names[names.length - 1] : names[0];
      add({ id: 'h-repositor', act: 'hire', role: 'repositor', t: 'Contratar um repositor', why: `${list} ${names.length > 1 ? 'vivem' : 'vive'} acabando nos expositores, mesmo com mercadoria no depósito: uns ${Math.round(tot)} clientes por dia ficam sem. Um repositor reabastece o dia todo.`, pri: 85 });
    }
    /* Depósito cheio: no último pedido o gerente não conseguiu trazer tudo. O que fica nos expositores
       não ocupa o depósito, então mais um expositor do produto que ficou de fora aumenta o espaço da loja. */
    const sh = s.short;
    if (sh && sh.why === 'room' && day - sh.day <= 1) for (const [p, q] of sh.items) {
      if (!sim.offered(s).has(p) || ((s.pchg || {})[p] || 0) >= sh.day) continue;
      const eq = sim.eqFor(s, p);
      if (!eq || !fits(eq)) continue;
      add({ id: 'eq-' + p, act: 'buy', eq, prod: p, cost: EQ(eq).p, t: `Mais espaço para ${P(p)}`, why: `O depósito está cheio: no último pedido ficaram de fora ${q} un. de ${P(p)}, que pode acabar. O que fica nos expositores não ocupa o depósito, então mais um(a) ${EQ(eq).n.toLowerCase()} guarda mais ${EQ(eq).cap} un.`, pri: 64 + Math.min(10, q / 5) });
    }
    // fila: só dias com todos os atendentes trabalhando (fila de dia de falta não pede outro caixa), em pelo menos 2 dias
    const HQ = H.filter(h => !(h.absR && h.absR.caixa)), longQ = h => h.aband >= 2 || h.wq > 3.5;
    const ab = HQ.length ? HQ.reduce((a, h) => a + (h.aband || 0), 0) / HQ.length : 0;
    if (HQ.filter(longQ).length >= 2) {
      const regs = sim.registers(s).length, people = s.staff.filter(e => e.role === 'caixa').length + (S.player.reg === s.id ? 1 : 0);
      if (people < regs) add({ id: 'h-caixa', act: 'hire', role: 'caixa', t: 'Contratar mais um atendente', why: `Tem caixa sem ninguém e a fila demora: uns ${Math.round(ab)} clientes por dia desistem e vão embora.`, pri: 80 });
      else if (fits('caixa')) add({ id: 'caixa', act: 'buy', eq: 'caixa', cost: EQ('caixa').p, t: 'Mais um balcão com caixa', why: `A fila está longa: uns ${Math.round(ab)} clientes por dia desistem. Com outro caixa (e mais um atendente) a fila anda.`, pri: 74 });
    }
    if (B.food && avg(h => h.noSeat) >= 3 && fits('mesa')) add({ id: 'mesa', act: 'buy', eq: 'mesa', cost: EQ('mesa').p, t: 'Mais uma mesa', why: `Uns ${Math.round(avg(h => h.noSeat))} clientes por dia queriam sentar e não acharam lugar.`, pri: 55 });
    const cl = avg(h => h.clean == null ? 100 : h.clean);
    if (cl < 60) {
      if (!has('lixeira') && fits('lixeira')) add({ id: 'lixeira', act: 'buy', eq: 'lixeira', cost: EQ('lixeira').p, t: 'Uma lixeira', why: `A loja passa o dia suja (limpeza média de ${Math.round(cl)}%). Lixeira faz sujar mais devagar.`, pri: 58 });
      else if (!hired('limpeza')) add({ id: 'h-limpeza', act: 'hire', role: 'limpeza', t: 'Contratar um auxiliar de limpeza', why: `A loja passa o dia suja (limpeza média de ${Math.round(cl)}%), e sujeira derruba a satisfação.`, pri: 60 });
    }
  }
  let tot = 0, ok = 0;
  for (const p in B.prods) { tot += B.prods[p]; if (sim.offered(s).has(p)) ok += B.prods[p]; }
  for (const p in B.prods) {
    if (sim.offered(s).has(p) || !ok) continue;
    const eq = sim.eqFor(s, p);
    if (!eq || !fits(eq)) continue;
    const gain = Math.round(((.35 + .65 * (ok + B.prods[p]) / tot) / (.35 + .65 * ok / tot) - 1) * 100);
    const pricey = DZ.PRODUCTS[p].r >= 100;
    if (gain < 4 && !pricey) continue;
    add({ id: 'new-' + p, act: 'buy', eq, prod: p, cost: EQ(eq).p, t: `Começar a vender ${P(p)}`, why: `Os clientes procuram ${P(p).toLowerCase()} e a loja não tem.` + (gain >= 4 ? ` Mais variedade traz uns ${gain}% mais clientes.` : ` Vende pouco, mas cada venda rende ${U.money(DZ.PRODUCTS[p].r)}.`), pri: 50 + gain + (pricey ? 10 : 0) });
  }
  const amb = sim.ambience(s), bonus = Math.min(14, amb * 2.5), area = s.w * s.h / 24;
  if (bonus < 10) {
    const dec = ['planta', 'luminaria', 'som'].find(k => has(k) < (k === 'planta' ? 3 : 2) && fits(k));
    if (dec) {
      const up = Math.min(14, (amb + EQ(dec).amb / area) * 2.5) - bonus;
      add({ id: 'dec-' + dec, act: 'buy', eq: dec, cost: EQ(dec).p, t: `${EQ(dec).n} para o ambiente`, why: `A loja está ${amb < .5 ? 'sem graça' : 'simples'}. Decoração deixa os clientes mais felizes (+${up.toFixed(1).replace('.', ',')} de satisfação em cada compra) e isso vira reputação.`, pri: 35 + up * 3 });
    }
  }
  const se = DZ.season(S.t).id;
  if (!has('ar') && (se === 'ver' || (se === 'prim' && DZ.seasonDay(S.t) >= 9)) && fits('ar')) add({ id: 'ar', act: 'buy', eq: 'ar', cost: EQ('ar').p, t: 'Ar-condicionado para o verão', why: 'O verão traz ondas de calor. Sem ar-condicionado, cada cliente sai bem menos satisfeito nesses dias.', pri: se === 'ver' ? 66 : 45 });
  if (s.biz === 'boutique' && !has('provador') && fits('provador')) add({ id: 'provador', act: 'buy', eq: 'provador', cost: EQ('provador').p, t: 'Um provador', why: 'Clientes de roupa compram mais felizes quando podem experimentar.', pri: 62 });
  out.sort((a, b) => b.pri - a.pri);
  const v = out.slice(0, 4);
  s._adv = { key, v, all: out };
  return v;
};
sim.adviceAll = s => (sim.advice(s), s._adv.all);
sim.takeAdvice = (s, id, spot) => {
  const a = sim.advice(s).find(x => x.id === id);
  if (!a) return 'Essa sugestão não vale mais.';
  if (a.act === 'repair') { const it = s.items.find(i => i.id === a.item); return it ? sim.repair(s, it) : null; }
  if (a.act !== 'buy') return null;
  const xy = spot || sim.autoSpot(s, a.eq);
  if (!xy) return 'Não há espaço livre para isso na loja.';
  const why = sim.place(s, a.eq, xy[0], xy[1]);
  if (why) return why;
  if (a.prod) sim.assignProd(s, s.items[s.items.length - 1], a.prod);
  s._adv = null;
  return null;
};
sim.skipAdvice = (s, id) => {
  s.advOff = s.advOff || {};
  s.advOff[id] = U.day(st().t) + 3;
  for (const k in s.advOff) if (s.advOff[k] <= U.day(st().t)) delete s.advOff[k];
  s._adv = null;
};
sim.autoOrder = () => {
  const S = st(), day = U.day(S.t);
  for (const s of S.stores) {
    if (!sim.mgrOn(s)) continue;
    let free = Math.max(0, DZ.SIZES[s.size].cap - sim.storageUsed(s)), budget = S.cash;
    const L = [];
    for (const p of sim.offered(s)) {
      const pend = s.pending.reduce((n, o) => n + (o.p === p ? o.q : 0), 0);
      const have = (s.storage[p] || 0) + sim.dispStock(s, p) + pend;
      const need = Math.floor(sim.target(s, p) - have);
      if (need <= 0) continue;
      const avg = sim.avgSold(s, p);
      const dem = Math.max(1, avg == null ? sim.dispCap(s, p) * .5 : avg + sim.avgDry(s, p));
      // dr: espaço vazio nos expositores do produto, que a entrega enche sem usar o depósito
      L.push({ p, have, need, want: need, dem, unit: sim.unitCost(s, p), q: 0, dr: Math.max(0, sim.dispFree(s, p) - pend) });
    }
    /* Divide o espaço do depósito e o dinheiro: cada lote de 5 vai para o produto que acabaria
       primeiro (menos dias de estoque), para nenhum produto ficar sem pedido por estar no fim da lista. */
    let lack = '';
    for (;;) {
      let best = null, bd = Infinity;
      for (const o of L) if (o.q < o.need) { const d = (o.have + o.q) / o.dem; if (d < bd) { bd = d; best = o; } }
      if (!best) break;
      const step = Math.min(5, best.need - best.q, best.dr + free, Math.floor(budget / best.unit));
      if (step <= 0) { lack = lack || (best.dr + free <= 0 ? 'room' : 'cash'); best.need = best.q; continue; }
      const inDisp = Math.min(step, best.dr);
      best.q += step; best.dr -= inDisp; free -= step - inDisp; budget -= step * best.unit;
    }
    let spent = 0;
    for (const o of L) {
      if (o.q <= 0) continue;
      const before = S.cash;
      if (!sim.order(s, o.p, o.q, false, true)) spent += before - S.cash;
    }
    if (spent > 0) emit(`Gerente de ${s.name} pediu ${U.money(spent)} em mercadorias para amanhã.`, 'note');
    // produtos que ficaram com menos de um dia de estoque porque não coube ou faltou dinheiro
    const low = L.filter(o => o.q < o.want && (o.have + o.q) / o.dem < 1);
    s.short = low.length ? { day, why: lack || 'room', items: low.map(o => [o.p, o.want - o.q]) } : null;
    if (low.length) {
      const names = low.map(o => DZ.PRODUCTS[o.p].n), list = names.length > 1 ? names.slice(0, -1).join(', ') + ' e ' + names[names.length - 1] : names[0];
      if (s.short.why === 'cash') emit(`Gerente de ${s.name} não conseguiu pedir tudo: faltou dinheiro no caixa. ${list} ${names.length > 1 ? 'podem' : 'pode'} acabar amanhã.`, 'bad');
      else emit(`Gerente de ${s.name}: o depósito e os expositores não comportam tudo, então ele dividiu o espaço entre os produtos. ${list} ${names.length > 1 ? 'podem' : 'pode'} acabar amanhã.`, 'info');
    }
    const adv = sim.advice(s), seen = s.advSeen || [];
    const fresh = adv.filter(a => !seen.includes(a.id));
    if (fresh.length) emit(`Gerente de ${s.name} sugere: ${fresh[0].t.charAt(0).toLowerCase() + fresh[0].t.slice(1)}${fresh.length > 1 ? ` (e mais ${fresh.length - 1})` : ''}. Veja na aba Loja.`, 'info');
    s.advSeen = adv.map(a => a.id);
  }
};
sim.hourly = () => {
  const S = st();
  const w = DZ.worth();
  const before = DZ.level().n;
  if (w > S.peak) S.peak = w;
  const L = DZ.level();
  if (L.n > before) emit(`Subiu de nível: ${L.name}! Novos bairros, negócios ou imóveis liberados.`, 'level');
  for (const g of DZ.GOALS) {
    if (!S.goals[g.id] && g.ok(S)) { S.goals[g.id] = U.day(S.t); emit(`Meta concluída: ${g.t}`, 'goal'); }
  }
  if (!S.won && S.peak >= 1000000) { S.won = true; if (DZ.onWin) DZ.onWin(); }
};
/* Resumo do dia: lucro de cada loja (com o aluguel dividido pelos 7 dias da semana) e o que
   aconteceu fora das lojas, para fechar com o resultado do caixa. live = o dia de hoje até agora. */
sim.daySummary = live => {
  const S = st(), d = S.day, day = live ? U.day(S.t) : U.day(S.t) - 1;
  const stores = S.stores.map(s => {
    const t = s.today, rent = s.owned ? 0 : s.rent / 7, mkt = t.mkt || 0, other = t.other || 0;
    const brk = t.brk || {}, nbrk = Object.values(brk).reduce((n, v) => n + v, 0);
    const outs = Object.entries(t.out || {}).map(([p, n]) => [p, n - (brk[p] || 0)]).filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([p, n]) => [DZ.PRODUCTS[p].n, n]);
    return { id: s.id, n: s.name, biz: s.biz, dist: s.district, active: !!s.active, cust: t.cust, served: t.served, rev: t.rev, cogs: t.cogs, wages: t.wages,
      rent, mkt, other, ox: Object.assign({}, t.ox || {}), profit: t.rev - t.cogs - t.wages - rent - mkt - other,
      sat: t.satN ? t.satSum / t.satN : null, rep: s.rep, aband: t.aband || 0, lost: t.lost || 0, noSeat: t.noSeat || 0, brk: nbrk,
      absent: s.staff.filter(e => e.absent).map(e => e.name), subs: s.staff.filter(e => e.sub).map(e => e.name), outs };
  });
  return { d: day, live: !!live, stores, gig: d.gig, rentPaid: d.rent, gx: Object.assign({}, d.gx || {}),
    cash: d.rev + d.gig - d.cogs - d.wages - d.rent - d.mkt - d.other };
};
sim.onDay = () => {
  const S = st(), d = S.day;
  if (S.hr && !S.hr.absent) { S.cash -= sim.HR_WAGE; d.other += sim.HR_WAGE; gx('Salário do RH', sim.HR_WAGE); }
  const profit = d.rev + d.gig - d.cogs - d.wages - d.rent - d.mkt - d.other;
  const sum = sim.daySummary(false);
  S.sums = S.sums || [];
  S.sums.push(sum);
  if (S.sums.length > 14) S.sums.shift();
  if (S.stores.length) {
    const open = sum.stores.filter(o => o.active).sort((a, b) => b.profit - a.profit);
    const rank = open.length > 1 ? ` Melhor loja: ${open[0].n} (${U.money(open[0].profit)}); pior: ${open[open.length - 1].n} (${U.money(open[open.length - 1].profit)}).` : '';
    emit(`Dia ${sum.d} fechou com ${profit >= 0 ? 'lucro' : 'prejuízo'} de ${U.money(Math.abs(profit))} e ${U.num(d.cust)} clientes.${rank}`, profit >= 0 ? 'note' : 'info');
  }
  S.history.push({ d: U.day(S.t) - 1, rev: d.rev, profit, worth: Math.round(DZ.worth()) });
  if (S.history.length > 60) S.history.shift();
  S.stats.bestDay = Math.max(S.stats.bestDay, profit);
  S.week.profit += profit;
  S.yday = d;
  S.day = DZ.blankDay();
  const today = U.day(S.t), absList = [];
  if (S.hr) S.hr.absent = Math.random() < S.hr.absP;
  for (const s of S.stores) {
    const t = s.today;
    s.hist = s.hist || [];
    s.hist.push({ rev: t.rev, cogs: t.cogs, profit: t.rev - t.cogs - t.wages, cust: t.cust, sat: t.satN ? t.satSum / t.satN : null,
      sold: t.sold, out: t.out, dry: t.dry || {}, aband: t.aband, noSeat: t.noSeat, wq: t.waitN ? t.waitSum / t.waitN : 0, clean: t.cleanN ? t.cleanSum / t.cleanN : null,
      rep: t.repN ? t.repSum / t.repN : s.rep, d: U.day(S.t) - 1, brk: t.brk || {}, noRep: !s.staff.some(e => e.role === 'repositor' && !e.absent),
      absR: s.staff.filter(e => e.absent).reduce((m, e) => (m[e.role] = (m[e.role] || 0) + 1, m), {}), srv: t.srv || {}, busy: t.busy || {}, busyH: t.busyH || {}, openMin: Math.max(0, s.close - s.open) * 60 });
    if (s.hist.length > 14) s.hist.shift();
    s.yday = t;
    s.today = DZ.blankToday();
    if (s.staff.some(e => e.role === 'limpeza')) s.clean = Math.min(100, s.clean + 40);
    for (const m of s.mkt) m.days--;
    s.mkt = s.mkt.filter(m => m.days > 0);
    for (const m of s.mkt) { const c = DZ.MKT[m.k].cost; S.cash -= c; S.day.mkt += c; s.today.mkt += c; }
    for (const e of s.staff) {
      e.sub = false;
      e.absent = Math.random() < sim.absRate(e);
      if (e.absent) { e.abs = (e.abs || []).filter(x => x > today - 14); e.abs.push(today); absList.push([s, e]); }
    }
  }
  sim.hrCover(absList);
  sim.hrManage();
  if (S.cash < 0) { const i = -S.cash * .01; S.cash -= i; S.day.other += i; gx('Juros do cheque especial', i); emit('Saldo negativo: o banco cobrou juros de cheque especial.', 'bad'); }
  const se = DZ.season(S.t);
  if (DZ.seasonDay(S.t) === 1) emit(`${se.n} em Nova York! ${DZ.SEASON_TIP[se.id]}`, 'info');
  S.weather = U.wpick(se.wx);
  sim.rollEvent();
  sim.refreshCandidates();
  if (U.wd(S.t) === 0) sim.onWeek();
  if (DZ.onNewDay) DZ.onNewDay();
};
sim.onWeek = () => {
  const S = st();
  let rent = 0;
  for (const s of S.stores) if (!s.owned) rent += s.rent;
  const home = DZ.home().rent;
  const interest = S.debt * .012;
  const tax = Math.max(0, S.week.profit) * .1;
  S.cash -= rent + home + interest + tax;
  S.day.rent += rent;
  S.day.other += home + interest + tax;
  gx('Moradia (semana)', home); if (interest) gx('Juros do empréstimo', interest); if (tax) gx('Impostos da semana', tax);
  S.week.profit = 0;
  sim.refreshListings(false);
  emit(`Contas da semana: aluguéis ${U.money(rent)}, moradia ${U.money(home)}, juros ${U.money(interest)}, impostos ${U.money(tax)}.`, 'info');
};
sim.rollEvent = () => {
  const S = st();
  S.event = null;
  if (U.day(S.t) < 3 || Math.random() > .45) return;
  const se = DZ.season(S.t).id;
  const pool = DZ.EVENTS.filter(e => (!e.store || S.stores.length > 0) && (!e.seasons || e.seasons.includes(se)));
  const wts = {};
  pool.forEach((e, i) => { wts[i] = e.w; });
  const E = pool[+U.wpick(wts)];
  const ev = { id: E.id, t: E.t, d: E.d, mult: E.mult, district: E.district, prods: E.prods, pmult: E.pmult, at: E.at, smult: E.smult, bad: !!E.bad };
  if (E.store) { const s = U.pick(S.stores); ev.store = s.id; ev.d = ev.d.replace('{loja}', s.name); }
  if (E.id === 'promo') {
    const prods = [...new Set(S.stores.flatMap(s => Object.keys(DZ.BIZ[s.biz].prods)))];
    ev.prod = U.pick(prods);
    ev.d = ev.d.replace('{produto}', DZ.PRODUCTS[ev.prod].n);
  }
  if (E.id === 'quebra') {
    const s = DZ.store(ev.store);
    const c = s.items.filter(i => EQ(i.eq).kind === 'display' && !i.broken && EQ(i.eq).p >= 600);
    if (!c.length) return;
    const it = U.pick(c);
    it.broken = true;
    ev.d = `${EQ(it.eq).n} de ${s.name} quebrou. Conserte na aba Montar.`;
  }
  if (E.wx) S.weather = E.wx;
  S.event = ev;
  emit(ev.t + ': ' + ev.d, ev.bad ? 'bad' : 'info');
};
sim.fireEvent = ev => {
  const S = st();
  ev.done = true;
  const s = DZ.store(ev.store);
  if (!s) return;
  if (ev.id === 'fiscal') {
    if (s.clean < 60) {
      const fine = 500 * (['P', 'M', 'G', 'X'].indexOf(s.size) + 1);
      S.cash -= fine; S.day.other += fine; sx(s, 'Multa da fiscalização', fine); s.rep = Math.max(0, s.rep - 5);
      emit(`A inspeção sanitária multou ${s.name} em ${U.money(fine)}: loja suja.`, 'bad');
    } else { s.rep = Math.min(100, s.rep + 4); emit(`${s.name} passou na inspeção com louvor. Reputação +4.`, 'good'); }
  } else if (ev.id === 'critico') {
    const sat = s.today.satN ? s.today.satSum / s.today.satN : s.rep;
    const delta = Math.round((sat - 55) * .4);
    s.rep = U.clamp(s.rep + delta, 0, 100);
    emit(delta >= 0 ? `O crítico elogiou ${s.name}! Reputação +${delta}.` : `O crítico detonou ${s.name}. Reputação ${delta}.`, delta >= 0 ? 'good' : 'bad');
  }
};

/* ---------------- mercado imobiliário e candidatos ---------------- */
sim.makeListing = (d, size) => {
  const S = st();
  size = size || U.wpick({ P: 3, M: 2.2, G: 1.3, X: .7 });
  const tmod = Math.round(U.rand(.85, 1.25) * 100) / 100;
  const rent = Math.round(DZ.SIZES[size].rent * d.rent * (.6 + .4 * tmod) * U.rand(.92, 1.08) / 10) * 10;
  return { id: S.nid++, size, tmod, rent };
};
sim.refreshListings = all => {
  const S = st();
  for (const d of DZ.DISTRICTS) {
    const D = S.districts[d.id];
    D.listings = all ? [] : D.listings.filter(() => Math.random() < .5);
    if (!D.listings.some(l => l.size === 'P')) D.listings.push(sim.makeListing(d, 'P'));
    while (D.listings.length < 4) D.listings.push(sim.makeListing(d));
    D.listings.sort((a, b) => a.rent - b.rent);
  }
};
/* ---------------- RH do grupo ----------------
   Um só para todas as lojas (libera com 4 lojas), salário fixo por dia. Cobre faltas com temporários
   da agência (1,5× o salário de quem faltou, que não recebe), contrata quando a análise da loja pede
   gente por 2 dias seguidos e troca quem falta demais ou atendente que fica parado. Também pode faltar. */
sim.HR_WAGE = 300; sim.HR_MIN = 4; sim.TEMP_X = 1.5;
sim.absRate = e => e.trait === 'pontual' ? 0 : (e.absP != null ? e.absP : .04);
sim.absCount = e => { const d = U.day(st().t); return (e.abs || []).filter(x => x > d - 14).length; };
const usd = v => 'US$ ' + U.num(Math.round(v));
const andL = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1] : a[0] || '';
const hrLog = (msg, kind) => { const S = st(); S.hr.log.unshift({ d: U.day(S.t), t: msg }); S.hr.log.length = Math.min(S.hr.log.length, 30); emit(msg, kind || 'good'); };
sim.hireHR = () => {
  const S = st();
  if (S.hr) return 'O grupo já tem RH.';
  if (S.stores.length < sim.HR_MIN) return `O RH libera com ${sim.HR_MIN} lojas.`;
  S.hr = { name: U.pick(DZ.FIRST) + ' ' + U.pick(DZ.LAST), since: U.day(S.t), absP: .04, absent: false, hue: U.ri(0, 359), opts: { cover: true, hire: true, swap: true, trim: false }, log: [] };
  // começa já cobrindo as faltas de hoje
  sim.hrCover(S.stores.flatMap(s => s.staff.filter(e => e.absent).map(e => [s, e])));
  return null;
};
sim.fireHR = () => {
  const S = st();
  if (!S.hr) return;
  S.cash -= sim.HR_WAGE; S.day.other += sim.HR_WAGE; gx('Demissão do RH', sim.HR_WAGE);
  for (const s of S.stores) for (const e of s.staff) if (e.sub) { e.sub = false; e.absent = true; }
  S.hr = null;
};
/* nota do candidato para o RH: habilidade, traço e faltas (o RH checa as referências) */
const hrScore = c => c.skill + (c.trait === 'rapido' ? 1 : 0) + (c.trait === 'simpatico' && c.role === 'caixa' ? 1 : 0) - (c.trait === 'distraido' ? 1.5 : 0) - sim.absRate(c) * 40 - (c.wage / DZ.ROLES[c.role].wage - 1) * 2;
/* melhor candidato da função; se não houver um bom, recruta pela agência (3 opções) */
sim.hrPick = (role, min) => {
  const S = st();
  let best = S.candidates.filter(c => c.role === role).sort((a, b) => hrScore(b) - hrScore(a))[0];
  if (!best || hrScore(best) < 2.5) {
    const opts = [0, 1, 2].map(() => sim.makeCand(role)).sort((a, b) => hrScore(b) - hrScore(a));
    if (!best || hrScore(opts[0]) > hrScore(best)) { best = opts[0]; S.candidates.push(best); }
  }
  return best && (min == null || hrScore(best) > min) ? best : null;
};
sim.hrCover = list => {
  const S = st(), hr = S.hr, on = hr && !hr.absent && hr.opts.cover;
  const cov = [], miss = new Map();
  for (const [s, e] of list) {
    if (on) { e.absent = false; e.sub = true; cov.push([s, e]); }
    else { if (!miss.has(s)) miss.set(s, []); miss.get(s).push(e); }
  }
  for (const [s, es] of miss) {
    const g = es.find(e => e.role === 'gerente'), gs = g ? sim.mgrStores(s, g) : [];
    const where = gs.length > 1 ? ` em ${andL(gs.map(o => o.name))}` : '';
    emit(`${andL(es.map(e => e.name))} ${es.length > 1 ? 'faltaram' : 'faltou'} hoje em ${s.name}.${g ? ` Sem o gerente, ninguém faz o pedido de estoque esta noite${where}.` : ''}${hr && hr.absent && hr.opts.cover ? ` ${hr.name}, do RH, também faltou: ninguém chamou temporário.` : ''}`, 'bad');
  }
  if (cov.length) {
    const extra = cov.reduce((n, [s, e]) => n + e.wage * (sim.TEMP_X - 1) * Math.max(0, s.close - s.open), 0);
    hrLog(`${andL(cov.map(([s, e]) => `${e.name} (${s.name})`))} ${cov.length > 1 ? 'faltaram' : 'faltou'} hoje. ${hr.name}, do RH, chamou ${cov.length > 1 ? cov.length + ' temporários' : 'um temporário'} da agência: uns ${usd(extra)} a mais em salários hoje.`, 'info');
  }
};
const hrHire = (s, r, why) => {
  const S = st(), hr = S.hr;
  if (s.staff.length >= sim.maxStaff(s) || S.cash < 1000) return false;
  const c = sim.hrPick(r);
  if (!c || sim.hire(c.id, s)) return false;
  hrLog(`${hr.name}, do RH, contratou ${c.name} (${DZ.ROLES[r].n.toLowerCase()}, ${U.money(c.wage)}/h) para ${s.name}: ${why}.`);
  return true;
};
sim.hrManage = () => {
  const S = st(), hr = S.hr;
  if (!hr || hr.absent) return;
  const day = U.day(S.t);
  for (const s of S.stores.slice()) {
    if (!s.active) continue;
    s.hrSeen = s.hrSeen || {};
    const cs = s.staff.filter(e => e.role === 'caixa'), last = (s.hist || [])[(s.hist || []).length - 1];
    if (hr.opts.swap) {
      // quem falta demais: 3 faltas ou mais em 14 dias, trocado na hora por alguém que falta menos (o gerente fica fora: é decisão sua)
      for (const e of s.staff.slice()) {
        if (e.role === 'gerente' || day - (e.since || 0) < 7) continue;
        const n = sim.absCount(e);
        if (n < 3) continue;
        const c = sim.hrPick(e.role);
        if (!c || sim.absRate(c) >= sim.absRate(e)) continue;
        sim.fire(s, e.id);
        sim.hire(c.id, s);
        hrLog(`${hr.name}, do RH, trocou ${e.name} (${DZ.ROLES[e.role].n.toLowerCase()}, faltou ${n} vezes em 14 dias) por ${c.name} em ${s.name}. A demissão custou ${usd(e.wage * 8)}.`);
      }
    }
    if (hr.opts.hire) {
      // loja aberta sem nenhum atendente (e sem você no caixa) não vende: contrata na hora
      if (!cs.length && S.player.reg !== s.id && hrHire(s, 'caixa', 'a loja estava sem nenhum atendente')) continue;
      // depois de uma demissão por sobra, se a fila voltou (num dia sem faltas), recontrata na hora e não demite de novo por 30 dias
      const tr = s.hrTrim;
      if (tr && day - tr.day <= 30 && last && last.d >= tr.day && !(last.absR && last.absR.caixa) && ((last.aband || 0) >= 2 || last.wq > 3.5)) {
        if (hrHire(s, 'caixa', `depois que ${tr.name} saiu, a fila voltou (${last.aband || 0} clientes desistiram ontem)`)) { s.hrTrim = null; s.hrKeep = day + 30; }
      }
      // contrata quando a análise da loja pede gente por 2 dias seguidos
      const need = new Set(sim.adviceAll(s).filter(a => a.act === 'hire' && a.role !== 'gerente').map(a => a.role));
      for (const r of ['caixa', 'repositor', 'limpeza']) {
        if (!need.has(r)) { delete s.hrSeen[r]; continue; }
        s.hrSeen[r] = (s.hrSeen[r] || 0) + 1;
        if (s.hrSeen[r] < 2) continue;
        const why = { caixa: 'a fila estava longa com caixa sem ninguém', repositor: 'os expositores viviam vazios com mercadoria no depósito', limpeza: 'a loja passava o dia suja' }[r];
        if (hrHire(s, r, why)) delete s.hrSeen[r];
      }
    }
    /* atendente sobrando (só se você ligar): com 2 ou mais, se nos últimos 5 dias (sem faltas, sem fila) os
       outros dariam conta do caixa de todos ficando ocupados menos de 35% na hora de mais movimento */
    if (hr.opts.trim && !(s.hrKeep > day)) {
      const H = (s.hist || []).slice(-5), k = cs.length;
      if (H.length === 5 && k >= 2 && H.every(h => h.busyH && !(h.absR && h.absR.caixa) && (h.aband || 0) <= 1 && (h.wq || 0) < 2)) {
        const use = Math.max(...H.map(h => Math.max(0, ...Object.values(h.busyH)) / ((k - 1) * 60)));
        const mine = e => H.reduce((n, h) => n + ((h.busy || {})[e.id] || 0), 0);
        const idle = cs.filter(e => day - (e.since || 0) >= 7).sort((a, b) => mine(a) - mine(b))[0];
        if (idle && use < .35) {
          sim.fire(s, idle.id);
          s.hrTrim = { day, name: idle.name };
          hrLog(`${hr.name}, do RH, demitiu ${idle.name} em ${s.name} sem pôr ninguém no lugar: sobrava atendente (mesmo na hora de mais movimento, os outros ficariam ocupados só ${Math.round(use * 100)}% do tempo). Economia de uns ${usd(idle.wage * Math.max(0, s.close - s.open))} por dia; a demissão custou ${usd(idle.wage * 8)}. Se a fila voltar, o RH contrata de novo no dia seguinte.`);
        }
      }
    }
  }
};
/* troca pedida por você: demite e contrata na hora o melhor candidato da mesma função */
sim.hrSwap = (s, id) => {
  const S = st(), hr = S.hr, e = s.staff.find(x => x.id === id);
  if (!hr) return 'O grupo não tem RH.';
  if (hr.absent) return `${hr.name}, do RH, faltou hoje. Tente amanhã.`;
  if (!e || e.role === 'gerente') return 'O RH não troca gerentes.';
  const c = sim.hrPick(e.role);
  if (!c) return 'O RH não achou ninguém agora.';
  sim.fire(s, e.id);
  sim.hire(c.id, s);
  hrLog(`${hr.name}, do RH, trocou ${e.name} por ${c.name} (${DZ.ROLES[e.role].n.toLowerCase()}, ${U.money(c.wage)}/h) em ${s.name}, como você pediu. A demissão custou ${usd(e.wage * 8)}.`);
  return null;
};
sim.makeCand = role => {
  const S = st();
  role = role || U.wpick({ caixa: 4, repositor: 2, limpeza: 2, gerente: 1.2 });
  const skill = U.wpick({ 1: 2, 2: 3, 3: 3, 4: 2, 5: 1 }) | 0;
  const trait = Math.random() < .6 ? U.pick(Object.keys(DZ.TRAITS)) : null;
  let wage = DZ.ROLES[role].wage * (.75 + .12 * skill) * U.rand(.92, 1.08);
  if (trait === 'economico') wage *= .85;
  // frequência de faltas de cada um (1% a 7% por dia, média 4%); o jogador só vê o histórico, o RH checa as referências
  const absP = trait === 'pontual' ? 0 : Math.round(U.rand(.01, .07) * 1000) / 1000;
  return { id: S.nid++, name: U.pick(DZ.FIRST) + ' ' + U.pick(DZ.LAST), role, skill: +skill, trait, wage: Math.round(wage * 2) / 2, hue: U.ri(0, 359), absP };
};
sim.refreshCandidates = () => {
  const S = st();
  S.candidates = [];
  for (let i = 0; i < 6; i++) S.candidates.push(sim.makeCand());
  if (!S.candidates.some(c => c.role === 'caixa')) S.candidates[0] = sim.makeCand('caixa');
};

/* ---------------- ações do jogador (retornam texto de erro ou nada) ---------------- */
const lvl = () => DZ.level().n;
sim.rent = (did, lid, biz, name) => {
  const S = st(), d = DZ.dist(did);
  const L = S.districts[did].listings.find(l => l.id === lid);
  if (!L) return 'Esse ponto não está mais disponível.';
  if (lvl() < d.lvl) return `${d.n} libera no nível ${d.lvl}.`;
  if (lvl() < DZ.SIZES[L.size].lvl) return `Imóveis ${DZ.SIZES[L.size].n.toLowerCase()}s liberam no nível ${DZ.SIZES[L.size].lvl}.`;
  if (lvl() < DZ.BIZ[biz].lvl) return `${DZ.BIZ[biz].n} libera no nível ${DZ.BIZ[biz].lvl}.`;
  const cost = L.rent * 2;
  if (S.cash < cost) return `Você precisa de ${U.money(cost)} (caução + primeira semana).`;
  S.cash -= cost; S.day.rent += L.rent;
  const sz = DZ.SIZES[L.size];
  const s = {
    id: S.nid++, name: (name || '').trim().slice(0, 28) || U.pick(DZ.BIZ[biz].names), biz, district: did, size: L.size,
    w: sz.w, h: sz.h, door: Math.floor(sz.w / 2), rent: L.rent, tmod: L.tmod, deposit: L.rent, owned: false,
    price: Math.round(L.rent * 80 / 100) * 100, items: [], storage: {}, prices: {}, target: {}, staff: [],
    open: 8, close: 20, active: false, rep: 50, clean: 100, mkt: [], pending: [], today: DZ.blankToday(), since: U.day(S.t),
  };
  for (const p in DZ.BIZ[biz].prods) s.prices[p] = Math.max(.5, Math.round(sim.fair(s, p) * 2) / 2);
  S.stores.push(s);
  S.districts[did].listings = S.districts[did].listings.filter(l => l !== L);
  sim.recover();
  if (S.stores.length === sim.HR_MIN && !S.hr) emit(`Com ${sim.HR_MIN} lojas, já dá para contratar um RH para o grupo: ele cobre as faltas com temporários, contrata e troca quem falta demais. Veja na aba Equipe.`, 'info');
  return s;
};
sim.buyProperty = s => {
  const S = st();
  if (s.owned) return 'O imóvel já é seu.';
  if (S.cash < s.price) return `O imóvel custa ${U.money(s.price)}.`;
  S.cash -= s.price - s.deposit;
  s.deposit = 0; s.owned = true;
  S.stats.bought++;
  return null;
};
sim.closeStore = s => {
  const S = st();
  let back = 0;
  for (const it of s.items) { back += EQ(it.eq).p * .5; if (it.prod) back += it.stock * DZ.PRODUCTS[it.prod].c * .5; }
  for (const p in s.storage) back += s.storage[p] * DZ.PRODUCTS[p].c * .5;
  back += s.owned ? s.price * .9 : s.deposit;
  S.cash += back;
  if (S.player.reg === s.id) S.player.reg = null;
  S.stores = S.stores.filter(o => o !== s);
  sim.recover();
  if (S.sel === s.id) { S.view = 'city'; S.sel = null; S.tab = 'imoveis'; }
  return back;
};
sim.place = (s, eq, x, y) => {
  const S = st(), e = EQ(eq);
  if (S.cash < e.p) return 'Dinheiro insuficiente.';
  const why = sim.canPlace(s, eq, x, y);
  if (why) return why;
  S.cash -= e.p;
  const it = { id: S.nid++, eq, x, y, stock: 0, prod: null, broken: false };
  if (e.kind === 'display') {
    const opts = e.holds.filter(p => DZ.BIZ[s.biz].prods[p]);
    opts.sort((a, b) => sim.dispCap(s, a) - sim.dispCap(s, b));
    it.prod = opts[0] || null;
    sim.touchProd(s, it.prod);
  }
  s.items.push(it);
  sim.dirty(s);
  return null;
};
sim.move = (s, it, x, y) => {
  const why = sim.canPlace(s, it.eq, x, y, it.id);
  if (why) return why;
  it.x = x; it.y = y;
  sim.dirty(s);
  return null;
};
sim.sell = (s, it) => {
  const S = st();
  if (it.prod && it.stock) s.storage[it.prod] = (s.storage[it.prod] || 0) + it.stock;
  sim.touchProd(s, it.prod);
  S.cash += EQ(it.eq).p * .5;
  s.items = s.items.filter(i => i !== it);
  for (const a of s._ag || []) if (a.reg === it.id && a.st === 'queue') { a.reg = null; sim.toQueue(s, a); }
  sim.dirty(s);
};
sim.assignProd = (s, it, p) => {
  if (it.prod === p || (p && !DZ.BIZ[s.biz].prods[p])) return;
  if (it.prod && it.stock) s.storage[it.prod] = (s.storage[it.prod] || 0) + it.stock;
  sim.touchProd(s, it.prod); sim.touchProd(s, p);
  it.stock = 0; it.prod = p;
  sim.dirty(s);
};
/* dia em que os expositores de um produto mudaram: o gerente só julga o espaço dele com dias depois disso */
sim.touchProd = (s, p) => { if (p) { s.pchg = s.pchg || {}; s.pchg[p] = U.day(st().t); } };
sim.repair = (s, it) => {
  const S = st(), c = Math.round(EQ(it.eq).p * .15);
  if (S.cash < c) return `O conserto custa ${U.money(c)}.`;
  S.cash -= c; S.day.other += c; sx(s, 'Consertos', c); it.broken = false;
  return null;
};
sim.unitCost = (s, p) => {
  const S = st();
  let c = DZ.PRODUCTS[p].c;
  if (S.event && S.event.id === 'promo' && S.event.prod === p) c *= .7;
  const g = sim.mgrOf(s);
  if (g) c *= 1 - (g.skill - 1) * .015;
  return c;
};
sim.order = (s, p, q, express, silent) => {
  const S = st();
  q = Math.floor(q);
  if (!(q > 0)) return 'Quantidade inválida.';
  const free = sim.roomFor(s, p);
  if (free <= 0) return `O depósito e os expositores de ${DZ.PRODUCTS[p].n} estão cheios.`;
  if (q > free) { q = free; if (!silent) emit(`Não cabe tudo no depósito e nos expositores: pedido ajustado para ${q} un.`, 'info'); }
  const unit = sim.unitCost(s, p);
  const cost = unit * q * (express ? 1.3 : 1);
  if (S.cash < cost) return `Faltam ${U.money(cost - S.cash)} para esse pedido.`;
  S.cash -= cost;
  if (express) { sim.receive(s, p, q); S.day.other += cost - unit * q; sx(s, 'Frete expresso', cost - unit * q); }
  else {
    const day0 = Math.floor(S.t / 1440) * 1440;
    const at = (S.t % 1440) < 360 ? day0 + 360 : day0 + 1440 + 360;
    s.pending.push({ p, q, at });
  }
  return null;
};
sim.setPrice = (s, p, v) => { v = Math.round(+v * 100) / 100; if (v > 0 && v < 100000) s.prices[p] = v; };
sim.maxStaff = s => ({ P: 4, M: 6, G: 9, X: 12 })[s.size];
sim.hire = (cid, s) => {
  const S = st(), c = S.candidates.find(x => x.id === cid);
  if (!c) return 'Esse candidato já foi embora.';
  if (c.role === 'gerente' && s.staff.some(e => e.role === 'gerente')) return 'Essa loja já tem gerente.';
  if (s.staff.length >= sim.maxStaff(s)) return 'Equipe completa para o tamanho desta loja.';
  S.candidates = S.candidates.filter(x => x !== c);
  s.staff.push(Object.assign({}, c, { since: U.day(S.t), absent: false }, c.role === 'gerente' ? { cover: [] } : {}));
  S.stats.hires++;
  if (c.role === 'gerente') { touch(s); sim.recover(); }
  return null;
};
sim.fire = (s, id) => {
  const S = st(), e = s.staff.find(x => x.id === id);
  if (!e) return;
  const fee = e.wage * 8;
  S.cash -= fee; S.day.other += fee; sx(s, 'Taxa de demissão', fee);
  s.staff = s.staff.filter(x => x !== e);
  if (s._wk) delete s._wk[id];
  if (e.role === 'gerente') { for (const o of sim.mgrStores(s, e)) touch(o); sim.recover(); }
  return null;
};
sim.campaign = (s, k, days) => {
  const S = st(), M = DZ.MKT[k];
  if (lvl() < M.lvl) return `Libera no nível ${M.lvl}.`;
  const ex = s.mkt.find(m => m.k === k);
  if (ex) { ex.days += days; return null; }
  if (S.cash < M.cost) return 'Dinheiro insuficiente.';
  S.cash -= M.cost; S.day.mkt += M.cost; s.today.mkt += M.cost;
  s.mkt.push({ k, days });
  return null;
};
sim.gig = id => {
  const S = st(), g = DZ.GIGS.find(x => x.id === id), P = S.player;
  if (P.busy) return 'Você já está ocupado.';
  const h = U.hour(S.t);
  if (h < g.from || h >= g.to) return `Esse bico só aparece entre ${g.from}h e ${g.to}h.`;
  if (S.energy < g.e + 2) return 'Você está cansado demais. Durma um pouco.';
  P.reg = null;
  P.busy = { kind: 'gig', id, until: S.t + g.h * 60, start: S.t, label: g.n, drain: g.e / (g.h * 60), pay: g.pay };
  return null;
};
sim.sleep = () => {
  const S = st(), P = S.player;
  if (P.busy) return 'Você está ocupado.';
  const h = U.hour(S.t);
  const night = h >= 18 || h < 5;
  const dur = night ? (((24 - h + 7) % 24) || 24) * 60 : 180;
  P.reg = null;
  P.busy = { kind: 'sleep', until: Math.round(S.t + dur), start: S.t, label: night ? 'Dormindo' : 'Cochilando' };
  return null;
};
sim.moveHome = id => {
  const S = st(), H = DZ.HOMES.find(x => x.id === id);
  if (lvl() < H.lvl) return `Libera no nível ${H.lvl}.`;
  if (S.cash < H.rent) return `A primeira semana custa ${U.money(H.rent)}.`;
  S.cash -= H.rent; S.day.other += H.rent; gx('Nova moradia (1ª semana)', H.rent);
  S.player.home = id;
  S.energy = Math.min(S.energy, H.maxE);
  return null;
};
sim.creditLimit = () => Math.max(5000, Math.floor((DZ.worth() + st().debt) * .5 / 1000) * 1000);
sim.loan = v => {
  const S = st();
  if (S.debt + v > sim.creditLimit()) return 'O banco não libera esse valor agora.';
  S.debt += v; S.cash += v;
  return null;
};
sim.repay = v => {
  const S = st();
  v = Math.min(v, S.debt, Math.max(0, S.cash));
  if (v <= 0) return 'Sem saldo para pagar.';
  S.debt -= v; S.cash -= v;
  return null;
};
sim.restockNow = s => {
  const S = st();
  if (S.player.busy) return 'Você está ocupado.';
  if (S.energy < 5) return 'Sem energia.';
  const n = sim.fillAll(s);
  if (!n) return 'Nada para repor: compre estoque na aba Estoque.';
  S.energy -= 4;
  return null;
};
sim.cleanNow = s => {
  const S = st();
  if (S.player.busy) return 'Você está ocupado.';
  if (S.energy < 9) return 'Sem energia.';
  if (s.clean >= 98) return 'A loja já está limpa.';
  S.energy -= 8;
  s.clean = Math.min(100, s.clean + 45);
  return null;
};
sim.work = s => {
  const S = st();
  if (S.player.busy) return 'Você está ocupado agora.';
  if (!sim.registers(s).length) return 'Instale um balcão com caixa primeiro.';
  S.player.reg = s.id;
  return null;
};
})();
