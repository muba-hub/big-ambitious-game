/* Interface: barra superior, abas, painéis, diálogos e avisos */
(() => {
const DZ = window.DZ, U = DZ.U, sim = DZ.sim;
const UI = DZ.UI = { place: null, hover: null, selItem: null, pressing: 0, modalOpen: false, qty: {}, last: 0 };
const $ = id => document.getElementById(id);
const S = () => DZ.S;
const M = U.money, esc = U.esc;
const SPEEDS = [0, 1.5, 4.5, 12];
UI.SPEEDS = SPEEDS;

const STORE_TABS = [['loja', 'Loja'], ['montar', 'Montar'], ['estoque', 'Estoque'], ['equipe', 'Equipe'], ['marketing', 'Marketing']];
const CITY_TABS = [['voce', 'Você'], ['imoveis', 'Imóveis'], ['resumo', 'Resumo'], ['financas', 'Finanças'], ['metas', 'Metas']];
const cur = () => S().view === 'store' ? DZ.store(S().sel) : null;
const pct = (v, max) => U.clamp(v / max * 100, 0, 100).toFixed(1) + '%';
const meter = (v, max, cls) => `<div class="meter ${cls || ''}"><i style="width:${pct(v, max)}"></i></div>`;
const x2 = v => '×' + v.toFixed(2).replace('.', ',');
const chart = (vals, labels, tips) => {
  const mp = Math.max(0, ...vals), mn = Math.max(0, ...vals.map(v => -v));
  const zr = mn ? mp / (mp + mn) * 100 : 100;
  return `<div class="chart">${vals.map((v, i) => `<div class="col" title="${esc(tips[i])}"><div class="area"><div class="up" style="height:${zr}%"><i style="height:${v > 0 ? v / mp * 100 : 0}%"></i></div><div class="dn" style="height:${100 - zr}%"><i style="height:${v < 0 ? -v / mn * 100 : 0}%"></i></div></div><small>${labels[i]}</small></div>`).join('')}</div>`;
};

/* ---------------- avisos ---------------- */
/* ---------------- avisos ----------------
   tipos: bad (problema), good, info, note (rotina), goal, level
   Avisos do jogo que chegam juntos viram um cartão só. Problemas, metas e níveis
   ficam na tela até o jogador fechar; tudo fica guardado na central de avisos. */
const LOG_MAX = 150;
const STICKY = k => k === 'bad' || k === 'goal' || k === 'level';
UI.pend = [];
UI.toast = (msg, kind, opt) => {
  if (!msg) return;
  kind = kind || 'info';
  UI.showToast([{ msg, kind }], Object.assign({ ms: kind === 'bad' ? 5000 : 3500 }, opt));
};
UI.showToast = (items, opt) => {
  const box = $('toasts');
  if (!box || !items.length) return;
  const top = items.find(i => i.kind === 'bad') || items.find(i => i.kind === 'level' || i.kind === 'goal') || items.find(i => i.kind === 'good') || items[0];
  const el = document.createElement('div');
  el.className = `toast k-${top.kind}${opt.sticky ? ' sticky' : ''}`;
  const x = '<button class="tx" data-a="toastClose" aria-label="Fechar aviso">×</button>';
  el.innerHTML = items.length === 1 && !opt.title
    ? `<p>${esc(items[0].msg)}</p>${x}`
    : `<div class="th"><b>${esc(opt.title)}</b>${x}</div><ul>${items.map(i => `<li class="k-${i.kind}">${esc(i.msg)}</li>`).join('')}</ul>`
      + (opt.log ? '<button class="tlink" data-a="openLog">Abrir central de avisos</button>' : '');
  if (items.some(i => /^Dia \d+ fechou/.test(i.msg))) el.insertAdjacentHTML('beforeend', '<button class="tlink" data-a="openResumo">Ver resumo do dia</button>');
  el._exp = opt.sticky ? Infinity : performance.now() + (opt.ms || 4500);
  box.prepend(el);
  // até 4 cartões: sai primeiro o mais antigo que não é fixo (tudo continua na central)
  while (box.children.length > 4) ([...box.children].reverse().find(k => !k.classList.contains('sticky')) || box.lastChild).remove();
};
UI.toastTick = now => {
  const box = $('toasts');
  if (!box) return;
  const dt = now - (UI._tt || now);
  UI._tt = now;
  const hold = box.matches(':hover');
  for (const el of box.children) {
    if (hold) { el._exp += dt; continue; }
    if (!el._gone && now > el._exp) { el._gone = true; el.classList.add('out'); setTimeout(() => el.remove(), 400); }
  }
  if (UI.pend.length && now - UI.pendAt > 300) UI.flush();
};
UI.flush = () => {
  const items = UI.pend, st = S();
  UI.pend = [];
  const sticky = items.some(i => STICKY(i.kind));
  if (items.length === 1) UI.showToast(items, { sticky, ms: items[0].kind === 'note' ? 3500 : 6500 });
  else UI.showToast(items, { sticky, log: true, title: `Dia ${U.day(items[0].t)} · ${U.clock(items[0].t)} · ${items.length} avisos`, ms: 7000 + 1500 * items.length });
  if (st.opts && st.opts.pauseAlerts && st.speed > 0 && items.some(i => i.kind === 'bad')) { UI._prevSpeed = st.speed; st.speed = 0; }
};
DZ.emit = (msg, kind) => {
  if (!msg) return;
  msg = msg.replace(/\.\.(\s|$)/g, '.$1');
  const st = S();
  st.logN = (st.logN || 0) + 1;
  const e = { n: st.logN, t: Math.floor(st.t), msg, kind: kind || 'info' };
  st.log = st.log || [];
  st.log.unshift(e);
  if (st.log.length > LOG_MAX) st.log.length = LOG_MAX;
  if (!UI.pend.length) UI.pendAt = performance.now();
  UI.pend.push(e);
  if (e.kind === 'goal' || e.kind === 'level') UI.render(true);
};
UI.unread = () => {
  const st = S(), r = st.logRead || 0;
  if (UI._unK === st.logN + ':' + r) return UI._un;
  let n = 0, bad = false;
  for (const e of st.log || []) { if (e.n <= r) break; if (e.kind !== 'note') { n++; if (e.kind === 'bad') bad = true; } }
  UI._unK = st.logN + ':' + r;
  return (UI._un = { n, bad });
};
UI.logFilter = 'all';
const LOG_F = [['all', 'Todos'], ['bad', 'Problemas'], ['good', 'Boas notícias'], ['goal', 'Metas e níveis'], ['info', 'Cidade'], ['note', 'Rotina']];
UI.logModal = () => {
  const st = S(), f = UI.logFilter, read = UI._readBefore || 0, today = U.day(st.t);
  const pass = e => f === 'all' || e.kind === f || (f === 'goal' && e.kind === 'level');
  let html = '', day = null;
  for (const e of (st.log || []).filter(pass)) {
    const d = U.day(e.t);
    if (d !== day) {
      if (day !== null) html += '</ul>';
      day = d;
      html += `<h4 class="logday">${d === today ? 'Hoje · ' : d === today - 1 ? 'Ontem · ' : ''}Dia ${d}, ${U.DAYS[U.wd(e.t)].toLowerCase()}</h4><ul class="loglist">`;
    }
    html += `<li class="k-${e.kind}${e.n > read ? ' new' : ''}"><time>${U.clock(e.t)}</time><span>${esc(e.msg)}</span></li>`;
  }
  if (day !== null) html += '</ul>';
  st.logRead = st.logN || 0;
  UI.modal(`<h2>Central de avisos</h2>
    <p class="small mute">Tudo o que aconteceu nos últimos dias, do mais novo para o mais antigo. O jogo fica pausado enquanto esta janela está aberta.</p>
    <div class="chips wrap">${LOG_F.map(([k, n]) => `<button class="chip ${k === f ? 'on' : ''}" data-a="logFilter" data-f="${k}">${n}</button>`).join('')}</div>
    <label class="toggle"><input type="checkbox" data-c="pauseAlerts" ${st.opts && st.opts.pauseAlerts ? 'checked' : ''}><span>Pausar o jogo quando chegar um problema (falta, multa, equipamento quebrado…)</span></label>
    <div class="logbox">${html || '<p class="mute">Nenhum aviso aqui ainda.</p>'}</div>
    <div class="btns"><button class="btn primary" data-a="closeModal">Fechar</button></div>`);
};

/* ---------------- diálogo ---------------- */
UI.modal = html => {
  $('dlg-body').innerHTML = html;
  $('modal').classList.remove('hidden');
  UI.modalOpen = true;
  const f = $('dlg-body').querySelector('input,button.primary,button');
  if (f) setTimeout(() => f.focus(), 30);
};
UI.close = () => { $('modal').classList.add('hidden'); UI.modalOpen = false; UI.render(true); };

/* ---------------- barra superior ---------------- */
UI.top = () => {
  const st = S(), H = DZ.home();
  $('clk-time').textContent = U.clock(st.t);
  $('clk-day').textContent = `Dia ${U.day(st.t)} · ${U.DAYS[U.wd(st.t)]}`;
  $('wx').textContent = `${DZ.season(st.t).n} · ${DZ.WEATHER[st.weather].n}`;
  const c = $('cash');
  c.textContent = U.short(st.cash);
  c.classList.toggle('neg', st.cash < 0);
  const e = $('energy-bar');
  e.style.width = pct(st.energy, H.maxE);
  e.parentElement.classList.toggle('low', st.energy < 25);
  $('energy-num').textContent = Math.round(st.energy);
  $('worth').textContent = U.short(DZ.worth());
  $('lvl').textContent = DZ.level().name;
  const un = UI.unread(), bd = $('unread');
  bd.textContent = un.n > 99 ? '99+' : un.n;
  bd.classList.toggle('hidden', !un.n);
  bd.classList.toggle('bad', un.bad);
  const sp = st.player.busy && st.speed > 0 ? -1 : st.speed;
  document.querySelectorAll('#speed button').forEach(b => b.classList.toggle('on', +b.dataset.s === sp || (sp === -1 && b.dataset.s === 'busy')));
};
UI.ticker = () => {
  const st = S(), ev = st.event;
  const w = DZ.WEATHER[st.weather].n, se = DZ.season(st.t);
  $('ticker').innerHTML = `<b>${esc(se.n)}</b> (dia ${DZ.seasonDay(st.t)} de ${DZ.SEASON_LEN}) · <b>${esc(w)}</b>` + (ev ? ` · <b>${esc(ev.t)}</b> ${esc(ev.d)}` : ' · Dia tranquilo em Nova York.');
};

/* ---------------- abas e chips ---------------- */
UI.chips = () => {
  const st = S();
  const html = `<button class="chip ${st.view === 'city' ? 'on' : ''}" data-a="city">Cidade</button>` +
    st.stores.map(s => `<button class="chip ${st.view === 'store' && st.sel === s.id ? 'on' : ''}" data-a="store" data-id="${s.id}"><i style="background:${DZ.BIZ[s.biz].awn}"></i>${esc(s.name)}</button>`).join('') +
    `<button class="chip add" data-a="newbiz">+ Novo negócio</button>`;
  if (html !== UI._chips) { $('views').innerHTML = html; UI._chips = html; }
};
UI.tabsHtml = () => {
  const st = S();
  const list = st.view === 'store' ? STORE_TABS : CITY_TABS;
  const extra = st.view === 'store' ? CITY_TABS : [];
  return list.map(([k, n]) => `<button class="tab ${st.tab === k ? 'on' : ''}" data-a="tab" data-t="${k}">${n}</button>`).join('') +
    (extra.length ? '<span class="sep"></span>' + extra.map(([k, n]) => `<button class="tab alt ${st.tab === k ? 'on' : ''}" data-a="tab" data-t="${k}">${n}</button>`).join('') : '');
};
/* Atualiza só o que mudou no DOM: os elementos continuam os mesmos, então as barras
   deslizam (transição de CSS), cliques não se perdem e campos em edição não são tocados. */
const FORM = /^(INPUT|SELECT|TEXTAREA)$/;
const morphKids = (from, to) => {
  const a = from.childNodes, b = to.childNodes;
  for (let i = 0; i < b.length; i++) {
    const n = b[i], o = a[i];
    if (!o) { from.appendChild(n.cloneNode(true)); continue; }
    if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName) { from.replaceChild(n.cloneNode(true), o); continue; }
    if (n.nodeType !== 1) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; continue; }
    const editing = o === document.activeElement && FORM.test(o.tagName);
    for (const at of [...o.attributes]) if (!n.hasAttribute(at.name)) o.removeAttribute(at.name);
    for (const at of n.attributes) if (!(editing && at.name === 'value') && o.getAttribute(at.name) !== at.value) o.setAttribute(at.name, at.value);
    if (editing) continue;
    if (FORM.test(o.tagName)) {
      if (o.tagName === 'SELECT') morphKids(o, n);
      if (o.value !== n.value) o.value = n.value;
      if (o.type === 'checkbox' && o.checked !== n.checked) o.checked = n.checked;
      continue;
    }
    morphKids(o, n);
  }
  while (a.length > b.length) from.removeChild(from.lastChild);
};
const tpl = document.createElement('template');
UI.patch = (el, html) => { tpl.innerHTML = html; morphKids(el, tpl.content); };

