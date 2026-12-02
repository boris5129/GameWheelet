export const storeCheckedDate = '2026-11-30';

const store = 'https://store.playstation.com/ko-kr/product/';
const units = [60, 300, 980, 1980, 3280, 6480];
const hsrSkus = ['1STTIER01', '2NDTIER05', '3RDTIER15', '4THTIER30', '5THTIER50', '6THTIER60'];
const hsrRepeatBonus = [0, 30, null, 260, 600, 1600];
const count = value => value.toLocaleString('ko-KR');
const genshinPasses = [
  { id: 'welkin', name: '공월 축복', price: 6800, type: '월정액', platform: '콘솔 스토어',
    reward: '창세의 결정 300개', source: store + 'EP6261-PPSA02584_00-YSPS5BLESSTIER05',
    conditions: '결제 즉시 창세의 결정 300개. 30일 동안 매일 접속 시 원석 90개씩, 최대 2,700개를 별도로 수령합니다.' },
  { id: 'gnostic-hymn', name: '진주 기행', price: 14000, type: '시즌패스', platform: 'App Store',
    reward: '진주 기행 유료 보상 해제', conditions: '해당 시즌의 기행 레벨에 따라 보상을 수령합니다.' },
  { id: 'gnostic-chorus', name: '진주의 노래', price: 28000, type: '시즌패스', platform: 'App Store',
    reward: '진주의 노래 유료 보상 해제', conditions: '상위 기행 상품의 전체 가격입니다. 진주 기행 구매 후 차액 결제는 실제 금액을 입력하세요.' },
];

