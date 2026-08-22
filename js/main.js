/* MOONPOND — 부트스트랩 / 루프 / 입력 */
(() => {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  // ---------- 정수 스케일 맞춤 ----------
  function fit() {
    const scale = Math.max(1, Math.floor(Math.min(window.innerWidth / 480, window.innerHeight / 270)));
    canvas.style.width = 480 * scale + 'px';
    canvas.style.height = 270 * scale + 'px';
  }
  window.addEventListener('resize', fit);
  fit();

  // ---------- 초기화 ----------
  Game.init();
  UI.init();

  // ---------- 루프 ----------
  let last = performance.now();
  let lastFrameAt = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    Water.update(dt);
    Weather.update(dt);
    // 메뉴가 열려 있으면 게임 진행(입질 타이머 등) 일시정지
    if (!UI.anyModalOpen()) Game.update(dt);
    Particles.update(dt);

    const [sx, sy] = Particles.offset();
    ctx.save();
    ctx.translate(sx, sy);
    Water.draw(ctx, Game.save.zone);
    Game.draw(ctx);
    Particles.draw(ctx);
    Weather.draw(ctx);
    ctx.restore();
  }
  function loop(now) {
    lastFrameAt = performance.now();
    frame(now);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  // rAF가 멈춘 환경(백그라운드 탭 등)용 예비 티커
  setInterval(() => {
    const now = performance.now();
    if (now - lastFrameAt > 100) { lastFrameAt = now; frame(now); }
  }, 33);

  // ---------- 타이틀 → 시작 ----------
  let started = false;
  function startGame() {
    if (started) return;
    started = true;
    Sound.unlock();
    Sound.open();
    document.getElementById('title-screen').classList.add('fade-out');
    document.getElementById('hud').classList.remove('hidden');
    setTimeout(() => document.getElementById('title-screen').classList.add('hidden'), 550);
    Sound.startMusic();
    Game.startFromTitle();
  }

  // ---------- 입력 ----------
  let pressed = false;
  function onPress() {
    Sound.unlock();
    if (!started) { startGame(); return; }
    if (UI.anyModalOpen()) return;
    if (pressed) return;
    pressed = true;
    Game.press();
  }
  function onRelease() {
    if (!pressed) return;
    pressed = false;
    Game.release();
  }

  window.addEventListener('keydown', e => {
    if (e.repeat) return;
    if (!started) { startGame(); return; }

    if (e.code === 'Escape') { Sound.close(); UI.closeAll(); UI.dismissReveal(); return; }
    if (UI.anyModalOpen()) {
      if (e.code === 'Space' || e.code === 'Enter') UI.dismissReveal();
      return;
    }
    if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); onPress(); }
    else if (e.code === 'KeyD') UI.openDex();
    else if (e.code === 'KeyS') UI.openShop();
    else if (e.code === 'KeyZ') UI.openZones();
    else if (e.code === 'KeyQ') UI.openJournal();
    else if (e.code === 'KeyM') document.getElementById('btn-mute').click();
  });
  window.addEventListener('keyup', e => {
    if (e.code === 'Space' || e.code === 'Enter') onRelease();
  });

  canvas.addEventListener('mousedown', e => { e.preventDefault(); onPress(); });
  window.addEventListener('mouseup', () => onRelease());
  canvas.addEventListener('touchstart', e => { e.preventDefault(); onPress(); }, { passive: false });
  window.addEventListener('touchend', () => onRelease());

  // 타이틀 화면 클릭도 시작
  document.getElementById('title-screen').addEventListener('mousedown', () => startGame());
  document.getElementById('title-screen').addEventListener('touchstart', () => startGame(), { passive: true });
})();
