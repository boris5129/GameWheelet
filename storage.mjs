import { productError } from './product-domain.mjs';
import { validBudgets } from './budget.mjs';
import { validWishlist } from './wishlist.mjs';
import { validSubscriptions } from './subscriptions.mjs';

const key = 'game-wallet';
const empty = () => ({ schemaVersion: 2, userGames: [], transactions: [], products: [] });
const hasText = (record, fields) => fields.every(field => typeof record?.[field] === 'string');

function validState(state) {
  if (state?.schemaVersion !== 2 || !Array.isArray(state.userGames)
    || !Array.isArray(state.transactions) || !Array.isArray(state.products)) return false;
  const games = state.userGames;
  if (!games.every(game => hasText(game, ['id', 'catalogId', 'name', 'status', 'createdAt', 'updatedAt']))) return false;
  const gameIds = new Set(games.map(game => game.id));
  return state.transactions.every(entry => hasText(entry, ['id', 'gameId', 'date', 'name', 'kind', 'type', 'platform', 'createdAt', 'updatedAt'])
    && gameIds.has(entry.gameId) && ['payment', 'refund'].includes(entry.kind)
    && Number.isSafeInteger(entry.amount) && entry.amount > 0)
    && state.products.every(product => hasText(product, ['id', 'source', 'createdAt', 'updatedAt']) && !productError(product, gameIds, false))
    && validBudgets(state.budgets, gameIds) && validWishlist(state.wishlist, gameIds)
    && validSubscriptions(state.subscriptions, gameIds);
}

export function readState() {
  const raw = localStorage.getItem(key);
  if (raw === null) return empty();
  const stored = JSON.parse(raw);
  const state = stored?.schemaVersion === 1 ? { ...stored, schemaVersion: 2, products: [] } : stored;
  if (!validState(state)) throw new Error('저장된 기록의 형식이나 버전을 확인할 수 없습니다.');
  return state;
}

export function updateState(change) {
  const state = readState();
  change(state);
  localStorage.setItem(key, JSON.stringify(state));
  return state;
}

export function replaceState(stored) {
  const state = stored?.schemaVersion === 1 ? { ...stored, schemaVersion: 2, products: [] } : stored;
  if (!validState(state)) throw new Error('백업의 기록 형식이나 버전을 확인할 수 없습니다.');
  localStorage.setItem(key, JSON.stringify(state));
  return state;
}

export function readRawState() {
  return localStorage.getItem(key);
}

export function resetState() {
  localStorage.removeItem(key);
}
