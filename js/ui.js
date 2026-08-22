/* MOONPOND — DOM UI (도감/상점/리빌/토스트) */
const UI = (() => {
  const $ = id => document.getElementById(id);

  let coinShown = 0, coinTarget = 0, coinAnim = null;
  let selectedDexId = null;
  let shopTab = 'rod';
  let journalTab = 'quest';
  let revealCallback = null;

  // ---------- 날씨 / 콤보 ----------
  function setWeather(icon, name) {
    $('weather-icon').textContent = icon;
    $('weather-name').textContent = name;
    const box = $('weather-box');
    box.classList.remove('coin-pop');
    void box.offsetWidth;
    box.classList.add('coin-pop');
  }
  function setCombo(n) {
    const el = $('combo-badge');
    if (n >= 2) {
      el.classList.remove('hidden');
      $('combo-num').textContent = '×' + n;
      el.classList.remove('combo-pop');
      void el.offsetWidth;
      el.classList.add('combo-pop');
    } else {
      el.classList.add('hidden');
    }
  }

  // ---------- 코인 ----------
  function setCoins(n, animate = true) {
    coinTarget = n;
    $('shop-coin-count').textContent = n.toLocaleString();
    if (!animate) {
      coinShown = n;
      $('coin-count').textContent = n.toLocaleString();
      return;
    }
    const box = $('coin-box');
    box.classList.remove('coin-pop');
    void box.offsetWidth;
    box.classList.add('coin-pop');
    if (coinAnim) cancelAnimationFrame(coinAnim);
    const start = coinShown, diff = coinTarget - start, t0 = performance.now();
    const dur = Math.min(700, 250 + Math.abs(diff) * 2);
    (function step(now) {
      const t = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - t, 3);
      coinShown = Math.round(start + diff * e);
      $('coin-count').textContent = coinShown.toLocaleString();
      if (t < 1) coinAnim = requestAnimationFrame(step);
    })(t0);
  }

  // ---------- 토스트 / 힌트 ----------
  function toast(text, type = '') {
    const el = document.createElement('div');
    el.className = 'toast' + (type ? ' ' + type : '');
    el.textContent = text;
    $('toast-area').appendChild(el);
    setTimeout(() => el.remove(), 2900);
  }
  let hintTimer = null;
  function hint(text, sticky = false) {
    const el = $('hint-text');
    el.textContent = text;
    el.classList.add('show');
    if (hintTimer) clearTimeout(hintTimer);
    if (!sticky) hintTimer = setTimeout(() => el.classList.remove('show'), 3200);
  }
  function hideHint() {
    $('hint-text').classList.remove('show');
    if (hintTimer) clearTimeout(hintTimer);
  }

  // ---------- 모달 공통 ----------
  function anyModalOpen() {
    return !$('dex-modal').classList.contains('hidden')
      || !$('shop-modal').classList.contains('hidden')
      || !$('zone-modal').classList.contains('hidden')
      || !$('journal-modal').classList.contains('hidden')
      || !$('reveal-overlay').classList.contains('hidden')
      || !$('ending-overlay').classList.contains('hidden');
  }
  function closeAll() {
    ['dex-modal', 'shop-modal', 'zone-modal', 'journal-modal'].forEach(id => $(id).classList.add('hidden'));
  }

  // ---------- 도감 ----------
  function dexTotals() {
    const total = FishData.FISH.length;
    const seen = FishData.FISH.filter(f => Game.save.dex[f.id]).length;
    return { total, seen, pct: Math.floor(seen / total * 100) };
  }
  function updateDexProgress() {
    const { pct } = dexTotals();
    $('dex-pct').textContent = pct + '%';
  }
  function openDex() {
    Sound.open();
    closeAll();
    renderDexGrid();
    renderDexDetail();
    $('dex-modal').classList.remove('hidden');
  }
  function renderDexGrid() {
    const grid = $('dex-grid');
    grid.innerHTML = '';
    const { seen, total, pct } = dexTotals();
    $('dex-head-pct').textContent = `${seen}/${total} (${pct}%)`;
    for (const sec of FishData.DEX_SECTIONS) {
      const fishes = FishData.FISH.filter(f => f.zone === sec.id);
      if (!fishes.length) continue;
      const label = document.createElement('div');
      label.className = 'dex-section';
      label.textContent = sec.label;
      grid.appendChild(label);
      for (const f of fishes) {
        const entry = Game.save.dex[f.id];
        const cell = document.createElement('div');
        cell.className = 'dex-cell' + (entry ? '' : ' unseen') + (selectedDexId === f.id ? ' selected' : '');
        cell.dataset.rarity = f.rarity;
        cell.style.setProperty('--rc', entry ? FishData.RARITIES[f.rarity].color : 'transparent');
        const cv = document.createElement('canvas');
        cv.width = 56; cv.height = 56;
        Sprites.renderTo(cv, Sprites.fishCanvas(f), { silhouette: !entry });
        cell.appendChild(cv);
        if (entry) {
          const cnt = document.createElement('span');
          cnt.className = 'dex-count';
          cnt.textContent = '×' + entry.count;
          cell.appendChild(cnt);
          if (entry.gold) {
            const star = document.createElement('span');
            star.className = 'dex-gold';
            star.textContent = '★';
            cell.appendChild(star);
          }
        }
        cell.addEventListener('click', () => {
          Sound.click();
          selectedDexId = f.id;
          renderDexGrid();
          renderDexDetail();
        });
        grid.appendChild(cell);
      }
    }
  }
  function renderDexDetail() {
    const box = $('dex-detail');
    if (!selectedDexId) {
      box.innerHTML = '<div class="dex-detail-empty">항목을 선택하세요</div>';
      return;
    }
    const f = FishData.byId[selectedDexId];
    const entry = Game.save.dex[f.id];
    const rar = FishData.RARITIES[f.rarity];
    box.innerHTML = '';
    const cv = document.createElement('canvas');
    cv.width = 96; cv.height = 96;
    if (!entry) cv.className = 'unseen';
    Sprites.renderTo(cv, Sprites.fishCanvas(f), { silhouette: !entry });
    box.appendChild(cv);
    const name = document.createElement('div');
    name.className = 'dd-name';
    name.textContent = entry ? f.name : '???';
    box.appendChild(name);
    const rarEl = document.createElement('div');
    rarEl.className = 'dd-rarity';
    rarEl.style.color = rar.color;
    rarEl.textContent = rar.name;
    box.appendChild(rarEl);
    const desc = document.createElement('div');
    desc.className = 'dd-desc';
    desc.textContent = entry ? f.desc : '아직 만나지 못한 생물. 힌트: ' + hintFor(f);
    box.appendChild(desc);
    if (entry) {
      addRow(box, '잡은 수', '×' + entry.count);
      addRow(box, '최대 기록', entry.best + ' cm');
      addRow(box, '판매가', '● ' + f.price);
      if (entry.gold) addRow(box, '황금 개체', '★ 확보');
    } else {
      addRow(box, '출현', hintZone(f));
      addRow(box, '시간대', f.time === 'night' ? '밤' : f.time === 'day' ? '낮' : '언제나');
    }
  }
  function addRow(box, k, v) {
    const row = document.createElement('div');
    row.className = 'dd-row';
    row.innerHTML = `<span>${k}</span><b>${v}</b>`;
    box.appendChild(row);
  }
  function hintZone(f) {
    if (f.zone === 'any') return '모든 지역';
    if (f.zone === 'junk') return '어디서든…';
    return (FishData.ZONES.find(z => z.id === f.zone) || {}).name || '?';
  }
  function hintFor(f) {
    const parts = [];
    parts.push(hintZone(f));
    if (f.time === 'night') parts.push('밤에만');
    if (f.time === 'day') parts.push('낮에만');
    if (f.rarity === 'mythic') parts.push('아주 깊은 곳');
    return parts.join(' · ');
  }

  // ---------- 상점 ----------
  function openShop() {
    Sound.open();
    closeAll();
    renderShop();
    $('shop-modal').classList.remove('hidden');
  }
  function renderShop() {
    document.querySelectorAll('.shop-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === shopTab));
    const list = $('shop-list');
    list.innerHTML = '';
    const items = shopTab === 'rod' ? FishData.RODS : FishData.LURES;
    items.forEach((item, idx) => {
      const el = document.createElement('div');
      el.className = 'shop-item';
      const owned = shopTab === 'rod' ? Game.save.rodsOwned.includes(item.id) : Game.save.luresOwned.includes(item.id);
      const equipped = shopTab === 'rod' ? Game.save.rod === item.id : Game.save.lure === item.id;
      if (equipped) el.classList.add('owned-equipped');

      const icon = document.createElement('div');
      icon.className = 'shop-icon';
      icon.textContent = item.icon;
      const info = document.createElement('div');
      info.className = 'shop-info';
      info.innerHTML = `<div class="shop-name">${item.name}</div><div class="shop-desc">${item.desc}</div>`;
      const btn = document.createElement('button');
      btn.className = 'shop-action';

      const prevOwned = idx === 0 || (shopTab === 'rod'
        ? Game.save.rodsOwned.includes(items[idx - 1].id)
        : true);

      if (equipped) {
        btn.classList.add('equipped');
        btn.textContent = '장착 중';
      } else if (owned) {
        btn.classList.add('equip');
        btn.textContent = '장착';
        btn.addEventListener('click', () => {
          Sound.click();
          if (shopTab === 'rod') Game.save.rod = item.id; else Game.save.lure = item.id;
          Game.persist();
          renderShop();
        });
      } else if (!prevOwned) {
        btn.classList.add('cant');
        btn.textContent = '이전 단계 필요';
      } else {
        const afford = Game.save.coins >= item.price;
        btn.classList.add(afford ? 'buy' : 'cant');
        btn.textContent = '● ' + item.price.toLocaleString();
        btn.addEventListener('click', () => {
          if (!afford) { Sound.error(); toast('코인이 부족해요', 'bad'); return; }
          const kind = shopTab;
          Game.buy(kind, item.id);
          el.classList.add('bought');
          setTimeout(renderShop, 60);
        });
      }
      el.append(icon, info, btn);
      list.appendChild(el);
    });
  }

  // ---------- 지역 선택 ----------
  function openZones() {
    Sound.open();
    closeAll();
    renderZones();
    $('zone-modal').classList.remove('hidden');
  }
  function renderZones() {
    const list = $('zone-list');
    list.innerHTML = '';
    for (const z of FishData.ZONES) {
      const owned = Game.save.zonesOwned.includes(z.id);
      const current = Game.save.zone === z.id;
      const el = document.createElement('div');
      el.className = 'zone-item' + (current ? ' current' : '') + (owned ? '' : ' locked');
      const sw = document.createElement('div');
      sw.className = 'zone-swatch';
      sw.style.background = z.swatch;
      const info = document.createElement('div');
      info.className = 'zone-info';
      info.innerHTML = `<div class="zone-title">${z.name}</div><div class="zone-sub">${z.desc}</div>`;
      const keyMissing = z.needs && !Game.save.dex[z.needs];
      const right = document.createElement('div');
      if (current) { right.className = 'zone-check'; right.textContent = '낚시 중'; }
      else if (!owned && keyMissing) { right.className = 'zone-price'; right.textContent = '🔑 ???'; }
      else if (!owned) { right.className = 'zone-price'; right.textContent = (z.needs ? '🔑 ' : '● ') + z.price.toLocaleString(); }
      el.append(sw, info, right);
      el.addEventListener('click', () => {
        if (owned) {
          if (!current) {
            Sound.click();
            Game.setZone(z.id);
            toast(z.name + '(으)로 이동!');
          }
          closeAll();
        } else if (keyMissing) {
          Sound.error();
          toast('굳게 잠겨 있다… 열쇠가 필요할 것 같다', 'bad');
        } else if (Game.save.coins >= z.price) {
          Game.unlockZone(z.id);
          if (z.needsDesc) toast(z.needsDesc, 'gold');
          renderZones();
        } else {
          Sound.error();
          toast(`코인 ${z.price.toLocaleString()}개가 필요해요`, 'bad');
        }
      });
      list.appendChild(el);
    }
  }

  // ---------- 모험 일지 ----------
  function openJournal() {
    Sound.open();
    closeAll();
    renderJournal();
    $('journal-modal').classList.remove('hidden');
  }
  function renderJournal() {
    document.querySelectorAll('.journal-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === journalTab));
    const achDone = Quests.ACH.filter(a => Game.save.ach[a.id]).length;
    $('ach-count').textContent = `${achDone}/${Quests.ACH.length}`;
    const list = $('journal-list');
    list.innerHTML = '';
    if (journalTab === 'quest') {
      Quests.ensure(Game.save);
      for (const q of Game.save.quests) {
        const el = document.createElement('div');
        el.className = 'quest-item';
        const pct = Math.min(100, Math.round(q.got / q.need * 100));
        el.innerHTML = `
          <div class="quest-top">
            <span class="quest-desc">${q.desc}</span>
            <span class="quest-reward">● ${q.reward.toLocaleString()}</span>
          </div>
          <div class="quest-bar"><div class="quest-fill" style="width:${pct}%"></div></div>
          <div class="quest-progress">${q.got}/${q.need}</div>`;
        list.appendChild(el);
      }
      const tip = document.createElement('div');
      tip.className = 'journal-tip';
      tip.textContent = '의뢰를 완수하면 보상은 자동 지급되고 새 의뢰가 도착합니다.';
      list.appendChild(tip);
    } else {
      for (const a of Quests.ACH) {
        const done = !!Game.save.ach[a.id];
        const el = document.createElement('div');
        el.className = 'ach-item' + (done ? ' done' : '');
        el.innerHTML = `
          <span class="ach-mark">${done ? '🏆' : '·'}</span>
          <span class="ach-body">
            <span class="ach-name">${done ? a.name : '???'}</span>
            <span class="ach-desc">${a.desc}</span>
          </span>
          <span class="ach-reward">${done ? '달성' : '● ' + a.reward.toLocaleString()}</span>`;
        list.appendChild(el);
      }
    }
  }

  // ---------- 캐치 리빌 ----------
  function showReveal(fish, info, onDone) {
    const rar = FishData.RARITIES[fish.rarity];
    const card = $('reveal-card');
    const overlay = $('reveal-overlay');
    revealCallback = onDone;

    card.classList.remove('mythic-card', 'gold-card');
    card.style.animation = 'none';
    void card.offsetWidth;
    card.style.animation = '';
    if (fish.rarity === 'mythic') card.classList.add('mythic-card');
    if (info.gold) card.classList.add('gold-card');

    const borderColor = info.gold ? '#ffd166' : rar.color;
    card.style.setProperty('--rar-color', borderColor);
    card.style.setProperty('--rar-glow', (rar.tier >= 2 || info.gold) ? borderColor + '66' : 'transparent');
    overlay.style.setProperty('--ray', (rar.tier >= 3 || info.gold) ? borderColor + '22' : 'rgba(255,255,255,0.05)');

    $('reveal-rarity').textContent = (info.gold ? '★ 황금 ' : '') + rar.name.toUpperCase();
    $('reveal-name').textContent = fish.name;
    $('reveal-size').textContent = fish.zone === 'junk' ? '크기: — ' : `크기: ${info.size} cm`;
    $('reveal-desc').textContent = fish.desc;
    $('reveal-price').textContent = `+ ● ${info.price.toLocaleString()}`;
    const comboEl = $('reveal-combo');
    if (info.combo >= 2 && info.comboBonus > 0) {
      comboEl.textContent = `🔥 콤보 ×${info.combo} (+${Math.round(info.comboBonus * 100)}%)`;
      comboEl.style.display = '';
    } else {
      comboEl.style.display = 'none';
    }

    const badges = $('reveal-badges');
    badges.innerHTML = '';
    if (info.gold) {
      const b = document.createElement('span');
      b.className = 'badge gold';
      b.textContent = '황금!';
      badges.appendChild(b);
    }
    if (info.isNew) {
      const b = document.createElement('span');
      b.className = 'badge new';
      b.textContent = 'NEW!';
      badges.appendChild(b);
    }
    if (info.isRecord && !info.isNew) {
      const b = document.createElement('span');
      b.className = 'badge record';
      b.textContent = '신기록!';
      badges.appendChild(b);
    }

    Sprites.renderTo($('reveal-sprite'), Sprites.fishCanvas(fish, !!info.gold));
    overlay.classList.remove('hidden');
  }
  function dismissReveal() {
    if ($('reveal-overlay').classList.contains('hidden')) return false;
    $('reveal-overlay').classList.add('hidden');
    const cb = revealCallback;
    revealCallback = null;
    if (cb) cb();
    return true;
  }

  // ---------- 엔딩 ----------
  function showEnding() {
    Sound.ending();
    $('ending-overlay').classList.remove('hidden');
  }

  // ---------- 초기화 ----------
  function init() {
    $('btn-dex').addEventListener('click', () => openDex());
    $('btn-shop').addEventListener('click', () => openShop());
    $('btn-journal').addEventListener('click', () => openJournal());
    $('zone-box').addEventListener('click', () => openZones());
    document.querySelectorAll('.journal-tab').forEach(b =>
      b.addEventListener('click', () => { Sound.click(); journalTab = b.dataset.tab; renderJournal(); }));
    $('btn-mute').addEventListener('click', () => {
      Sound.setMuted(!Sound.muted);
      Game.save.muted = Sound.muted;
      Game.persist();
      $('btn-mute').textContent = Sound.muted ? '✕' : '♪';
      if (!Sound.muted) Sound.click();
    });
    document.querySelectorAll('.modal-close').forEach(b =>
      b.addEventListener('click', () => { Sound.close(); $(b.dataset.close).classList.add('hidden'); }));
    document.querySelectorAll('.modal').forEach(m =>
      m.addEventListener('click', e => { if (e.target === m) { Sound.close(); m.classList.add('hidden'); } }));
    document.querySelectorAll('.shop-tab').forEach(b =>
      b.addEventListener('click', () => { Sound.click(); shopTab = b.dataset.tab; renderShop(); }));
    $('reveal-overlay').addEventListener('click', () => dismissReveal());
    $('ending-close').addEventListener('click', () => {
      Sound.click();
      $('ending-overlay').classList.add('hidden');
    });
  }

  function setZoneName(name) { $('zone-name').textContent = name; }

  return {
    init, setCoins, toast, hint, hideHint,
    updateDexProgress, openDex, openShop, openZones, openJournal,
    showReveal, dismissReveal, showEnding,
    anyModalOpen, closeAll, setZoneName, renderShop,
    setWeather, setCombo,
  };
})();
