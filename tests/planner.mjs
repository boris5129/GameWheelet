import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gameDay, gameQuests, gameToday, msUntilReset, questProgress, setQuestDone } from '../quests.mjs';
import { checkinToday } from '../checkin.mjs';
import { budgetPreview, budgetStatus, parseBudgets, removeGameBudget, validBudgets } from '../budget.mjs';
import { daysUntil, dDay, plannedInMonth, sortWishlist, validWishlist, wishError, wishFromFields } from '../wishlist.mjs';
import { gameBreakdown, monthlyAverage, monthlySeries } from '../stats.mjs';
import { readState, replaceState } from '../storage.mjs';
import { createBackup, parseBackup } from '../backup.mjs';

// All times are written in UTC so the tests give the same result in any time zone.
const kst = (date, hour, minute = 0) => new Date(Date.UTC(...date.split('-').map((value, index) => Number(value) - (index === 1 ? 1 : 0)), hour - 9, minute));

test('게임별 일일 초기화 시각 전에는 전날로, 지난 뒤에는 새 날로 계산한다', () => {
  assert.equal(gameToday({ catalogId: 'hsr' }, kst('2026-12-02', 4, 59)), '2026-12-01');
  assert.equal(gameToday({ catalogId: 'hsr' }, kst('2026-12-02', 5, 0)), '2026-12-02');
  assert.equal(gameToday({ catalogId: 'nte' }, kst('2026-12-02', 5, 30)), '2026-12-01');
  assert.equal(gameToday({ catalogId: 'nte' }, kst('2026-12-02', 6, 0)), '2026-12-02');
  assert.equal(gameToday({ catalogId: 'maple' }, kst('2026-12-02', 0, 1)), '2026-12-02');
  assert.equal(gameToday({ catalogId: 'maple', resetHour: 7 }, kst('2026-12-02', 6)), '2026-12-01');
  assert.equal(msUntilReset({ catalogId: 'genshin' }, kst('2026-12-02', 4)), 3600000);
  // 주간 퀘스트도 월요일 05:00(한국 시간)에 바뀐다. 2026-11-30은 월요일.
  const weekly = now => gameQuests({ catalogId: 'hsr' }, now).find(quest => quest.id === 'hsr-points').period;
  assert.equal(weekly(kst('2026-11-30', 4, 59)), '2026-11-23');
  assert.equal(weekly(kst('2026-11-30', 5, 0)), '2026-11-30');
  assert.equal(gameDay({ catalogId: 'zzz' }, kst('2026-12-02', 3)).getDate(), 1);
  // HoYoLAB 출석은 01:00(한국 시간)에 바뀐다.
  assert.equal(checkinToday({ catalogId: 'hsr' }, kst('2026-12-02', 0, 59)), '2026-12-01');
  assert.equal(checkinToday({ catalogId: 'hsr' }, kst('2026-12-02', 1, 0)), '2026-12-02');
});

test('퀘스트를 누르면 바로 완료로 저장하고 진행률을 계산한다', () => {
  const game = { catalogId: 'ww' };
  const now = kst('2026-12-02', 12);
  const before = questProgress(game, now);
  assert.equal(before.done, 0);
  assert.equal(setQuestDone(game, 'daily', true, now).id, 'daily');
  assert.deepEqual(game.dailyChecks, ['2026-12-02']);
  setQuestDone(game, 'ww-boss', true, now);
  assert.equal(game.questHistory[0].date, '2026-12-02');
  assert.equal(questProgress(game, now).done, 2);
  for (const quest of gameQuests(game, now)) setQuestDone(game, quest.id, true, now);
  assert.equal(questProgress(game, now).complete, true);
  setQuestDone(game, 'daily', false, now);
  assert.deepEqual(game.dailyChecks, []);
  assert.equal(setQuestDone(game, 'missing', true, now), null);
});

const games = [{ id: 'a' }, { id: 'b' }];
const pay = (id, gameId, date, amount, kind = 'payment') => ({ id, gameId, date, amount, kind });