const appStore = id => 'https://apps.apple.com/kr/app/id' + id;
const seasonReward = '해당 시즌의 패스 레벨에 따라 보상을 수령합니다.';
const passes = {
  genshin: genshinPasses.map(product => ({ source: appStore('1517783697'), ...product })),
  hsr: [
    { id: 'train-pass', name: '열차 보급 허가증', price: 5900, type: '월정액', platform: '콘솔 스토어',
      reward: '오래된 꿈 300개', source: store + 'EP7476-PPSA08458_00-HSRPSMC000TIER05',
      conditions: '결제 즉시 오래된 꿈 300개. 30일간 접속하는 날마다 성옥 90개를 별도로 수령합니다.' },
    { id: 'nameless-glory', name: '무명객의 영광', price: 12000, type: '시즌패스', platform: 'App Store',
      reward: '무명객의 영광 해제', source: appStore('1599719154'), conditions: seasonReward },
    { id: 'nameless-medal', name: '무명객의 휘장', price: 25000, type: '시즌패스', platform: 'App Store',
      reward: '무명객의 휘장 해제', source: appStore('1599719154'), conditions: seasonReward },
  ],
  nte: [
    { id: 'mining-permit', name: '이상 수정 채굴증', price: 5900, type: '월정액', platform: 'App Store',
      reward: '', source: appStore('6754593077'), conditions: '실제로 받은 재화는 게임 내 수령 내역을 확인해 입력하세요.' },
    { id: 'elite-hunter', name: '정예 헌터 보급', price: 12000, type: '시즌패스', platform: 'App Store',
      reward: '정예 헌터 보급 해제', source: appStore('6754593077'), conditions: seasonReward },
    { id: 'honor-hunter', name: '명예 헌터 보급', price: null, type: '시즌패스', platform: '기타',
      reward: '명예 헌터 보급 해제', source: 'https://nte.perfectworld.com/kr/article/news/gamenews/20261109/264952.html',
      conditions: '정예 헌터 보급 보상에 시즌별 보상이 추가됩니다. 실제 결제액과 플랫폼을 입력하세요.' },
  ],
  ww: [
    { id: 'lunite-card', name: '달빛 관측 카드', price: 6500, type: '월정액', platform: '콘솔 스토어',
      reward: '달빛 300개', source: store + 'EB1238-PPSA24686_00-0039297268247085',
      conditions: '결제 즉시 달빛 300개. 30일 동안 매일 별의 소리 90개를 별도로 수령할 수 있습니다.' },
    { id: 'insider-channel', name: '유니버스 채널', price: 12000, type: '시즌패스', platform: 'App Store',
      reward: '유니버스 채널 해제', source: appStore('6475033368'), conditions: seasonReward },
    { id: 'connoisseur-channel', name: '유니버스 스페셜 채널', price: null, type: '시즌패스', platform: '기타',
      reward: '유니버스 스페셜 채널 해제', source: 'https://wutheringwaves.kurogames.com/en/main/news/detail/3075',
      conditions: '선약 방송국의 상위 채널입니다. 실제 결제액과 플랫폼을 입력하세요.' },
  ],
  zzz: [
    { id: 'interknot-membership', name: '로프넷 회원', price: 5900, type: '월정액', platform: '콘솔 스토어',
      reward: '모노크롬 300개', source: store + 'EP7711-PPSA20599_00-NAPPS5VIPUSD0499',
      conditions: '결제 즉시 모노크롬 300개. 30일간 접속하는 날마다 폴리크롬 90개를 별도로 수령합니다.' },
    { id: 'ridu-growth', name: '리두 펀드 · 성장 플랜', price: 12000, type: '시즌패스', platform: 'App Store',
      reward: '성장 플랜 해제', source: appStore('1606356401?platform=vision'), conditions: seasonReward },
    { id: 'ridu-premium', name: '리두 펀드 · 프리미엄 플랜', price: null, type: '시즌패스', platform: '기타',
      reward: '프리미엄 플랜 해제', source: 'https://zenless.hoyoverse.com/m/ko-kr/news/164756',
      conditions: '성장 플랜 보상에 시즌별 보상이 추가됩니다. 실제 결제액과 플랫폼을 입력하세요.' },
  ],
};
const catalogs = {
  hsr: ['EP7476-PPSA08458_00-OSSIEESTARRAIL00', '오래된 꿈', [1800, 5900, 19000, 37000, 65000, 119000]],
  nte: ['UB1244-PPSA26558_00-PWRDNTEGB0000000', '이상 수정', [1800, 5900, 19000, 37000, 63000, 119000]],
  genshin: ['EP6261-PPSA02584_00-OSRELSIEEGENSHIN', '창세의 결정', [1800, 6800, 19800, 39800, 64800, 129800]],
  ww: ['EB1238-PPSA24686_00-0625573803756286', '달빛', [1300, 6500, 20900, 40700, 71500, 130900]],
  zzz: ['EP7711-PPSA20599_00-OSSIEEZENLESS000', '모노크롬', [1800, 5900, 19000, 37000, 65000, 119000]],
};

const checkoutPages = {
  hsr: 'https://sdk.hoyoverse.com/payment/hsr/index.html#/',
  nte: 'https://nte.perfectworld.com/payment/web/',
  genshin: 'https://sdk.hoyoverse.com/payment/genshin/ko',
  ww: 'https://payment.kurogame-service.com/pay/wutheringwaves/cashier',
  zzz: 'https://sdk.hoyoverse.com/payment/zenless/index.html#/',
  maple: 'https://maplestory.nexon.com/News/CashShop',
  valorant: 'https://playvalorant.com/ko-kr/news/announcements/kr-valorant-payment-change-20230628/',
  pubg: 'https://pubg.com/ko/news/11306',
  fco: 'https://shop.fconline.nexon.com/',
};

