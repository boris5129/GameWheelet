import assert from 'node:assert/strict';
import { test } from 'node:test';
import { totals, validateEntry } from '../domain.mjs';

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
