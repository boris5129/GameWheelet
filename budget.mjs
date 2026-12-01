import { totals } from './domain.mjs';

export const budgetWarnRatio = 0.8;
const validAmount = value => Number.isSafeInteger(value) && value >= 1 && value <= 999999999;

// state.budgets is optional: { total?: number, games?: { [gameId]: number } }
export function validBudgets(budgets, gameIds) {
  if (budgets === undefined) return true;
  if (!budgets || typeof budgets !== 'object' || Array.isArray(budgets)) return false;
  if (budgets.total !== undefined && !validAmount(budgets.total)) return false;
  if (budgets.games === undefined) return true;
  if (!budgets.games || typeof budgets.games !== 'object' || Array.isArray(budgets.games)) return false;
  return Object.entries(budgets.games).every(([id, amount]) => gameIds.has(id) && validAmount(amount));
}

// Turns form text ('' = no limit) into the stored budgets object.
export function parseBudgets(fields, gameIds) {
  const read = (value, label) => {
    const text = String(value ?? '').replace(/[,\s원₩]/g, '');
    if (!text) return undefined;
    const amount = Number(text);
    if (!validAmount(amount)) throw new Error(label + ' 예산은 1~999,999,999원 사이의 정수로 입력하세요.');
    return amount;
  };
  const budgets = {};
  const total = read(fields.total, '전체');
  if (total !== undefined) budgets.total = total;
  for (const id of gameIds) {
    const amount = read(fields['game-' + id], '게임별');
    if (amount !== undefined) (budgets.games ??= {})[id] = amount;
  }
  return budgets;
}

export function budgetLevel(spent, limit) {
  if (!limit) return 'none';
  if (spent >= limit) return spent > limit ? 'over' : 'full';
  return spent >= limit * budgetWarnRatio ? 'near' : 'ok';
}

function line(spent, limit) {
  return { spent, limit, left: limit - spent, ratio: spent / limit, level: budgetLevel(spent, limit) };
}

// Net spending (payments minus refunds) against each limit for one month.
export function budgetStatus(state, month) {
  const budgets = state.budgets || {};
  const result = { total: null, games: [] };
  if (budgets.total) result.total = line(totals(state.transactions, { month }).net, budgets.total);
  for (const game of state.userGames) {
    const limit = budgets.games?.[game.id];
    if (limit) result.games.push({ gameId: game.id, ...line(totals(state.transactions, { month, gameId: game.id }).net, limit) });
  }
  return result;
}

export const hasBudget = state => Boolean(state.budgets?.total || Object.keys(state.budgets?.games || {}).length);

// What a payment that is being typed would do to the budgets of its month.
export function budgetPreview(state, { gameId, date, amount, kind, id }) {
  if (!/^\d{4}-\d{2}/.test(date || '') || !Number.isSafeInteger(amount) || amount < 1) return [];
  const month = date.slice(0, 7);
  const others = state.transactions.filter(entry => entry.id !== id);
  const change = kind === 'refund' ? -amount : amount;
  const budgets = state.budgets || {};
  const result = [];
  const check = (label, limit, filter) => {
    if (!limit) return;
    const before = totals(others, { month, ...filter }).net;
    result.push({ label, ...line(before + change, limit), before });
  };
  check('전체', budgets.total, {});
  check('이 게임', budgets.games?.[gameId], { gameId });
  return result;
}

export function removeGameBudget(state, gameId) {
  if (!state.budgets?.games) return;
  delete state.budgets.games[gameId];
  if (!Object.keys(state.budgets.games).length) delete state.budgets.games;
}
