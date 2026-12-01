import assert from 'node:assert/strict';
import { test } from 'node:test';
import { totals, validateEntry } from '../domain.mjs';
import { productError } from '../product-domain.mjs';
import { readState, replaceState, updateState } from '../storage.mjs';
import { backupFileName, createBackup, parseBackup } from '../backup.mjs';
import { dailyChecks, deleteQuestCompletions, gameQuests, questCompletionsOn, setQuestCompletion, toggleDailyCheck } from '../quests.mjs';
import { storeProducts } from '../store-products.mjs';
import { catalogCheckins, gameCheckin, setCheckinUrl, toggleCheckin } from '../checkin.mjs';

test('상품 목록은 게임별 기본 재화 수량과 한국 콘솔 가격을 제공한다', () => {
  for (const id of ['hsr', 'nte', 'ww', 'zzz']) {
    const products = storeProducts(id);
    assert.equal(products.filter(product => product.type === '재화 충전').length, 6);
    assert.equal(products.filter(product => product.type === '월정액').length, 1);
    assert.equal(products.filter(product => product.type === '시즌패스').length, 2);
  }
  assert.deepEqual(storeProducts('custom'), []);
  const [item] = storeProducts('ww');
  assert.equal(item.price, 1300);
  assert.equal(item.reward, '달빛 60개');
  assert.equal(item.platform, '콘솔 스토어');
  const genshin = storeProducts('genshin');
  assert.deepEqual(genshin.slice(6).map(product => [product.name, product.price]), [
    ['공월 축복', 6800], ['진주 기행', 14000], ['진주의 노래', 28000]
  ]);
  const shard = storeProducts('hsr').find(product => product.id === 'store-6480');
  assert.equal(shard.reward, '오래된 꿈 8,080개');
  assert.equal(shard.firstReward, '오래된 꿈 12,960개');
});

test('신규 PC 게임은 공식 결제 단위를 유지하고 확인된 카카오 원화만 자동 입력한다', () => {
  assert.equal(storeProducts('maple')[0].priceLabel, '49,800 넥슨캐시');
  assert.equal(storeProducts('valorant')[0].price, null);
  assert.equal(storeProducts('pubg')[0].price, 1400);
  assert.equal(storeProducts('pubg')[2].reward, '1,050 G-Coin');
  assert.equal(storeProducts('fco')[0].price, null);
  assert.equal(storeProducts('fco')[0].reward, '1,040 FC');
  const weekly = (game, date) => gameQuests({ catalogId: game }, date).find(quest => quest.weekday)?.period;
  assert.equal(weekly('maple', new Date(2026, 11, 2, 12)), '2026-11-26');
  assert.equal(weekly('maple', new Date(2026, 11, 3, 12)), '2026-12-03');
  assert.equal(weekly('pubg', new Date(2026, 11, 2, 12)), '2026-12-02');
});

test('퀘스트 주기는 요일·월간 지정일·격주 기준일 및 공식 회차 경계를 구분한다', () => {
  const period = (catalogId, id, date) => gameQuests({ catalogId }, date).find(quest => quest.id === id)?.period;
  assert.equal(period('hsr', 'hsr-points', new Date(2026, 10, 29, 12)), '2026-11-23');
  assert.equal(period('hsr', 'hsr-points', new Date(2026, 10, 30, 12)), '2026-11-30');
  assert.equal(period('genshin', 'genshin-abyss', new Date(2026, 0, 15, 12)), '2025-12-16');
  assert.equal(period('genshin', 'genshin-abyss', new Date(2026, 0, 16, 12)), '2026-01-16');
  assert.equal(period('zzz', 'zzz-assault', new Date(2025, 0, 23, 12)), '2025-01-10');
  assert.equal(period('zzz', 'zzz-assault', new Date(2025, 0, 24, 12)), '2025-01-24');
  assert.equal(period('hsr', 'hsr-shadow', new Date(2026, 11, 28, 12)), undefined);
  assert.equal(period('hsr', 'hsr-chaos', new Date(2026, 10, 30, 12)), '2026-11-02');
  assert.equal(period('hsr', 'hsr-chaos', new Date(2026, 11, 14, 12)), '2026-12-14');
  assert.equal(period('hsr', 'hsr-honor', new Date(2026, 11, 21, 12)), undefined);
  const game = { catalogId: 'nte', personalQuests: [{ id: 'personal-1', name: '격주 도전', cycle: 'biweekly', start: '2026-11-20' }] };
  assert.equal(gameQuests(game, new Date(2026, 11, 4, 12)).find(quest => quest.id === 'personal-1')?.period, '2026-12-04');
});

