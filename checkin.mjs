import { games } from './data.mjs';

export const checkinCheckedDate = '2026-12-01';

// Official HoYoLAB web daily check-in pages. Other built-in games have no permanent official web check-in page.
const hoyolab = 'https://act.hoyolab.com';
export const catalogCheckins = {
  genshin: { url: hoyolab + '/ys/event/signin-sea-v3/index.html?act_id=e202102251931481&lang=ko-kr', label: 'HoYoLAB 출석체크' },
  hsr: { url: hoyolab + '/bbs/event/signin/hkrpg/index.html?act_id=e202303301540311&lang=ko-kr', label: 'HoYoLAB 출석체크' },
  zzz: { url: hoyolab + '/bbs/event/signin/zzz/index.html?act_id=e202406031448091&lang=ko-kr', label: 'HoYoLAB 출석체크' },
};
export const checkinResetNote = 'HoYoLAB 출석은 매일 오전 1시(한국 시간)에 초기화됩니다.';

export function validCheckinUrl(value) {
  if (typeof value !== 'string' || !value || value.length > 500) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

// Returns { url, label, official } or null. A user-entered URL wins over the built-in one.
export function gameCheckin(record, catalogId = record?.catalogId) {
  if (validCheckinUrl(record?.checkinUrl)) return { url: record.checkinUrl, label: '웹 출석체크', official: false };
  const builtIn = Object.hasOwn(catalogCheckins, catalogId || '') ? catalogCheckins[catalogId] : null;
  return builtIn && games.some(game => game.id === catalogId) ? { ...builtIn, official: true } : null;
}

export function checkinDates(game) {
  return new Set(Array.isArray(game?.checkinDates) ? game.checkinDates.filter(date => typeof date === 'string') : []);
}

export function toggleCheckin(game, date) {
  const dates = checkinDates(game);
  if (!dates.delete(date)) dates.add(date);
  game.checkinDates = [...dates].sort();
  return dates.has(date);
}

export function setCheckinUrl(game, value) {
  const url = String(value ?? '').trim();
  if (!url) {
    delete game.checkinUrl;
    return;
  }
  if (!validCheckinUrl(url)) throw new Error('출석체크 주소는 https:// 로 시작하는 웹 주소로 입력하세요.');
  game.checkinUrl = url;
}

// HoYoLAB check-in resets at 00:00 UTC+8 (01:00 KST). A user-entered page uses the device date.
export function checkinToday(game, now = new Date()) {
  const checkin = gameCheckin(game);
  if (!checkin?.official) {
    return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(value => String(value).padStart(2, '0')).join('-');
  }
  return new Date(now.getTime() + 8 * 3600000).toISOString().slice(0, 10);
}