const mapleUpdate = 'https://maplestory.nexon.com/news/update/816';
const kakaoPubgPrices = 'https://bbs-pubg.kakaogames.com/gaia/do/pubg/notice/read?articleId=4426&bbsId=PN001';
const pubgCoinProducts = [[100, 1400], [510, 7000], [1050, 14000], [2700, 35000], [5500, 70000], [11200, 140000]].map(([quantity, price]) => ({
  id: 'pubg-kakao-' + quantity, name: count(quantity) + ' G-Coin', type: '재화 충전', reward: count(quantity) + ' G-Coin',
  price, source: kakaoPubgPrices, label: '공식 · 카카오 배틀그라운드',
  conditions: '2026-11-30 카카오 PC 적용가이며 보너스 포함 수량입니다. 12월 정기 업데이트부터 가격이 변경되니 결제일의 영수증을 확인하세요.'
}));
const nexonCash = (catalogId, source) => [{ id: catalogId + '-cash', name: '넥슨캐시 충전', type: '재화 충전', reward: '', source,
  conditions: '넥슨캐시로 게임 아이템을 구매합니다. 실제 원화 결제액과 받은 아이템을 직접 입력하세요.' }];
const appCharge = (catalogId, appId, name = '재화 충전') => [{ id: catalogId + '-app', name, type: '재화 충전', reward: '', platform: 'App Store',
  source: appStore(appId), conditions: '게임 안 상점에서 결제한 실제 원화 금액과 받은 재화를 입력하세요. Google Play나 PC 결제라면 결제 플랫폼을 바꿔 주세요.' }];
const pcProducts = {
  dnf: nexonCash('dnf', 'https://df.nexon.com/'),
  mabinogi: nexonCash('mabinogi', 'https://mabinogi.nexon.com/'),
  sa: nexonCash('sa', 'https://sa.nexon.com/'),
  mabimo: appCharge('mabimo', '1441742921'),
  bluearchive: appCharge('bluearchive', '1571873795', '청휘석 충전'),
  lineagem: appCharge('lineagem', '1474589366'),
  lineagew: appCharge('lineagew', '1444980563'),
  aion2: appCharge('aion2', '1470173983'),
  sla: appCharge('sla', '1662742277'),
  sena: appCharge('sena', '6479595079'),
  nikke: appCharge('nikke', '1585915174'),
  maple: [
    { id: 'maple-supply', name: '특별 보급 패스', type: '시즌패스', priceLabel: '49,800 넥슨캐시', reward: '아로나의 보급품 지원 해제', source: mapleUpdate,
      conditions: '2026-11-19~12-16 판매. 넥슨캐시로 구매하며 출석 횟수에 따라 보상을 수령합니다.' },
    { id: 'maple-outfit', name: '블루 아카이브 코디 컬렉션 Vol.1', type: '스킨', priceLabel: '9,900 넥슨캐시', reward: '', source: mapleUpdate,
      conditions: '2026-11-19~2027-01-20 판매. 획득한 코디를 직접 입력하세요.' },
    { id: 'maple-quick', name: '심볼 일일 퀵패스', type: '기타', priceLabel: '200 메이플포인트', reward: '지역 일일 퀘스트 완료', source: 'https://maplestory.nexon.com/news/update/806',
      conditions: '아케인리버·그란디스 일일 퀘스트용입니다.' },
  ],
  valorant: [
    { id: 'valorant-vp', name: 'VP 충전', type: '재화 충전', reward: '', source: checkoutPages.valorant,
      conditions: '한국 PC 클라이언트의 VP 충전 화면이나 영수증에서 금액과 VP 수량을 확인해 입력하세요.' },
    { id: 'valorant-pass', name: '프리미엄 배틀패스', type: '시즌패스', reward: '프리미엄 배틀패스 해제',
      source: 'https://playvalorant.com/ko-kr/news/game-updates/what-is-the-valorant-battlepass/',
      conditions: '액트별 배틀패스입니다. 사용한 VP와 실제 결제액을 확인하세요.' },
  ],
  pubg: [
    ...pubgCoinProducts,
    { id: 'pubg-gcoin', name: 'G-Coin 충전', type: '재화 충전', reward: '', source: 'https://pubg.com/ko/news/1326',
      conditions: 'Steam·카카오 PC 상점에서 결제한 원화 금액과 수령한 G-Coin을 입력하세요.' },
    { id: 'pubg-survivor', name: '서바이버 패스', type: '시즌패스', reward: '서바이버 패스 해제', source: 'https://pubg.com/ko/news/6927',
      conditions: '시즌별 상품이므로 구매한 패스 이름과 실제 결제액을 확인하세요.' },
    { id: 'pubg-pgc', name: '이벤트 패스: PGC 2026', type: '시즌패스', priceLabel: '공식가 US$3.99', reward: 'PGC 2026 이벤트 패스 해제',
      source: 'https://pubg.com/ko/news/11425', conditions: '2026-11-25~12-16 판매. 한국 결제 영수증의 원화 금액을 입력하세요.' },
  ],
  fco: [
    ['519224', '1,000 (+40) FC', '10,000', '1,040'],
    ['519225', '3,000 (+180) FC', '30,000', '3,180'],
    ['519226', '5,000 (+400) FC', '50,000', '5,400'],
    ['519227', '10,000 (+1,000) FC', '100,000', '11,000'],
  ].map(([id, name, cash, fc]) => ({
    id: 'fco-' + id, name, type: '재화 충전', priceLabel: cash + ' 넥슨캐시', reward: fc + ' FC',
    source: 'https://shop.fconline.nexon.com/Shop/View?strPid=' + id,
    conditions: '넥슨캐시로 구매하는 웹 상점 상품입니다. 실제 원화 결제액을 입력하고 이미 기록한 충전액은 중복 기록하지 마세요.'
  })),
};

