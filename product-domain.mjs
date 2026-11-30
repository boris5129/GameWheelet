import { localDate, platforms } from './domain.mjs';

export const deliveryLabels = { instant: '즉시 지급', subscription: '월정액' };

export function productError(product, gameIds, checkFuture = true) {
  if (!gameIds.has(product.gameId)) return '내 게임 목록에서 게임을 선택하세요.';
  if (!['name', 'region', 'currency', 'conditions'].every(field => typeof product[field] === 'string' && product[field].trim() && product[field].length <= 160)) {
    return '상품명, 지역, 비교 재화와 수령 조건을 입력하세요.';
  }
  if (!platforms.includes(product.platform) || !Object.hasOwn(deliveryLabels, product.delivery)) return '결제 플랫폼과 지급 방식을 확인하세요.';
  if (![product.price, product.paid, product.bonus].every(value => Number.isSafeInteger(value) && value >= 0 && value <= 999999999)
    || !product.price || !(product.paid + product.bonus)) return '가격과 수령량을 확인하세요.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(product.checkedDate)
    || !Number.isFinite(Date.parse(product.checkedDate))
    || new Date(product.checkedDate).toISOString().slice(0, 10) !== product.checkedDate
    || checkFuture && product.checkedDate > localDate()) return '가격 확인일을 확인하세요.';
  if (!['manual', 'example'].includes(product.sourceType)) return '입력 구분을 확인하세요.';
  if (product.source && URL.parse(product.source)?.protocol !== 'https:') return '출처는 HTTPS 주소로 입력하세요.';
  return '';
}