UI.render = force => {
  const st = S();
  const pane = $('pane');
  if (!pane) return;
  if (!force && (UI.modalOpen || (UI.pressing && performance.now() - UI.pressing < 700))) return;
  const s = cur();
  const ok = s ? STORE_TABS.concat(CITY_TABS) : CITY_TABS;
  if (!ok.some(([k]) => k === st.tab)) st.tab = s ? 'loja' : 'voce';
  const tabs = UI.tabsHtml();
  if (tabs !== UI._tabs) { $('tabs').innerHTML = tabs; UI._tabs = tabs; }
  const html = (P[st.tab] || P.voce)(s);
  if (html !== UI._pane) { UI.patch(pane, html); UI._pane = html; }
  UI.chips();
};

/* ---------------- dicas sobre o palco ---------------- */
UI.hint = () => {
  const st = S(), s = cur(), P2 = st.player;
  let h = '';
  if (UI.place) {
    const e = DZ.EQUIP[UI.place.eq];
    h = `<div class="pill dark">${UI.place.move ? 'Movendo' : 'Posicionando'}: ${esc(e.n)}${UI.place.move ? '' : ' · ' + M(e.p)}</div><button class="btn small" data-a="cancelPlace">Cancelar</button>`;
  } else if (s) {
    const open = sim.isOpen(s, st.t);
    const n = (s._ag || []).length;
    const tags = [`<div class="pill ${open ? 'ok' : 'dark'}">${open ? 'Aberta' : s.active ? 'Fechada' : 'Em montagem'} · ${n} ${n === 1 ? 'cliente' : 'clientes'}</div>`, `<div class="pill">${U.stars(s.rep)}</div>`];
    const empty = s.items.some(i => i.prod && i.stock < DZ.EQUIP[i.eq].cap * .25 && (s.storage[i.prod] || 0) > 0);
    const btn = [];
    if (empty && !s.staff.some(e => e.role === 'repositor')) btn.push('<button class="btn small" data-a="restock">Repor expositores</button>');
    if (s.clean < 55) btn.push('<button class="btn small" data-a="clean">Limpar loja</button>');
    const regs = sim.registers(s);
    if (open && regs.length && !regs.some(r => r._staff) && !P2.busy && P2.reg !== s.id) btn.push('<button class="btn small hot" data-a="work">Assumir o caixa</button>');
    if (!s.active && s.items.length) btn.push('<button class="btn small hot" data-a="toggleActive">Abrir as portas</button>');
    h = tags.join('') + btn.join('');
  } else {
    h = `<div class="pill dark">Nova York · toque num bairro para ver pontos à venda</div>`;
  }
  if (h !== UI._hint) { UI.patch($('hint'), h); UI._hint = h; }
  const b = P2.busy;
  const busy = $('busy');
  if (b) {
    const p = U.clamp((st.t - b.start) / (b.until - b.start), 0, 1);
    busy.classList.remove('hidden');
    const html = `<b>${esc(b.label)}</b><span>até ${U.clock(b.until)}</span><div class="meter"><i style="width:${(p * 100).toFixed(1)}%"></i></div>`;
    if (html !== UI._busy) { UI.patch(busy, html); UI._busy = html; }
  } else if (!busy.classList.contains('hidden')) { busy.classList.add('hidden'); UI._busy = ''; }
};

UI.tick = now => {
  UI.top();
  UI.hint();
  UI.toastTick(now);
  if (now - UI.last > 250) { UI.last = now; UI.render(); }
};

/* =================== PAINÉIS =================== */
const P = {};

P.voce = () => {
  const st = S(), H = DZ.home(), PL = st.player, L = DZ.level(), N = DZ.nextLevel(), h = U.hour(st.t);
  const rs = PL.reg && DZ.store(PL.reg);
  const where = PL.busy ? `${esc(PL.busy.label)} até ${U.clock(PL.busy.until)}` : rs ? `Trabalhando no caixa de ${esc(rs.name)}` : 'Livre para trabalhar';
  const night = h >= 18 || h < 5;
  const prev = DZ.LEVELS[L.n - 1].worth;
  const gigs = DZ.GIGS.map(g => {
    const okH = h >= g.from && h < g.to;
    return `<li class="li"><div><b>${esc(g.n)}</b><small>${g.h}h de trabalho · −${g.e} energia · ${g.from}h às ${g.to}h</small></div>
      <div class="end"><span class="money">+${M(g.pay)}</span><button class="btn small" data-a="gig" data-g="${g.id}" ${PL.busy || !okH ? 'disabled' : ''}>${okH ? 'Fazer' : 'Fora do horário'}</button></div></li>`;
  }).join('');
  const homes = DZ.HOMES.map(o => {
    const me = o.id === PL.home, lock = DZ.level().n < o.lvl;
    return `<li class="li ${me ? 'sel' : ''}"><div><b>${esc(o.n)}</b><small>${esc(o.d)} ${M(o.rent)} por semana.</small></div>
      <div class="end">${me ? '<span class="tag">Sua casa</span>' : lock ? `<span class="tag mute">Nível ${o.lvl}</span>` : `<button class="btn small" data-a="home" data-h="${o.id}">Mudar</button>`}</div></li>`;
  }).join('');
  return `
  <section class="card hero">
    <h2>${esc(L.name)}</h2>
    <p class="mute">Nível ${L.n} de 8 · patrimônio ${U.short(DZ.worth())}</p>
    ${N ? `${meter(st.peak - prev, N.worth - prev, 'gold')}<p class="small">Próximo nível: <b>${esc(N.name)}</b> com ${U.short(N.worth)} de patrimônio.</p>` : '<p>Você chegou ao topo de Nova York.</p>'}
  </section>
  <section class="card">
    <div class="row"><h3>Energia</h3><b>${Math.round(st.energy)} / ${H.maxE}</b></div>
    ${meter(st.energy, H.maxE, st.energy < 25 ? 'bad' : 'en')}
    <p class="small">${where}. Trabalhar no caixa gasta 6 de energia por hora. Com energia zerada você desmaia e paga hospital.</p>
    <div class="btns"><button class="btn primary" data-a="sleep" ${PL.busy ? 'disabled' : ''}>${night ? 'Dormir até 7h' : 'Tirar um cochilo (3h)'}</button>${PL.reg ? '<button class="btn" data-a="stopWork">Sair do caixa</button>' : ''}</div>
  </section>
  <section class="card"><h3>Bicos</h3><p class="small mute">Dinheiro rápido para o primeiro negócio. O tempo acelera enquanto você trabalha; suas lojas continuam funcionando.</p><ul class="list">${gigs}</ul></section>
  <section class="card"><h3>Moradia</h3><p class="small mute">Casa melhor = mais energia máxima para tocar o negócio.</p><ul class="list">${homes}</ul></section>`;
};

P.imoveis = () => {
  const st = S(), lvl = DZ.level().n;
  const did = st.citySel || 'vila', d = DZ.dist(did), D = st.districts[did];
  const locked = lvl < d.lvl;
  const chips = DZ.DISTRICTS.map(x => `<button class="chip ${x.id === did ? 'on' : ''}" data-a="district" data-d="${x.id}">${esc(x.n)}${lvl < x.lvl ? ` · nível ${x.lvl}` : ''}</button>`).join('');
  const bizRows = Object.entries(DZ.BIZ).map(([k, b]) => {
    const dem = d.demand[k];
    const comp = D.comp[k];
    return `<div class="bar"><span>${esc(b.n)}${lvl < b.lvl ? ` <em>nível ${b.lvl}</em>` : ''}</span><div class="track"><i style="width:${pct(dem, 1.7)}"></i></div><small>${comp} ${comp === 1 ? 'concorrente' : 'concorrentes'}</small></div>`;
  }).join('');
  const lists = D.listings.map(L => {
    const sz = DZ.SIZES[L.size];
    const tag = L.tmod >= 1.12 ? '<span class="tag hot">Ponto movimentado</span>' : L.tmod <= .93 ? '<span class="tag mute">Rua tranquila</span>' : '<span class="tag">Movimento normal</span>';
    const lockS = lvl < sz.lvl;
    return `<li class="li listing"><div><b>${sz.n} · ${sz.w}×${sz.h}</b><small>Depósito para ${sz.cap} un. · movimento ${Math.round(L.tmod * 100)}%</small>${tag}</div>
      <div class="end"><span class="money">${M(L.rent)}<small>/semana</small></span>
      <button class="btn small ${locked || lockS ? '' : 'primary'}" data-a="rent" data-l="${L.id}" ${locked || lockS ? 'disabled' : ''}>${locked ? `Nível ${d.lvl}` : lockS ? `Nível ${sz.lvl}` : 'Alugar'}</button></div></li>`;
  }).join('');
  const mine = st.stores.filter(s => s.district === did);
  return `
  <div class="chips scroll">${chips}</div>
  <section class="card">
    <h2>${esc(d.n)}</h2>
    <p>${esc(d.d)}</p>
    <div class="stats3">
      <div class="stat"><span>Movimento</span><b>${['Baixo', 'Médio', 'Alto', 'Muito alto'][Math.min(3, Math.floor((d.traffic - 4) / 1.6))]}</b></div>
      <div class="stat"><span>Poder de compra</span><b>${d.wealth < .95 ? 'Popular' : d.wealth < 1.2 ? 'Médio' : d.wealth < 1.45 ? 'Alto' : 'Altíssimo'}</b></div>
      <div class="stat"><span>Fim de semana</span><b>${d.weekend >= 1 ? '+' : '−'}${Math.abs(Math.round((d.weekend - 1) * 100))}%</b></div>
    </div>
  </section>
  <section class="card"><h3>Pontos para alugar</h3><p class="small mute">Entrada: caução + primeira semana (2× o aluguel). A lista muda toda segunda-feira.</p><ul class="list">${lists}</ul></section>
  <section class="card"><h3>O que o bairro procura</h3><div class="bars">${bizRows}</div></section>
  ${mine.length ? `<section class="card"><h3>Seus negócios aqui</h3><ul class="list">${mine.map(s => `<li class="li"><div><b>${esc(s.name)}</b><small>${esc(DZ.BIZ[s.biz].n)} · ${U.stars(s.rep)}</small></div><div class="end"><button class="btn small" data-a="store" data-id="${s.id}">Abrir</button></div></li>`).join('')}</ul></section>` : ''}`;
};

