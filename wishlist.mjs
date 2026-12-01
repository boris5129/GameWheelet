export const wishKinds = ['패키지', '픽업 캐릭터', '스킨', '시즌패스', '월정액', '기타'];
const dateText = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value))
  && new Date(value).toISOString().slice(0, 10) === value;

export function validWish(item, gameIds) {
  return Boolean(item) && typeof item.id === 'string' && typeof item.name === 'string' && item.name.trim() && item.name.length <= 100
    && gameIds.has(item.gameId) && wishKinds.includes(item.kind)
    && (item.date === undefined || dateText(item.date))
    && (item.price === undefined || Number.isSafeInteger(item.price) && item.price >= 1 && item.price <= 999999999)
    && (item.memo === undefined || typeof item.memo === 'string' && item.memo.length <= 200)
    && typeof item.createdAt === 'string' && typeof item.updatedAt === 'string';
}

export function validWishlist(list, gameIds) {
  return list === undefined || Array.isArray(list) && list.every(item => validWish(item, gameIds));
}

// Builds a stored wish from form fields. Date and price are optional.
export function wishFromFields(fields, id, timestamp, existing) {
  const price = String(fields.price ?? '').replace(/[,\s원₩]/g, '');
  const item = { id, gameId: fields.gameId, name: String(fields.name ?? '').trim(), kind: fields.kind,
    createdAt: existing?.createdAt || timestamp, updatedAt: timestamp };
  if (fields.date) item.date = fields.date;
  if (price) item.price = Number(price);
  const memo = String(fields.memo ?? '').trim();
  if (memo) item.memo = memo;
  return item;
}

export function wishError(item, gameIds) {
  if (!gameIds.has(item.gameId)) return '내 게임을 선택하세요.';
  if (!item.name) return '상품이나 캐릭터 이름을 입력하세요.';
  if (item.date !== undefined && !dateText(item.date)) return '날짜를 확인하세요.';
  if (item.price !== undefined && !(Number.isSafeInteger(item.price) && item.price >= 1 && item.price <= 999999999)) {
    return '예상 가격은 1~999,999,999원 사이의 정수로 입력하세요.';
  }
  return validWish(item, gameIds) ? '' : '입력 내용을 확인하세요.';
}

// Days from today to the wish date; null when no date.
export function daysUntil(date, today) {
  if (!date) return null;
  return Math.round((Date.parse(date) - Date.parse(today)) / 86400000);
}

export function dDay(days) {
  if (days === null) return '날짜 미정';
  if (days === 0) return 'D-Day';
  return days > 0 ? 'D-' + days : '지남 ' + -days + '일';
}

// Dated items first (soonest first), then undated by creation.
export function sortWishlist(list) {
  return [...(list || [])].sort((a, b) => (a.date ? 0 : 1) - (b.date ? 0 : 1)
    || (a.date || '').localeCompare(b.date || '') || a.createdAt.localeCompare(b.createdAt));
}

export function plannedInMonth(list, month, gameId) {
  return (list || []).filter(item => item.date?.startsWith(month + '-') && item.price && (!gameId || item.gameId === gameId))
    .reduce((sum, item) => sum + item.price, 0);
}