test('월 예산은 순지출로 사용률과 주의·초과 단계를 계산한다', () => {
  const state = { userGames: games, transactions: [pay('1', 'a', '2026-12-01', 80000), pay('2', 'b', '2026-12-02', 30000),
    pay('3', 'b', '2026-12-03', 10000, 'refund'), pay('4', 'a', '2026-11-30', 999000)], budgets: { total: 100000, games: { a: 80000, b: 50000 } } };
  const status = budgetStatus(state, '2026-12');
  assert.deepEqual([status.total.spent, status.total.level], [100000, 'full']);
  assert.deepEqual(status.games.map(item => [item.gameId, item.level]), [['a', 'full'], ['b', 'ok']]);
  state.budgets.total = 120000;
  assert.equal(budgetStatus(state, '2026-12').total.level, 'near');
  const preview = budgetPreview(state, { gameId: 'b', date: '2026-12-09', amount: 40000, kind: 'payment' });
  assert.deepEqual(preview.map(item => [item.label, item.level, item.left]), [['전체', 'over', -20000], ['이 게임', 'over', -10000]]);
  // 수정 중인 기록은 한 번만 계산한다.
  assert.equal(budgetPreview(state, { gameId: 'a', date: '2026-12-01', amount: 80000, kind: 'payment', id: '1' })[1].spent, 80000);
  assert.deepEqual(budgetPreview(state, { gameId: 'a', date: '', amount: 1, kind: 'payment' }), []);
  assert.deepEqual(budgetPreview({ ...state, budgets: undefined }, { gameId: 'a', date: '2026-12-01', amount: 1, kind: 'payment' }), []);
});

test('예산 입력을 검사하고 게임 삭제 시 그 게임 예산만 지운다', () => {
  assert.deepEqual(parseBudgets({ total: '200,000', 'game-a': '', 'game-b': '5000' }, ['a', 'b']), { total: 200000, games: { b: 5000 } });
  assert.deepEqual(parseBudgets({ total: '' }, ['a']), {});
  assert.throws(() => parseBudgets({ total: '0' }, []), /1~999,999,999/);
  assert.throws(() => parseBudgets({ 'game-a': '1.5' }, ['a']), /정수/);
  const ids = new Set(['a', 'b']);
  assert.equal(validBudgets(undefined, ids), true);
  assert.equal(validBudgets({ total: 1, games: { a: 2 } }, ids), true);
  assert.equal(validBudgets({ games: { c: 2 } }, ids), false);
  assert.equal(validBudgets({ total: -1 }, ids), false);
  const state = { budgets: { total: 1, games: { a: 2, b: 3 } } };
  removeGameBudget(state, 'a');
  assert.deepEqual(state.budgets, { total: 1, games: { b: 3 } });
  removeGameBudget(state, 'b');
  assert.deepEqual(state.budgets, { total: 1 });
});

test('위시리스트는 날짜·가격이 선택 항목이고 가까운 날짜순으로 정렬한다', () => {
  const ids = new Set(['a']);
  const item = wishFromFields({ gameId: 'a', name: ' 픽업 ', kind: '픽업 캐릭터', date: '2026-12-10', price: '65,000', memo: '' }, 'w1', 't');
  assert.deepEqual(item, { id: 'w1', gameId: 'a', name: '픽업', kind: '픽업 캐릭터', createdAt: 't', updatedAt: 't', date: '2026-12-10', price: 65000 });
  assert.equal(wishError(item, ids), '');
  const undated = wishFromFields({ gameId: 'a', name: '패키지', kind: '패키지' }, 'w2', 's');
  assert.equal(wishError(undated, ids), '');
  assert.match(wishError({ ...item, gameId: 'x' }, ids), /게임/);
  assert.match(wishError({ ...item, name: '' }, ids), /이름/);
  assert.match(wishError({ ...item, date: '2026-02-30' }, ids), /날짜/);
  assert.match(wishError({ ...item, price: 0 }, ids), /가격/);
  assert.equal(validWishlist([item, undated], ids), true);
  assert.equal(validWishlist([{ ...item, kind: '없음' }], ids), false);
  assert.deepEqual(sortWishlist([undated, { ...item, id: 'w3', date: '2026-12-20' }, item]).map(wish => wish.id), ['w1', 'w3', 'w2']);
  assert.equal(plannedInMonth([item, undated], '2026-12'), 65000);
  assert.equal(plannedInMonth([item], '2026-12', 'b'), 0);
  assert.equal(dDay(daysUntil('2026-12-10', '2026-12-07')), 'D-3');
  assert.equal(dDay(daysUntil('2026-12-07', '2026-12-07')), 'D-Day');
  assert.equal(dDay(daysUntil('2026-12-05', '2026-12-07')), '지남 2일');
  assert.equal(dDay(daysUntil(undefined, '2026-12-07')), '날짜 미정');
});