UI.rentModal = () => {
  const st = S(), R = UI.rent, d = DZ.dist(R.did), D = st.districts[R.did];
  const L = D.listings.find(l => l.id === R.lid);
  if (!L) return '<p>Esse ponto não está mais disponível.</p><div class="btns"><button class="btn" data-a="closeModal">Fechar</button></div>';
  const lvl = DZ.level().n;
  const cards = Object.entries(DZ.BIZ).map(([k, b]) => {
    const lock = lvl < b.lvl;
    return `<button class="bizcard ${R.biz === k ? 'on' : ''}" data-a="pickBiz" data-b="${k}" ${lock ? 'disabled' : ''} style="--c:${b.awn}">
      <b>${esc(b.n)}</b><small>${lock ? `Libera no nível ${b.lvl}` : esc(b.d)}</small>
      <span class="track"><i style="width:${pct(d.demand[k], 1.7)}"></i></span><small>Procura no bairro · ${D.comp[k]} ${D.comp[k] === 1 ? 'concorrente' : 'concorrentes'}</small></button>`;
  }).join('');
  const sz = DZ.SIZES[L.size];
  return `<h2>Alugar ponto ${sz.n.toLowerCase()} em ${esc(d.n)}</h2>
    <p>${M(L.rent)} por semana · entrada de <b>${M(L.rent * 2)}</b> · você tem ${M(st.cash)}</p>
    <div class="bizgrid">${cards}</div>
    <label class="field">Nome da loja<input id="biz-name" maxlength="28" value="${esc(R.name || '')}" autocomplete="off"></label>
    <div class="btns"><button class="btn" data-a="closeModal">Voltar</button><button class="btn primary" data-a="doRent" ${R.biz ? '' : 'disabled'}>Alugar e começar a montar</button></div>`;
};

P.financas = () => {
  const st = S(), d = st.day;
  const exp = d.cogs + d.wages + d.rent + d.mkt + d.other;
  const profit = d.rev + d.gig - exp;
  const rows = [['Vendas', d.rev, 1], ['Bicos', d.gig, 1], ['Custo das mercadorias vendidas', -d.cogs], ['Salários', -d.wages], ['Aluguéis', -d.rent], ['Marketing', -d.mkt], ['Outros (moradia, juros, consertos, frete, multas)', -d.other]]
    .filter(r => r[1] !== 0 || r[2]).map(([n, v]) => `<li class="li"><span>${n}</span><b class="${v < 0 ? 'neg' : ''}">${M(v)}</b></li>`).join('');
  const hist = st.history.slice(-14);
  const chartH = hist.length ? chart(hist.map(h => h.profit), hist.map(h => h.d), hist.map(h => `Dia ${h.d}: ${M(h.profit)}`)) : '<p class="small mute">O gráfico aparece depois do primeiro dia completo.</p>';
  const lim = sim.creditLimit();
  const avail = Math.max(0, lim - st.debt);
  const loans = [5000, 20000, 50000, 100000, 250000].filter(v => v <= avail).slice(0, 4);
  const stores = st.stores.map(s => {
    const t = s.today, pr = t.rev - t.cogs - t.wages;
    return `<li class="li"><div><b>${esc(s.name)}</b><small>${t.served} vendas · ${U.stars(s.rep)}</small></div><div class="end"><span>${M(t.rev)}</span><b class="${pr < 0 ? 'neg' : 'pos'}">${M(pr)}</b></div></li>`;
  }).join('');
  let rent = 0;
  for (const s of st.stores) if (!s.owned) rent += s.rent;
  const toMon = (7 - U.wd(st.t)) % 7 || 7;
  return `
  <div class="stats3 big">
    <div class="stat"><span>Caixa</span><b class="${st.cash < 0 ? 'neg' : ''}">${U.short(st.cash)}</b></div>
    <div class="stat"><span>Dívida</span><b>${U.short(st.debt)}</b></div>
    <div class="stat"><span>Patrimônio</span><b>${U.short(DZ.worth())}</b></div>
  </div>
  <section class="card"><div class="row"><h3>Hoje até agora</h3><b class="${profit < 0 ? 'neg' : 'pos'}">${M(profit)}</b></div><ul class="list tight">${rows}</ul></section>
  <section class="card"><h3>Lucro dos últimos dias</h3>${chartH}</section>
  ${stores ? `<section class="card"><h3>Lojas hoje</h3><p class="small mute">Faturamento e lucro operacional (vendas − mercadoria − salários).</p><ul class="list">${stores}</ul></section>` : ''}
  <section class="card"><h3>Banco</h3>
    <p class="small">Juros de 1,2% por semana sobre a dívida. Limite atual: <b>${M(lim)}</b> (metade dos seus bens).</p>
    <div class="btns">${loans.map(v => `<button class="btn small" data-a="loan" data-v="${v}">Pegar ${U.short(v)}</button>`).join('') || '<span class="small mute">Sem limite disponível agora.</span>'}</div>
    ${st.debt > 0 ? `<div class="btns">${[1000, 5000, 20000].filter(v => v < st.debt).map(v => `<button class="btn small" data-a="repay" data-v="${v}">Pagar ${U.short(v)}</button>`).join('')}<button class="btn small" data-a="repay" data-v="${Math.ceil(st.debt)}">Quitar tudo</button></div>` : ''}
  </section>
  <section class="card"><h3>Contas da semana</h3><p class="small">Cobradas na segunda-feira (em ${toMon} ${toMon === 1 ? 'dia' : 'dias'}): aluguéis ${M(rent)}, moradia ${M(DZ.home().rent)}, juros ${M(st.debt * .012)} e 10% de imposto sobre o lucro da semana (${M(Math.max(0, st.week.profit) * .1)} até ontem).</p></section>`;
};

/* ---------------- resumo do dia: lucro de cada loja e do grupo ---------------- */
const plural = (n, a, b) => n === 1 ? a : b;
const andList = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1] : a[0] || '';
P.resumo = () => {
  const st = S(), pages = (st.sums || []).concat([sim.daySummary(true)]);
  let i = UI.sumIdx == null ? pages.length - 2 : UI.sumIdx;
  if (i < 0) i = pages.length - 1;
  i = U.clamp(i, 0, pages.length - 1);
  const r = pages[i], prev = i > 0 ? pages[i - 1] : null;
  const sumOf = (p, k) => p.stores.reduce((n, o) => n + o[k], 0);
  const tot = { profit: sumOf(r, 'profit'), rev: sumOf(r, 'rev'), cust: sumOf(r, 'cust') };
  const nav = `<div class="row sumnav">
      <button class="btn small" data-a="sumNav" data-v="${i - 1}" ${i === 0 ? 'disabled' : ''} aria-label="Dia anterior">◀</button>
      <div class="sumday"><b>${r.live ? 'Hoje até agora' : `Dia ${r.d}`}</b><small>${U.DAYS[(r.d - 1) % 7]}${r.live ? ` · dia ${r.d}, ${U.clock(st.t)}` : i === pages.length - 2 ? ' · ontem' : ''}</small></div>
      <button class="btn small" data-a="sumNav" data-v="${i + 1}" ${i === pages.length - 1 ? 'disabled' : ''} aria-label="Próximo dia">▶</button></div>`;
  if (!r.stores.length) return `${nav}<section class="card"><p class="small">Nenhuma loja neste dia. Quando você tiver lojas, aqui aparece o lucro de cada uma no fim do dia.</p></section>`;
  let cmp = '';
  if (prev && prev.stores.length) {
    const dv = tot.profit - sumOf(prev, 'profit');
    cmp = `<small>${dv >= 0 ? '▲' : '▼'} ${M(Math.abs(dv))} vs dia ${prev.d}</small>`;
  }
  const rows = r.stores.slice().sort((a, b) => b.profit - a.profit);
  const maxAbs = Math.max(1, ...rows.map(o => Math.abs(o.profit)));
  const open = UI.sumOpen || (UI.sumOpen = new Set());
  const list = rows.map(o => {
    const B = DZ.BIZ[o.biz], dn = DZ.dist(o.dist).n, mg = o.rev > 0 ? Math.round(o.profit / o.rev * 100) : null;
    const flags = [];
    if (!o.active) flags.push(['mute', 'Ainda não abriu']);
    if (o.absent.length) flags.push(['bad', `${andList(o.absent)} ${plural(o.absent.length, 'faltou', 'faltaram')}`]);
    for (const [n, q] of o.outs) flags.push(['bad', `Faltou ${n} para ${q} clientes`]);
    if (o.brk) flags.push(['bad', `${o.brk} ${plural(o.brk, 'cliente achou', 'clientes acharam')} um equipamento quebrado`]);
    if ((o.subs || []).length) flags.push(['mute', `${andList(o.subs)} ${plural(o.subs.length, 'faltou', 'faltaram')}: temporário do RH`]);
    if (o.aband >= 3) flags.push(['bad', `${o.aband} desistiram na fila`]);
    if (o.noSeat >= 3) flags.push(['', `${o.noSeat} ficaram sem lugar para sentar`]);
    for (const k of Object.keys(o.ox)) if (k === 'Multa da fiscalização') flags.push(['bad', 'Multa da fiscalização']);
    const isOpen = open.has(o.id);
    const det = isOpen ? `<ul class="list tight sumdet">
        ${[['Vendas', o.rev], ['Mercadoria vendida', -o.cogs], ['Salários', -o.wages], [o.rent ? 'Aluguel do dia (1/7 da semana)' : 'Aluguel (imóvel próprio)', -o.rent], ['Marketing', -o.mkt]]
          .concat(Object.entries(o.ox).map(([k, v]) => [k, -v])).filter(([n, v], j) => j < 4 || v !== 0)
          .map(([n, v]) => `<li class="li"><span>${n}</span><b class="${v < 0 ? 'neg' : ''}">${M(v)}</b></li>`).join('')}
        <li class="li"><b>Lucro</b><b class="${o.profit < 0 ? 'neg' : 'pos'}">${M(o.profit)}</b></li></ul>
        <p class="small">${U.num(o.cust)} clientes, ${U.num(o.served)} compraram${o.sat != null ? ` · satisfação média ${Math.round(o.sat)}%` : ''} · ${U.stars(o.rep)}</p>
        ${DZ.store(o.id) ? `<div class="btns"><button class="btn small" data-a="store" data-id="${o.id}">Abrir a loja</button></div>` : ''}` : '';
    return `<li class="sumrow${isOpen ? ' on' : ''}">
      <button class="sumhead" data-a="sumOpen" data-id="${o.id}" aria-expanded="${isOpen}">
        <span class="sn"><b>${esc(o.n)}</b><small>${esc(B.n)} · ${esc(dn)} · ${U.num(o.cust)} clientes</small></span>
        <span class="sv"><b class="${o.profit < 0 ? 'neg' : 'pos'}">${M(o.profit)}</b><small>${mg != null ? `margem ${String(mg).replace('-', '−')}%` : 'sem vendas'}</small></span>
      </button>
      <div class="sbar"><i class="${o.profit < 0 ? 'neg' : 'pos'}" style="width:${(Math.abs(o.profit) / maxAbs * 100).toFixed(1)}%"></i></div>
      ${flags.length ? `<p class="sflags">${flags.map(([k, x]) => `<span class="tag ${k}">${esc(x)}</span>`).join('')}</p>` : ''}
      ${det}</li>`;
  }).join('');
  // do lucro das lojas ao resultado do caixa
  const rentShare = sumOf(r, 'rent'), recon = [['Lucro das lojas', tot.profit]];
  if (r.gig) recon.push(['Bicos', r.gig]);
  for (const [k, v] of Object.entries(r.gx)) recon.push([k, -v]);
  const rd = rentShare - r.rentPaid;
  if (Math.abs(rd) >= .5) recon.push([r.rentPaid ? 'Aluguéis pagos hoje, menos a parte do dia já contada nas lojas' : 'Aluguel do dia contado nas lojas, mas pago só na segunda', rd]);
  const known = recon.reduce((n, [, v]) => n + v, 0), rest = r.cash - known;
  if (Math.abs(rest) >= 1) recon.push(['Outros', rest]);
  const best = rows.filter(o => o.active), loss = best.filter(o => o.profit < 0);
  return `${nav}
  <div class="stats3 big">
    <div class="stat"><span>Lucro das lojas</span><b class="${tot.profit < 0 ? 'neg' : 'pos'}">${U.short(tot.profit)}</b>${cmp}</div>
    <div class="stat"><span>Vendas</span><b>${U.short(tot.rev)}</b><small>margem ${String(tot.rev > 0 ? Math.round(tot.profit / tot.rev * 100) : 0).replace('-', '−')}%</small></div>
    <div class="stat"><span>Clientes</span><b>${U.num(tot.cust)}</b><small>${r.stores.length} ${plural(r.stores.length, 'loja', 'lojas')}</small></div>
  </div>
  <section class="card"><h3>Por loja</h3>
    <p class="small mute">Da mais lucrativa para a menos. Toque numa loja para ver as contas dela.${loss.length ? ` <b class="neg">${loss.length} ${plural(loss.length, 'loja fechou', 'lojas fecharam')} no prejuízo.</b>` : ''}</p>
    <ul class="list sumlist">${list}</ul>
  </section>
  <section class="card"><div class="row"><h3>Resultado no caixa</h3><b class="${r.cash < 0 ? 'neg' : 'pos'}">${M(r.cash)}</b></div>
    <ul class="list tight">${recon.map(([n, v], j) => `<li class="li"><span>${j ? n : `<b>${n}</b>`}</span><b class="${v < 0 ? 'neg' : ''}">${M(v)}</b></li>`).join('')}</ul>
    <p class="small mute">Nas lojas, o aluguel aparece dividido pelos 7 dias da semana, para dar para comparar um dia com o outro. No caixa, ele sai de uma vez na segunda-feira, junto com a moradia, os juros e os impostos.</p>
  </section>
  <p class="small mute">O jogo guarda o resumo dos últimos 14 dias.</p>`;
};
P.metas = () => {
  const st = S();
  const next = DZ.GOALS.find(g => !st.goals[g.id]);
  const list = DZ.GOALS.map(g => {
    const done = st.goals[g.id];
    const isNext = next && next.id === g.id;
    return `<li class="goal ${done ? 'done' : ''} ${isNext ? 'next' : ''}"><i>${done ? '✓' : ''}</i><div><b>${esc(g.t)}</b>${isNext || done ? `<small>${done ? `Concluída no dia ${done}` : esc(g.d)}</small>` : ''}</div></li>`;
  }).join('');
  const log = (st.log || []).filter(l => l.kind !== 'note').slice(0, 8).map(l => `<li class="li k-${l.kind}"><small>Dia ${U.day(l.t)} · ${U.clock(l.t)}</small><span>${esc(l.msg)}</span></li>`).join('');
  return `
  <section class="card"><h3>Metas</h3><ul class="goals">${list}</ul></section>
  <div class="stats3">
    <div class="stat"><span>Dias jogados</span><b>${U.day(st.t)}</b></div>
    <div class="stat"><span>Clientes</span><b>${U.num(st.stats.customers)}</b></div>
    <div class="stat"><span>Faturamento</span><b>${U.short(st.stats.revenue)}</b></div>
  </div>
  ${log ? `<section class="card"><h3>Últimas notícias</h3><ul class="list log">${log}</ul><div class="btns"><button class="btn small" data-a="openLog">Ver todos os avisos</button></div></section>` : ''}`;
};

