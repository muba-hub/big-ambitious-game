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
  // aplica as regras do gerente (saves antigos e mudanças de regra): avisa o que mudou
  DZ.S.mgrCover = true;
  DZ.sim.recover();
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
