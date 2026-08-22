/* MOONPOND — 코어 게임 로직 (상태 머신 + 릴링 미니게임 + 저장) */
const Game = (() => {
  const SAVE_KEY = 'moonpond_save_v1';

  // ---------- 저장 ----------
  const defaultStats = () => ({
    fishCatch: 0, junkCatch: 0, goldCatch: 0, nightCatch: 0,
    maxSize: 0, bestCombo: 0, meteorCatch: 0,
  });
  const defaultSave = () => ({
    coins: 0,
    zone: 'pond',
    zonesOwned: ['pond'],
    rodsOwned: ['rod0'],
    luresOwned: ['lure0'],
    rod: 'rod0',
    lure: 'lure0',
    dex: {},           // id -> {count, best, gold?}
    totalCatch: 0,
    muted: false,
    seenEnding: false,
    tutCast: 0, tutBite: 0, tutReel: 0,
    stats: defaultStats(),
    ach: {},
    quests: null,
  });
  let save = defaultSave();

  function persist() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* 무시 */ }
  }
  function load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        save = Object.assign(defaultSave(), parsed);
        save.stats = Object.assign(defaultStats(), parsed.stats || {});
        save.ach = parsed.ach || {};
      }
    } catch (e) { save = defaultSave(); }
  }

  // ---------- 상태 ----------
  let state = 'title';
  let stateT = 0;
  const CHAR_X = 22, CHAR_Y = 141;

  // 캐스팅
  let castPower = 0, chargeT = 0, lastTickZone = -1;
  // 찌
  let bobX = 0, bobY = 0, castP = 0;
  let flyT = 0, flyFrom = null, flyDur = 0.55;
  // 대기/입질
  let waitTimer = 0, biteTimer = 0, rippleTimer = 0;
  // 릴링
  let curFish = null, curSize = 0, curPrice = 0, curGold = false;
  let combo = 0;
  let fishPos = 0.5, fishTarget = 0.5, fishVel = 0, fishRetarget = 0;
  let barPos = 0.5, barVel = 0, progress = 0.35;
  let holding = false, reelSndT = 0, strainSndT = 0;
  // 캐치 연출
  let catchT = 0;

  const TRACK_X = 445, TRACK_Y = 52, TRACK_H = 164, TRACK_W = 16;

  const fishIcon = Sprites.rowsToCanvas([
    '..AAA...',
    '.AAAAA.A',
    'AWAAAAAA',
    '.AAAAA.A',
    '..AAA...',
  ], { A: '#d8e6f5', W: '#1a1c2c' });

  // ---------- 도우미 ----------
  const rodSpec = () => FishData.RODS.find(r => r.id === save.rod);
  const lureSpec = () => FishData.LURES.find(l => l.id === save.lure);
  const zoneSpec = () => FishData.ZONES.find(z => z.id === save.zone);

  function setState(s) { state = s; stateT = 0; }

  // ---------- 어종 추첨 ----------
  function rollCatch() {
    const lure = lureSpec();
    // 정크
    const junkChance = 0.1 * (lure.junkMul || 1);
    if (Math.random() < junkChance) {
      const junks = FishData.FISH.filter(f => f.zone === 'junk');
      const weights = junks.map(j => j.rarity === 'uncommon' ? 0.2 : 1);
      return weightedPick(junks, weights);
    }
    const night = Water.isNight;
    const cands = [], weights = [];
    for (const f of FishData.FISH) {
      if (f.zone === 'junk') continue;
      if (f.zone !== save.zone && f.zone !== 'any') continue;
      if (f.time === 'night' && !night) continue;
      if (f.time === 'day' && night) continue;
      const rar = FishData.RARITIES[f.rarity];
      if (f.rarity === 'mythic' && castP < 0.7) continue; // 미시크는 깊은 곳에서만
      let w = rar.weight;
      w *= 1 + castP * rar.tier * 0.35;               // 깊은 캐스팅 → 상위 등급 가중
      if (rar.tier === 0) w *= 1 - castP * 0.4;       // 깊으면 커먼 감소
      if (rar.tier >= 2 && lure.rareMul) w *= lure.rareMul;
      if (f.time === 'night' && lure.nightMul) w *= lure.nightMul;
      if (f.rarity === 'mythic' && lure.mythicMul) w *= lure.mythicMul;
      if (rar.tier >= 2) w *= Weather.spec.rareMul;   // 날씨 보정
      if (f.rarity === 'mythic') w *= Weather.spec.mythicMul;
      cands.push(f); weights.push(w);
    }
    return weightedPick(cands, weights);
  }
  function weightedPick(items, weights) {
    const total = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (let i = 0; i < items.length; i++) {
      r -= weights[i];
      if (r <= 0) return items[i];
    }
    return items[items.length - 1];
  }

  // ---------- 흐름 ----------
  function startFromTitle() {
    setState('idle');
    UI.hint('스페이스(또는 클릭)를 길게 눌러 캐스팅!', save.tutCast < 1);
  }

  function beginCharge() {
    setState('charge');
    chargeT = 0; castPower = 0; lastTickZone = -1;
  }

  function doCast() {
    castP = Math.max(0.12, castPower);
    Sound.cast();
    bobX = 110 + castP * 340;
    bobY = 208 - castP * 46;
    flyFrom = rodTip('cast');
    flyDur = 0.4 + castP * 0.3;
    flyT = 0;
    setState('flying');
    save.tutCast++;
    persist();
  }

  function landBobber() {
    setState('waiting');
    Sound.splash();
    Particles.splash(bobX, bobY, 0.5 + castP * 0.5);
    Particles.ripple(bobX, bobY);
    const lure = lureSpec();
    waitTimer = (2.5 + Math.random() * 5.5) * (lure.biteSpeed || 1) * Weather.spec.biteMul;
    rippleTimer = 1.2;
    if (save.tutBite < 2) UI.hint('찌가 잠기고 ! 가 뜨면 바로 낚아채세요!');
  }

  function triggerBite() {
    setState('bite');
    biteTimer = 0.9;
    Sound.bite();
    Particles.ripple(bobX, bobY);
    Particles.shake(2, 0.15);
  }

  function hookFish() {
    curFish = rollCatch();
    const t = Math.pow(Math.random(), 1.7);
    curSize = Math.round(curFish.size[0] + (curFish.size[1] - curFish.size[0]) * t);
    curPrice = curFish.zone === 'junk' ? curFish.price : Math.max(1, Math.round(curFish.price * (0.8 + 0.6 * t)));
    // 황금 변형 (물고기 한정)
    curGold = curFish.zone !== 'junk' && Math.random() < 0.05 * Weather.spec.shinyMul;
    if (curGold) curPrice *= 4;
    Sound.hook();
    save.tutBite++;
    // 정크는 미니게임 없이 바로 끌어올림
    if (curFish.zone === 'junk') {
      startCatchAnim();
      return;
    }
    fishPos = 0.35; fishTarget = 0.5; fishVel = 0; fishRetarget = 0;
    barPos = 0.6; barVel = 0; progress = 0.35;
    setState('reeling');
    if (save.tutReel < 2) UI.hint('꾹 누르면 바 상승! 물고기를 바 안에 가두세요!');
    save.tutReel++;
  }

  function fishDifficulty() {
    const tier = FishData.RARITIES[curFish.rarity].tier + (curGold ? 1 : 0);
    return {
      speed: 0.26 + tier * 0.13,
      dart: tier >= 2 ? 0.25 + tier * 0.12 : 0,
      jitter: 0.15 + tier * 0.1,
    };
  }

  function startCatchAnim() {
    setState('catching');
    catchT = 0;
    Sound.splash();
    Particles.splash(bobX, bobY, 1.2);
    Particles.shake(3, 0.3);
    Particles.ripple(bobX, bobY);
  }

  function finishCatch() {
    const isJunk = curFish.zone === 'junk';
    const isNew = !save.dex[curFish.id];
    const prev = save.dex[curFish.id];
    const isRecord = prev && curSize > prev.best;
    if (prev) {
      prev.count++;
      prev.best = Math.max(prev.best, curSize);
      if (curGold) prev.gold = true;
    } else {
      save.dex[curFish.id] = { count: 1, best: curSize, gold: curGold || undefined };
    }
    save.totalCatch++;

    // 통계 + 콤보
    const night = Water.isNight;
    if (isJunk) {
      save.stats.junkCatch++;
    } else {
      save.stats.fishCatch++;
      if (night) save.stats.nightCatch++;
      if (curGold) save.stats.goldCatch++;
      if (Weather.type === 'meteor') save.stats.meteorCatch++;
      save.stats.maxSize = Math.max(save.stats.maxSize, curSize);
      combo++;
      save.stats.bestCombo = Math.max(save.stats.bestCombo, combo);
      UI.setCombo(combo);
    }
    // 콤보 보너스 (2연속부터, 최대 +80%)
    const comboBonus = (!isJunk && combo >= 2) ? Math.min(combo, 10) * 0.08 : 0;
    const finalPrice = Math.round(curPrice * (1 + comboBonus));
    persist();

    const rar = FishData.RARITIES[curFish.rarity];
    Sound.fanfare(curGold ? Math.min(5, rar.tier + 1) : rar.tier);
    if (rar.tier >= 2 || curGold) Particles.shake(2 + rar.tier, 0.3);
    document.getElementById('stage').classList.remove('flash');
    if (rar.tier >= 3 || curGold) {
      void document.getElementById('stage').offsetWidth;
      document.getElementById('stage').classList.add('flash');
    }

    setState('reveal');
    UI.showReveal(curFish, {
      size: curSize, isNew, isRecord, price: finalPrice,
      gold: curGold, combo, comboBonus,
    }, () => {
      save.coins += finalPrice;
      Sound.coin();
      UI.setCoins(save.coins);
      UI.updateDexProgress();
      setState('idle');
      // 의뢰 / 업적
      Quests.onCatch(save, curFish, { size: curSize, gold: curGold, night, junk: isJunk });
      Quests.checkAch(save);
      persist();
      // 도감 완성 체크
      const done = FishData.FISH.every(f => save.dex[f.id]);
      if (done && !save.seenEnding) {
        save.seenEnding = true;
        persist();
        setTimeout(() => UI.showEnding(), 350);
      }
    });
  }

  function escapeFish(msg) {
    Sound.escape();
    Particles.splash(bobX, bobY, 0.6);
    if (combo >= 3) UI.toast(`콤보 끊김… (×${combo})`, 'bad');
    else UI.toast(msg || '앗, 놓쳤다…', 'bad');
    combo = 0;
    UI.setCombo(0);
    curFish = null;
    setState('idle');
  }

  // ---------- 입력 ----------
  function press() {
    switch (state) {
      case 'title': break; // main에서 처리
      case 'idle': beginCharge(); break;
      case 'waiting':
        // 일찍 감아버리기 → 회수
        setState('idle');
        UI.toast('찌를 거둬들였다');
        break;
      case 'bite': hookFish(); break;
      case 'reeling': holding = true; break;
      case 'reveal': UI.dismissReveal(); break;
    }
  }
  function release() {
    if (state === 'charge') doCast();
    holding = false;
  }

  // ---------- 상점/지역 ----------
  function buy(kind, id) {
    const item = (kind === 'rod' ? FishData.RODS : FishData.LURES).find(i => i.id === id);
    if (!item || save.coins < item.price) return;
    save.coins -= item.price;
    if (kind === 'rod') { save.rodsOwned.push(id); save.rod = id; }
    else { save.luresOwned.push(id); save.lure = id; }
    Sound.buy();
    UI.setCoins(save.coins);
    UI.toast(item.name + ' 획득!', 'gold');
    persist();
  }
  function addCoins(n) {
    save.coins += n;
    UI.setCoins(save.coins);
  }
  function unlockZone(id) {
    const z = FishData.ZONES.find(z2 => z2.id === id);
    if (!z || save.coins < z.price) return;
    if (z.needs && !save.dex[z.needs]) return;
    save.coins -= z.price;
    save.zonesOwned.push(id);
    save.zone = id;
    Sound.buy();
    UI.setCoins(save.coins);
    UI.setZoneName(z.name);
    UI.toast(z.name + ' 해금!', 'gold');
    persist();
  }
  function setZone(id) {
    save.zone = id;
    UI.setZoneName(zoneSpec().name);
    if (state !== 'title' && state !== 'idle') setState('idle');
    persist();
  }

  // ---------- 업데이트 ----------
  function update(dt) {
    stateT += dt;
    switch (state) {
      case 'charge': {
        chargeT += dt;
        castPower = Math.abs(Math.sin(chargeT * 2.4));
        const zone = Math.floor(castPower * 4);
        if (zone !== lastTickZone) { Sound.chargeTick(castPower); lastTickZone = zone; }
        break;
      }
      case 'flying': {
        flyT += dt;
        if (flyT >= flyDur) landBobber();
        break;
      }
      case 'waiting': {
        waitTimer -= dt;
        rippleTimer -= dt;
        if (rippleTimer <= 0) {
          Particles.ripple(bobX, bobY);
          rippleTimer = 1.4 + Math.random() * 1.2;
        }
        if (waitTimer <= 0) triggerBite();
        break;
      }
      case 'bite': {
        biteTimer -= dt;
        if (biteTimer <= 0) escapeFish('입질이 끊겼다…');
        break;
      }
      case 'reeling': updateReeling(dt); break;
      case 'catching': {
        catchT += dt;
        if (catchT >= 0.8) finishCatch();
        break;
      }
    }
  }

  function updateReeling(dt) {
    const rod = rodSpec();
    const diff = fishDifficulty();
    const barH = rod.barSize / TRACK_H;

    // 물고기 AI
    fishRetarget -= dt;
    if (fishRetarget <= 0) {
      fishTarget = Math.random();
      fishRetarget = 0.5 + Math.random() * 1.0;
      if (diff.dart && Math.random() < diff.dart) {
        fishVel += (fishTarget > fishPos ? 1 : -1) * diff.speed * 2.2;
      }
    }
    const dir = fishTarget - fishPos;
    fishVel += dir * diff.speed * 6 * dt;
    fishVel *= Math.pow(0.15, dt); // 감쇠
    fishVel += (Math.random() - 0.5) * diff.jitter * dt * 10;
    fishPos = Math.max(0.02, Math.min(0.98, fishPos + fishVel * dt));

    // 플레이어 바
    if (holding) barVel -= 3.6 * dt;
    else barVel += 3.0 * dt;
    barVel = Math.max(-1.6, Math.min(1.6, barVel));
    barPos += barVel * dt;
    const half = barH / 2;
    if (barPos < half) { barPos = half; barVel *= -0.25; }
    if (barPos > 1 - half) { barPos = 1 - half; barVel *= -0.25; }

    // 진행도
    const inside = Math.abs(fishPos - barPos) < half;
    if (inside) {
      progress += 0.185 * rod.reelPower * dt;
      reelSndT -= dt;
      if (reelSndT <= 0) { Sound.reelTick(); reelSndT = 0.1; }
    } else {
      progress -= 0.115 * rod.drain * dt;
      strainSndT -= dt;
      if (strainSndT <= 0) { Sound.strain(); strainSndT = 0.35; }
    }
    progress = Math.max(0, Math.min(1, progress));
    if (progress >= 1) { startCatchAnim(); return; }
    if (progress <= 0) { escapeFish('줄이 끊어졌다!'); return; }

    // 릴링 중 찌 요동
    if (Math.random() < dt * 6) Particles.ripple(bobX + (Math.random() - 0.5) * 8, bobY);
  }

  // ---------- 렌더 ----------
  function rodTip(pose) {
    const hx = CHAR_X + 10, hy = CHAR_Y + 10;
    let ang, len = 24;
    if (pose === 'idle') ang = -0.9;
    else if (pose === 'charge') ang = -1.15 - castPower * 0.75;
    else ang = -0.55;
    return { x: hx + Math.cos(ang) * len, y: hy + Math.sin(ang) * len, hx, hy, ang };
  }

  function charPose() {
    if (state === 'charge') return 'charge';
    if (state === 'reeling' || state === 'catching') return Math.floor(stateT * 8) % 2 ? 'reelA' : 'reelB';
    if (state === 'flying' || state === 'waiting' || state === 'bite') return 'cast';
    return Math.floor(Water.time * 1.4) % 2 ? 'idleA' : 'idleB';
  }

  function draw(ctx) {
    // 캐릭터
    const pose = charPose();
    const poseKey = { idleA: 'idleA', idleB: 'idleB', charge: 'charge', cast: 'cast', reelA: 'reelA', reelB: 'reelB' }[pose] || 'idleA';
    ctx.drawImage(Sprites.charFrames[poseKey], CHAR_X, CHAR_Y);

    if (state === 'title') return;

    // 낚싯대
    const poseForRod = state === 'charge' ? 'charge' : (state === 'idle' ? 'idle' : 'cast');
    const tip = rodTip(poseForRod);
    ctx.strokeStyle = '#8a6a3f';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(tip.hx, tip.hy);
    ctx.lineTo(tip.x, tip.y);
    ctx.stroke();
    ctx.lineWidth = 1;

    // 캐스팅 게이지
    if (state === 'charge') {
      const gx = CHAR_X - 4, gy = CHAR_Y - 16, gw = 46, gh = 6;
      ctx.fillStyle = 'rgba(10,13,30,0.8)';
      ctx.fillRect(gx - 1, gy - 1, gw + 2, gh + 2);
      const fillW = Math.round(gw * castPower);
      const col = castPower > 0.7 ? '#ffd166' : castPower > 0.4 ? '#6ee787' : '#58a6ff';
      ctx.fillStyle = col;
      ctx.fillRect(gx, gy, fillW, gh);
      // 딥존 마커
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillRect(gx + Math.round(gw * 0.7), gy - 2, 1, gh + 4);
      if (castPower > 0.7) {
        ctx.fillStyle = '#fff3a0';
        ctx.fillRect(gx + gw + 3, gy - 1, 3, 3);
        ctx.fillRect(gx + gw + 4, gy + 3, 1, 3);
      }
    }

    // 찌 + 낚싯줄
    if (state === 'flying') {
      const t = flyT / flyDur;
      const e = t;
      const x = flyFrom.x + (bobX - flyFrom.x) * e;
      const arc = Math.sin(t * Math.PI) * (30 + castP * 40);
      const y = flyFrom.y + (bobY - flyFrom.y) * e - arc;
      drawLine(ctx, tip, x, y, 0.15);
      drawBobber(ctx, x, y);
    } else if (state === 'waiting' || state === 'bite' || state === 'reeling') {
      const bob = Water.bobAt(bobX) * 0.8;
      let y = bobY + bob;
      if (state === 'bite') y += 3 + Math.sin(stateT * 40) * 1.2;
      if (state === 'reeling') y += Math.sin(stateT * 25) * 1.5;
      drawLine(ctx, tip, bobX, y, state === 'reeling' ? 0 : 0.3);
      drawBobber(ctx, bobX, y);
      if (state === 'bite') drawAlert(ctx, bobX, y - 18, stateT);
    }

    // 릴링 미니게임
    if (state === 'reeling') drawReelUI(ctx);

    // 캐치 점프 연출
    if (state === 'catching') {
      const t = catchT / 0.8;
      const cv = Sprites.fishCanvas(curFish, curGold);
      const x = bobX + (CHAR_X + 60 - bobX) * t * 0.4;
      const y = bobY - Math.sin(t * Math.PI) * 55;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-t * 2.2);
      ctx.drawImage(cv, -cv.width / 2, -cv.height / 2);
      ctx.restore();
      if (Math.random() < 0.3) {
        Particles.spawn({
          x, y, vx: (Math.random() - 0.5) * 30, vy: 20,
          life: 0.4, color: '#cfe8f5', g: 60,
        });
      }
    }
  }

  function drawLine(ctx, tip, x, y, sag) {
    ctx.strokeStyle = 'rgba(235,240,250,0.55)';
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    const mx = (tip.x + x) / 2, my = (tip.y + y) / 2 + (x - tip.x) * sag;
    ctx.quadraticCurveTo(mx, my, x, y);
    ctx.stroke();
  }
  function drawBobber(ctx, x, y) {
    ctx.fillStyle = '#e84545';
    ctx.fillRect(Math.round(x) - 1, Math.round(y) - 3, 3, 2);
    ctx.fillStyle = '#f4f4f4';
    ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 2);
  }
  function drawAlert(ctx, x, y, t) {
    const s = t < 0.12 ? 1 + (0.12 - t) * 8 : 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = '#141627';
    ctx.fillRect(-3, -8, 6, 12);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(-2, -7, 4, 7);
    ctx.fillRect(-2, 2, 4, 2);
    ctx.restore();
  }

  function drawReelUI(ctx) {
    const rod = rodSpec();
    const barH = rod.barSize;
    // 패널 (황금 개체는 금테)
    ctx.fillStyle = 'rgba(10,13,30,0.82)';
    ctx.fillRect(TRACK_X - 8, TRACK_Y - 10, TRACK_W + 26, TRACK_H + 20);
    ctx.strokeStyle = curGold ? '#ffd166' : '#3a4270';
    ctx.strokeRect(TRACK_X - 7.5, TRACK_Y - 9.5, TRACK_W + 25, TRACK_H + 19);
    // 트랙
    ctx.fillStyle = '#171a2e';
    ctx.fillRect(TRACK_X, TRACK_Y, TRACK_W, TRACK_H);
    // 플레이어 바
    const inside = Math.abs(fishPos - barPos) < barH / TRACK_H / 2;
    const by = TRACK_Y + barPos * TRACK_H - barH / 2;
    ctx.fillStyle = inside ? 'rgba(110,231,135,0.85)' : 'rgba(88,166,255,0.75)';
    ctx.fillRect(TRACK_X + 1, by, TRACK_W - 2, barH);
    // 물고기 아이콘
    const fy = TRACK_Y + fishPos * TRACK_H;
    ctx.drawImage(fishIcon, TRACK_X + TRACK_W / 2 - 4, fy - 3);
    // 진행도 (오른쪽 기둥)
    const pH = Math.round(TRACK_H * progress);
    ctx.fillStyle = '#171a2e';
    ctx.fillRect(TRACK_X + TRACK_W + 5, TRACK_Y, 5, TRACK_H);
    const pc = progress > 0.66 ? '#6ee787' : progress > 0.33 ? '#ffd166' : '#ff7a7a';
    ctx.fillStyle = pc;
    ctx.fillRect(TRACK_X + TRACK_W + 5, TRACK_Y + TRACK_H - pH, 5, pH);
  }

  // ---------- 초기화 ----------
  function init() {
    load();
    Sound.setMuted(save.muted);
    document.getElementById('btn-mute').textContent = save.muted ? '✕' : '♪';
    UI.setCoins(save.coins, false);
    UI.setZoneName(zoneSpec().name);
    UI.updateDexProgress();
    UI.setWeather(Weather.icon, Weather.name);
    Quests.ensure(save);
  }

  return {
    get save() { return save; },
    get state() { return state; },
    get combo() { return combo; },
    get _debug() { return { barPos, fishPos, progress, castP, castPower, curGold }; },
    init, persist, update, draw,
    press, release, addCoins,
    startFromTitle, buy, unlockZone, setZone,
  };
})();