const PERSON = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8z"/></svg>';
UI.adviceCard = s => {
  const st = S(), mgr = sim.mgrOf(s);
  if (!mgr) {
    const free = UI.freeMgr(s);
    return `<section class="card advice"><h3>Sugestões do gerente</h3>${free
      ? `<p class="small">${esc(free.g.name)}, gerente de ${esc(free.home.name)}, pode cuidar desta loja também, sem salário a mais.</p><div class="btns"><button class="btn small primary" data-a="cover" data-h="${free.home.id}" data-g="${free.g.id}" data-s="${s.id}" data-on="1">Pedir para cuidar desta loja</button></div>`
      : sim.mgrPts(s) >= sim.MGR_CAP ? `<p class="small mute">Contrate um gerente na aba Equipe. Uma loja ${sim.sizeF(s)} precisa de um gerente só para ela: ele calcula o estoque, faz os pedidos e sugere investimentos, como expositores para o que vende bem, caixas, mesas e decoração.</p>`
      : `<p class="small mute">Contrate um gerente na aba Equipe. Com um salário só, ele cuida de ${sim.MGR_RULE}: calcula o estoque, faz os pedidos e sugere investimentos, como expositores para o que vende bem, caixas, mesas e decoração.</p>`}</section>`;
  }
  const mhome = sim.mgrHome(mgr);
  const adv = sim.advice(s);
  const days = (s.hist || []).filter(h => h.sold).length;
  const items = adv.map(a => {
    const eq = a.eq || (a.item && (s.items.find(i => i.id === a.item) || {}).eq);
    const img = eq ? DZ.R.thumb(eq, s.biz, a.prod) : '';
    const short = a.cost && st.cash < a.cost;
    const off = short ? 'disabled' : '';
    const btns = a.act === 'buy'
      ? `<button class="btn small primary" data-a="advBuy" data-k="${a.id}" ${off}>Comprar e instalar · ${M(a.cost)}</button><button class="btn small" data-a="advPlace" data-k="${a.id}" ${off}>Escolher o lugar</button>`
      : a.act === 'repair' ? `<button class="btn small primary" data-a="advBuy" data-k="${a.id}" ${off}>Consertar · ${M(a.cost)}</button>`
      : `<button class="btn small primary" data-a="advHire" data-r="${a.role}">Ver candidatos</button>`;
    return `<li class="adv">${img ? `<img src="${img}" alt="">` : `<span class="advico">${PERSON}</span>`}<div><b>${esc(a.t)}</b><small>${esc(a.why)}</small>${a.gain ? `<small class="pos">Pode render uns ${M(a.gain)} a mais por dia.</small>` : ''}${short ? `<small class="neg">Faltam ${M(a.cost - st.cash)}.</small>` : ''}<div class="btns">${btns}<button class="btn small ghost" data-a="advSkip" data-k="${a.id}">Agora não</button></div></div></li>`;
  }).join('');
  return `<section class="card advice"><div class="row"><h3>Sugestões do gerente</h3><small class="mute">${esc(mgr.name)}${mhome && mhome !== s ? ` · de ${esc(mhome.name)}` : ''}</small></div>
    ${items ? `<ul class="advlist">${items}</ul>` : `<p class="small mute">${days ? 'Nada a sugerir agora: a loja está bem equipada para o movimento que tem.' : 'O gerente precisa de um dia completo de vendas para analisar a loja.'}</p>`}</section>`;
};
/* Um gerente do mesmo bairro com vaga para cuidar desta loja (para o botão "pedir para cuidar"). */
UI.freeMgr = s => {
  for (const home of S().stores) {
    const g = home.staff.find(e => e.role === 'gerente');
    if (g && sim.coverable(home, g).includes(s)) return { home, g };
  }
  return null;
};
/* Aba Equipe: de quais lojas o gerente cuida. */
UI.coverCard = s => {
  const own = s.staff.find(e => e.role === 'gerente');
  const dn = esc(DZ.dist(s.district).n);
  const rule = `Um gerente cuida de ${sim.MGR_RULE}.`;
  if (own) {
    const mine = sim.mgrStores(s, own), others = mine.slice(1);
    if (sim.mgrPts(s) >= sim.MGR_CAP) return `<section class="card"><h3>Lojas do gerente</h3><p class="small">${esc(own.name)} cuida só desta loja: uma loja ${sim.sizeF(s)} precisa de um gerente só para ela.</p></section>`;
    const left = sim.MGR_CAP - sim.mgrLoad(s, own);
    const room = left >= 3 ? 'ainda cabe 1 loja média ou pequena' : left >= 2 ? 'ainda cabe 1 loja pequena' : 'não cabe mais nenhuma loja';
    const can = sim.coverable(s, own);
    const blocked = S().stores.filter(o => o !== s && o.district === s.district && !mine.includes(o) && !can.includes(o) && !o.staff.some(e => e.role === 'gerente') && !sim.mgrOf(o));
    const size = o => sim.sizeF(o);
    const why = o => sim.mgrPts(o) >= sim.MGR_CAP ? 'precisa de gerente só para ela' : 'não cabe na capacidade dele';
    const li = others.map(o => `<li class="li"><div><b>${esc(o.name)}</b><small>loja ${size(o)}</small></div><button class="btn small ghost" data-a="cover" data-h="${s.id}" data-g="${own.id}" data-s="${o.id}" data-on="0">Parar de cuidar</button></li>`)
      .concat(can.map(o => `<li class="li"><div><b>${esc(o.name)}</b><small>loja ${size(o)} · sem gerente</small></div><button class="btn small" data-a="cover" data-h="${s.id}" data-g="${own.id}" data-s="${o.id}" data-on="1">Cuidar também</button></li>`))
      .concat(blocked.map(o => `<li class="li"><div><b class="mute">${esc(o.name)}</b><small>loja ${size(o)} · ${why(o)}</small></div></li>`)).join('');
    return `<section class="card"><div class="row"><h3>Lojas do gerente</h3><b>${mine.length} ${mine.length === 1 ? 'loja' : 'lojas'}</b></div>
      <p class="small">${esc(own.name)} cuida desta loja${others.length ? ` e de ${others.map(o => esc(o.name)).join(' e ')}` : ''}, com um salário só, e ${room}. Ele faz os pedidos e as sugestões de todas e deixa as equipes 10% mais rápidas. Se ele faltar, nenhuma delas recebe pedido naquela noite.</p>
      <p class="small mute">${rule}</p>
      ${li ? `<ul class="list">${li}</ul>` : `<p class="small mute">Abra outras lojas em ${dn} para ele cuidar também.</p>`}</section>`;
  }
  const g = sim.mgrOf(s);
  if (g) {
    const home = sim.mgrHome(g);
    return `<section class="card"><h3>Gerente</h3><p class="small">${esc(g.name)}, contratado em ${esc(home.name)}, também cuida desta loja: faz os pedidos, dá sugestões e deixa a equipe 10% mais rápida. O salário dele é dividido entre as lojas.</p>
      <div class="btns"><button class="btn small ghost" data-a="cover" data-h="${home.id}" data-g="${g.id}" data-s="${s.id}" data-on="0">Tirar desta loja</button></div></section>`;
  }
  const free = UI.freeMgr(s);
  if (free) return `<section class="card"><h3>Gerente</h3><p class="small">${esc(free.g.name)}, gerente de ${esc(free.home.name)}, pode cuidar desta loja também, sem salário a mais.</p>
    <div class="btns"><button class="btn small primary" data-a="cover" data-h="${free.home.id}" data-g="${free.g.id}" data-s="${s.id}" data-on="1">Pedir para cuidar desta loja</button></div></section>`;
  return sim.mgrPts(s) >= sim.MGR_CAP ? `<section class="card"><h3>Gerente</h3><p class="small mute">Uma loja ${sim.sizeF(s)} precisa de um gerente só para ela. Contrate um entre os candidatos abaixo.</p></section>` : '';
};
/* Quadro de horário: previsão de lucro das vendas por hora contra o custo da equipe por hora. */
UI.hoursChart = s => {
  const f = sim.hourForecast(s), H0 = 5, H1 = 24;
  const hrs = []; for (let h = H0; h < H1; h++) hrs.push(h);
  const max = Math.max(f.cost * 1.25, ...hrs.map(h => f.gp[h]), 1);
  const sel = UI.hourSel != null && UI.hourSel >= H0 && UI.hourSel < H1 ? UI.hourSel : null;
  const tip = h => `${h}h às ${h + 1}h: uns ${U.num(Math.round(f.cust[h]))} clientes por hora, lucro de uns ${M(f.gp[h])} nas vendas${f.cost ? `; a equipe custa ${M(f.cost)} por hora` : ''}.`;
  const bars = hrs.map(h => {
    const ok = f.gp[h] >= f.cost, open = h >= s.open && h < s.close;
    return `<button class="hb${ok ? ' ok' : ''}${open ? '' : ' off'}${sel === h ? ' sel' : ''}" data-a="hourTip" data-h="${h}" title="${esc(tip(h))}" aria-label="${esc(tip(h))}"><i style="height:${Math.max(2, f.gp[h] / max * 100).toFixed(1)}%"></i></button>`;
  }).join('');
  const line = f.cost ? `<div class="hline" style="bottom:${(f.cost / max * 100).toFixed(1)}%"></div>` : '';
  const ticks = hrs.map(h => `<small>${h % 3 === 0 ? h + 'h' : ''}</small>`).join('');
  let advice;
  if (!f.cost) advice = `<p class="small">Sem funcionários, as horas não custam salário, mas cansam você se estiver no caixa. Abra nas horas de barra mais alta.</p>`;
  else if (f.best && (f.best.o !== s.open || f.best.c !== s.close) && f.best.v - f.cur >= 10)
    advice = `<p class="small"><b>Sugestão:</b> abrir às ${f.best.o}h e fechar às ${f.best.c}h, uns <b>${M(f.best.v - f.cur)} a mais por dia</b> com a equipe de agora.</p><div class="btns"><button class="btn small primary" data-a="setHours" data-o="${f.best.o}" data-c="${f.best.c}">Usar ${f.best.o}h às ${f.best.c}h</button></div>`;
  else advice = `<p class="small">O horário atual já é o melhor para a equipe que você tem.</p>`;
  return `<div class="hchart" role="group" aria-label="Previsão de lucro das vendas por hora">
      <div class="hplot">${line}<div class="hbars">${bars}</div></div><div class="hticks">${ticks}</div></div>
    <p class="small hsel">${sel != null ? esc(tip(sel)) : 'Toque numa barra para ver a hora.'}</p>
    <p class="hleg small"><span><i class="ok"></i>vendas pagam a equipe</span><span><i></i>não pagam</span><span><i class="off"></i>loja fechada</span>${f.cost ? `<span><i class="dash"></i>custo da equipe: ${M(f.cost)} por hora</span>` : ''}</p>
    ${advice}
    <p class="small mute">Previsão de um dia típico desta estação (média da semana, sem clima nem eventos), com a reputação, os preços e a equipe de agora${f.est ? '. Ainda sem vendas: o lucro por cliente é estimado pelos preços' : ''}. Funcionários recebem por hora aberta.</p>`;
};
UI.shortLine = s => {
  const sh = s.short;
  if (!sh || U.day(S().t) - sh.day > 1 || !sim.mgrOf(s)) return '';
  const off = sim.offered(s);
  const dead = Object.keys(s.storage).reduce((n, p) => n + (off.has(p) ? 0 : s.storage[p] || 0), 0);
  const parts = sh.items.map(([p, q]) => `${esc(DZ.PRODUCTS[p].n)} (faltaram ${q} un.)`);
  const list = parts.length > 1 ? parts.slice(0, -1).join(', ') + ' e ' + parts[parts.length - 1] : parts[0];
  return `<p class="small warnline">${sh.why === 'cash'
    ? `No último pedido faltou dinheiro: ficaram de fora ${list}.`
    : `No último pedido não coube tudo no depósito e nos expositores, e o gerente dividiu o espaço entre os produtos: ficaram de fora ${list}.${dead ? ` Produtos sem expositor ocupam ${dead} un. do depósito.` : ''} Mais um expositor dos produtos que ficaram de fora (o que está nele não ocupa o depósito), um ponto maior ou menos tipos de produto resolvem.`}</p>`;
};
UI.mgrLine = (s, p) => {
  const avg = sim.avgSold(s, p), dry = sim.avgDry(s, p), t = sim.target(s, p);
  const why = avg == null ? 'Ainda sem vendas para analisar: enche o expositor e guarda uma reserva.'
    : `Vende uns ${U.num(Math.round(avg))} por dia${dry >= 1 ? ` e faltou para uns ${U.num(Math.round(dry))} clientes` : ''}. Ele deixa o expositor cheio e uma reserva para o dia seguinte.`;
  return `<p class="small mgrline">O gerente mantém uns <b>${t} un.</b> entre expositor, depósito e pedidos. <span class="mute">${why}</span></p>`;
};
P.loja = s => {
  const st = S(), B = DZ.BIZ[s.biz], d = DZ.dist(s.district), t = s.today;
  const open = sim.isOpen(s, st.t);
  const ready = sim.readiness(s);
  const sat = t.satN ? t.satSum / t.satN : null;
  const tr = sim.traffic(s);
  const day0 = Math.floor(st.t / 1440) * 1440;
  let fc = 0;
  for (let h = s.open; h < s.close; h++) fc += sim.traffic(s, day0 + h * 60 + 30).rate;
  const regs = sim.registers(s);
  const atReg = regs.map((r, i) => `<li class="li"><span>Caixa ${i + 1}</span><b>${r._staff ? (r._staff.player ? 'Você' : esc((s.staff.find(e => e.id === r._staff.emp) || {}).name || '')) : '<span class="neg">Ninguém</span>'}</b><small>${(r._q || []).length} na fila</small></li>`).join('');
  const dispCap = s.items.reduce((n, i) => n + (i.prod ? DZ.EQUIP[i.eq].cap : 0), 0);
  const dispNow = s.items.reduce((n, i) => n + (i.prod ? i.stock : 0), 0);
  const fac = [['Base do ponto', tr.base, 'por hora'], ['Horário', tr.hour], ['Procura no bairro', tr.dem], ['Reputação', tr.rep], ['Variedade', tr.variety], ['Concorrência', tr.comp], ['Clima e estação', tr.wx], ['Marketing', tr.mkt], ['Evento', tr.ev]];
  const facHtml = fac.map(([n, v, u], i) => `<div class="bar"><span>${n}</span><div class="track"><i class="${v < 1 && i ? 'neg' : ''}" style="width:${pct(i ? v : v / 20, i ? 2 : 1)}"></i></div><small>${i ? x2(v) : v.toFixed(1).replace('.', ',') + ' ' + u}</small></div>`).join('');
  const hist = (s.hist || []).slice(-7);
  const hopts = (a, b, v) => { let o = ''; for (let h = a; h <= b; h++) o += `<option value="${h}" ${h === v ? 'selected' : ''}>${h}h</option>`; return o; };
  return `
  <section class="card hero" style="--c:${B.awn}">
    <div class="row"><div><h2>${esc(s.name)}</h2><p class="mute">${esc(B.n)} · ${esc(d.n)} · ${DZ.SIZES[s.size].n.toLowerCase()} ${s.w}×${s.h}</p></div><div class="starsbig" title="Reputação ${Math.round(s.rep)}">${U.stars(s.rep)}</div></div>
    <div class="btns">
      ${s.active ? `<button class="btn" data-a="toggleActive">Fechar as portas</button>` : `<button class="btn primary" data-a="toggleActive">Abrir as portas</button>`}
      ${st.player.reg === s.id ? '<button class="btn" data-a="stopWork">Sair do caixa</button>' : `<button class="btn ${regs.length && !regs.some(r => r._staff) ? 'hot' : ''}" data-a="work" ${st.player.busy ? 'disabled' : ''}>Assumir o caixa</button>`}
    </div>
    <p class="small">${open ? 'Aberta agora' : s.active ? `Fechada agora · abre às ${s.open}h` : 'Portas fechadas: monte a loja e abra quando estiver pronta.'}</p>
  </section>
  ${ready.some(r => !r.ok) ? `<section class="card warn"><h3>Antes de abrir</h3><ul class="check">${ready.map(r => `<li class="${r.ok ? 'ok' : ''}"><i>${r.ok ? '✓' : ''}</i>${r.t}</li>`).join('')}</ul></section>` : ''}
  <div class="stats3">
    <div class="stat"><span>Vendas hoje</span><b>${M(t.rev)}</b></div>
    <div class="stat"><span>Clientes</span><b>${t.cust}</b><small>${t.lost} saíram sem comprar</small></div>
    <div class="stat"><span>Satisfação</span><b>${sat == null ? '–' : Math.round(sat)}</b><small>reputação ${Math.round(s.rep)}</small></div>
  </div>
  ${UI.adviceCard(s)}
  <section class="card">
    <div class="row"><h3>Limpeza</h3><b>${Math.round(s.clean)}%</b></div>${meter(s.clean, 100, s.clean < 50 ? 'bad' : 'ok')}
    <div class="row"><h3>Expositores</h3><b>${dispNow} / ${dispCap}</b></div>${meter(dispNow, Math.max(1, dispCap), 'gold')}
    <div class="btns"><button class="btn small" data-a="clean">Limpar (−8 energia)</button><button class="btn small" data-a="restock">Repor expositores (−4 energia)</button></div>
  </section>
  ${regs.length ? `<section class="card"><h3>Caixas</h3><ul class="list tight">${atReg}</ul></section>` : ''}
  <section class="card"><div class="row"><h3>Movimento</h3><b>${tr.rate.toFixed(1).replace('.', ',')} clientes/h</b></div>
    <p class="small mute">Previsão para hoje: cerca de ${Math.round(fc)} clientes no horário de funcionamento.</p><div class="bars">${facHtml}</div></section>
  <section class="card"><h3>Horário de funcionamento</h3>
    <div class="row2"><label class="field">Abre<select id="h-open" data-c="open">${hopts(5, 12, s.open)}</select></label><label class="field">Fecha<select id="h-close" data-c="close">${hopts(14, 24, s.close)}</select></label></div>
    ${UI.hoursChart(s)}</section>
  ${hist.length ? `<section class="card"><h3>Faturamento por dia</h3>${chart(hist.map(h => h.rev), hist.map((h, i) => U.day(st.t) - hist.length + i), hist.map(h => M(h.rev)))}</section>` : ''}
  <section class="card"><h3>Imóvel</h3>
    <p class="small">${s.owned ? 'O imóvel é seu: sem aluguel.' : `Aluguel de ${M(s.rent)} por semana. Caução de ${M(s.deposit)} devolvida ao encerrar.`}</p>
    <div class="btns">${s.owned ? '' : `<button class="btn small" data-a="buyProp">Comprar o imóvel por ${U.short(s.price)}</button>`}<button class="btn small danger" data-a="closeStore">${s.owned ? 'Vender e fechar' : 'Encerrar contrato'}</button></div>
  </section>`;
};

