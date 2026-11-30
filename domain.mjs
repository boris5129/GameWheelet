export const statuses = ['플레이 중', '휴식 중', '플레이 종료', '관심 게임'];
export const types = ['게임 본편', 'DLC', '월정액', '시즌패스', '재화 충전', '한정 패키지', '스킨', '기타'];
export const platforms = ['Google Play', 'App Store', 'Steam', 'PC 공식 결제', '콘솔 스토어', '기타'];

export function localDate(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(value => String(value).padStart(2, '0')).join('-');
}

export function totals(entries, { month, gameId } = {}) {
  let paid = 0;
  let refunded = 0;
  for (const entry of entries) {
    if (month && entry.date.slice(0, 7) !== month || gameId && entry.gameId !== gameId) continue;
    if (entry.kind === 'refund') refunded += entry.amount;
    else paid += entry.amount;
  }
  return { paid, refunded, net: paid - refunded };
}

export function validateEntry(entry, state) {
  if (!state.userGames.some(game => game.id === entry.gameId)) throw new Error('내 게임을 선택하세요.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(entry.date) || !Number.isFinite(Date.parse(entry.date))
      || new Date(entry.date).toISOString().slice(0, 10) !== entry.date || entry.date > localDate()) {
    throw new Error('오늘 이전 또는 오늘 날짜를 입력하세요.');
  }
  if (!entry.name || !Number.isSafeInteger(entry.amount) || entry.amount < 1 || entry.amount > 999999999) {
    throw new Error('상품명과 1~999,999,999원 사이의 정수 금액을 입력하세요.');
  }
  if (!['payment', 'refund'].includes(entry.kind) || !types.includes(entry.type) || !platforms.includes(entry.platform)) {
    throw new Error('거래 구분, 구매 유형, 결제 플랫폼을 확인하세요.');
  }
  const equal = ['gameId', 'date', 'name', 'amount', 'kind', 'type', 'platform'];
  if (state.transactions.some(other => other.id !== entry.id && equal.every(key => other[key] === entry[key]))) {
    throw new Error('게임, 날짜, 상품, 금액, 거래 구분, 구매 유형과 플랫폼이 같은 기록이 있습니다.');
  }
}
