import { checkinDates, toggleCheckin } from './checkin.mjs';
export const questCheckedDate = '2026-11-30';

const genshinMonthly = 'https://support.hoyoverse.com/hc/en-us/articles/50333950598553-When-does-the-Spiral-Abyss-reset-and-what-are-the-rewards';
const genshinTraining = 'https://genshin.hoyoverse.com/ko/news/detail/159349';
const zzzSource = 'https://www.hoyolab.com/article/35654082';
const hsrRotation = 'https://www.hoyolab.com/article/47394097?lang=ko-kr';
const hsrPreviousRotation = 'https://hsr.hoyoverse.com/en-us/news/166468';
const daily = { id: 'daily', name: '기본 일퀘 보상', cycle: 'daily' };
const personalWeekly = { id: 'weekly', name: '내 주간 보상', cycle: 'weekly' };
const valorantMissions = 'https://playvalorant.com/ko-kr/news/game-updates/progression-update-explainer-faq/';
const fcoMissions = 'https://fconline.nexon.com/news/notice/view?n4ArticleSN=6395';
const dnfChecklist = 'https://www.invenglobal.com/articles/28256/dnf-daily-weekly-checklist-daily-and-weekly-content-guide';
const aion2Daily = 'https://www.inven.co.kr/board/aion2/6444/370';
const catalogDailies = {
  maple: { name: '아케인리버·그란디스 일일 퀘스트', source: 'https://maplestory.nexon.com/news/update/806' },
  valorant: { name: '일일 보너스 · 체크포인트', source: valorantMissions },
  pubg: { name: '일일 미션 (진행 중인 패스·이벤트)', source: 'https://pubg.com/ko/news/6927' },
  fco: { name: '미션 허브 · 일일 미션', source: fcoMissions },
};