P.montar = s => {
  const st = S(), B = DZ.BIZ[s.biz];
  const it = UI.selItem && s.items.find(i => i.id === UI.selItem);
  let sel = '';
  if (it) {
    const e = DZ.EQUIP[it.eq];
    const opts = (e.holds || []).filter(p => B.prods[p]);
    sel = `<section class="card selcard"><div class="row"><h3>${esc(e.n)}</h3><button class="btn small ghost" data-a="deselect">Fechar</button></div>
      ${opts.length ? `<label class="field">Produto exposto<select id="it-prod" data-c="assign">${opts.map(p => `<option value="${p}" ${p === it.prod ? 'selected' : ''}>${esc(DZ.PRODUCTS[p].n)}</option>`).join('')}</select></label>
      <div class="row"><span>Nas prateleiras</span><b>${it.stock} / ${e.cap}</b></div>${meter(it.stock, e.cap, 'gold')}` : `<p class="small">${esc(e.d || '')}</p>`}
      ${it.broken ? `<p class="neg small">Quebrado: clientes não conseguem pegar produtos aqui.</p>` : ''}
      <div class="btns">${it.broken ? `<button class="btn small primary" data-a="repair">Consertar por ${M(Math.round(e.p * .15))}</button>` : ''}<button class="btn small" data-a="moveItem">Mover</button><button class="btn small danger" data-a="sellItem">Vender por ${M(e.p * .5)}</button></div></section>`;
  }
  const list = Object.entries(DZ.EQUIP).filter(([k, e]) => {
    if (e.only && !e.only.includes(s.biz)) return false;
    if (e.kind === 'display') return e.holds.some(p => B.prods[p]);
    if (e.kind === 'table') return B.food || s.biz === 'livraria';
    return true;
  }).map(([k, e]) => {
    const holds = e.holds ? e.holds.filter(p => B.prods[p]).map(p => DZ.PRODUCTS[p].n).join(', ') : (e.d || '');
    const img = DZ.R.thumb(k, s.biz);
    const on = UI.place && UI.place.eq === k && !UI.place.move;
    return `<button class="eq ${on ? 'on' : ''}" data-a="pick" data-e="${k}" ${st.cash < e.p ? 'disabled' : ''}>
      ${img ? `<img src="${img}" alt="">` : ''}<span><b>${esc(e.n)}</b><small>${esc(holds)}${e.cap ? ` · ${e.cap} un.` : ''}</small></span><em>${M(e.p)}</em></button>`;
  }).join('');
  const amb = sim.ambience(s);
  return `${sel}
  <section class="card"><h3>Montar a loja</h3><p class="small">Escolha um item e clique na planta da loja para posicionar. Clique num item já colocado para trocar o produto, mover ou vender. Deixe sempre um caminho livre até a porta.</p>
  <div class="row"><span class="small">Ambiente (decoração)</span><b>${amb < .5 ? 'Sem graça' : amb < 1.5 ? 'Agradável' : amb < 3 ? 'Charmoso' : 'Encantador'}</b></div>${meter(Math.min(amb, 5.6), 5.6, 'gold')}</section>
  <div class="eqlist">${list}</div>`;
};

