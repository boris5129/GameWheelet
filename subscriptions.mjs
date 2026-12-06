import { platforms, types } from './domain.mjs';

// 정기 결제: 월정액·시즌패스처럼 같은 금액을 주기마다 내는 결제를 한 번 등록해 두면
// 결제일이 될 때마다 과금 기록에 자동으로 넣고, 남은 날이 3일 이하일 때부터 알려 줍니다.
// state.subscriptions = [{ id, gameId, name, amount, type, platform, cycle: 'monthly' | 'days', interval?,
//   start: 'YYYY-MM-DD' (첫 결제일), end?, paused?, recordedUntil?, memo?, createdAt, updatedAt }]
export const subscriptionAlertDays = 3;
export const subscriptionCycles = { monthly: '매달 같은 날', days: '며칠마다' };
const maxCatchUp = 400;

const dateText = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value))
  && new Date(value).toISOString().slice(0, 10) === value;
const validAmount = value => Number.isSafeInteger(value) && value >= 1 && value <= 999999999;
const validInterval = value => Number.isSafeInteger(value) && value >= 1 && value <= 366;
const iso = time => new Date(time).toISOString().slice(0, 10);
const addDays = (date, days) => iso(Date.parse(date) + days * 86400000);

export function validSubscription(item, gameIds) {
  return Boolean(item) && typeof item.id === 'string' && gameIds.has(item.gameId)
    && typeof item.name === 'string' && item.name.trim() && item.name.length <= 100
    && validAmount(item.amount) && types.includes(item.type) && platforms.includes(item.platform)
    && (item.cycle === 'monthly' || item.cycle === 'days' && validInterval(item.interval))
    && dateText(item.start) && (item.end === undefined || dateText(item.end) && item.end >= item.start)
    && (item.recordedUntil === undefined || dateText(item.recordedUntil))
    && (item.paused === undefined || typeof item.paused === 'boolean')
    && (item.memo === undefined || typeof item.memo === 'string' && item.memo.length <= 200)
    && typeof item.createdAt === 'string' && typeof item.updatedAt === 'string';
}

export function validSubscriptions(list, gameIds) {
  return list === undefined || Array.isArray(list) && list.every(item => validSubscription(item, gameIds));
}

// n번째 결제일. 매달 결제는 시작일의 '일'을 따르고 그 날이 없는 달(31일 → 11월)은 말일로 맞춥니다.
export function nthDueDate(item, n) {
  if (item.cycle === 'days') return addDays(item.start, n * item.interval);
  const [year, month, day] = item.start.split('-').map(Number);
  const target = new Date(Date.UTC(year, month - 1 + n, 1));
  const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(day, last));
  return iso(target);
}

// from 이상 to 이하의 결제일 목록(종료일까지만).
export function dueDates(item, from, to) {
  const result = [];
  for (let n = 0; n < 100000; n++) {
    const date = nthDueDate(item, n);
    if (date > to || item.end && date > item.end) break;
    if (date >= from) result.push(date);
    if (result.length >= maxCatchUp) break;
  }
  return result;
}

// 오늘 이후(오늘 포함) 가장 가까운 결제일. 끝났거나 멈춘 정기 결제는 null.
export function nextDueDate(item, today) {
  if (item.paused) return null;
  for (let n = 0; n < 100000; n++) {
    const date = nthDueDate(item, n);
    if (item.end && date > item.end) return null;
    if (date >= today) return date;
  }
  return null;
}

export const daysLeft = (date, today) => Math.round((Date.parse(date) - Date.parse(today)) / 86400000);

// 결제일이 지난(오늘 포함) 정기 결제를 과금 기록으로 옮깁니다. 같은 기록이 이미 있으면 한 번만 둡니다.
// state를 직접 바꾸고 새로 만든 기록을 돌려줍니다.
export function recordDueSubscriptions(state, today, timestamp, makeId) {
  const created = [];
  for (const item of state.subscriptions || []) {
    if (item.paused || !state.userGames.some(game => game.id === item.gameId)) continue;
    const from = item.recordedUntil ? addDays(item.recordedUntil, 1) : item.start;
    const dates = from <= today ? dueDates(item, from, today) : [];
    if (!dates.length) continue;
    for (const date of dates) {
      const entry = { id: makeId(), gameId: item.gameId, date, name: item.name, amount: item.amount, kind: 'payment',
        type: item.type, platform: item.platform, reward: '', rating: '', eventName: '', memo: '',
        subscriptionId: item.id, createdAt: timestamp, updatedAt: timestamp };
      const same = state.transactions.some(other => other.subscriptionId === item.id && other.date === date
        || ['gameId', 'date', 'name', 'amount', 'kind', 'type', 'platform'].every(key => other[key] === entry[key]));
      if (same) continue;
      state.transactions.push(entry);
      created.push(entry);
    }
    item.recordedUntil = dates[dates.length - 1];
  }
  return created;
}