test('일퀘 달력은 기존 일퀘 표시와 날짜별 완료를 함께 보존한다', () => {
  const game = { questChecks: { daily: '2026-11-30', weekly: '2026-11-30' } };
  assert.deepEqual([...dailyChecks(game)], ['2026-11-30']);
  toggleDailyCheck(game, '2026-10-31');
  assert.deepEqual(game.dailyChecks, ['2026-10-31', '2026-11-30']);
  assert.deepEqual(game.questChecks, { weekly: '2026-11-30' });
  toggleDailyCheck(game, '2026-11-30');
  assert.deepEqual([...dailyChecks(game)], ['2026-10-31']);
});

test('퀘스트 달력은 완료 날짜를 유지하고 현재 회차의 취소만 반영한다', () => {
  const game = {};
  const quest = { id: 'hsr-points', period: '2026-11-23' };
  setQuestCompletion(game, quest, true, '2026-11-25');
  setQuestCompletion(game, quest, true, '2026-11-28');
  const next = { ...quest, period: '2026-11-30' };
  setQuestCompletion(game, next, true, '2026-11-30');
  setQuestCompletion(game, next, false, '2026-11-30');
  assert.deepEqual(game.questHistory, [{ ...quest, date: '2026-11-25', name: '주간퀘(화폐전쟁)' }]);
});

test('선택 삭제는 해당 날의 기록만 지우고 다른 회차와 미선택 기록을 보존한다', () => {
  const game = { dailyChecks: ['2026-11-30'], questChecks: { weekly: '2026-11-30' }, questHistory: [
    { id: 'weekly', period: '2026-11-23', date: '2026-11-28', name: '주간퀘' },
    { id: 'weekly', period: '2026-11-30', date: '2026-11-30', name: '주간퀘' }
  ] };
  assert.equal(questCompletionsOn(game, '2026-11-30').length, 2);
  deleteQuestCompletions(game, '2026-11-28', new Set(['daily', 'weekly/2026-11-23']));
  assert.equal(game.questChecks.weekly, '2026-11-30');
  deleteQuestCompletions(game, '2026-11-30', new Set(['weekly/2026-11-30']));
  assert.equal(game.questChecks.weekly, undefined);
  assert.deepEqual(questCompletionsOn(game, '2026-11-30'), [{ key: 'daily', name: '일퀘 완료' }]);
});

test('기존에 저장한 사용자 상품의 지급량과 확인 정보를 검사한다', () => {
  const product = { gameId: 'g', name: '예시', region: '한국', currency: '재화', conditions: '30일 접속',
    sourceType: 'example', platform: 'Steam', delivery: 'subscription', price: 5000, paid: 100, bonus: 900, checkedDate: '2020-02-29', source: '' };
  const games = new Set(['g']);
  assert.equal(productError(product, games), '');
  assert.equal(productError({ ...product, paid: 0 }, games), '');
  for (const invalid of [{ checkedDate: '2021-02-29' }, { paid: 0, bonus: 0 }, { source: 'javascript:alert(1)' }, { gameId: 'unknown' }]) {
    assert.ok(productError({ ...product, ...invalid }, games));
  }
});

test('버전 1 게임과 거래를 보존하고 저장 시 버전 2로 갱신한다', () => {
  const game = { id: 'g', catalogId: '', name: '게임', status: '플레이 중', createdAt: '', updatedAt: '' };
  const entry = { id: 'e', gameId: 'g', date: '2020-02-29', name: '패스', kind: 'payment', type: '월정액',
    platform: 'Steam', amount: 5000, createdAt: '', updatedAt: '' };
  const original = { schemaVersion: 1, userGames: [game], transactions: [entry] };
  const values = new Map([['game-wallet', JSON.stringify(original)]]);

  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) }
  });
  try {
    const migrated = { ...original, schemaVersion: 2, products: [] };
    assert.deepEqual(readState(), migrated);
    assert.deepEqual(JSON.parse(values.get('game-wallet')), original);
    updateState(() => {});
    assert.deepEqual(JSON.parse(values.get('game-wallet')), migrated);
  } finally {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor);
    else delete globalThis.localStorage;
  }
});

const entry = { id: 'a', gameId: 'game', date: '2024-02-29', name: '패스', amount: 15000, kind: 'payment', type: '시즌패스', platform: 'Steam' };
const refund = { ...entry, id: 'b', amount: 3000, kind: 'refund' };
const state = { userGames: [{ id: 'game' }], transactions: [entry, refund] };
test('월별 합산은 환불을 결제와 구분하고 다른 월과 게임을 제외한다', () => {
  const entries = [...state.transactions, { ...entry, date: '2024-03-01' }, { ...entry, gameId: 'other' }];
  assert.deepEqual(totals(entries, { month: '2024-02', gameId: 'game' }), { paid: 15000, refunded: 3000, net: 12000 });
  assert.equal(totals([refund]).net, -3000);
});
test('금액, 날짜, 연결 게임과 중복 검증은 기존 기록의 수정을 허용한다', () => {
  assert.doesNotThrow(() => validateEntry(entry, state));
  assert.throws(() => validateEntry({ ...entry, id: 'other' }, state), /같은 기록/);
  assert.throws(() => validateEntry({ ...entry, amount: -1 }, state), /금액/);
  assert.throws(() => validateEntry({ ...entry, amount: 1.3 }, state), /금액/);
  assert.throws(() => validateEntry({ ...entry, date: '2024-02-30' }, state), /날짜/);
  assert.throws(() => validateEntry({ ...entry, gameId: 'other' }, state), /게임/);
});