P.estoque = s => {
  const st = S(), B = DZ.BIZ[s.biz];
  const cap = DZ.SIZES[s.size].cap, used = sim.storageUsed(s);
  const off = sim.offered(s);
  const mgr = !!sim.mgrOf(s);
  const rep = s.staff.some(e => e.role === 'repositor');
  const pend = {};
  for (const o of s.pending) pend[o.p] = (pend[o.p] || 0) + o.q;
  const cards = Object.keys(B.prods).map(p => {
    const pr = DZ.PRODUCTS[p];
    const has = off.has(p);
    const unit = sim.unitCost(s, p);
    const fair = sim.fair(s, p);
    const price = s.prices[p];
    const margin = Math.round((1 - pr.c / price) * 100);
    const need = Object.entries(DZ.EQUIP).filter(([, e]) => e.holds && e.holds.includes(p)).map(([, e]) => e.n).join(' ou ');
    const sug = Math.max(10, Math.ceil((sim.dispCap(s, p) * 1.2 - sim.dispStock(s, p) - (s.storage[p] || 0)) / 10) * 10);
    const q = UI.qty[s.id + p] || sug;
    const promo = st.event && st.event.id === 'promo' && st.event.prod === p;
    return `<article class="prod ${has ? '' : 'off'}">
      <header><i style="background:${pr.col}"></i><b>${esc(pr.n)}</b>${promo ? '<span class="tag hot">Promoção −30%</span>' : ''}</header>
      ${has ? `<div class="nums"><span>Expositor <b>${sim.dispStock(s, p)}/${sim.dispCap(s, p)}</b></span><span>Depósito <b>${s.storage[p] || 0}</b></span>${pend[p] ? `<span>Chegando <b>${pend[p]}</b></span>` : ''}</div>` : `<p class="small mute">Fora dos expositores. Instale ${esc(need)} ou troque o produto de um expositor na aba Montar.${s.storage[p] ? ` Há <b>${s.storage[p]} un.</b> paradas no depósito, ocupando espaço.` : ''}</p>`}
      <div class="row2">
        <label class="field">Preço de venda<input id="pr-${p}" type="number" inputmode="decimal" min="0.5" step="0.5" value="${price}" data-c="price" data-p="${p}"></label>
        <div class="small pinfo">Custo ${M(unit)} · margem ${margin}%<br>Preço justo aqui: ${M(fair)}</div>
      </div>
      ${has ? `<div class="row2 order">
        <label class="field">Quantidade<input id="q-${p}" type="number" inputmode="numeric" min="1" step="10" value="${q}" data-c="qty" data-p="${p}"></label>
        <div class="btns"><button class="btn small" data-a="order" data-p="${p}">Pedir · ${M(unit * q)}<small>chega 6h</small></button><button class="btn small hot" data-a="order" data-p="${p}" data-x="1">Expresso · ${M(unit * q * 1.3)}<small>agora</small></button></div>
      </div>
      ${mgr ? UI.mgrLine(s, p) : ''}` : ''}
    </article>`;
  }).join('');
  return `
  <section class="card"><div class="row"><h3>Depósito</h3><b>${used} / ${cap} un.</b></div>${meter(used, cap, used > cap * .9 ? 'bad' : 'gold')}
    <p class="small">As entregas enchem primeiro os expositores; o que sobra fica no depósito. ${rep ? 'Durante o dia, seu repositor leva o estoque do depósito para os expositores.' : 'Sem repositor, durante o dia você precisa repor os expositores.'} ${mgr ? 'O gerente calcula quanto manter de cada produto pelas vendas dos últimos dias e faz os pedidos sozinho às 21h.' : 'Um gerente calcula o estoque pelas vendas e faz os pedidos sozinho.'}</p>
    ${UI.shortLine(s)}
    ${rep ? '' : '<div class="btns"><button class="btn small primary" data-a="restock">Repor expositores (−4 energia)</button></div>'}
  </section>
  <p class="small mute pad">Clientes acima do preço justo compram menos; abaixo dele saem mais felizes.</p>
  <div class="prods">${cards}</div>`;
};

P.equipe = s => {
  const st = S();
  const hours = Math.max(0, s.close - s.open);
  const daily = s.staff.reduce((n, e) => n + e.wage * hours, 0);
  const staff = s.staff.map(e => `<li class="li emp"><div><b>${esc(e.name)}</b><small>${esc(DZ.ROLES[e.role].n)} · ${'★'.repeat(e.skill)}${'☆'.repeat(5 - e.skill)}${e.trait ? ' · ' + esc(DZ.TRAITS[e.trait].n) : ''}${e.absent ? ' · <span class="neg">faltou hoje</span>' : e.sub ? ' · faltou hoje, temporário do RH no lugar' : ''}${sim.absCount(e) ? ` · ${sim.absCount(e)} ${sim.absCount(e) > 1 ? 'faltas' : 'falta'} em 14 dias` : ''}</small></div>
    <div class="end"><span>${M(e.wage)}/h</span>${st.hr && e.role !== 'gerente' ? `<button class="btn small ghost" data-a="hrSwap" data-id="${e.id}" title="O RH demite e contrata outra pessoa para a mesma função">Trocar</button>` : ''}<button class="btn small ghost" data-a="fire" data-id="${e.id}">Demitir</button></div></li>`).join('');
  const regs = sim.registers(s).length;
  const cashiers = s.staff.filter(e => e.role === 'caixa').length;
  const cover = UI.coverCard(s);
  const want = UI.hireRole;
  const list = want ? st.candidates.filter(c => c.role === want).concat(st.candidates.filter(c => c.role !== want)) : st.candidates;
  const cands = list.map(c => `<li class="li emp${c.role === want ? ' want' : ''}"><div><b>${esc(c.name)}</b><small>${esc(DZ.ROLES[c.role].n)} · ${'★'.repeat(c.skill)}${'☆'.repeat(5 - c.skill)}${c.trait ? ' · ' + esc(DZ.TRAITS[c.trait].n) + ': ' + esc(DZ.TRAITS[c.trait].d) : ''}</small></div>
    <div class="end"><span>${M(c.wage)}/h</span><button class="btn small primary" data-a="hire" data-id="${c.id}">Contratar</button></div></li>`).join('');
  return `
  <section class="card"><div class="row"><h3>Sua equipe</h3><b>${s.staff.length} / ${sim.maxStaff(s)}</b></div>
    ${staff ? `<ul class="list">${staff}</ul>` : '<p class="small mute">Ninguém contratado ainda. Enquanto isso, é você no caixa.</p>'}
    <p class="small">Folha estimada: <b>${M(daily)}</b> por dia (${hours}h abertas)${s.staff.some(e => e.role === 'gerente') ? '; o salário do gerente é dividido entre as lojas que ele cuida' : ''}. ${cashiers > regs ? `<span class="neg">Há mais atendentes (${cashiers}) do que caixas (${regs}).</span>` : ''} Demitir custa 8 horas de salário.</p></section>
  ${cover}
  ${UI.hrCard()}
  <section class="card"><h3>Candidatos de hoje</h3><p class="small mute">Novos candidatos chegam toda meia-noite.</p>
    <div class="roles">${Object.values(DZ.ROLES).map(r => `<p class="small"><b>${esc(r.n)}:</b> ${esc(r.d)}</p>`).join('')}</div>
    <ul class="list">${cands || '<li class="small mute">Ninguém procurando emprego agora.</li>'}</ul></section>`;
};

