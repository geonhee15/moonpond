/* MOONPOND — 픽셀 스프라이트 (문자열 그리드 + 절차적 물고기 도트 생성기) */
const Sprites = (() => {
  const OUTLINE = '#141627';

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  // ---------- 그리드(2차원 색 배열) 유틸 ----------
  function newGrid(w, h) {
    const g = new Array(h);
    for (let y = 0; y < h; y++) g[y] = new Array(w).fill(null);
    return g;
  }
  function outlineGrid(g) {
    const h = g.length, w = g[0].length;
    const out = g.map(r => r.slice());
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (g[y][x] || g[y][x] === OUTLINE) continue;
      const near =
        (y > 0 && g[y - 1][x]) || (y < h - 1 && g[y + 1][x]) ||
        (x > 0 && g[y][x - 1]) || (x < w - 1 && g[y][x + 1]);
      if (near) out[y][x] = OUTLINE;
    }
    return out;
  }
  function gridToCanvas(g) {
    const h = g.length, w = g[0].length;
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d');
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!g[y][x]) continue;
      ctx.fillStyle = g[y][x];
      ctx.fillRect(x, y, 1, 1);
    }
    return cv;
  }
  function rowsToGrid(rows, pal) {
    const h = rows.length, w = Math.max(...rows.map(r => r.length));
    const g = newGrid(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < rows[y].length; x++) {
      const c = rows[y][x];
      if (c !== '.' && pal[c]) g[y][x] = pal[c];
    }
    return g;
  }
  function rowsToCanvas(rows, pal, autoOutline = true) {
    let g = rowsToGrid(rows, pal);
    if (autoOutline) g = outlineGrid(g);
    return gridToCanvas(g);
  }

  // ---------- 절차적 물고기 생성 ----------
  // spec: { len, ht, tail, body, belly, fin, pat, pattern:'stripes'|'spots'|'back'|'gradient'|'none', extras:[...] }
  function genFish(id, spec) {
    const rand = mulberry32(hashStr(id));
    const len = spec.len, ht = spec.ht;
    const tail = spec.tail || Math.max(3, Math.round(len * 0.28));
    const M = 4; // 여백 (수염/지느러미/장식용)
    const W = M + len + tail + M;
    const H = M + ht + M;
    const g = newGrid(W, H);
    const left = M, cy = Math.floor(H / 2);
    const rx = len / 2, ry = ht / 2;
    const cx = left + rx;

    const inBody = (x, y) => {
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
      return dx * dx + dy * dy <= 1.02;
    };

    // 몸통 + 무늬 + 배
    const spots = [];
    if (spec.pattern === 'spots') {
      const n = 3 + Math.floor(rand() * 3);
      for (let i = 0; i < n; i++) {
        spots.push({ x: left + 3 + rand() * (len - 6), y: cy - ry * 0.6 + rand() * ry, r: 0.8 + rand() * 0.9 });
      }
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!inBody(x, y)) continue;
      let c = spec.body;
      const relX = (x - left) / len, dy = (y + 0.5 - cy) / ry;
      if (spec.pattern === 'back' && dy < -0.1) c = spec.pat;
      if (spec.pattern === 'gradient' && relX > 0.5) c = spec.pat;
      if (spec.pattern === 'stripes' && relX > 0.2 && relX < 0.92 && ((x - left) % 4) < 2 && dy < 0.45) c = spec.pat;
      if (spec.pattern === 'spots') {
        for (const s of spots) {
          const ddx = x - s.x, ddy = y - s.y;
          if (ddx * ddx + ddy * ddy <= s.r * s.r) c = spec.pat;
        }
      }
      if (dy > 0.5) c = spec.belly;
      g[y][x] = c;
    }

    // 꼬리 (뒤로 갈수록 벌어지는 삼각)
    const bodyRight = Math.round(left + len) - 2;
    for (let i = 0; i <= tail; i++) {
      const x = bodyRight + i;
      const half = Math.max(1, Math.round((i / tail) * ry * 0.85));
      for (let y = cy - half; y <= cy + half; y++) {
        if (y >= 0 && y < H && x < W && !g[y][x]) g[y][x] = spec.fin;
      }
    }
    // 꼬리 가운데 홈
    if (tail >= 4 && ht >= 8) {
      const nx = bodyRight + tail;
      if (nx < W) { g[cy][nx] = null; if (g[cy][nx - 1]) g[cy][nx - 1] = null; }
    }

    // 등지느러미 / 배지느러미
    const finX0 = Math.round(cx - 2), finX1 = Math.round(cx + 2);
    for (let x = finX0; x <= finX1; x++) {
      for (let y = 0; y < H; y++) {
        if (g[y][x]) { // 몸의 최상단
          const hgt = (x === finX0 || x === finX1) ? 1 : 2;
          for (let k = 1; k <= hgt; k++) if (y - k >= 0) g[y - k][x] = spec.fin;
          break;
        }
      }
    }
    for (let x = finX0 + 1; x <= finX1 - 1; x++) {
      for (let y = H - 1; y >= 0; y--) {
        if (g[y][x]) {
          if (y + 1 < H) g[y + 1][x] = spec.fin;
          break;
        }
      }
    }
    // 가슴지느러미
    const pfx = Math.round(left + len * 0.32);
    if (g[cy + 1] && g[cy + 1][pfx]) { g[cy + 1][pfx] = spec.fin; if (g[cy + 2] && g[cy + 2][pfx + 1] !== undefined && g[cy + 2][pfx + 1]) g[cy + 2][pfx + 1] = spec.fin; }

    // 눈
    const ex = Math.round(left + len * 0.18), ey = Math.round(cy - ry * 0.25);
    if (g[ey] && g[ey][ex]) {
      g[ey][ex] = '#f8f8ff';
      if (g[ey][ex + 1]) g[ey][ex + 1] = '#16182b';
    }
    // 입
    const my = Math.round(cy + ry * 0.3);
    for (let x = left; x < left + 3; x++) if (g[my] && g[my][x]) { g[my][x] = OUTLINE; break; }

    // 특수 장식
    (spec.extras || []).forEach(ex2 => {
      if (ex2 === 'whiskers') { // 메기 수염
        const wy = Math.round(cy + ry * 0.15);
        for (let i = 1; i <= 3; i++) {
          if (left - i >= 0) g[Math.min(H - 1, wy + i)][left - i] = spec.fin;
          if (left - i >= 0) g[Math.max(0, wy - i - 1)][left - i] = spec.fin;
        }
      }
      if (ex2 === 'lure') { // 아귀 초롱
        const sx = left + 2;
        for (let i = 1; i <= 3; i++) if (cy - ry - i >= 0) g[Math.round(cy - ry - i)][sx + 3 - i] = spec.fin;
        const ly = Math.round(cy - ry - 4), lx = sx;
        if (ly >= 0) { g[ly][lx] = '#fff3a0'; if (lx + 1 < W) g[ly][lx + 1] = '#fff3a0'; if (ly + 1 < H) g[ly + 1][lx] = '#fff3a0'; }
      }
      if (ex2 === 'teeth') { // 뾰족니
        const ty = Math.round(cy + ry * 0.3);
        for (let x = left + 1; x < left + 6; x += 2) if (g[ty] && g[ty][x]) g[ty][x] = '#f8f8ff';
      }
      if (ex2 === 'tallfins') { // 개복치 상하 대형 지느러미
        for (let dx = -1; dx <= 1; dx++) {
          const x = Math.round(cx + len * 0.12) + dx;
          for (let k = 1; k <= 3 - Math.abs(dx); k++) {
            for (let y = 0; y < H; y++) if (g[y][x]) { if (y - k >= 0) g[y - k][x] = spec.fin; break; }
            for (let y = H - 1; y >= 0; y--) if (g[y][x]) { if (y + k < H) g[y + k][x] = spec.fin; break; }
          }
        }
      }
      if (ex2 === 'sparkle') { // 반짝이 (전설/미시크)
        for (let i = 0; i < 4; i++) {
          const x = Math.round(left + 3 + rand() * (len - 5));
          const y = Math.round(cy - ry * 0.5 + rand() * ry);
          if (g[y] && g[y][x]) g[y][x] = '#ffffff';
        }
      }
      if (ex2 === 'crown') { // 왕관
        const kx = Math.round(left + len * 0.16), ky = Math.round(cy - ry) - 1;
        for (let i = 0; i < 3; i++) if (ky - 1 >= 0) g[ky - 1][kx + i * 2] = '#ffd166';
        for (let i = 0; i < 5; i++) if (ky >= 0) g[ky][kx + i] = '#ffd166';
      }
      if (ex2 === 'trail') { // 혜성 꼬리 (뒤로 흩어지는 별가루)
        const startX = Math.round(left + len + tail) - 1;
        const trailCols = ['#ffd166', '#fff3a0', '#ffffff'];
        for (let i = 0; i < 5; i++) {
          const x = startX + i;
          if (x >= W) break;
          const spread = 1 + Math.floor(i / 2);
          const y = cy + Math.round(Math.sin(i * 2.1) * spread);
          if (y >= 0 && y < H && !g[y][x]) g[y][x] = trailCols[i % 3];
        }
      }
      if (ex2 === 'constellation') { // 몸에 새겨진 별자리
        const starPts = [];
        const n = 4;
        for (let i = 0; i < n; i++) {
          const x = Math.round(left + len * (0.25 + 0.55 * i / (n - 1)) + (rand() - 0.5) * 2);
          const y = Math.round(cy + (rand() - 0.5) * ry * 0.9);
          if (g[y] && g[y][x]) { starPts.push([x, y]); }
        }
        // 연결선 (희미한 픽셀)
        for (let i = 0; i < starPts.length - 1; i++) {
          const [x0, y0] = starPts[i], [x1, y1] = starPts[i + 1];
          const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
          for (let s = 1; s < steps; s++) {
            const x = Math.round(x0 + (x1 - x0) * s / steps);
            const y = Math.round(y0 + (y1 - y0) * s / steps);
            if (g[y] && g[y][x]) g[y][x] = '#6a72b0';
          }
        }
        for (const [x, y] of starPts) g[y][x] = '#fff8d0';
      }
    });

    return gridToCanvas(outlineGrid(g));
  }

  // 초승달 물고기 (미시크 전용 특수 형태)
  function genCrescent() {
    const W = 22, H = 22, g = newGrid(W, H);
    const cx = 10.5, cy = 10.5, R = 8.6;
    const cx2 = 14.2, cy2 = 8.2, R2 = 7.4;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const d1 = (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2;
      const d2 = (x + 0.5 - cx2) ** 2 + (y + 0.5 - cy2) ** 2;
      if (d1 <= R * R && d2 > R2 * R2) {
        g[y][x] = (x + y) % 5 === 0 ? '#fff6c8' : '#ffd166';
      }
    }
    // 눈 + 반짝이
    if (g[13] && g[13][6]) { g[13][6] = '#f8f8ff'; g[13][7] = '#16182b'; }
    [[4, 16], [8, 18], [16, 10]].forEach(([y, x]) => { if (g[y] && g[y][x]) g[y][x] = '#ffffff'; });
    return gridToCanvas(outlineGrid(g));
  }

  // 수정해파리 (반투명 돔 + 촉수)
  function genJelly() {
    const rows = [
      '.....AAAAA.....',
      '...AAAAAAAAA...',
      '..AABBAAAAAAA..',
      '..AABAAAAAAAA..',
      '.AAAAAAAAAAAAA.',
      '.AAAAAAAAAAAAA.',
      '.ACACACACACACA.',
      '..T..T...T..T..',
      '..T..T...T..T..',
      '...T..T.T..T...',
      '...T..T.T..T...',
      '....T.....T....',
      '....T..T..T....',
      '.......T.......',
    ];
    return rowsToCanvas(rows, { A: '#c3b2ea', B: '#f2ecff', C: '#a390d5', T: '#9d88d0' });
  }

  // 초신성 잉어 (빛나는 방사형 별)
  function genNova() {
    const W = 21, H = 21, g = newGrid(W, H);
    const cx = 10, cy = 10;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const d = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
      if (d <= 2.4) g[y][x] = '#ffffff';
      else if (d <= 4.4) g[y][x] = '#fff3a0';
      else if (d <= 6.4) g[y][x] = (x + y) % 3 === 0 ? '#ff9f5c' : '#ffd166';
    }
    // 8방향 광선
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    dirs.forEach(([dx, dy], i) => {
      const lenR = i < 4 ? 4 : 2;
      for (let k = 1; k <= lenR; k++) {
        const x = cx + dx * (6 + k), y = cy + dy * (6 + k);
        if (x >= 0 && x < W && y >= 0 && y < H) g[y][x] = k === lenR ? '#fff3a0' : '#ffd166';
      }
    });
    // 눈 (별에도 표정은 필요하다)
    g[9][7] = '#16182b';
    return gridToCanvas(outlineGrid(g));
  }

  // 별똥어 (별 모양)
  function genStar() {
    const rows = [
      '.....AA.....',
      '.....AA.....',
      '....ABBA....',
      '....ABBA....',
      'AAAABBBBAAAA',
      '.AABBBBBBAA.',
      '..ABBWBBBA..',
      '..ABBBBBBA..',
      '.AABBABBAA..',
      '.AA..AA..AA.',
      'A....A....A.',
    ];
    return rowsToCanvas(rows, { A: '#ffe08a', B: '#ffd166', W: '#16182b' });
  }

  // ---------- 정크 ----------
  const JUNK_SPRITES = {
    junk_boot: rowsToCanvas([
      '..AAAA...',
      '..AAAA...',
      '..ABBA...',
      '..AAAA...',
      '..AAAA...',
      '..AAAAA..',
      '.AAAAAAA.',
      'BBBBBBBB.',
      'BBBBBBBB.',
    ], { A: '#8a6f4d', B: '#5c4631' }),
    junk_can: rowsToCanvas([
      '.AAAAA.',
      'ABBBBBA',
      'AAAAAAA',
      'ABBCBBA',
      'ABCCCBA',
      'ABBCBBA',
      'AAAAAAA',
      'AAAAAAA',
    ], { A: '#9aa5b5', B: '#c3ccd9', C: '#e06a5a' }),
    junk_bottle: rowsToCanvas([
      '..AA..',
      '..AA..',
      '..AA..',
      '.ABBA.',
      'ABBBBA',
      'ABCBBA',
      'ABBBBA',
      'ABBBBA',
      'ABBCBA',
      'AAAAAA',
    ], { A: '#5f9e8f', B: '#8fd0be', C: '#c9f0e4' }),
    junk_weed: rowsToCanvas([
      '.A...B...',
      '.AA..B..A',
      '..A.BB..A',
      '.AA.B..AA',
      '.A..BB.A.',
      '.AA..B.AA',
      '..A.BB..A',
      '.AA.B..AA',
      '.A..B..A.',
    ], { A: '#4f8f5a', B: '#6fbf72' }),
    junk_key: rowsToCanvas([
      'AAA.........',
      'A.AAAAAAAAAA',
      'A.A....A.A.A',
      'AAA....A.A.A',
    ], { A: '#c8a24d' }),
  };

  // ---------- 캐릭터 (낚시꾼) ----------
  const CHAR_PAL = {
    T: '#e8b23c', // 모자
    t: '#c78f2a',
    S: '#f2c9a0', // 피부
    K: '#2b2d42', // 눈
    J: '#4a7fb5', // 자켓
    j: '#3a659a',
    P: '#3d4a63', // 바지
    B: '#6b4a2f', // 장화
  };
  const CHAR_IDLE_A = [
    '...TTTTTT...',
    '..TTTTTTTT..',
    '.tttttttttt.',
    '...SSSSSS...',
    '...SKSSKS...',
    '...SSSSSS...',
    '....SSSS....',
    '..JJJJJJJJ..',
    '.JJJJJJJJJJ.',
    '.JjJJJJJJjJ.',
    '.SjJJJJJJjS.',
    '..JJJJJJJJ..',
    '...PPPPPP...',
    '...PP..PP...',
    '...PP..PP...',
    '...BB..BB...',
    '..BBB..BBB..',
  ];
  const CHAR_IDLE_B = [
    '............',
    '...TTTTTT...',
    '..TTTTTTTT..',
    '.tttttttttt.',
    '...SSSSSS...',
    '...SKSSKS...',
    '...SSSSSS...',
    '....SSSS....',
    '..JJJJJJJJ..',
    '.JJJJJJJJJJ.',
    '.JjJJJJJJjJ.',
    '.SjJJJJJJjS.',
    '...PPPPPP...',
    '...PP..PP...',
    '...PP..PP...',
    '...BB..BB...',
    '..BBB..BBB..',
  ];
  const CHAR_CHARGE = [
    '...TTTTTT...',
    '..TTTTTTTT..',
    '.tttttttttt.',
    '...SSSSSS...',
    '...SKSSKS..S',
    '...SSSSSS.SJ',
    '....SSSS..J.',
    '..JJJJJJJJ..',
    '.JJJJJJJJJ..',
    '.JjJJJJJJ...',
    '.SjJJJJJJ...',
    '..JJJJJJJJ..',
    '...PPPPPP...',
    '...PP..PP...',
    '...PP..PP...',
    '...BB..BB...',
    '..BBB..BBB..',
  ];
  const CHAR_CAST = [
    '...TTTTTT...',
    '..TTTTTTTT..',
    '.tttttttttt.',
    '...SSSSSS...',
    '...SKSSKS...',
    '...SSSSSS...',
    '....SSSS....',
    '..JJJJJJJJSS',
    '.JJJJJJJJJJ.',
    '.JjJJJJJJj..',
    '.SjJJJJJJ...',
    '..JJJJJJJJ..',
    '...PPPPPP...',
    '...PP..PP...',
    '...PP..PP...',
    '...BB..BB...',
    '..BBB..BBB..',
  ];
  const CHAR_REEL_A = [
    '...TTTTTT...',
    '..TTTTTTTT..',
    '.tttttttttt.',
    '...SSSSSS...',
    '...SKSSKS...',
    '...SSSSSS...',
    '....SSSS....',
    '..JJJJJJJJ..',
    '.JJJJJJJJJSS',
    '.JjJJJJJJjSS',
    '..JJJJJJJJ..',
    '..JJJJJJJJ..',
    '...PPPPPP...',
    '...PP..PP...',
    '...PP..PP...',
    '...BB..BB...',
    '..BBB..BBB..',
  ];
  const CHAR_REEL_B = [
    '...TTTTTT...',
    '..TTTTTTTT..',
    '.tttttttttt.',
    '...SSSSSS...',
    '...SKSSKS...',
    '...SSSSSS...',
    '....SSSS....',
    '..JJJJJJJJSS',
    '.JJJJJJJJJSS',
    '.JjJJJJJJj..',
    '..JJJJJJJJ..',
    '..JJJJJJJJ..',
    '...PPPPPP...',
    '...PP..PP...',
    '...PP..PP...',
    '...BB..BB...',
    '..BBB..BBB..',
  ];
  const charFrames = {
    idleA: rowsToCanvas(CHAR_IDLE_A, CHAR_PAL),
    idleB: rowsToCanvas(CHAR_IDLE_B, CHAR_PAL),
    charge: rowsToCanvas(CHAR_CHARGE, CHAR_PAL),
    cast: rowsToCanvas(CHAR_CAST, CHAR_PAL),
    reelA: rowsToCanvas(CHAR_REEL_A, CHAR_PAL),
    reelB: rowsToCanvas(CHAR_REEL_B, CHAR_PAL),
  };

  // ---------- 캐시 & 공개 API ----------
  const fishCache = {};
  const goldCache = {};
  function baseFishCanvas(fish) {
    if (!fishCache[fish.id]) {
      if (fish.shape === 'crescent') fishCache[fish.id] = genCrescent();
      else if (fish.shape === 'star') fishCache[fish.id] = genStar();
      else if (fish.shape === 'jelly') fishCache[fish.id] = genJelly();
      else if (fish.shape === 'nova') fishCache[fish.id] = genNova();
      else if (fish.shape === 'junk') fishCache[fish.id] = JUNK_SPRITES[fish.id];
      else fishCache[fish.id] = genFish(fish.id, fish.sprite);
    }
    return fishCache[fish.id];
  }
  // 황금 변형: 명도를 유지한 채 금빛 그라데이션으로 재채색
  function goldVariant(fish) {
    if (goldCache[fish.id]) return goldCache[fish.id];
    const src = baseFishCanvas(fish);
    const cv = document.createElement('canvas');
    cv.width = src.width; cv.height = src.height;
    const ctx = cv.getContext('2d');
    ctx.drawImage(src, 0, 0);
    const img = ctx.getImageData(0, 0, cv.width, cv.height);
    const d = img.data;
    const lo = [110, 72, 18], hi = [255, 236, 150];
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      const lum = (0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]) / 255;
      if (lum < 0.16) { d[i] = 40; d[i + 1] = 28; d[i + 2] = 10; continue; } // 외곽선은 진갈색
      for (let c = 0; c < 3; c++) d[i + c] = Math.round(lo[c] + (hi[c] - lo[c]) * lum);
      const x = (i / 4) % cv.width, y = Math.floor(i / 4 / cv.width);
      if ((x * 7 + y * 13) % 31 === 0) { d[i] = 255; d[i + 1] = 255; d[i + 2] = 255; }
    }
    ctx.putImageData(img, 0, 0);
    goldCache[fish.id] = cv;
    return cv;
  }
  function fishCanvas(fish, gold = false) {
    return gold ? goldVariant(fish) : baseFishCanvas(fish);
  }

  // 대상 캔버스에 정수 배율로 중앙 배치 (도감/리빌 카드용)
  function renderTo(canvas, src, { silhouette = false } = {}) {
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const scale = Math.max(1, Math.floor(Math.min(canvas.width / src.width, canvas.height / src.height)));
    const dw = src.width * scale, dh = src.height * scale;
    const dx = Math.floor((canvas.width - dw) / 2), dy = Math.floor((canvas.height - dh) / 2);
    ctx.drawImage(src, dx, dy, dw, dh);
    if (silhouette) {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = '#101224';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = 'source-over';
    }
  }

  return { charFrames, fishCanvas, renderTo, rowsToCanvas };
})();
