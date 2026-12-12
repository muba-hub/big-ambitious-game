/* Utilidades, estado, salvar/carregar */
(() => {
const DZ = window.DZ;
const U = DZ.U = {};

U.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
U.rand = (a, b) => a + Math.random() * (b - a);
U.ri = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
U.pick = a => a[Math.floor(Math.random() * a.length)];
U.wpick = obj => {
  let tot = 0;
  for (const k in obj) tot += obj[k];
  let r = Math.random() * tot;
  for (const k in obj) { r -= obj[k]; if (r <= 0) return k; }
  return Object.keys(obj)[0];
};
U.seeded = seed => () => {
  seed |= 0; seed = seed + 0x6D2B79F5 | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
const nf0 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
const nf2 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
U.money = v => {
  const a = Math.abs(v);
  return (v < -0.004 ? '−' : '') + 'US$ ' + (a >= 100 ? nf0.format(Math.round(a)) : nf2.format(a));
};
U.short = v => {
  const a = Math.abs(v), s = v < 0 ? '−' : '';
  if (a >= 1e6) return s + 'US$ ' + nf2.format(a / 1e6).replace(/,00$/, '') + ' mi';
  if (a >= 1e4) return s + 'US$ ' + nf0.format(a / 1e3) + ' mil';
  return U.money(v);
};
U.num = v => nf0.format(v);
U.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

U.DAYS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
U.day = t => Math.floor(t / 1440) + 1;
U.hour = t => (t % 1440) / 60;
U.wd = t => (U.day(t) - 1) % 7;
U.clock = t => {
  const m = Math.floor(t % 1440);
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
};
DZ.season = t => DZ.SEASONS[Math.floor((U.day(t == null ? DZ.S.t : t) - 1) / DZ.SEASON_LEN) % DZ.SEASONS.length];
DZ.seasonDay = t => (U.day(t == null ? DZ.S.t : t) - 1) % DZ.SEASON_LEN + 1;
U.stars = rep => {
  const n = Math.round(U.clamp(rep, 0, 100) / 20);
  return '★'.repeat(n) + '☆'.repeat(5 - n);
};

DZ.blankDay = () => ({ rev: 0, cogs: 0, wages: 0, rent: 0, mkt: 0, other: 0, gig: 0, cust: 0, lost: 0, gx: {} });
DZ.blankToday = () => ({ rev: 0, cogs: 0, wages: 0, cust: 0, served: 0, lost: 0, satSum: 0, satN: 0,
  sold: {}, out: {}, dry: {}, aband: 0, noSeat: 0, waitSum: 0, waitN: 0, cleanSum: 0, cleanN: 0, repSum: 0, repN: 0, mkt: 0, other: 0, ox: {}, brk: {}, srv: {}, busy: {}, busyH: {} });

DZ.newGame = () => {
  const S = {
    v: 1, nyc: true, mgrCover: true, t: 7 * 60, speed: 1, cash: 4000, debt: 0, energy: 100,
    player: { home: 'quarto', busy: null, reg: null },
    stores: [], nid: 1, districts: {}, candidates: [], history: [],
    day: DZ.blankDay(), week: { profit: 0 }, weather: 'sol', event: null,
    goals: {}, stats: { gigs: 0, gigEarn: 0, sales: 0, customers: 0, revenue: 0, hires: 0, bestDay: 0, bought: 0 },
    peak: 4000, won: false, seen: {}, log: [], logN: 0, logRead: 0, opts: { pauseAlerts: false }, view: 'city', tab: 'voce', citySel: 'vila',
  };
  for (const d of DZ.DISTRICTS) {
    const comp = {};
    for (const b in DZ.BIZ) comp[b] = U.ri(0, 3);
    S.districts[d.id] = { comp, listings: [] };
  }
  DZ.S = S;
  DZ.sim.refreshListings(true);
  DZ.sim.refreshCandidates();
  return S;
};

const KEY = 'dzi-save-v1';
DZ.replacer = (k, v) => (k && k[0] === '_') ? undefined : v;
DZ.serialize = () => JSON.parse(JSON.stringify(DZ.S, DZ.replacer));
DZ.save = () => {
  try { localStorage.setItem(KEY, JSON.stringify(DZ.S, DZ.replacer)); return true; } catch (e) { return false; }
};
DZ.load = () => {
  try { const raw = localStorage.getItem(KEY); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
};
DZ.wipe = () => { try { localStorage.removeItem(KEY); } catch (e) { /* sem armazenamento */ } };

/* Garante que saves antigos tenham todos os campos */
DZ.migrate = S => {
  const base = { speed: 1, debt: 0, energy: 100, history: [], goals: {}, seen: {}, view: 'city', tab: 'voce', citySel: 'vila', week: { profit: 0 }, candidates: [] };
  for (const k in base) if (S[k] === undefined) S[k] = base[k];
  S.stats = Object.assign({ gigs: 0, gigEarn: 0, sales: 0, customers: 0, revenue: 0, hires: 0, bestDay: 0, bought: 0 }, S.stats || {});
  S.day = Object.assign(DZ.blankDay(), S.day || {});
  S.player = Object.assign({ home: 'quarto', busy: null, reg: null }, S.player || {});
  S.opts = Object.assign({ pauseAlerts: false }, S.opts || {});
  S.log = S.log || [];
  if (S.logN === undefined) { S.logN = S.log.length; S.log.forEach((e, i) => { e.n = S.logN - i; }); S.logRead = S.logN; }
  for (const s of S.stores) {
    s.today = Object.assign(DZ.blankToday(), s.today || {});
    s.mkt = s.mkt || []; s.pending = s.pending || []; s.target = s.target || {};
    s.storage = s.storage || {}; s.prices = s.prices || {}; s.staff = s.staff || [];
    // cada funcionário tem a própria frequência de faltas (média de 4% por dia)
    for (const e of s.staff) if (e.absP == null) e.absP = e.trait === 'pontual' ? 0 : Math.round((.01 + Math.random() * .06) * 1000) / 1000;
  }
  for (const c of S.candidates) if (c.absP == null) c.absP = c.trait === 'pontual' ? 0 : Math.round((.01 + Math.random() * .06) * 1000) / 1000;
  if (S.hr) {
    const o = S.hr.opts || {};
    // a opção antiga "fire" (trocar faltosos e demitir sobra) virou duas; demitir sobra agora começa desligado
    if (o.fire !== undefined) { o.swap = o.fire; o.trim = false; delete o.fire; }
    S.hr = Object.assign({ absP: .04, absent: false, log: [] }, S.hr, { opts: Object.assign({ cover: true, hire: true, swap: true, trim: false }, o) });
  }
  if (S.view === 'store' && !S.stores.some(s => s.id === S.sel)) S.view = 'city';
  if (!S.nyc) DZ.toNYC(S);
  return S;
};

/* Saves da primeira versão (cidade fictícia, em reais): leva tudo para Nova York e dólares */
DZ.toNYC = S => {
  const prev = DZ.S;
  DZ.S = S;
  if (!DZ.WEATHER[S.weather]) S.weather = 'sol';
  for (const s of S.stores) {
    const d = DZ.dist(s.district);
    s.rent = Math.round(DZ.SIZES[s.size].rent * d.rent * (.6 + .4 * (s.tmod || 1)) / 10) * 10;
    s.price = Math.round(s.rent * 80 / 100) * 100;
    if (!s.owned) s.deposit = s.rent;
    for (const p in s.prices) s.prices[p] = Math.max(.5, Math.round(DZ.sim.fair(s, p) * 2) / 2);
    for (const e of s.staff) e.wage = Math.round(DZ.ROLES[e.role].wage * (.75 + .12 * e.skill) * 2) / 2;
  }
  DZ.sim.refreshListings(true);
  DZ.sim.refreshCandidates();
  S.event = null;
  S.nyc = true;
  S._movedNY = true;
  DZ.S = prev;
};

DZ.storeValue = s => {
  let v = 0;
  for (const it of s.items) {
    v += DZ.EQUIP[it.eq].p * 0.6;
    if (it.prod) v += (it.stock || 0) * DZ.PRODUCTS[it.prod].c;
  }
  for (const p in s.storage) v += s.storage[p] * DZ.PRODUCTS[p].c;
  for (const o of s.pending) v += o.q * DZ.PRODUCTS[o.p].c;
  v += s.owned ? s.price * 0.9 : s.deposit;
  return v;
};
DZ.worth = () => {
  const S = DZ.S;
  let w = S.cash - S.debt;
  for (const s of S.stores) w += DZ.storeValue(s);
  return w;
};
DZ.level = () => {
  let l = DZ.LEVELS[0];
  for (const L of DZ.LEVELS) if (DZ.S.peak >= L.worth) l = L;
  return l;
};
DZ.nextLevel = () => DZ.LEVELS.find(L => L.worth > DZ.S.peak) || null;
DZ.home = () => DZ.HOMES.find(h => h.id === DZ.S.player.home) || DZ.HOMES[0];
DZ.store = id => DZ.S.stores.find(s => s.id === id);
DZ.dist = id => DZ.DISTRICTS.find(d => d.id === id);
})();