/* RH do grupo: aparece na aba Equipe de todas as lojas */
UI.hrCard = () => {
  const st = S(), hr = st.hr, n = st.stores.length;
  const what = `cobre as faltas com temporários da agência (custam ${String(sim.TEMP_X).replace('.', ',')}× o salário de quem faltou, que não recebe), contrata quando falta gente numa loja e troca quem falta demais. Se você quiser, também demite atendente que sobra`;
  if (!hr) return `<section class="card"><div class="row"><h3>RH do grupo</h3><b>${M(sim.HR_WAGE)}/dia</b></div>
    <p class="small">Um RH para todas as lojas: ${what}. Também pode faltar.</p>
    ${n < sim.HR_MIN ? `<p class="small mute">Libera com ${sim.HR_MIN} lojas (você tem ${n}).</p>`
      : `<p class="small mute">Com ${n} lojas, sai a uns US$ ${U.num(Math.round(sim.HR_WAGE / n))} por loja por dia.</p><div class="btns"><button class="btn small primary" data-a="hrHire">Contratar RH</button></div>`}</section>`;
  const subs = st.stores.reduce((m, s) => m + s.staff.filter(e => e.sub).length, 0);
  const now = hr.absent ? '<span class="neg">Faltou hoje: ninguém cobre as faltas nem contrata.</span>' : subs ? `Hoje: ${subs} ${subs > 1 ? 'temporários' : 'temporário'} no lugar de quem faltou.` : 'Hoje: ninguém faltou.';
  const opt = (k, txt) => `<label class="toggle"><input type="checkbox" data-c="hrOpt" data-k="${k}" ${hr.opts[k] ? 'checked' : ''}><span>${txt}</span></label>`;
  const log = hr.log.slice(0, 5).map(l => `<li class="li"><span class="small"><b>Dia ${l.d}:</b> ${esc(l.t)}</span></li>`).join('');
  return `<section class="card"><div class="row"><h3>RH do grupo</h3><b>${M(sim.HR_WAGE)}/dia</b></div>
    <p class="small"><b>${esc(hr.name)}</b> cuida das ${n} lojas: ${what}. ${now}</p>
    <div class="opts">${opt('cover', 'Cobrir faltas com temporários')}${opt('hire', 'Contratar quando faltar gente numa loja')}${opt('swap', 'Trocar quem falta demais')}${opt('trim', 'Demitir atendente que sobra (sem pôr outro no lugar)')}</div>
    ${log ? `<p class="small mute" style="margin:10px 0 0">Últimas ações</p><ul class="list tight">${log}</ul>` : ''}
    <div class="btns"><button class="btn small ghost" data-a="hrFire">Demitir RH</button></div></section>`;
};
P.marketing = s => {
  const st = S(), lvl = DZ.level().n;
  const act = s.mkt.map(m => `<li class="li"><span>${esc(DZ.MKT[m.k].n)}</span><b>${m.days} ${m.days === 1 ? 'dia' : 'dias'}</b></li>`).join('');
  const opts = Object.entries(DZ.MKT).map(([k, m]) => {
    const lock = lvl < m.lvl;
    const running = s.mkt.some(x => x.k === k);
    return `<li class="li mk"><div><b>${esc(m.n)}</b><small>+${Math.round((m.m - 1) * 100)}% de movimento · ${M(m.cost)} por dia${lock ? ` · nível ${m.lvl}` : ''}</small></div>
      <div class="end btns">${[3, 7, 14].map(dd => `<button class="btn small" data-a="mkt" data-k="${k}" data-d="${dd}" ${lock ? 'disabled' : ''}>${running ? '+' : ''}${dd} dias</button>`).join('')}</div></li>`;
  }).join('');
  return `
  <section class="card"><div class="row"><h3>Campanhas ativas</h3><b>${x2(sim.mktMult(s))}</b></div>${act ? `<ul class="list tight">${act}</ul>` : '<p class="small mute">Nenhuma campanha rodando.</p>'}</section>
  <section class="card"><h3>Anunciar ${esc(s.name)}</h3><p class="small mute">O custo é cobrado por dia, a partir de hoje. Campanhas somam efeito até ×2,6.</p><ul class="list">${opts}</ul></section>`;
};

/* =================== AÇÕES =================== */
const fail = msg => { if (msg && typeof msg === 'string') UI.toast(msg, 'bad'); return !!msg; };
UI.go = (view, id) => {
  const st = S();
  UI.place = null; UI.selItem = null;
  if (view === 'store') { st.view = 'store'; st.sel = id; st.tab = 'loja'; }
  else { st.view = 'city'; st.sel = null; if (!CITY_TABS.some(([k]) => k === st.tab)) st.tab = 'imoveis'; }
  UI.render(true);
};
UI.placeCheck = (s, x, y) => {
  const P2 = UI.place;
  if (!P2) return 'x';
  const why = sim.canPlace(s, P2.eq, x, y, P2.move);
  if (why) return why;
  if (!P2.move && S().cash < DZ.EQUIP[P2.eq].p) return 'Dinheiro insuficiente.';
  return null;
};
UI.clickStore = (s, cx, cy) => {
  if (UI.place) {
    const e = DZ.EQUIP[UI.place.eq];
    const x = cx - Math.floor((e.w - 1) / 2), y = cy;
    if (UI.place.move) {
      const it = s.items.find(i => i.id === UI.place.move);
      if (!it || fail(sim.move(s, it, x, y))) return;
      UI.place = null; UI.selItem = it.id;
    } else if (UI.place.adv) {
      if (fail(sim.takeAdvice(s, UI.place.adv, [x, y]))) return;
      UI.toast(`${e.n} instalado(a).`, 'good');
      UI.place = null;
    } else {
      if (fail(sim.place(s, UI.place.eq, x, y))) return;
      if (S().cash < e.p) UI.place = null;
    }
    UI.render(true);
    return;
  }
  const it = sim.itemAt(s, cx, cy);
  UI.selItem = it ? it.id : null;
  if (it) S().tab = 'montar';
  UI.render(true);
};
UI.clickCity = did => {
  const st = S();
  if (!did) return;
  st.citySel = did;
  st.tab = 'imoveis';
  UI.render(true);
};

const A = {
  tab: d => { S().tab = d.t; UI.render(true); $('pane').scrollTop = 0; },
  hrSwap: d => { const s = cur(); UI.toast(sim.hrSwap(s, +d.id), 'bad'); UI.render(true); },
  hrHire: () => { UI.toast(sim.hireHR(), 'bad'); if (S().hr) UI.toast(`${S().hr.name} é o RH do grupo.`, 'good'); UI.render(true); },
  hrFire: () => UI.modal(`<h2>Demitir ${esc(S().hr.name)}, do RH?</h2><p>Custa ${M(sim.HR_WAGE)} (um dia de salário). As faltas, contratações e trocas voltam a ficar com você.</p>
      <div class="btns"><button class="btn" data-a="closeModal">Manter</button><button class="btn danger" data-a="hrFireOk">Demitir</button></div>`),
  hrFireOk: () => { const n = S().hr.name; UI.close(); sim.fireHR(); UI.toast(`${n} saiu do RH.`, 'info'); UI.render(true); },
  sumNav: d => { UI.sumIdx = +d.v; UI.render(true); },
  sumOpen: d => { const o = UI.sumOpen || (UI.sumOpen = new Set()), id = +d.id; if (o.has(id)) o.delete(id); else o.add(id); UI.render(true); },
  openResumo: () => { const st = S(); UI.sumIdx = null; st.tab = 'resumo'; UI.render(true); $('pane').scrollTop = 0; },
  city: () => UI.go('city'),
  store: d => UI.go('store', +d.id),
  newbiz: () => { UI.go('city'); S().tab = 'imoveis'; UI.render(true); },
  speed: d => { S().speed = +d.s; },
  district: d => { S().citySel = d.d; UI.render(true); },
  rent: (d) => { UI.rent = { did: S().citySel, lid: +d.l, biz: null, name: '' }; UI.modal(UI.rentModal()); },
  pickBiz: d => {
    const inp = $('biz-name');
    const typed = inp && inp.value.trim();
    const auto = UI.rent.biz && DZ.BIZ[UI.rent.biz].names.includes(typed);
    UI.rent.biz = d.b;
    UI.rent.name = !typed || auto ? U.pick(DZ.BIZ[d.b].names) : typed;
    UI.modal(UI.rentModal());
  },
  doRent: () => {
    const R = UI.rent;
    const name = $('biz-name') ? $('biz-name').value : '';
    const s = sim.rent(R.did, R.lid, R.biz, name);
    if (typeof s === 'string') { UI.toast(s, 'bad'); return; }
    UI.close();
    UI.go('store', s.id);
    S().tab = 'montar';
    UI.render(true);
    UI.toast(`${s.name} é sua! Monte a loja: comece por um balcão com caixa e expositores.`, 'good');
  },
  closeModal: () => UI.close(),
  pick: d => { UI.place = { eq: d.e }; UI.selItem = null; UI.render(true); },
  cancelPlace: () => { UI.place = null; UI.render(true); },
  deselect: () => { UI.selItem = null; UI.render(true); },
  moveItem: () => { const s = cur(), it = s && s.items.find(i => i.id === UI.selItem); if (it) { UI.place = { eq: it.eq, move: it.id }; UI.render(true); } },
  sellItem: () => { const s = cur(), it = s && s.items.find(i => i.id === UI.selItem); if (it) { sim.sell(s, it); UI.selItem = null; UI.render(true); } },
  repair: () => { const s = cur(), it = s && s.items.find(i => i.id === UI.selItem); if (it && !fail(sim.repair(s, it))) UI.render(true); },
  order: d => {
    const s = cur();
    const q = +($('q-' + d.p) || {}).value || 0;
    if (fail(sim.order(s, d.p, q, !!d.x))) return;
    UI.toast(d.x ? `${q} un. de ${DZ.PRODUCTS[d.p].n} no depósito.` : `Pedido feito: ${DZ.PRODUCTS[d.p].n} chega às 6h.`, 'good');
    UI.render(true);
  },
  restock: () => { const s = cur(); if (!fail(sim.restockNow(s))) { UI.toast('Expositores abastecidos.', 'good'); UI.render(true); } },
  clean: () => { const s = cur(); if (!fail(sim.cleanNow(s))) { UI.toast('Loja limpinha.', 'good'); UI.render(true); } },
  work: () => { const s = cur(); if (!fail(sim.work(s))) { UI.toast(`Você está no caixa de ${s.name}.`, 'good'); UI.render(true); } },
  stopWork: () => { S().player.reg = null; UI.render(true); },
  toggleActive: () => {
    const s = cur();
    s.active = !s.active;
    if (s.active) {
      const bad = sim.readiness(s).filter(r => !r.ok);
      UI.toast(bad.length ? `Portas abertas, mas falta: ${bad.map(r => r.t.toLowerCase()).join('; ')}.` : `${s.name} está de portas abertas!`, bad.length ? 'bad' : 'good');
    }
    UI.render(true);
  },
  hourTip: d => { UI.hourSel = UI.hourSel === +d.h ? null : +d.h; UI.render(true); },
  setHours: d => {
    const s = cur();
    if (!s) return;
    s.open = +d.o; s.close = +d.c;
    UI.toast(`${s.name} agora abre às ${s.open}h e fecha às ${s.close}h.`, 'good');
    UI.render(true);
  },
  cover: d => {
    const st = S(), home = st.stores.find(o => o.id === +d.h), o = st.stores.find(x => x.id === +d.s);
    if (!home || !o || fail(sim.setCover(home, +d.g, +d.s, d.on === '1'))) return;
    UI.toast(d.on === '1' ? `O gerente agora também cuida de ${o.name}.` : `O gerente parou de cuidar de ${o.name}.`, 'good');
    UI.render(true);
  },
  hire: d => { const s = cur(); if (!fail(sim.hire(+d.id, s))) { UI.toast('Contratado! Começa já no horário de funcionamento.', 'good'); UI.render(true); } },
  fire: d => { const s = cur(); sim.fire(s, +d.id); UI.render(true); },
  mkt: d => { const s = cur(); if (!fail(sim.campaign(s, d.k, +d.d))) { UI.toast(`${DZ.MKT[d.k].n}: campanha no ar.`, 'good'); UI.render(true); } },
  gig: d => { if (!fail(sim.gig(d.g))) UI.render(true); },
  sleep: () => { if (!fail(sim.sleep())) UI.render(true); },
  home: d => { if (!fail(sim.moveHome(d.h))) { UI.toast('Mudança feita!', 'good'); UI.render(true); } },
  loan: d => { if (!fail(sim.loan(+d.v))) { UI.toast(`Empréstimo de ${M(+d.v)} liberado.`, 'good'); UI.render(true); } },
  repay: d => { if (!fail(sim.repay(+d.v))) UI.render(true); },
  buyProp: () => {
    const s = cur();
    UI.modal(`<h2>Comprar o imóvel de ${esc(s.name)}?</h2><p>Preço: <b>${M(s.price)}</b>. A caução de ${M(s.deposit)} entra no pagamento. Sem aluguel daqui pra frente, e o imóvel conta no seu patrimônio.</p>
      <div class="btns"><button class="btn" data-a="closeModal">Agora não</button><button class="btn primary" data-a="confirmBuy">Comprar</button></div>`);
  },
  confirmBuy: () => { const s = cur(); UI.close(); if (!fail(sim.buyProperty(s))) UI.toast(`O imóvel de ${s.name} agora é seu!`, 'goal'); UI.render(true); },
  closeStore: () => {
    const s = cur();
    let back = s.owned ? s.price * .9 : s.deposit;
    for (const it of s.items) back += DZ.EQUIP[it.eq].p * .5 + (it.prod ? it.stock * DZ.PRODUCTS[it.prod].c * .5 : 0);
    for (const p in s.storage) back += s.storage[p] * DZ.PRODUCTS[p].c * .5;
    UI.modal(`<h2>Fechar ${esc(s.name)}?</h2><p>Os equipamentos e o estoque são vendidos pela metade do preço${s.owned ? ' e o imóvel por 90% do valor' : ' e a caução é devolvida'}. Você recebe cerca de <b>${M(back)}</b>. A equipe é dispensada.</p>
      <div class="btns"><button class="btn" data-a="closeModal">Manter aberta</button><button class="btn danger" data-a="confirmClose">Fechar negócio</button></div>`);
  },
  confirmClose: () => { const s = cur(); UI.close(); const v = sim.closeStore(s); UI.toast(`${s.name} fechou. Você recebeu ${M(v)}.`, 'info'); UI.go('city'); },
  menu: () => UI.modal(`<h2>Menu</h2><p class="small">O jogo salva sozinho todo dia, neste navegador.</p>
    <div class="btns col"><button class="btn primary" data-a="closeModal">Continuar</button><button class="btn" data-a="help">Como jogar</button><button class="btn" data-a="save">Salvar agora</button><button class="btn danger" data-a="askNew">Novo jogo</button></div>`),
  openLog: () => { UI._readBefore = S().logRead || 0; UI.logFilter = 'all'; UI.logModal(); },
  logFilter: d => { UI.logFilter = d.f; UI.logModal(); },
  toastClose: (d, b) => { const t = b.closest('.toast'); if (t) t.remove(); },
  advBuy: d => {
    const s = cur(), a = s && sim.advice(s).find(x => x.id === d.k);
    if (!a || fail(sim.takeAdvice(s, a.id))) return;
    UI.toast(a.act === 'repair' ? 'Consertado!' : `${DZ.EQUIP[a.eq].n} comprado(a) e instalado(a).${a.eq === 'caixa' ? ' Contrate um atendente para ele.' : ''}`, 'good');
    UI.render(true);
  },
  advPlace: d => {
    const s = cur(), a = s && sim.advice(s).find(x => x.id === d.k);
    if (!a) return;
    UI.place = { eq: a.eq, adv: a.id }; UI.selItem = null;
    UI.toast('Toque na planta da loja para escolher o lugar.', 'info');
    UI.render(true);
  },
  advSkip: d => { const s = cur(); if (s) { sim.skipAdvice(s, d.k); UI.render(true); } },
  advHire: d => { UI.hireRole = d.r; S().tab = 'equipe'; UI.render(true); },
  save: () => { UI.close(); UI.toast(DZ.save() ? 'Jogo salvo.' : 'Este navegador não permite salvar.', 'info'); },
  askNew: () => UI.modal(`<h2>Começar do zero?</h2><p>Todo o progresso atual será apagado.</p><div class="btns"><button class="btn" data-a="closeModal">Cancelar</button><button class="btn danger" data-a="confirmNew">Apagar e recomeçar</button></div>`),
  confirmNew: () => { DZ.wipe(); DZ.newGame(); UI.place = null; UI.selItem = null; UI.close(); UI.ticker(); UI.welcome(); },
  help: () => UI.help(),
  startGame: () => { S().seen.welcome = true; UI.close(); },
};
UI.welcome = () => UI.modal(`<h2>Bem-vindo a Nova York</h2>
  <p>Você desembarcou na cidade com <b>US$ 4.000</b>, um quarto dividido no Queens e um sonho: construir um império do zero até virar <b>magnata</b>, com US$ 1 milhão de patrimônio.</p>
  <ul class="steps">
    <li><b>Junte dinheiro</b> com bicos (aba Você) ou um empréstimo (Finanças).</li>
    <li><b>Alugue um ponto</b> em Imóveis. Uma bodega no Queens é um ótimo começo.</li>
    <li><b>Monte a loja</b>: balcão com caixa, expositores e um pouco de decoração.</li>
    <li><b>Compre estoque</b>, reponha os expositores, abra as portas e atenda o caixa.</li>
    <li><b>Cresça</b>: contrate, anuncie e chegue ao Brooklyn, Coney Island, Midtown e Wall Street.</li>
  </ul>
  <div class="btns"><button class="btn primary" data-a="startGame">Começar</button></div>`);