test('통계는 최근 12개월과 게임별 순지출을 계산한다', () => {
  const entries = [pay('1', 'a', '2026-12-01', 5000), pay('2', 'a', '2026-01-15', 3000), pay('3', 'b', '2025-12-31', 9000),
    pay('4', 'b', '2026-12-05', 1000, 'refund')];
  const series = monthlySeries(entries, '2026-12');
  assert.equal(series.length, 12);
  assert.equal(series[0].month, '2026-01');
  assert.equal(series[0].net, 3000);
  assert.equal(series[11].net, 4000);
  const breakdown = gameBreakdown([...entries, pay('6', 'a', '2026-02-01', 1)], games);
  assert.deepEqual(breakdown.map(item => [item.gameId, item.net]), [['a', 8001], ['b', 8000]]);
  assert.deepEqual(gameBreakdown([pay('5', 'b', '2026-12-01', 2000)], games).map(item => item.gameId), ['b']);
});

test('월 평균은 첫 과금 기록 달부터 마지막 달까지로 나눈다', () => {
  const recent = [pay('1', 'a', '2026-10-03', 6000), pay('2', 'a', '2026-12-01', 3000)];
  assert.deepEqual(monthlyAverage(monthlySeries(recent, '2026-12'), recent), { average: 3000, months: 3 });
  // 첫 기록이 12개월 범위보다 앞이면 12개월 전체로 나눈다.
  const old = [pay('3', 'a', '2025-05-01', 1000), pay('4', 'a', '2026-12-01', 12000)];
  assert.deepEqual(monthlyAverage(monthlySeries(old, '2026-12'), old), { average: 1000, months: 12 });
  assert.deepEqual(monthlyAverage(monthlySeries([], '2026-12'), []), { average: 0, months: 0 });
});

test('예산과 위시리스트는 저장·백업·복원에 함께 들어가고 예전 기록도 그대로 읽는다', () => {
  const game = { id: 'g', catalogId: '', name: '게임', status: '플레이 중', createdAt: '', updatedAt: '' };
  const wish = { id: 'w', gameId: 'g', name: '패키지', kind: '패키지', createdAt: '', updatedAt: '' };
  const saved = { schemaVersion: 2, userGames: [game], transactions: [], products: [], budgets: { total: 50000, games: { g: 30000 } }, wishlist: [wish] };
  const values = new Map();
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) }
  });
  try {
    assert.deepEqual(replaceState(parseBackup(createBackup(saved)).data), saved);
    assert.deepEqual(readState(), saved);
    assert.throws(() => replaceState({ ...saved, wishlist: [{ ...wish, gameId: 'missing' }] }), /백업의 기록/);
    assert.throws(() => replaceState({ ...saved, budgets: { total: 'many' } }), /백업의 기록/);
    const old = { schemaVersion: 2, userGames: [game], transactions: [], products: [] };
    assert.deepEqual(replaceState(old), old);
  } finally {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor);
    else delete globalThis.localStorage;
  }
});

import { dueDates, nextDueDate, nthDueDate, plannedSubscriptions, recordDueSubscriptions, subscriptionError, subscriptionFromFields, upcomingSubscriptionAlerts, validSubscriptions } from '../subscriptions.mjs';

const sub = (extra = {}) => ({ id: 's1', gameId: 'g1', name: '공월 축복', amount: 5900, type: '월정액', platform: 'Google Play',
  cycle: 'monthly', start: '2026-12-10', createdAt: 't', updatedAt: 't', ...extra });

