/* MOONPOND — 파티클 + 스크린셰이크 */
const Particles = (() => {
  const parts = [];
  let shakeT = 0, shakeMag = 0;

  function spawn(opts) {
    parts.push({
      x: opts.x, y: opts.y,
      vx: opts.vx || 0, vy: opts.vy || 0,
      g: opts.g !== undefined ? opts.g : 90,
      life: opts.life || 0.6,
      age: 0,
      size: opts.size || 2,
      color: opts.color || '#ffffff',
      fade: opts.fade !== false,
    });
  }

  // 물 튀김
  function splash(x, y, power = 1) {
    const n = Math.round(8 + power * 10);
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.6;
      const sp = 40 + Math.random() * 70 * power;
      spawn({
        x, y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 0.4 + Math.random() * 0.35,
        size: Math.random() < 0.3 ? 2 : 1,
        color: Math.random() < 0.5 ? '#cfe8f5' : '#8fc4de',
      });
    }
  }

  // 링 물결
  const rings = [];
  function ripple(x, y) {
    rings.push({ x, y, r: 2, age: 0, life: 0.9 });
  }

  // 반짝이 버스트 (레어 캐치)
  function burst(x, y, color, n = 14) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 30 + Math.random() * 60;
      spawn({
        x, y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30,
        g: 40,
        life: 0.5 + Math.random() * 0.5,
        size: Math.random() < 0.4 ? 2 : 1,
        color,
      });
    }
  }

  function shake(mag = 3, dur = 0.25) {
    shakeMag = Math.max(shakeMag, mag);
    shakeT = Math.max(shakeT, dur);
  }

  function update(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.age += dt;
      if (p.age >= p.life) { parts.splice(i, 1); continue; }
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      r.age += dt;
      if (r.age >= r.life) { rings.splice(i, 1); continue; }
      r.r += 22 * dt;
    }
    if (shakeT > 0) shakeT -= dt;
  }

  function draw(ctx) {
    for (const p of parts) {
      const a = p.fade ? 1 - p.age / p.life : 1;
      ctx.globalAlpha = Math.max(0, a);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
    ctx.globalAlpha = 1;
    for (const r of rings) {
      const a = 1 - r.age / r.life;
      ctx.strokeStyle = `rgba(220,240,250,${(a * 0.7).toFixed(2)})`;
      ctx.lineWidth = 1;
      // 타원 물결 (원근감)
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.r, r.r * 0.32, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function offset() {
    if (shakeT <= 0) return [0, 0];
    const m = shakeMag * (shakeT > 0.1 ? 1 : shakeT / 0.1);
    return [(Math.random() - 0.5) * 2 * m, (Math.random() - 0.5) * 2 * m];
  }

  return { spawn, splash, ripple, burst, shake, update, draw, offset };
})();
