/* MOONPOND — 날씨 시스템 (맑음/비/안개/유성우) */
const Weather = (() => {
  const W = 480, H = 270;

  const TYPES = {
    clear:  { name: '맑음',   icon: '☀', biteMul: 1,    rareMul: 1,   mythicMul: 1, shinyMul: 1 },
    rain:   { name: '비',     icon: '☂', biteMul: 0.6,  rareMul: 1,   mythicMul: 1, shinyMul: 1 },
    fog:    { name: '안개',   icon: '≋', biteMul: 1,    rareMul: 1.35, mythicMul: 1, shinyMul: 1 },
    meteor: { name: '유성우', icon: '☄', biteMul: 0.8,  rareMul: 1.2, mythicMul: 3, shinyMul: 2 },
  };
  const MSG = {
    clear: '하늘이 맑게 개었다',
    rain: '비가 내리기 시작했다… 입질이 빨라진다!',
    fog: '안개가 내려앉았다… 희귀한 기척이 느껴진다',
    meteor: '유성우가 쏟아진다!! 지금이 기회다!',
  };

  let current = 'clear';
  let timer = 35 + Math.random() * 40;
  let announced = false; // 첫 변화 전 토스트 방지

  // 비/유성 파티클
  const drops = [];
  const meteors = [];
  let meteorSpawn = 0;

  function roll() {
    const night = Water.isNight;
    const r = Math.random();
    let next;
    if (night) {
      next = r < 0.35 ? 'clear' : r < 0.55 ? 'rain' : r < 0.72 ? 'fog' : 'meteor';
    } else {
      next = r < 0.5 ? 'clear' : r < 0.78 ? 'rain' : 'fog';
    }
    if (next !== current) {
      current = next;
      if (announced && typeof UI !== 'undefined') {
        UI.toast(MSG[next], next === 'meteor' ? 'gold' : '');
        UI.setWeather(TYPES[next].icon, TYPES[next].name);
        if (typeof Sound !== 'undefined') (next === 'meteor' ? Sound.bite() : Sound.hover());
      }
    }
    announced = true;
  }

  function update(dt) {
    timer -= dt;
    if (timer <= 0) {
      roll();
      timer = 40 + Math.random() * 50;
    }
    // 유성우가 낮까지 이어지면 정리
    if (current === 'meteor' && !Water.isNight) {
      current = 'clear';
      if (typeof UI !== 'undefined') UI.setWeather(TYPES.clear.icon, TYPES.clear.name);
    }

    // 빗방울
    if (current === 'rain') {
      for (let i = 0; i < 3; i++) {
        drops.push({ x: Math.random() * (W + 60) - 30, y: -6, v: 190 + Math.random() * 80 });
      }
    }
    for (let i = drops.length - 1; i >= 0; i--) {
      const p = drops[i];
      p.x += 40 * dt;
      p.y += p.v * dt;
      if (p.y > H) {
        drops.splice(i, 1);
        // 수면 튀김
        if (p.x > 0 && p.x < W && Math.random() < 0.25 && typeof Particles !== 'undefined') {
          Particles.spawn({ x: p.x, y: H - 4 - Math.random() * 40, vx: (Math.random() - 0.5) * 20, vy: -30, g: 160, life: 0.25, color: '#bcd8ea' });
        }
      }
    }

    // 유성
    if (current === 'meteor') {
      meteorSpawn -= dt;
      if (meteorSpawn <= 0) {
        meteorSpawn = 0.7 + Math.random() * 1.6;
        meteors.push({ x: 60 + Math.random() * 400, y: -8, vx: -110 - Math.random() * 60, vy: 85 + Math.random() * 40, life: 1.1 });
      }
    }
    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i];
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.life -= dt;
      if (m.life <= 0 || m.y > Water.HORIZON - 6) meteors.splice(i, 1);
    }
  }

  function draw(ctx) {
    // 유성 (하늘 영역만)
    if (meteors.length) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, Water.HORIZON);
      ctx.clip();
      for (const m of meteors) {
        const a = Math.min(1, m.life * 1.6);
        ctx.strokeStyle = `rgba(255,240,190,${a.toFixed(2)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(m.x - m.vx * 0.13, m.y - m.vy * 0.13);
        ctx.stroke();
        ctx.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
        ctx.fillRect(Math.round(m.x), Math.round(m.y), 2, 2);
      }
      ctx.restore();
    }
    // 비
    if (drops.length) {
      ctx.strokeStyle = 'rgba(190,215,235,0.4)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const p of drops) {
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - 1.6, p.y - 7);
      }
      ctx.stroke();
    }
    // 안개 (떠다니는 밴드)
    if (current === 'fog') {
      const t = Water.time;
      ctx.fillStyle = 'rgba(200,208,225,0.13)';
      fogBand(ctx, ((t * 7) % (W + 200)) - 100, 120, 190, 16);
      fogBand(ctx, ((t * 4.5 + 140) % (W + 200)) - 100, 165, 240, 20);
      ctx.fillStyle = 'rgba(200,208,225,0.09)';
      fogBand(ctx, ((t * 10 + 260) % (W + 200)) - 100, 205, 210, 24);
    }
  }
  function fogBand(ctx, x, y, w, h) {
    ctx.beginPath();
    ctx.moveTo(x, y + h / 2);
    ctx.lineTo(x + w * 0.2, y);
    ctx.lineTo(x + w * 0.85, y + h * 0.15);
    ctx.lineTo(x + w, y + h * 0.6);
    ctx.lineTo(x + w * 0.7, y + h);
    ctx.lineTo(x + w * 0.15, y + h * 0.85);
    ctx.closePath();
    ctx.fill();
  }

  return {
    update, draw,
    get type() { return current; },
    get spec() { return TYPES[current]; },
    get icon() { return TYPES[current].icon; },
    get name() { return TYPES[current].name; },
    force(t) { if (TYPES[t]) { current = t; if (typeof UI !== 'undefined') UI.setWeather(TYPES[t].icon, TYPES[t].name); } },
  };
})();
