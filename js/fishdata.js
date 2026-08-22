/* MOONPOND — 어종 / 레어리티 / 지역 / 상점 데이터 */
const FishData = (() => {

  const RARITIES = {
    common:    { key: 'common',    name: '커먼',     tier: 0, color: '#b8c2d9', weight: 46 },
    uncommon:  { key: 'uncommon',  name: '언커먼',   tier: 1, color: '#6ee787', weight: 27 },
    rare:      { key: 'rare',      name: '레어',     tier: 2, color: '#58a6ff', weight: 15 },
    epic:      { key: 'epic',      name: '에픽',     tier: 3, color: '#bc8cff', weight: 8 },
    legendary: { key: 'legendary', name: '레전더리', tier: 4, color: '#ffb347', weight: 3.4 },
    mythic:    { key: 'mythic',    name: '미시크',   tier: 5, color: '#ff6ec7', weight: 0.6 },
  };

  const ZONES = [
    { id: 'pond',  name: '잔잔한 연못', price: 0,     swatch: '#4a8a6b', desc: '모든 낚시꾼이 시작하는 곳' },
    { id: 'river', name: '흐르는 강',   price: 3000,  swatch: '#4a7a9a', desc: '물살 아래 힘 좋은 녀석들' },
    { id: 'sea',   name: '깊은 바다',   price: 15000, swatch: '#2b4a8a', desc: '달빛이 닿지 않는 심해' },
    { id: 'starlake', name: '별빛 호수', price: 30000, swatch: '#6a4a9a',
      desc: '별이 가라앉는 전설의 물가', needs: 'junk_key', needsDesc: '녹슨 열쇠가 자물쇠에 맞았다…' },
  ];

  // time: 'any' | 'day' | 'night'
  const FISH = [
    // ---------- 잔잔한 연못 ----------
    { id: 'piram', zone: 'pond', name: '피라미', rarity: 'common', time: 'any', size: [6, 14], price: 8,
      desc: '연못의 인싸. 어디에나 있고 늘 바쁘다.',
      sprite: { len: 11, ht: 6, tail: 3, body: '#9fb8d0', belly: '#e8eef5', fin: '#7c96b5', pattern: 'none' } },
    { id: 'bungeo', zone: 'pond', name: '붕어', rarity: 'common', time: 'any', size: [12, 30], price: 12,
      desc: '3초 기억력이라는 소문은 본인이 3초마다 부정한다.',
      sprite: { len: 13, ht: 8, tail: 3, body: '#b58a52', belly: '#e0c9a0', fin: '#96703f', pattern: 'none' } },
    { id: 'mikku', zone: 'pond', name: '미꾸라지', rarity: 'uncommon', time: 'any', size: [10, 20], price: 22,
      desc: '손에서 빠져나가는 솜씨는 연못 제일.',
      sprite: { len: 19, ht: 5, tail: 3, body: '#8a7a52', belly: '#d9c9a0', fin: '#6b5c3a', pat: '#6b5c3a', pattern: 'spots' } },
    { id: 'gold', zone: 'pond', name: '금붕어', rarity: 'uncommon', time: 'day', size: [5, 12], price: 28,
      desc: '누군가 놓아준 듯한 화려한 색. 낮에만 반짝인다.',
      sprite: { len: 10, ht: 7, tail: 4, body: '#ff8c42', belly: '#ffd9b0', fin: '#ff6b35', pattern: 'none' } },
    { id: 'ingeo', zone: 'pond', name: '잉어', rarity: 'rare', time: 'any', size: [30, 70], price: 60,
      desc: '연못의 터줏대감. 등이 이끼색으로 물들었다.',
      sprite: { len: 16, ht: 9, tail: 4, body: '#8a9a6b', belly: '#d5dfc0', fin: '#6b7a50', pat: '#71835a', pattern: 'back' } },
    { id: 'pondcat', zone: 'pond', name: '연못메기', rarity: 'rare', time: 'night', size: [25, 60], price: 65,
      desc: '밤이 되면 수염을 더듬으며 나타난다.',
      sprite: { len: 17, ht: 7, tail: 4, body: '#5c6b7a', belly: '#b0bcc9', fin: '#48545f', pattern: 'none', extras: ['whiskers'] } },
    { id: 'koi', zone: 'pond', name: '비단잉어', rarity: 'epic', time: 'day', size: [35, 80], price: 150,
      desc: '헤엄칠 때마다 붉은 무늬가 비단처럼 흐른다.',
      sprite: { len: 17, ht: 9, tail: 4, body: '#f2f2f0', belly: '#ffffff', fin: '#e8b0a0', pat: '#e05a3a', pattern: 'spots' } },
    { id: 'moonbungeo', zone: 'pond', name: '달그림자 붕어', rarity: 'legendary', time: 'night', size: [20, 45], price: 420,
      desc: '달이 수면에 비칠 때만 그림자에서 헤엄쳐 나온다.',
      sprite: { len: 14, ht: 8, tail: 4, body: '#3a4a8a', belly: '#8a9ad0', fin: '#2b3766', pattern: 'none', extras: ['sparkle'] } },

    // ---------- 흐르는 강 ----------
    { id: 'euneo', zone: 'river', name: '은어', rarity: 'common', time: 'day', size: [10, 22], price: 15,
      desc: '수박향이 난다고 한다. 확인해 본 사람은 없다.',
      sprite: { len: 13, ht: 6, tail: 3, body: '#b0c9d9', belly: '#eef5fa', fin: '#8fa9bc', pat: '#d9e5ec', pattern: 'gradient' } },
    { id: 'beodl', zone: 'river', name: '버들치', rarity: 'common', time: 'any', size: [6, 14], price: 10,
      desc: '맑은 물에만 사는 깐깐한 미식가.',
      sprite: { len: 11, ht: 6, tail: 3, body: '#7a9a8a', belly: '#c9dccf', fin: '#5f7d6d', pattern: 'none' } },
    { id: 'trout', zone: 'river', name: '송어', rarity: 'uncommon', time: 'any', size: [25, 50], price: 32,
      desc: '물살을 거슬러 오르는 근성의 아이콘.',
      sprite: { len: 15, ht: 7, tail: 4, body: '#7a9a5c', belly: '#d9e5c0', fin: '#5f7d45', pat: '#55703d', pattern: 'spots' } },
    { id: 'ssogari', zone: 'river', name: '쏘가리', rarity: 'rare', time: 'any', size: [20, 45], price: 68,
      desc: '호랑이 무늬의 강 사냥꾼. 성격도 호랑이.',
      sprite: { len: 15, ht: 8, tail: 4, body: '#c9a95c', belly: '#efe0b0', fin: '#a08540', pat: '#7a6535', pattern: 'stripes' } },
    { id: 'salmon', zone: 'river', name: '연어', rarity: 'rare', time: 'day', size: [50, 90], price: 78,
      desc: '고향에 돌아가는 길. 잠깐 실례하겠습니다.',
      sprite: { len: 17, ht: 8, tail: 5, body: '#9aa5b5', belly: '#e5b09a', fin: '#7c8795', pat: '#e08a75', pattern: 'gradient' } },
    { id: 'rainbow', zone: 'river', name: '무지개송어', rarity: 'epic', time: 'day', size: [30, 60], price: 155,
      desc: '옆줄에 무지개가 산다. 비 갠 날 특히 선명하다.',
      sprite: { len: 16, ht: 8, tail: 4, body: '#b0a0c9', belly: '#f0d0e0', fin: '#8a75a8', pat: '#e07aa5', pattern: 'stripes' } },
    { id: 'eel', zone: 'river', name: '은빛 뱀장어', rarity: 'epic', time: 'night', size: [60, 100], price: 165,
      desc: '달빛을 받으면 몸이 은하수처럼 빛난다.',
      sprite: { len: 22, ht: 5, tail: 3, body: '#9aa8c0', belly: '#dfe6f0', fin: '#7a88a0', pattern: 'none', extras: ['sparkle'] } },
    { id: 'kingcat', zone: 'river', name: '강주인 메기', rarity: 'legendary', time: 'night', size: [60, 120], price: 480,
      desc: '이 강의 진짜 주인. 낚시꾼을 평가하는 눈빛.',
      sprite: { len: 21, ht: 9, tail: 5, body: '#4a3f5c', belly: '#a89ac0', fin: '#38304a', pat: '#38304a', pattern: 'spots', extras: ['whiskers'] } },

    // ---------- 깊은 바다 ----------
    { id: 'mackerel', zone: 'sea', name: '고등어', rarity: 'common', time: 'any', size: [20, 40], price: 18,
      desc: '등푸른 국민 생선. 오늘도 떼로 출근 중.',
      sprite: { len: 14, ht: 7, tail: 4, body: '#5c8ad0', belly: '#e8f0fa', fin: '#4a6ea8', pat: '#35528a', pattern: 'stripes' } },
    { id: 'jeongang', zone: 'sea', name: '전갱이', rarity: 'common', time: 'any', size: [15, 35], price: 16,
      desc: '고등어의 사촌. 본인은 아니라고 주장한다.',
      sprite: { len: 13, ht: 7, tail: 4, body: '#a0b0c0', belly: '#e8eef4', fin: '#8595a5', pattern: 'none' } },
    { id: 'chamdom', zone: 'sea', name: '참돔', rarity: 'uncommon', time: 'any', size: [30, 60], price: 42,
      desc: '경사스러운 붉은 빛. 바다의 축의금.',
      sprite: { len: 14, ht: 9, tail: 4, body: '#e08a8a', belly: '#f5d5cc', fin: '#c96a6a', pat: '#f0b8b0', pattern: 'spots' } },
    { id: 'flounder', zone: 'sea', name: '광어', rarity: 'rare', time: 'any', size: [40, 80], price: 85,
      desc: '바닥에 딱 붙어 세상을 옆으로 본다.',
      sprite: { len: 16, ht: 11, tail: 3, body: '#8a7a5c', belly: '#d9cdb0', fin: '#6b5f45', pat: '#55492f', pattern: 'spots' } },
    { id: 'puffer', zone: 'sea', name: '복어', rarity: 'rare', time: 'any', size: [15, 30], price: 75,
      desc: '화나면 부푼다. 지금은 화나기 직전.',
      sprite: { len: 11, ht: 9, tail: 3, body: '#d9c05c', belly: '#f5ecc0', fin: '#b09a42', pat: '#8a7835', pattern: 'spots' } },
    { id: 'mola', zone: 'sea', name: '개복치', rarity: 'epic', time: 'day', size: [100, 250], price: 210,
      desc: '겉은 소심하지만 몸집은 바다 최대급.',
      sprite: { len: 15, ht: 13, tail: 2, body: '#a8b5c9', belly: '#dfe6ef', fin: '#8a97ab', pattern: 'none', extras: ['tallfins'] } },
    { id: 'angler', zone: 'sea', name: '심해아귀', rarity: 'epic', time: 'night', size: [30, 60], price: 230,
      desc: '심해의 등불지기. 웃는 얼굴이 무섭다.',
      sprite: { len: 14, ht: 10, tail: 3, body: '#3f3a52', belly: '#8a80a5', fin: '#5c5474', pattern: 'none', extras: ['lure', 'teeth'] } },
    { id: 'ghostwhale', zone: 'sea', name: '유령고래', rarity: 'legendary', time: 'night', size: [300, 700], price: 650,
      desc: '아주 오래된 바다의 기억이 헤엄치는 모습.',
      sprite: { len: 25, ht: 12, tail: 5, body: '#6b7a9a', belly: '#c0cce0', fin: '#55648a', pattern: 'none', extras: ['sparkle'] } },
    { id: 'kingdom', zone: 'sea', name: '용왕돔', rarity: 'legendary', time: 'any', size: [80, 150], price: 580,
      desc: '용궁 근위대장. 왕관은 정식 지급품이다.',
      sprite: { len: 16, ht: 10, tail: 4, body: '#d05c5c', belly: '#f5c0b0', fin: '#a84545', pat: '#8a3535', pattern: 'stripes', extras: ['crown'] } },

    // ---------- 별빛 호수 ----------
    { id: 'galaxyminnow', zone: 'starlake', name: '은하피라미', rarity: 'common', time: 'any', size: [6, 15], price: 24,
      desc: '비늘 사이로 작은 은하가 흐른다.',
      sprite: { len: 11, ht: 6, tail: 3, body: '#8a9ad9', belly: '#d5dcf5', fin: '#6f7fc0', pattern: 'none', extras: ['sparkle'] } },
    { id: 'glassfish', zone: 'starlake', name: '유리멸치', rarity: 'common', time: 'any', size: [5, 12], price: 22,
      desc: '몸이 투명해서 삼킨 별빛이 다 보인다.',
      sprite: { len: 12, ht: 6, tail: 3, body: '#b8cce0', belly: '#eef5fc', fin: '#96aec8', pat: '#dfeaf5', pattern: 'gradient' } },
    { id: 'auroratrout', zone: 'starlake', name: '오로라송어', rarity: 'uncommon', time: 'any', size: [20, 45], price: 62,
      desc: '헤엄친 자리에 오로라가 잠깐 머문다.',
      sprite: { len: 15, ht: 7, tail: 4, body: '#5fae9e', belly: '#d0f0e0', fin: '#4a8a95', pat: '#c97ab5', pattern: 'stripes' } },
    { id: 'crystaljelly', zone: 'starlake', name: '수정해파리', rarity: 'uncommon', time: 'any', size: [10, 30], price: 68,
      desc: '만지면 유리종 소리가 난다고 전해진다.', shape: 'jelly' },
    { id: 'nebularay', zone: 'starlake', name: '성운가오리', rarity: 'rare', time: 'any', size: [40, 90], price: 145,
      desc: '날개를 펴면 작은 성운이 펼쳐진다.',
      sprite: { len: 18, ht: 11, tail: 3, body: '#7a5fae', belly: '#c9b8e8', fin: '#5f4a8a', pat: '#a88ad0', pattern: 'spots', extras: ['sparkle'] } },
    { id: 'cometfish', zone: 'starlake', name: '혜성치', rarity: 'rare', time: 'night', size: [15, 35], price: 155,
      desc: '꼬리가 긴 이유는 궤도를 돌던 습관 때문.',
      sprite: { len: 13, ht: 6, tail: 6, body: '#e8e2c0', belly: '#fdfaea', fin: '#ffd166', pattern: 'none', extras: ['trail'] } },
    { id: 'obsidianeel', zone: 'starlake', name: '흑요석장어', rarity: 'epic', time: 'night', size: [70, 130], price: 360,
      desc: '별빛도 삼키는 검은 유리의 몸.',
      sprite: { len: 23, ht: 5, tail: 3, body: '#2a2438', belly: '#4f4666', fin: '#1c1828', pattern: 'none', extras: ['sparkle'] } },
    { id: 'constelladom', zone: 'starlake', name: '별자리돔', rarity: 'epic', time: 'any', size: [30, 60], price: 380,
      desc: '몸에 새겨진 별자리는 개체마다 다르다고 한다.',
      sprite: { len: 15, ht: 9, tail: 4, body: '#2c3160', belly: '#4a5290', fin: '#232850', pattern: 'none', extras: ['constellation'] } },
    { id: 'galaxywhale', zone: 'starlake', name: '은하수고래', rarity: 'legendary', time: 'night', size: [400, 900], price: 1400,
      desc: '등에 은하수를 지고 헤엄치는 밤의 왕.',
      sprite: { len: 26, ht: 13, tail: 5, body: '#3f3a6e', belly: '#8a80b8', fin: '#2c2850', pat: '#6a5fa0', pattern: 'spots', extras: ['sparkle'] } },
    { id: 'novakoi', zone: 'starlake', name: '초신성 잉어', rarity: 'mythic', time: 'night', size: [50, 100], price: 5000,
      desc: '수명을 다한 별이 마지막으로 택한 모습. 눈이 부시다.', shape: 'nova' },

    // ---------- 미시크 (전 지역 · 밤 한정) ----------
    { id: 'moonkoi', zone: 'any', name: '달의 잉어', rarity: 'mythic', time: 'night', size: [40, 90], price: 2200,
      desc: '수면에 비친 초승달이 낚싯바늘을 물었다. 달빛 연못의 전설.',
      shape: 'crescent' },
    { id: 'starfish', zone: 'any', name: '별똥어', rarity: 'mythic', time: 'night', size: [10, 25], price: 1600,
      desc: '떨어진 별똥별이 물에 적응한 모습. 소원은 아직 유효하다.',
      shape: 'star' },

    // ---------- 정크 ----------
    { id: 'junk_boot', zone: 'junk', name: '헌 장화', rarity: 'common', time: 'any', size: [26, 30], price: 2,
      desc: '누군가의 왼발. 오른발은 어디에…', shape: 'junk' },
    { id: 'junk_can', zone: 'junk', name: '녹슨 깡통', rarity: 'common', time: 'any', size: [10, 12], price: 1,
      desc: '유통기한: 아주 옛날.', shape: 'junk' },
    { id: 'junk_bottle', zone: 'junk', name: '유리병', rarity: 'common', time: 'any', size: [15, 20], price: 3,
      desc: '편지는 들어있지 않았다. 아쉽게도.', shape: 'junk' },
    { id: 'junk_weed', zone: 'junk', name: '물풀 뭉치', rarity: 'common', time: 'any', size: [20, 40], price: 1,
      desc: '월척인 줄 알았다. 물풀이었다.', shape: 'junk' },
    { id: 'junk_key', zone: 'junk', name: '녹슨 열쇠', rarity: 'uncommon', time: 'any', size: [8, 10], price: 15,
      desc: '무엇의 열쇠였을까. 이제는 아무도 모른다.', shape: 'junk' },
  ];

  const RODS = [
    { id: 'rod0', name: '나무 낚싯대', icon: '🎣', price: 0,
      desc: '아버지의 아버지가 쓰던 그 낚싯대.', barSize: 58, reelPower: 1.0, drain: 1.0 },
    { id: 'rod1', name: '강철 낚싯대', icon: '⚙️', price: 2500,
      desc: '게이지 바 확대, 릴링이 한결 수월해진다.', barSize: 72, reelPower: 1.15, drain: 0.85 },
    { id: 'rod2', name: '황금 낚싯대', icon: '✨', price: 9000,
      desc: '큰 게이지 바 + 빠른 회복. 손맛이 다르다.', barSize: 86, reelPower: 1.3, drain: 0.7 },
    { id: 'rod3', name: '달빛 낚싯대', icon: '🌙', price: 32000,
      desc: '달빛으로 벼려낸 전설의 낚싯대. 최대 성능.', barSize: 102, reelPower: 1.5, drain: 0.55 },
  ];

  const LURES = [
    { id: 'lure0', name: '맨바늘', icon: '🪝', price: 0,
      desc: '기본 중의 기본. 정직한 낚시.' },
    { id: 'lure1', name: '왕지렁이', icon: '🪱', price: 800,
      desc: '입질 대기 시간 -35%, 정크 확률 절반.', biteSpeed: 0.65, junkMul: 0.5 },
    { id: 'lure2', name: '반짝이 스푼', icon: '💠', price: 2500,
      desc: '레어 이상 어종 확률 +60%.', rareMul: 1.6 },
    { id: 'lure3', name: '달빛 미끼', icon: '🌙', price: 8000,
      desc: '밤 어종 확률 2.5배, 미시크 확률 3배.', nightMul: 2.5, mythicMul: 3 },
    { id: 'lure4', name: '황금 미끼', icon: '👑', price: 25000,
      desc: '레어 이상 2.2배, 미시크 5배, 정크 거의 없음.', rareMul: 2.2, mythicMul: 5, junkMul: 0.2 },
  ];

  // 도감 순서: 연못 → 강 → 바다 → 미시크 → 정크
  const DEX_SECTIONS = [
    { id: 'pond', label: '잔잔한 연못' },
    { id: 'river', label: '흐르는 강' },
    { id: 'sea', label: '깊은 바다' },
    { id: 'starlake', label: '별빛 호수' },
    { id: 'any', label: '전설' },
    { id: 'junk', label: '정크' },
  ];

  const byId = {};
  FISH.forEach(f => { byId[f.id] = f; });

  return { RARITIES, ZONES, FISH, RODS, LURES, DEX_SECTIONS, byId };
})();