test('과금 캘린더는 윤년, 월 경계, 날짜별 환불과 게임 필터를 처리한다', async () => {
  const { calendarDays, calendarStats, shiftMonth } = await import('../calendar.mjs');
  assert.equal(calendarDays('2024-02').days.at(-1), '2024-02-29');
  assert.equal(calendarDays('2025-02').days.at(-1), '2025-02-28');
  assert.equal(shiftMonth('2025-01', -1), '2024-12');
  const month = calendarStats([...state.transactions, { ...entry, id: 'c', gameId: 'other', date: '2024-02-01' }], '2024-02', 'game');
  assert.equal(month.days.get('2024-02-29').net, 12000);
  assert.equal(month.days.size, 1);
  assert.equal(month.paymentCount, 1);
  assert.equal(month.paidDays, 1);
  assert.equal(month.peak[0], '2024-02-29');
});

test('백업 파일을 만들고 검증한 뒤 저장 기록을 교체한다', () => {
  const game = { id: 'g', catalogId: '', name: '게임', status: '플레이 중', createdAt: '', updatedAt: '' };
  const entry = { id: 'e', gameId: 'g', date: '2020-02-29', name: '패스', kind: 'payment', type: '월정액',
    platform: 'Steam', amount: 5000, createdAt: '', updatedAt: '' };
  const saved = { schemaVersion: 2, userGames: [game], transactions: [entry], products: [] };
  assert.equal(backupFileName('2026-12-01'), 'gamewallet-backup-2026-12-01.json');
  const text = createBackup(saved, '2026-12-01T00:00:00.000Z');
  assert.deepEqual(parseBackup(text), { exportedAt: '2026-12-01T00:00:00.000Z', data: saved });
  assert.throws(() => parseBackup('{'), /JSON/);
  assert.throws(() => parseBackup(JSON.stringify(saved)), /겜계부에서 내보낸/);
  assert.throws(() => parseBackup(JSON.stringify({ app: 'game-wallet', backupVersion: 2, data: saved })), /겜계부에서 내보낸/);

  const values = new Map([['game-wallet', JSON.stringify({ schemaVersion: 2, userGames: [], transactions: [], products: [] })]]);
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) }
  });
  try {
    const before = values.get('game-wallet');
    assert.throws(() => replaceState({ ...saved, transactions: [{ ...entry, gameId: 'missing' }] }), /백업의 기록/);
    assert.equal(values.get('game-wallet'), before);
    assert.deepEqual(replaceState(saved), saved);
    assert.deepEqual(readState(), saved);
    const legacy = { schemaVersion: 1, userGames: [game], transactions: [entry] };
    assert.deepEqual(replaceState(legacy), saved);
  } finally {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor);
    else delete globalThis.localStorage;
  }
});

test('웹 출석체크는 공식 주소, 직접 입력 주소, 날짜별 완료 표시를 처리한다', () => {
  assert.deepEqual(Object.keys(catalogCheckins).sort(), ['genshin', 'hsr', 'zzz']);
  for (const { url } of Object.values(catalogCheckins)) assert.match(url, /^https:\/\/act\.hoyolab\.com\/.+act_id=e\d+/);
  assert.equal(gameCheckin({ catalogId: 'hsr' }).official, true);
  assert.equal(gameCheckin({ catalogId: 'maple' }), null);
  assert.equal(gameCheckin({ catalogId: '' }), null);
  const game = { id: 'g', catalogId: '', name: '직접 게임' };
  assert.throws(() => setCheckinUrl(game, 'javascript:alert(1)'), /https/);
  setCheckinUrl(game, ' https://example.com/attend ');
  assert.deepEqual(gameCheckin(game), { url: 'https://example.com/attend', label: '웹 출석체크', official: false });
  setCheckinUrl(game, '');
  assert.equal(game.checkinUrl, undefined);
  assert.equal(toggleCheckin(game, '2026-12-01'), true);
  assert.deepEqual(questCompletionsOn(game, '2026-12-01'), [{ key: 'checkin', name: '웹 출석 완료' }]);
  deleteQuestCompletions(game, '2026-12-01', new Set(['checkin']));
  assert.deepEqual(game.checkinDates, []);
});
