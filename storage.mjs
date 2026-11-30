const key = 'game-wallet';
const empty = () => ({ schemaVersion: 1, userGames: [], transactions: [] });
const hasText = (record, fields) => fields.every(field => typeof record?.[field] === 'string');

function validState(state) {
  if (state?.schemaVersion !== 1 || !Array.isArray(state.userGames) || !Array.isArray(state.transactions)) return false;
  const games = state.userGames;
  if (!games.every(game => hasText(game, ['id', 'catalogId', 'name', 'status', 'createdAt', 'updatedAt']))) return false;
  const gameIds = new Set(games.map(game => game.id));
  return state.transactions.every(entry => hasText(entry, ['id', 'gameId', 'date', 'name', 'kind', 'type', 'platform', 'createdAt', 'updatedAt'])
    && gameIds.has(entry.gameId) && ['payment', 'refund'].includes(entry.kind)
    && Number.isSafeInteger(entry.amount) && entry.amount > 0);
}

export function readState() {
  const raw = localStorage.getItem(key);
  if (raw === null) return empty();
  const state = JSON.parse(raw);
  if (!validState(state)) throw new Error('저장된 기록의 형식이나 버전을 확인할 수 없습니다.');
  return state;
}

export function updateState(change) {
  const state = readState();
  change(state);
  localStorage.setItem(key, JSON.stringify(state));
  return state;
}