const catalogQuests = {
  maple: [
    { id: 'maple-symbols', name: '아케인리버 주간 콘텐츠', cycle: 'weekly', source: 'https://maplestory.nexon.com/news/update/806' },
    { id: 'maple-boss', name: '주간 보스', cycle: 'weekly', weekday: 4, source: 'https://m.maplestory.nexon.com/News/Update/805' },
    { id: 'maple-epic', name: '에픽 던전', cycle: 'weekly', weekday: 4, source: 'https://maplestory.nexon.com/news/update/750' },
  ],
  valorant: [
    { id: 'valorant-weekly', name: '진척도 허브 · 주간 임무', cycle: 'weekly', source: valorantMissions },
  ],
  pubg: [
    { id: 'pubg-supply', name: '이벤트 센터 · 주간 보급', cycle: 'weekly', weekday: 3, source: 'https://pubg.com/ko/news/8725' },
  ],
  dnf: [
    { id: 'dnf-weekly', name: '주간 던전 · 레이드', cycle: 'weekly', weekday: 4, source: dnfChecklist },
  ],
  aion2: [
    { id: 'aion2-weekly', name: '주간 숙제', cycle: 'weekly', weekday: 3, source: aion2Daily },
  ],
  fco: [
    { id: 'fco-weekly', name: '미션 허브 · 주간 미션', cycle: 'weekly', source: fcoMissions },
  ],
  hsr: [
    { id: 'hsr-points', name: '화폐 전쟁 · 시뮬레이션 우주 통합 포인트', cycle: 'weekly', source: 'https://www.hoyolab.com/article/44548609' },
    { id: 'hsr-echo', name: '전쟁의 여운 · 주간 보상', cycle: 'weekly', source: 'https://www.hoyolab.com/article/47375599' },
    { id: 'hsr-honor', name: '무명객의 공훈 · 주간 임무', cycle: 'weekly', start: '2026-11-11', end: '2026-12-21', source: 'https://www.hoyolab.com/article/47351677' },
    { id: 'hsr-embers', name: '꺼지지 않는 잔화 교환', cycle: 'monthly', day: 1, source: 'https://sr.mihoyo.com/news/154424' },
    { id: 'hsr-shadow', name: '종말의 환영', cycle: 'rotating', start: '2026-10-05', end: '2026-11-16', source: hsrPreviousRotation },
    { id: 'hsr-fiction', name: '허구 이야기', cycle: 'rotating', start: '2026-10-19', end: '2026-11-30', source: hsrPreviousRotation },
    { id: 'hsr-chaos', name: '혼돈의 기억 · 적자생존', cycle: 'rotating', start: '2026-11-02', end: '2026-12-14', source: hsrPreviousRotation },
    { id: 'hsr-shadow', name: '종말의 환영 · 항법과 어둠', cycle: 'rotating', start: '2026-11-16', end: '2026-12-28', source: hsrRotation },
    { id: 'hsr-fiction', name: '허구 이야기 · 허구의 이치화', cycle: 'rotating', start: '2026-11-30', end: '2027-01-11', source: hsrRotation },
    { id: 'hsr-chaos', name: '혼돈의 기억 · 칠흑의 잔음', cycle: 'rotating', start: '2026-12-14', end: '2027-01-25', source: hsrRotation },
    { id: 'hsr-arbitration', name: '이상 중재 · 히든 스테이지', cycle: 'version', start: '2026-11-11', end: '2026-12-23', source: hsrRotation },
  ],
  nte: [
    { id: 'nte-volley', name: '배구 스타 · 주간 경기', cycle: 'weekly', source: 'https://nte.perfectworld.com/en/article/news/gamenews/20260908/263947.html' },
  ],
  genshin: [
    { id: 'genshin-boss', name: '주간 보스 (토벌)', cycle: 'weekly', source: 'https://support.hoyoverse.com/hc/en-us/articles/50333927507481-How-do-I-get-materials-for-talent-upgrades' },
    { id: 'genshin-training', name: '수행의 길 · 주간 목표', cycle: 'weekly', source: genshinTraining },
    { id: 'genshin-pass', name: '기행 · 주간 임무', cycle: 'weekly', source: genshinTraining },
    { id: 'genshin-shop', name: '스타더스트 교환', cycle: 'monthly', day: 1, source: genshinTraining },
    { id: 'genshin-theater', name: '현실 속 환상극', cycle: 'monthly', day: 1, source: genshinMonthly },
    { id: 'genshin-abyss', name: '나선 비경', cycle: 'monthly', day: 16, source: genshinMonthly },
  ],
  ww: [
    { id: 'ww-boss', name: '주간 도전 보상', cycle: 'weekly', source: 'https://wutheringwaves.kurogames.com/en/main/news/detail/5783' },
    { id: 'ww-gates', name: '천 개의 문 환상 (Fantasies of the Thousand Gateways)', cycle: 'weekly', source: 'https://wutheringwaves.kurogames.com/en/main/news/detail/5571' },
  ],
  zzz: [
    { id: 'zzz-ridu', name: '뉴에리두 주간', cycle: 'weekly', source: zzzSource },
    { id: 'zzz-hollow', name: '제로 공동 · 현상 의뢰', cycle: 'weekly', source: zzzSource },
    { id: 'zzz-shiyu', name: '시유 방어전 · 격변 구역', cycle: 'biweekly', start: '2025-01-03', source: zzzSource },
    { id: 'zzz-assault', name: '위험한 강습전', cycle: 'biweekly', start: '2025-01-10', source: zzzSource },
    { id: 'zzz-signal', name: '신호 상점 · 월간 교환', cycle: 'monthly', day: 1, source: 'https://www.hoyolab.com/article/45488578' },
  ],
};

