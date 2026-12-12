/* Inicialização e laço principal */
(() => {
const DZ = window.DZ;
let last = 0;
const frame = now => {
  const dt = last ? Math.min(.1, (now - last) / 1000) : 0;
  last = now;
  const S = DZ.S;
  let rate = DZ.UI.SPEEDS[S.speed] || 0;
  if (S.player.busy && S.speed > 0) rate = Math.max(rate, 90);
  if (DZ.UI.modalOpen) rate = 0;
  try {
    if (rate > 0) DZ.sim.advance(dt * rate);
    DZ.R.draw(now);
    DZ.UI.tick(now);
  } catch (err) {
    console.error(err);
  }
  requestAnimationFrame(frame);
};
const start = data => {
  const st = data && data.v ? data : DZ.load();
  if (st) DZ.S = DZ.migrate(st); else DZ.newGame();
  DZ.R.init(document.getElementById('cv'));
  DZ.UI.bind();
  DZ.UI.ticker();
  DZ.UI.render(true);
  // gerentes de saves antigos passam a cuidar das lojas sem gerente do mesmo bairro
  if (!DZ.S.mgrCover) { DZ.S.mgrCover = true; for (const [g, home, o] of DZ.sim.autoCover()) DZ.emit(`Novidade: o gerente cuida de até 3 lojas do mesmo bairro. ${g.name}, de ${home.name}, também vai cuidar de ${o.name}.`, 'good'); }
  if (!DZ.S.seen.welcome) DZ.UI.welcome();
  else if (DZ.S._movedNY) DZ.UI.movedNY();
  requestAnimationFrame(frame);
  setInterval(() => DZ.save(), 30000);
  addEventListener('pagehide', () => DZ.save());
  document.addEventListener('visibilitychange', () => { if (document.hidden) DZ.save(); });
};
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => DZ.serialize());
if (hot && hot.ready) hot.ready(start); else start(hot && hot.data ? hot.data : {});
})();