export function officialCheckout(catalogId) {
  return Object.hasOwn(checkoutPages, catalogId) ? checkoutPages[catalogId] : '';
}

export function storeProducts(catalogId) {
  if (Object.hasOwn(pcProducts, catalogId)) return pcProducts[catalogId].map(product => ({
    price: null, label: '공식 · 원화 직접 입력', ...product,
    platform: product.platform || (product.id === 'pubg-gcoin' ? 'Steam' : 'PC 공식 결제'), checkedDate: storeCheckedDate
  }));
  if (!Object.hasOwn(catalogs, catalogId)) return [];
  const [path, currency, prices] = catalogs[catalogId];
  const products = units.map((quantity, index) => {
    const name = currency + ' ' + count(quantity) + '개';
    const repeatBonus = hsrRepeatBonus[index];
    const starRail = catalogId === 'hsr';
    const reward = starRail ? repeatBonus === null ? '' : currency + ' ' + count(quantity + repeatBonus) + '개' : name;
    return {
      id: 'store-' + quantity, name, reward, price: prices[index],
      platform: '콘솔 스토어', type: '재화 충전',
      source: store + (starRail ? 'EP7476-PPSA08458_00-HSRPSVC' + hsrSkus[index] : path),
      checkedDate: storeCheckedDate, label: '공식 · 한국 PlayStation Store',
      firstReward: starRail ? currency + ' ' + count(quantity * 2) + '개' : '',
      conditions: starRail && repeatBonus === null ? '반복 구매 보너스가 상점 지역별 설명에서 다르게 표시됩니다. 실제 수령량을 입력하세요.'
        : starRail ? `기본 ${count(quantity)}개 · 일반 추가 ${count(repeatBonus)}개 · 첫 충전 추가 ${count(quantity)}개. 추가 보상은 구매 유형에 따라 적용됩니다.`
          : '기본 수량 기준. 첫 충전 보너스와 쿠폰은 실제 수령 내역에 맞게 수정하세요.'
    };
  });
  products.push(...passes[catalogId].map(product => ({
    ...product, checkedDate: storeCheckedDate,
    label: product.price === null ? '공식 · 상품 확인' : product.platform === 'App Store' ? '공식 · 한국 App Store' : '공식 · 한국 PlayStation Store'
  })));
  return products;
}