test('정기 결제는 매달 같은 날(없는 날은 말일)이나 며칠마다 반복한다', () => {
  assert.deepEqual([0, 1, 2, 3].map(n => nthDueDate(sub({ start: '2026-01-31' }), n)), ['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30']);
  assert.deepEqual(dueDates(sub({ cycle: 'days', interval: 30, start: '2026-11-01' }), '2026-11-01', '2026-12-31'), ['2026-11-01', '2026-12-01', '2026-12-31']);
  assert.equal(nextDueDate(sub(), '2026-12-11'), '2027-01-10');
  assert.equal(nextDueDate(sub({ end: '2026-12-31' }), '2026-12-11'), null);
  assert.equal(nextDueDate(sub({ paused: true }), '2026-12-01'), null);
});

test('남은 날이 3일 이하일 때부터 결제 당일까지 알림을 띄운다', () => {
  const state = { userGames: [{ id: 'g1' }], transactions: [], subscriptions: [sub()] };
  assert.equal(upcomingSubscriptionAlerts(state, '2026-12-06').length, 0); // D-4
  assert.deepEqual(['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10'].map(day => upcomingSubscriptionAlerts(state, day)[0]?.days), [3, 2, 1, 0]);
  assert.equal(upcomingSubscriptionAlerts(state, '2026-12-11').length, 0);
});

test('결제일이 지나면 과금 기록에 한 번만 자동으로 넣고 밀린 달도 채운다', () => {
  let n = 0;
  const state = { userGames: [{ id: 'g1' }], transactions: [], subscriptions: [sub()] };
  assert.equal(recordDueSubscriptions(state, '2026-12-09', 'now', () => 'e' + ++n).length, 0);
  const created = recordDueSubscriptions(state, '2027-02-10', 'now', () => 'e' + ++n);
  assert.deepEqual(created.map(entry => entry.date), ['2026-12-10', '2027-01-10', '2027-02-10']);
  assert.equal(created[0].subscriptionId, 's1');
  assert.equal(state.subscriptions[0].recordedUntil, '2027-02-10');
  assert.equal(recordDueSubscriptions(state, '2027-02-10', 'now', () => 'e' + ++n).length, 0);
  // 지운 자동 기록은 다시 만들지 않는다.
  state.transactions = state.transactions.filter(entry => entry.date !== '2027-01-10');
  assert.equal(recordDueSubscriptions(state, '2027-02-20', 'now', () => 'e' + ++n).length, 0);
  // 직접 남긴 같은 결제가 있으면 겹쳐 넣지 않는다.
  const manual = { userGames: [{ id: 'g1' }], subscriptions: [sub()], transactions: [{ gameId: 'g1', date: '2026-12-10', name: '공월 축복', amount: 5900, kind: 'payment', type: '월정액', platform: 'Google Play' }] };
  assert.equal(recordDueSubscriptions(manual, '2026-12-10', 'now', () => 'x').length, 0);
  assert.ok(validSubscriptions(state.subscriptions, new Set(['g1'])));
});

test('정기 결제 입력 검증과 이번 달 예정액', () => {
  const ids = new Set(['g1']);
  const item = subscriptionFromFields({ gameId: 'g1', name: ' 배틀패스 ', amount: '13,000', type: '시즌패스', platform: '기타', cycle: 'days', interval: '42', start: '2026-12-20' }, 'b1', 't');
  assert.equal(subscriptionError(item, ids, '2026-12-06'), '');
  assert.equal(item.name, '배틀패스');
  assert.match(subscriptionError({ ...item, start: '2026-12-01' }, ids, '2026-12-06'), /오늘이나 그 뒤/);
  assert.match(subscriptionError({ ...item, amount: 0 }, ids, '2026-12-06'), /금액/);
  const state = { userGames: [{ id: 'g1' }], transactions: [], subscriptions: [sub(), item] };
  assert.equal(plannedSubscriptions(state, '2026-12', '2026-12-06'), 5900 + 13000);
  assert.equal(plannedSubscriptions(state, '2026-12', '2026-12-15'), 13000);
});
