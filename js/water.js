/* MOONPOND — 로우폴리 배경 (하늘/산/물 삼각 메시 + 시간 순환) */
const Water = (() => {
  const W = 480, H = 270;
  const HORIZON = 150;
  const CYCLE = 180; // 낮밤 순환 (초)

  let time = 0;        // 누적 시간
  let cycleT = 0.12;   // 0~1 순환 위치 (낮 시작)

  // ---------- 색 유틸 ----------
  function hex2rgb(h) {
    return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  }
  function mix(a, b, t) {
    const A = hex2rgb(a), B = hex2rgb(b);
    const r = Math.round(A[0] + (B[0] - A[0]) * t);
    const g = Math.round(A[1] + (B[1] - A[1]) * t);
    const bl = Math.round(A[2] + (B[2] - A[2]) * t);
    return `rgb(${r},${g},${bl})`;
  }
  function mixRgb(a, b, t) { // rgb() 문자열 재보간용
    const pa = a.match(/\d+/g).map(Number), pb = b.match(/\d+/g).map(Number);
    return `rgb(${Math.round(pa[0] + (pb[0] - pa[0]) * t)},${Math.round(pa[1] + (pb[1] - pa[1]) * t)},${Math.round(pa[2] + (pb[2] - pa[2]) * t)})`;
  }
  function shade(rgbStr, f) {
    const p = rgbStr.match(/\d+/g).map(Number);
    return `rgb(${Math.round(p[0] * f)},${Math.round(p[1] * f)},${Math.round(p[2] * f)})`;
  }

  // ---------- 시간 팔레트 (낮 / 노을 / 밤 / 새벽) ----------
  const PHASES = [
    { at: 0.0,  name: 'day',   skyTop: '#5ba3d9', skyMid: '#8ec8e8', skyBot: '#d8ecda', sun: '#ffdf7a', light: 1.0 },
    { at: 0.38, name: 'day',   skyTop: '#5ba3d9', skyMid: '#8ec8e8', skyBot: '#d8ecda', sun: '#ffdf7a', light: 1.0 },
    { at: 0.47, name: 'dusk',  skyTop: '#4a3a70', skyMid: '#b3557a', skyBot: '#ff9a5c', sun: '#ff8f5c', light: 0.75 },
    { at: 0.55, name: 'night', skyTop: '#0a0e2a', skyMid: '#141a40', skyBot: '#232a58', sun: '#f4f0dc', light: 0.45 },
    { at: 0.90, name: 'night', skyTop: '#0a0e2a', skyMid: '#141a40', skyBot: '#232a58', sun: '#f4f0dc', light: 0.45 },
    { at: 0.97, name: 'dawn',  skyTop: '#3a4a80', skyMid: '#8a6a9a', skyBot: '#ffc9a0', sun: '#ffd9a0', light: 0.7 },
    { at: 1.0,  name: 'day',   skyTop: '#5ba3d9', skyMid: '#8ec8e8', skyBot: '#d8ecda', sun: '#ffdf7a', light: 1.0 },
  ];

  // 지역별 물색 [낮, 노을, 밤, 새벽] — 위상 이름으로 매핑
  const WATER_COLORS = {
    pond:  { day: ['#4f9e82', '#2f6e58'], dusk: ['#8a6a6e', '#4a3a4a'], night: ['#1e3a52', '#101f33'], dawn: ['#6a7a8a', '#3a4a5c'] },
    river: { day: ['#4f8fae', '#2f5f7e'], dusk: ['#96626e', '#503a52'], night: ['#1c3350', '#0e1c30'], dawn: ['#647c96', '#36485e'] },
    sea:   { day: ['#3a6ea8', '#1f4478'], dusk: ['#7a5578', '#3f2f56'], night: ['#13284a', '#09142b'], dawn: ['#4f6490', '#283856'] },
    starlake: { day: ['#6a5fb8', '#443a80'], dusk: ['#8a5590', '#4c3060'], night: ['#332a68', '#1c1642'], dawn: ['#5f5498', '#363066'] },
  };
  const MOUNT_COLORS = {
    pond:  { day: ['#5a8f6e', '#3f7057'], dusk: ['#6e4a62', '#4a3348'], night: ['#1c2440', '#131a30'], dawn: ['#4f5c78', '#38445e'] },
    river: { day: ['#5c8a80', '#40695f'], dusk: ['#6e4a62', '#4a3348'], night: ['#1c2440', '#131a30'], dawn: ['#4f5c78', '#38445e'] },
    sea:   { day: ['#4a7a8a', '#335c6b'], dusk: ['#6e4a62', '#4a3348'], night: ['#1c2440', '#131a30'], dawn: ['#4f5c78', '#38445e'] },
    starlake: { day: ['#5f5a96', '#454080'], dusk: ['#6a4a72', '#463052'], night: ['#221c48', '#161236'], dawn: ['#4c4680', '#343060'] },
  };

  function phaseInfo() {
    let i = 0;
    while (i < PHASES.length - 1 && cycleT > PHASES[i + 1].at) i++;
    const a = PHASES[i], b = PHASES[Math.min(i + 1, PHASES.length - 1)];
    const span = Math.max(0.0001, b.at - a.at);
    const t = Math.min(1, Math.max(0, (cycleT - a.at) / span));
    return { a, b, t };
  }
  function lerpPhaseColor(key) {
    const { a, b, t } = phaseInfo();
    return mix(a[key], b[key], t);
  }
  function lerpZonePair(table, zone) {
    const { a, b, t } = phaseInfo();
    const pa = table[zone][a.name], pb = table[zone][b.name];
    return [
      mixRgb(`rgb(${hex2rgb(pa[0])})`, `rgb(${hex2rgb(pb[0])})`, t),
      mixRgb(`rgb(${hex2rgb(pa[1])})`, `rgb(${hex2rgb(pb[1])})`, t),
    ];
  }
  function currentPhaseName() {
    const { a, b, t } = phaseInfo();
    return t < 0.5 ? a.name : b.name;
  }
  function lightFactor() {
    const { a, b, t } = phaseInfo();
    return a.light + (b.light - a.light) * t;
  }

  // ---------- 정적 요소 사전 계산 ----------
  const stars = [];
  {
    let seed = 12345;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 46; i++) stars.push({ x: rnd() * W, y: rnd() * (HORIZON - 24), tw: rnd() * 6.28, s: rnd() < 0.2 ? 2 : 1 });
  }
  // 산맥 능선 (봉우리 x, 높이)
  const RIDGE_FAR = [[-30, 40], [50, 78], [120, 52], [190, 90], [260, 58], [330, 82], [400, 48], [470, 70], [520, 44]];
  const RIDGE_NEAR = [[-40, 22], [40, 48], [110, 30], [200, 56], [290, 34], [370, 52], [450, 26], [520, 40]];
  // 물 메시 격자
  const COLS = 16, ROWS_Y = [HORIZON, 156, 165, 178, 196, 220, 248, 278];
  const cellJitter = [];
  {
    let seed = 777;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let r = 0; r < ROWS_Y.length; r++) {
      cellJitter[r] = [];
      for (let c = 0; c <= COLS; c++) cellJitter[r][c] = (rnd() - 0.5) * 0.16;
    }
  }

  function waveOffset(x, rowIdx) {
    const amp = 1.2 + rowIdx * 0.55;
    return Math.sin(time * 1.6 + x * 0.045 + rowIdx * 1.7) * amp
         + Math.sin(time * 0.9 + x * 0.018 - rowIdx) * amp * 0.5;
  }
  // 게임에서 찌 흔들림용
  function bobAt(x) {
    return Math.sin(time * 1.6 + x * 0.045) * 1.6 + Math.sin(time * 0.9 + x * 0.018) * 0.9;
  }

  // ---------- 렌더 ----------
  function drawSky(ctx) {
    const top = lerpPhaseColor('skyTop'), mid = lerpPhaseColor('skyMid'), bot = lerpPhaseColor('skyBot');
    // 플랫 밴드 5개 (로우폴리 감성)
    const bands = 5;
    for (let i = 0; i < bands; i++) {
      const t = i / (bands - 1);
      const c = t < 0.5 ? mixRgb(top, mid, t * 2) : mixRgb(mid, bot, (t - 0.5) * 2);
      ctx.fillStyle = c;
      ctx.fillRect(0, Math.round(HORIZON * i / bands), W, Math.ceil(HORIZON / bands) + 1);
    }
    // 별
    const night = currentPhaseName() === 'night' ? 1 : (currentPhaseName() === 'dusk' || currentPhaseName() === 'dawn' ? 0.4 : 0);
    if (night > 0) {
      for (const s of stars) {
        const a = night * (0.4 + 0.6 * Math.abs(Math.sin(time * 1.2 + s.tw)));
        ctx.fillStyle = `rgba(240,240,255,${a.toFixed(2)})`;
        ctx.fillRect(Math.round(s.x), Math.round(s.y), s.s, s.s);
      }
    }
  }

  function celestialPos() {
    // 낮: 해 (0.0~0.47), 밤: 달 (0.47~1.0 근사)
    const isNightNow = cycleT > 0.47 && cycleT < 0.97;
    const p = isNightNow ? (cycleT - 0.47) / 0.5 : (cycleT < 0.47 ? cycleT / 0.47 : 0);
    const x = 40 + p * (W - 80);
    const y = 100 - Math.sin(p * Math.PI) * 72;
    return { x, y, isMoon: isNightNow };
  }

  function drawCelestial(ctx) {
    const { x, y, isMoon } = celestialPos();
    const c = lerpPhaseColor('sun');
    ctx.fillStyle = c;
    // 픽셀 원반
    const r = isMoon ? 9 : 11;
    for (let dy = -r; dy <= r; dy++) {
      const half = Math.floor(Math.sqrt(r * r - dy * dy));
      ctx.fillRect(Math.round(x - half), Math.round(y + dy), half * 2, 1);
    }
    if (isMoon) { // 크레이터
      ctx.fillStyle = 'rgba(0,0,30,0.15)';
      ctx.fillRect(Math.round(x - 3), Math.round(y - 2), 3, 3);
      ctx.fillRect(Math.round(x + 2), Math.round(y + 3), 2, 2);
    }
  }

  function drawMountains(ctx, zone) {
    const [farC, nearC] = lerpZonePair(MOUNT_COLORS, zone);
    // 먼 산
    ctx.fillStyle = farC;
    ctx.beginPath();
    ctx.moveTo(-40, HORIZON);
    for (const [x, h] of RIDGE_FAR) ctx.lineTo(x, HORIZON - h);
    ctx.lineTo(W + 40, HORIZON);
    ctx.closePath(); ctx.fill();
    // 가까운 산
    ctx.fillStyle = nearC;
    ctx.beginPath();
    ctx.moveTo(-40, HORIZON);
    for (const [x, h] of RIDGE_NEAR) ctx.lineTo(x, HORIZON - h);
    ctx.lineTo(W + 40, HORIZON);
    ctx.closePath(); ctx.fill();
  }

  function drawClouds(ctx) {
    const l = lightFactor();
    const c = `rgba(${Math.round(200 + 55 * l)},${Math.round(205 + 45 * l)},${Math.round(215 + 40 * l)},${(0.5 + l * 0.3).toFixed(2)})`;
    ctx.fillStyle = c;
    const drift = (time * 3.5) % (W + 160) - 80;
    cloudPoly(ctx, drift, 38, 1.0);
    cloudPoly(ctx, (drift + 210) % (W + 160) - 80, 66, 0.7);
    cloudPoly(ctx, (drift + 350) % (W + 160) - 80, 24, 0.55);
  }
  function cloudPoly(ctx, x, y, s) {
    ctx.beginPath();
    ctx.moveTo(x, y + 8 * s);
    ctx.lineTo(x + 12 * s, y);
    ctx.lineTo(x + 30 * s, y - 6 * s);
    ctx.lineTo(x + 48 * s, y + 2 * s);
    ctx.lineTo(x + 60 * s, y + 8 * s);
    ctx.closePath(); ctx.fill();
  }

  function drawWater(ctx, zone) {
    const [shallow, deep] = lerpZonePair(WATER_COLORS, zone);
    const { x: celX, isMoon } = celestialPos();
    const glintC = lerpPhaseColor('sun');
    const colW = W / COLS;

    for (let r = 0; r < ROWS_Y.length - 1; r++) {
      const depthT = r / (ROWS_Y.length - 2);
      const rowC = mixRgb(shallow, deep, depthT);
      for (let c = 0; c < COLS; c++) {
        const x0 = c * colW, x1 = (c + 1) * colW;
        const y00 = ROWS_Y[r] + waveOffset(x0, r);
        const y10 = ROWS_Y[r] + waveOffset(x1, r);
        const y01 = ROWS_Y[r + 1] + waveOffset(x0, r + 1);
        const y11 = ROWS_Y[r + 1] + waveOffset(x1, r + 1);
        // 두 삼각형: 기울기 기반 밝기 + 정적 지터
        const slopeA = (y10 - y00) / colW;
        let bright = 1 + slopeA * 1.4 + cellJitter[r][c];
        // 달/해 반영 기둥
        const dist = Math.abs((x0 + x1) / 2 - celX);
        if (dist < 34) {
          const glimmer = (Math.sin(time * 2.8 + r * 2.1 + c * 1.3) * 0.5 + 0.5) * (1 - dist / 34);
          bright += glimmer * (isMoon ? 0.5 : 0.35);
        }
        ctx.fillStyle = shade(rowC, Math.max(0.5, Math.min(1.6, bright)));
        ctx.beginPath();
        ctx.moveTo(x0, y00); ctx.lineTo(x1, y10); ctx.lineTo(x0, y01);
        ctx.closePath(); ctx.fill();

        const slopeB = (y11 - y01) / colW;
        let bright2 = 0.94 - slopeB * 1.4 + cellJitter[r][c] * 0.7;
        if (dist < 34) {
          const glimmer = (Math.sin(time * 2.8 + r * 2.1 + c * 1.3 + 1.5) * 0.5 + 0.5) * (1 - dist / 34);
          bright2 += glimmer * (isMoon ? 0.5 : 0.35);
        }
        ctx.fillStyle = shade(rowC, Math.max(0.5, Math.min(1.6, bright2)));
        ctx.beginPath();
        ctx.moveTo(x1, y10); ctx.lineTo(x1, y11); ctx.lineTo(x0, y01);
        ctx.closePath(); ctx.fill();
      }
    }
  }

  function drawDock(ctx) {
    const l = lightFactor();
    const plank = shade('rgb(139,105,66)', l);
    const plankDark = shade('rgb(110,80,48)', l);
    const post = shade('rgb(92,66,40)', l);
    // 상판
    ctx.fillStyle = plank;
    ctx.fillRect(0, 158, 86, 7);
    ctx.fillStyle = plankDark;
    for (let x = 6; x < 86; x += 14) ctx.fillRect(x, 158, 2, 7);
    ctx.fillRect(0, 164, 86, 2);
    // 기둥
    ctx.fillStyle = post;
    ctx.fillRect(10, 165, 5, 26);
    ctx.fillRect(66, 165, 5, 34);
    // 기둥 물결 그림자
    ctx.fillStyle = 'rgba(10,14,30,0.25)';
    ctx.fillRect(9, 190 + Math.round(Math.sin(time * 1.8) * 1.5), 7, 2);
    ctx.fillRect(65, 198 + Math.round(Math.sin(time * 1.8 + 2) * 1.5), 7, 2);
  }

  function update(dt) {
    time += dt;
    cycleT = (cycleT + dt / CYCLE) % 1;
  }

  function draw(ctx, zone) {
    drawSky(ctx);
    drawCelestial(ctx);
    drawClouds(ctx);
    drawMountains(ctx, zone);
    drawWater(ctx, zone);
    drawDock(ctx);
  }

  return {
    update, draw, bobAt,
    get time() { return time; },
    get isNight() { return currentPhaseName() === 'night'; },
    get phaseName() { return currentPhaseName(); },
    get light() { return lightFactor(); },
    HORIZON,
    skipToNight() { cycleT = 0.6; },
  };
})();
