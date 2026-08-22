/* MOONPOND — 의뢰 + 업적 */
const Quests = (() => {

  // ---------- 의뢰 ----------
  let nextId = 1;

  function pickSpecies(save) {
    const pool = FishData.FISH.filter(f =>
      f.zone !== 'junk' && f.zone !== 'any' &&
      save.zonesOwned.includes(f.zone) &&
      FishData.RARITIES[f.rarity].tier <= 2);
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function genQuest(save, excludeTypes) {
    const types = ['species', 'species', 'rarity', 'size', 'junk', 'night'];
    if ((save.stats.goldCatch || 0) > 0 || save.stats.fishCatch > 20) types.push('gold');
    const avail = types.filter(t => !excludeTypes.includes(t));
    const type = avail.length ? avail[Math.floor(Math.random() * avail.length)] : 'species';
    const q = { id: nextId++, type, got: 0 };
    switch (type) {
      case 'species': {
        const f = pickSpecies(save);
        q.fishId = f.id;
        q.need = 2 + Math.floor(Math.random() * 2);
        q.reward = Math.round(f.price * q.need * 2 / 10) * 10;
        q.desc = `${f.name} ${q.need}마리 낚기`;
        break;
      }
      case 'rarity':
        q.rarityMin = 2;
        q.need = 2;
        q.reward = 500;
        q.desc = '레어 이상 물고기 2마리 낚기';
        break;
      case 'size': {
        const s = [40, 60, 80][Math.floor(Math.random() * 3)];
        q.sizeMin = s;
        q.need = 1;
        q.reward = 200 + s * 5;
        q.desc = `${s}cm 이상 물고기 낚기`;
        break;
      }
      case 'junk':
        q.junk = true;
        q.need = 2;
        q.reward = 200;
        q.desc = '정크 2개 건지기';
        break;
      case 'night':
        q.night = true;
        q.need = 2;
        q.reward = 400;
        q.desc = '밤에 물고기 2마리 낚기';
        break;
      case 'gold':
        q.gold = true;
        q.need = 1;
        q.reward = 1500;
        q.desc = '황금 물고기 낚기';
        break;
    }
    return q;
  }

  function ensure(save) {
    if (!save.quests || !save.quests.length) {
      save.quests = [];
      for (let i = 0; i < 3; i++) {
        save.quests.push(genQuest(save, save.quests.map(q => q.type)));
      }
    }
    nextId = Math.max(nextId, ...save.quests.map(q => q.id + 1), 1);
  }

  function matches(q, fish, info) {
    if (q.fishId) return fish.id === q.fishId && !info.junk;
    if (q.rarityMin !== undefined) return !info.junk && FishData.RARITIES[fish.rarity].tier >= q.rarityMin;
    if (q.sizeMin !== undefined) return !info.junk && info.size >= q.sizeMin;
    if (q.junk) return info.junk;
    if (q.night) return !info.junk && info.night;
    if (q.gold) return info.gold;
    return false;
  }

  function onCatch(save, fish, info) {
    ensure(save);
    const completed = [];
    for (const q of save.quests) {
      if (q.got >= q.need) continue;
      if (matches(q, fish, info)) {
        q.got++;
        if (q.got >= q.need) completed.push(q);
      }
    }
    for (const q of completed) {
      Game.addCoins(q.reward);
      UI.toast(`의뢰 완료! 「${q.desc}」 +● ${q.reward.toLocaleString()}`, 'gold');
      Sound.buy();
      const idx = save.quests.indexOf(q);
      save.quests[idx] = genQuest(save, save.quests.filter(x => x !== q).map(x => x.type));
    }
    return completed.length > 0;
  }

  // ---------- 업적 ----------
  const ACH = [
    { id: 'first_catch', name: '첫 만남', desc: '첫 물고기를 낚는다', reward: 100, test: s => s.stats.fishCatch >= 1 },
    { id: 'catch_25', name: '손맛 좀 아는걸', desc: '물고기 25마리', reward: 250, test: s => s.stats.fishCatch >= 25 },
    { id: 'catch_100', name: '프로 낚시꾼', desc: '물고기 100마리', reward: 1000, test: s => s.stats.fishCatch >= 100 },
    { id: 'junk_hero', name: '물가 청소부', desc: '정크 5종 모두 수집', reward: 300,
      test: s => FishData.FISH.filter(f => f.zone === 'junk').every(f => s.dex[f.id]) },
    { id: 'dex_25', name: '수집가의 길', desc: '도감 25% 달성', reward: 300, test: s => dexPct(s) >= 25 },
    { id: 'dex_50', name: '반쪽의 도감', desc: '도감 50% 달성', reward: 800, test: s => dexPct(s) >= 50 },
    { id: 'dex_75', name: '거의 다 왔다', desc: '도감 75% 달성', reward: 2000, test: s => dexPct(s) >= 75 },
    { id: 'dex_100', name: '전설의 낚시왕', desc: '도감 100% 완성', reward: 5000, test: s => dexPct(s) >= 100 },
    { id: 'first_epic', name: '보랏빛 손맛', desc: '에픽 어종을 낚는다', reward: 300,
      test: s => Object.keys(s.dex).some(id => FishData.byId[id] && FishData.byId[id].rarity === 'epic') },
    { id: 'first_legendary', name: '전설과 조우', desc: '레전더리 어종을 낚는다', reward: 800,
      test: s => Object.keys(s.dex).some(id => FishData.byId[id] && FishData.byId[id].rarity === 'legendary') },
    { id: 'first_mythic', name: '신화를 낚다', desc: '미시크 어종을 낚는다', reward: 2000,
      test: s => Object.keys(s.dex).some(id => FishData.byId[id] && FishData.byId[id].rarity === 'mythic') },
    { id: 'first_gold', name: '황금빛!', desc: '황금 물고기를 낚는다', reward: 500, test: s => (s.stats.goldCatch || 0) >= 1 },
    { id: 'gold_5', name: '미다스의 손', desc: '황금 물고기 5마리', reward: 2000, test: s => (s.stats.goldCatch || 0) >= 5 },
    { id: 'combo_5', name: '물 흐르듯', desc: '콤보 5 달성', reward: 300, test: s => (s.stats.bestCombo || 0) >= 5 },
    { id: 'combo_10', name: '무아지경', desc: '콤보 10 달성', reward: 1000, test: s => (s.stats.bestCombo || 0) >= 10 },
    { id: 'size_100', name: '월척!', desc: '100cm 이상 낚기', reward: 400, test: s => (s.stats.maxSize || 0) >= 100 },
    { id: 'size_500', name: '이게 물고기야?', desc: '500cm 이상 낚기', reward: 1500, test: s => (s.stats.maxSize || 0) >= 500 },
    { id: 'all_zones', name: '세계 여행자', desc: '모든 지역 해금', reward: 1000, test: s => s.zonesOwned.length >= FishData.ZONES.length },
    { id: 'best_rod', name: '장인의 도구', desc: '달빛 낚싯대 획득', reward: 1000, test: s => s.rodsOwned.includes('rod3') },
    { id: 'meteor_catch', name: '별을 낚은 밤', desc: '유성우 속에서 물고기를 낚는다', reward: 777, test: s => (s.stats.meteorCatch || 0) >= 1 },
  ];

  function dexPct(save) {
    const total = FishData.FISH.length;
    const seen = FishData.FISH.filter(f => save.dex[f.id]).length;
    return Math.floor(seen / total * 100);
  }

  function checkAch(save) {
    let any = false;
    for (const a of ACH) {
      if (save.ach[a.id]) continue;
      if (a.test(save)) {
        save.ach[a.id] = true;
        any = true;
        Game.addCoins(a.reward);
        UI.toast(`🏆 업적 달성 「${a.name}」 +● ${a.reward.toLocaleString()}`, 'gold');
        Sound.fanfare(2);
      }
    }
    return any;
  }

  return { ensure, onCatch, checkAch, ACH };
})();