UI.movedNY = () => UI.modal(`<h2>Seu império mudou para Nova York</h2>
  <p>O jogo agora se passa em Nova York, com preços em dólar. Suas lojas, equipamentos, estoque e funcionários vieram junto:</p>
  <ul class="steps">
    <li>Os bairros viraram <b>Queens, Brooklyn, Coney Island, Midtown e Wall Street</b>.</li>
    <li>Preços de venda, aluguéis e salários foram recalculados para valores de Nova York.</li>
    <li>Agora há <b>estações do ano</b>, neve e eventos novos. Confira a aba Loja antes de acelerar o tempo.</li>
  </ul>
  <div class="btns"><button class="btn primary" data-a="closeModal">Vamos lá</button></div>`);
UI.help = () => UI.modal(`<h2>Como jogar</h2>
  <ul class="steps">
    <li><b>Tempo:</b> use os botões de velocidade no topo. Barra de espaço pausa.</li>
    <li><b>Clientes</b> entram, procuram produtos nos expositores, pagam no caixa e julgam preço, fila, limpeza e decoração. Isso vira reputação, e reputação traz mais clientes.</li>
    <li><b>Estoque:</b> pedidos normais chegam às 6h; o expresso chega na hora por 30% a mais. Do depósito, alguém precisa levar para os expositores.</li>
    <li><b>Equipe:</b> atendentes no caixa, repositor, limpeza e um gerente que faz os pedidos sozinho e cuida de até 3 lojas pequenas ou 2 médias do mesmo bairro (loja grande ou enorme tem gerente só dela).</li>
    <li><b>Faltas e RH:</b> cada funcionário falta com uma frequência diferente (veja o histórico na aba Equipe). Com 4 lojas, dá para contratar um RH para o grupo: ele cobre as faltas com temporários, contrata quando falta gente e troca quem falta demais.</li>
    <li><b>Contas:</b> salários por hora aberta, aluguel e impostos toda segunda. Saldo negativo paga juros.</li>
    <li><b>Estações</b> mudam a cada 14 dias. Coney Island lota no verão e esvazia no inverno; a neve derruba a sorveteria e ajuda o café.</li>
    <li><b>Níveis</b> sobem com o patrimônio e liberam bairros, negócios, imóveis maiores e campanhas.</li>
    <li><b>Atalhos:</b> espaço pausa, 1 a 3 mudam a velocidade, Esc cancela a construção.</li>
  </ul>
  <div class="btns"><button class="btn primary" data-a="closeModal">Entendi</button></div>`);
DZ.onWin = () => UI.modal(`<h2>Magnata de Nova York!</h2><p>Você saiu de um quarto dividido no Queens e US$ 4.000 para <b>${U.short(DZ.worth())}</b> de patrimônio em ${U.day(S().t)} dias. Nova York inteira conhece seu nome.</p><p>Pode continuar jogando e expandindo o império.</p><div class="btns"><button class="btn primary" data-a="closeModal">Continuar</button></div>`);
DZ.onNewDay = () => { DZ.save(); UI.ticker(); };

UI.bind = () => {
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-a]');
    if (!b || b.disabled) return;
    const fn = A[b.dataset.a];
    if (fn) fn(b.dataset, b);
  });
  document.addEventListener('change', e => {
    const el = e.target.closest('[data-c]');
    if (!el) return;
    const s = cur(), k = el.dataset.c;
    if (k === 'price' && s) sim.setPrice(s, el.dataset.p, el.value);
    else if (k === 'qty' && s) UI.qty[s.id + el.dataset.p] = Math.max(1, Math.floor(+el.value || 1));
    else if (k === 'open' && s) { s.open = +el.value; if (s.close - s.open < 4) s.close = Math.min(24, s.open + 4); }
    else if (k === 'close' && s) { s.close = +el.value; if (s.close - s.open < 4) s.open = Math.max(5, s.close - 4); }
    else if (k === 'pauseAlerts') S().opts.pauseAlerts = el.checked;
    else if (k === 'hrOpt' && S().hr) S().hr.opts[el.dataset.k] = el.checked;
    else if (k === 'assign' && s) { const it = s.items.find(i => i.id === UI.selItem); if (it) sim.assignProd(s, it, el.value); }
    el.blur();
    UI.render(true);
  });
  document.addEventListener('input', e => {
    const el = e.target;
    if (el.dataset && el.dataset.c === 'qty') {
      const s = cur();
      if (!s) return;
      const q = Math.max(1, Math.floor(+el.value || 1));
      UI.qty[s.id + el.dataset.p] = q;
      const box = el.closest('.order');
      const u = sim.unitCost(s, el.dataset.p);
      if (box) {
        const bs = box.querySelectorAll('button');
        if (bs[0]) bs[0].innerHTML = `Pedir · ${M(u * q)}<small>chega 6h</small>`;
        if (bs[1]) bs[1].innerHTML = `Expresso · ${M(u * q * 1.3)}<small>agora</small>`;
      }
    }
  });
  document.addEventListener('keydown', e => {
    if (e.target.closest && e.target.closest('input,select,textarea')) {
      if (e.key === 'Enter' && e.target.id === 'biz-name' && UI.rent && UI.rent.biz) A.doRent();
      return;
    }
    if (e.key === 'Escape') { if (UI.modalOpen) UI.close(); else if (UI.place) A.cancelPlace(); else if (UI.selItem) A.deselect(); }
    else if (e.key === ' ' && !UI.modalOpen) { e.preventDefault(); const st = S(); if (st.speed) { UI._prevSpeed = st.speed; st.speed = 0; } else st.speed = UI._prevSpeed || 1; }
    else if (/^[123]$/.test(e.key) && !UI.modalOpen) S().speed = +e.key;
  });
  const pane = $('pane');
  // segura o redesenho só durante um clique; rolar no celular gera pointercancel, não pointerup
  pane.addEventListener('pointerdown', () => { UI.pressing = performance.now(); });
  const release = () => setTimeout(() => { UI.pressing = 0; }, 60);
  for (const ev of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(ev, release);
  $('modal').addEventListener('click', e => { if (e.target.id === 'modal' && S().seen.welcome) UI.close(); });

  const cv = $('cv');
  const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointermove', e => {
    const [x, y] = pos(e);
    const s = cur();
    if (s) {
      UI.hover = DZ.R.cellAt(s, x, y);
      const [cx, cy] = UI.hover;
      cv.style.cursor = UI.place ? 'crosshair' : sim.itemAt(s, cx, cy) ? 'pointer' : 'default';
    } else { DZ.R.hoverDist = DZ.R.cityHit(x, y); cv.style.cursor = DZ.R.hoverDist ? 'pointer' : 'default'; }
  });
  cv.addEventListener('pointerleave', () => { UI.hover = null; DZ.R.hoverDist = null; });
  cv.addEventListener('click', e => {
    const [x, y] = pos(e);
    const s = cur();
    if (s) { const c = DZ.R.cellAt(s, x, y); UI.hover = c; UI.clickStore(s, c[0], c[1]); }
    else UI.clickCity(DZ.R.cityHit(x, y));
  });
  cv.addEventListener('contextmenu', e => { if (UI.place) { e.preventDefault(); A.cancelPlace(); } });
};
})();