// Daily reset in Korean time (KST, UTC+9). HoYoverse/Kuro Asia servers reset at 04:00 UTC+8 = 05:00 KST.
// verified: false means no official time was found, so midnight is used and the user can change it in 게임 설정.
const hoyoReset = { hour: 5, label: '매일 05:00 (아시아 서버 04:00 UTC+8)', verified: true, source: 'https://genshin-impact.fandom.com/wiki/Reset' };
export const resetCheckedDate = '2026-12-02';
export const catalogResets = {
  genshin: hoyoReset,
  hsr: { ...hoyoReset, source: 'https://progameguides.com/honkai-star-rail/honkai-star-rail-daily-reset-time/' },
  zzz: { ...hoyoReset, source: 'https://www.gfinityesports.com/guides/zenless-zone-zero-reset-time-daily-weekly' },
  ww: { hour: 5, label: '매일 05:00 (아시아 서버 04:00 UTC+8)', verified: true, source: 'https://www.dexerto.com/wuthering-waves/wuthering-waves-daily-and-weekly-reset-time-2743101' },
  nte: { hour: 6, label: '매일 06:00 (아시아 서버)', verified: true, source: 'https://www.playnews.gg/en/guides/nte-neverness-to-everness-daily-server-reset-what-time-does-it-happen' },
  maple: { hour: 0, label: '매일 자정 (한국 서버)', verified: true, source: 'https://maplestory.nexon.com/news/update/806' },
  valorant: { hour: 0, label: '자정 기준 (일일 보너스는 계정마다 24시간 주기)', verified: false, source: valorantMissions },
  pubg: { hour: 0, label: '자정 기준 (공식 시각 미확인)', verified: false },
  fco: { hour: 0, label: '자정 기준 (공식 시각 미확인)', verified: false },
  dnf: { hour: 6, label: '매일 06:00 (주간 초기화 목요일 06:00)', verified: true, source: dnfChecklist },
  bluearchive: { hour: 4, label: '매일 04:00', verified: true, source: 'https://game8.jp/blue-archive/708210' },
  aion2: { hour: 5, label: '매일 05:00 (주간 초기화 수요일 05:00)', verified: true, source: aion2Daily },
  sla: { hour: 9, label: '매일 09:00 (한국 서버)', verified: true, source: 'https://dotesports.com/solo-leveling-arise/news/solo-leveling-arise-reset-time-everything-you-should-do-after-daily-reset' },
  mabinogi: { hour: 0, label: '자정 기준 (공식 시각 미확인)', verified: false },
  mabimo: { hour: 0, label: '자정 기준 (공식 시각 미확인)', verified: false },
  sa: { hour: 0, label: '자정 기준 (공식 시각 미확인)', verified: false },
  lineagem: { hour: 0, label: '자정 기준 (공식 시각 미확인)', verified: false },
  lineagew: { hour: 0, label: '자정 기준 (공식 시각 미확인)', verified: false },
  nikke: { hour: 5, label: '매일 05:00 (이벤트 기간이 05:00 시작 기준)', verified: true, source: 'https://nikke.gg/september-24-patch-notes' },
  sena: { hour: 0, label: '자정 기준 (공식 시각 미확인)', verified: false },
};

export const validResetHour = value => Number.isInteger(value) && value >= 0 && value <= 23;

// { hour, label, verified, source, custom } or null when the device date is used as-is.
export function gameReset(game) {
  if (validResetHour(game?.resetHour)) return { hour: game.resetHour, label: '매일 ' + String(game.resetHour).padStart(2, '0') + ':00 (직접 설정)', verified: true, custom: true };
  return Object.hasOwn(catalogResets, game?.catalogId || '') ? catalogResets[game.catalogId] : null;
}

// The calendar day the game is on: before the reset hour (KST) it is still the previous game day.
// Returned as a local Date at noon so the existing date helpers can read it.
export function gameDay(game, now = new Date()) {
  const reset = gameReset(game);
  if (!reset) return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  const shifted = new Date(now.getTime() + (9 - reset.hour) * 3600000);
  return new Date(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate(), 12);
}

const pad = value => String(value).padStart(2, '0');
export const gameToday = (game, now = new Date()) => {
  const day = gameDay(game, now);
  return day.getFullYear() + '-' + pad(day.getMonth() + 1) + '-' + pad(day.getDate());
};

// Milliseconds until the next daily reset of this game (device midnight when no reset is known).
export function msUntilReset(game, now = new Date()) {
  const reset = gameReset(game);
  if (!reset) return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime();
  const shifted = now.getTime() + (9 - reset.hour) * 3600000;
  return 86400000 - (((shifted % 86400000) + 86400000) % 86400000);
}

export const cycleLabels = { daily: '일일', weekly: '주간', biweekly: '격주', monthly: '월간', rotating: '격주 교대', version: '버전별' };

export function dailyChecks(game) {
  const dates = new Set(Array.isArray(game.dailyChecks) ? game.dailyChecks : []);
  if (game.questChecks?.daily) dates.add(game.questChecks.daily);
  return dates;
}

export function toggleDailyCheck(game, date) {
  const dates = dailyChecks(game);
  if (!dates.delete(date)) dates.add(date);
  if (game.questChecks) delete game.questChecks.daily;
  game.dailyChecks = [...dates].sort();
}

const completionKey = item => item.id + '/' + item.period;

export function questCompletionsOn(game, date) {
  const history = (game.questHistory || []).filter(item => item.date === date)
    .map(item => ({ key: completionKey(item), name: item.name + ' 완료' }));
  const checkin = checkinDates(game).has(date) ? [{ key: 'checkin', name: '웹 출석 완료' }] : [];
  return dailyChecks(game).has(date) ? [{ key: 'daily', name: '일퀘 완료' }, ...checkin, ...history] : [...checkin, ...history];
}