// 남은 날이 0~3일인 다음 결제(결제일이 가까운 순).
export function upcomingSubscriptionAlerts(state, today, days = subscriptionAlertDays) {
  return (state.subscriptions || []).map(item => {
    const date = nextDueDate(item, today);
    return date && { item, date, days: daysLeft(date, today) };
  }).filter(alert => alert && alert.days >= 0 && alert.days <= days)
    .sort((a, b) => a.days - b.days || a.item.name.localeCompare(b.item.name, 'ko-KR'));
}

// 이번 달에 아직 기록되지 않은 정기 결제 예정액(예산 막대에 '예정'으로 함께 보여 줌).
export function plannedSubscriptions(state, month, today, gameId) {
  let sum = 0;
  for (const item of state.subscriptions || []) {
    if (item.paused || gameId && item.gameId !== gameId) continue;
    const from = [today, item.recordedUntil ? addDays(item.recordedUntil, 1) : item.start].sort().at(-1);
    const monthEnd = addDays(nthDueDate({ cycle: 'monthly', start: month + '-01' }, 1), -1);
    if (from > monthEnd) continue;
    sum += dueDates(item, from, monthEnd).filter(date => date.startsWith(month + '-')).length * item.amount;
  }
  return sum;
}

export function subscriptionFromFields(fields, id, timestamp, existing) {
  const amount = String(fields.amount ?? '').replace(/[,\s원₩]/g, '');
  const item = { id, gameId: fields.gameId, name: String(fields.name ?? '').trim(), amount: amount ? Number(amount) : NaN,
    type: fields.type, platform: fields.platform, cycle: fields.cycle === 'days' ? 'days' : 'monthly',
    start: fields.start, createdAt: existing?.createdAt || timestamp, updatedAt: timestamp };
  if (item.cycle === 'days') item.interval = Number(fields.interval);
  if (fields.end) item.end = fields.end;
  if (fields.paused === 'on') item.paused = true;
  const memo = String(fields.memo ?? '').trim();
  if (memo) item.memo = memo;
  // 첫 결제일과 주기가 그대로면 이미 기록한 날짜를 이어 갑니다. 바뀌면 새 첫 결제일부터 다시 셉니다.
  if (existing?.recordedUntil && existing.start === item.start && existing.cycle === item.cycle && existing.interval === item.interval) {
    item.recordedUntil = existing.recordedUntil;
  }
  return item;
}

export function subscriptionError(item, gameIds, today, existing) {
  if (!gameIds.has(item.gameId)) return '내 게임을 선택하세요.';
  if (!item.name) return '상품 이름을 입력하세요. (예: 공월 축복, 배틀패스)';
  if (!validAmount(item.amount)) return '금액은 1~999,999,999원 사이의 정수로 입력하세요.';
  if (item.cycle === 'days' && !validInterval(item.interval)) return '결제 간격은 1~366일 사이로 입력하세요.';
  if (!dateText(item.start)) return '첫 결제일을 확인하세요.';
  if (item.start < today && item.start !== existing?.start) return '첫 결제일은 오늘이나 그 뒤로 정하세요. 지난 결제는 과금 기록으로 직접 남겨 주세요.';
  if (item.end !== undefined && !(dateText(item.end) && item.end >= item.start)) return '종료일은 첫 결제일과 같거나 뒤여야 합니다.';
  return validSubscription(item, gameIds) ? '' : '입력 내용을 확인하세요.';
}

export const cycleLabel = item => item.cycle === 'days' ? `${item.interval}일마다` : `매달 ${Number(item.start.slice(8))}일`;

// 아직 기록되지 않은 앞으로의 결제일(오늘 포함)을 날짜별로 모읍니다. 달력에 '정기 결제 예정'으로 표시합니다.
export function scheduledPayments(state, from, to, today, gameId) {
  const result = new Map();
  for (const item of state.subscriptions || []) {
    if (item.paused || gameId && item.gameId !== gameId) continue;
    const start = [from, today].sort().at(-1);
    for (const date of start <= to ? dueDates(item, start, to) : []) {
      if (item.recordedUntil && date <= item.recordedUntil) continue;
      if (!result.has(date)) result.set(date, []);
      result.get(date).push(item);
    }
  }
  return result;
}