export function deleteQuestCompletions(game, date, keys) {
  if (keys.has('daily') && dailyChecks(game).has(date)) toggleDailyCheck(game, date);
  if (keys.has('checkin') && checkinDates(game).has(date)) toggleCheckin(game, date);
  if (!game.questHistory) return;
  game.questHistory = game.questHistory.filter(item => {
    if (item.date !== date || !keys.has(completionKey(item))) return true;
    if (game.questChecks?.[item.id] === item.period) delete game.questChecks[item.id];
    return false;
  });
}

const calendarNames = { 'hsr-points': '주간퀘(화폐전쟁)', 'hsr-fiction': '허구', 'hsr-shadow': '종말', 'hsr-chaos': '혼돈의 기억' };

export function setQuestCompletion(game, quest, checked, date) {
  game.questChecks ??= {};
  const history = game.questHistory || [];
  const alreadyChecked = game.questChecks[quest.id] === quest.period;
  if (checked === alreadyChecked) return;
  game.questHistory = history.filter(item => item.id !== quest.id || item.period !== quest.period);
  if (checked) {
    game.questChecks[quest.id] = quest.period;
    game.questHistory.push({ id: quest.id, period: quest.period, date, name: calendarNames[quest.id] || quest.name });
  } else {
    delete game.questChecks[quest.id];
  }
}

export function validPersonalQuest(quest) {
  if (!quest || typeof quest.id !== 'string' || !quest.id.startsWith('personal-')
    || typeof quest.name !== 'string' || !quest.name.trim() || quest.name.length > 80) return false;
  if (quest.cycle === 'weekly') return true;
  if (quest.cycle === 'monthly') return Number.isInteger(quest.day) && quest.day >= 1 && quest.day <= 28;
  if (quest.cycle !== 'biweekly' || !/^\d{4}-\d{2}-\d{2}$/.test(quest.start)) return false;
  const date = Date.parse(quest.start);
  return Number.isFinite(date) && new Date(date).toISOString().slice(0, 10) === quest.start;
}

function dayKey(date) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
}

function keyDate(day) {
  return new Date(day * 86400000).toISOString().slice(0, 10);
}

function periodKey(quest, now) {
  const day = dayKey(now);
  const date = keyDate(day);
  if (quest.start && date < quest.start || quest.end && date >= quest.end) return null;
  if (quest.cycle === 'daily') return keyDate(day);
  if (quest.cycle === 'weekly') return keyDate(day - (now.getDay() + 7 - (quest.weekday ?? 1)) % 7);
  if (quest.cycle === 'monthly') {
    const offset = now.getDate() < quest.day ? 1 : 0;
    return keyDate(Date.UTC(now.getFullYear(), now.getMonth() - offset, quest.day) / 86400000);
  }
  const start = Date.parse(quest.start) / 86400000;
  if (quest.cycle === 'rotating' || quest.cycle === 'version') return quest.start;
  return keyDate(start + Math.floor((day - start) / 14) * 14);
}

export function gameQuests(game, now = new Date()) {
  const day = gameDay(game, now);
  const items = Object.hasOwn(catalogQuests, game.catalogId) ? catalogQuests[game.catalogId] : [personalWeekly];
  const personal = (Array.isArray(game.personalQuests) ? game.personalQuests : []).filter(validPersonalQuest)
    .map(({ id, name, cycle, day, start }) => ({ id, name, cycle, day, start }));
  const baseDaily = Object.hasOwn(catalogDailies, game.catalogId) ? { ...daily, ...catalogDailies[game.catalogId] } : daily;
  return [baseDaily, ...items, ...personal]
    .map(quest => ({ ...quest, period: periodKey(quest, day) })).filter(quest => quest.period);
}

export function isQuestDone(game, quest) {
  return quest.cycle === 'daily' ? dailyChecks(game).has(quest.period) : game.questChecks?.[quest.id] === quest.period;
}

// Done/total for the quests open right now.
export function questProgress(game, now = new Date()) {
  const quests = gameQuests(game, now);
  const done = quests.filter(quest => isQuestDone(game, quest)).length;
  return { done, total: quests.length, complete: quests.length > 0 && done === quests.length };
}

// Checks or unchecks one quest for its current period and saves the completion date (game day).
export function setQuestDone(game, questId, checked, now = new Date()) {
  const quest = gameQuests(game, now).find(item => item.id === questId);
  if (!quest) return null;
  if (quest.cycle === 'daily') {
    if (dailyChecks(game).has(quest.period) !== checked) toggleDailyCheck(game, quest.period);
  } else {
    setQuestCompletion(game, quest, checked, gameToday(game, now));
  }
  return quest;
}
