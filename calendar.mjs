import { localDate, totals } from './domain.mjs';
import { entryList, escape, gameName, money } from './records.mjs';
import { dailyChecks, gameQuests, gameToday } from './quests.mjs';
import { checkinDates } from './checkin.mjs';
import { scheduledPayments } from './subscriptions.mjs';

export function shiftMonth(month, offset) {
  const [year, number] = month.split('-').map(Number);
  return localDate(new Date(year, number - 1 + offset, 1)).slice(0, 7);
}

export function calendarDays(month) {
  const [year, number] = month.split('-').map(Number);
  const first = new Date(year, number - 1, 1);
  return {
    blanks: first.getDay(),
    days: Array.from({ length: new Date(year, number, 0).getDate() }, (_, index) => localDate(new Date(year, number - 1, index + 1))),
  };
}

export function dailyQuestCalendar(game, month, entries, state) {
  const today = gameToday(game);
  const current = today.slice(0, 7);
  const { blanks, days } = calendarDays(month);
  const completed = dailyChecks(game);
  const checkins = checkinDates(game);
  const spending = calendarStats(entries, month, game.id).days;
  const realToday = localDate();
  const scheduled = state ? scheduledPayments(state, month + '-01', days.at(-1), realToday, game.id) : new Map();
  const completions = new Map();
  for (const item of game.questHistory || []) {
    if (!item.date.startsWith(month + '-')) continue;
    if (!completions.has(item.date)) completions.set(item.date, []);
    completions.get(item.date).push(item.name + ' 완료');
  }
  const checkedQuests = gameQuests(game).filter(quest => quest.cycle !== 'daily' && game.questChecks?.[quest.id] === quest.period);
  const label = month.replace('-', '년 ') + '월';
  return `<section class="directory" aria-label="일퀘 완료 달력">
    <div class="page-heading"><div><p class="calendar-game-name">${escape(gameName(game))}</p><h2 id="quest-calendar-heading" tabindex="-1">일퀘 완료 달력</h2></div>
    <span class="muted">${days.filter(day => completed.has(day)).length}일 완료</span></div>
    <p class="quest-period muted">완료 기록이 있는 날짜를 눌러 삭제할 항목을 선택하세요.</p>
    <div class="calendar-heading"><button class="button secondary" data-quest-month="-1" data-id="${escape(game.id)}" aria-label="이전 일퀘 달">‹</button>
      <h3>${label}</h3><button class="button secondary" data-quest-month="1" data-id="${escape(game.id)}" aria-label="다음 일퀘 달" ${month >= current ? 'disabled' : ''}>›</button>
      <button class="button secondary" data-quest-month="today" data-id="${escape(game.id)}">이번 달</button></div>
    <div class="calendar-grid quest-calendar-grid">
      ${['일','월','화','수','목','금','토'].map(day => `<span class="weekday">${day}</span>`).join('')}
      ${'<span aria-hidden="true"></span>'.repeat(blanks)}
      ${days.map(day => {
        const daily = completed.has(day);
        const labels = [...(daily ? ['일퀘 완료'] : []), ...(checkins.has(day) ? ['웹 출석 완료'] : []), ...(completions.get(day) || [])];
        const paid = spending.get(day)?.paid;
        const payment = paid ? money(paid) + ' 과금' : '';
        const due = scheduled.get(day) || [];
        const left = Math.round((Date.parse(day) - Date.parse(realToday)) / 86400000);
        const upcoming = due.length ? `정기 결제 ${left === 0 ? 'D-Day' : 'D-' + left} · ${money(due.reduce((sum, item) => sum + item.amount, 0))}` : '';
        const description = [day, daily ? '' : '일퀘 미완료', ...labels, payment, upcoming].filter(Boolean).join(', ');
        return `<button class="calendar-day${labels.length || paid ? ' has-entry' : ''}" data-quest-date="${day}" data-id="${escape(game.id)}"
          aria-label="${escape(description)}" ${labels.length ? 'aria-haspopup="dialog"' : 'disabled'} ${day === today ? 'aria-current="date"' : ''}>
          <strong>${Number(day.slice(8))}</strong>
          ${labels.map(text => `<small class="quest-day-label">${escape(text)}</small>`).join('')}
          ${payment ? `<small class="quest-day-payment">${payment}</small>` : ''}
          ${upcoming ? `<small class="quest-day-due">${escape(upcoming)}</small>` : ''}</button>`;
      }).join('')}
    </div>
    ${checkedQuests.length ? `<div class="directory"><h3>현재 회차에서 완료한 퀘스트</h3>
      <ul>${checkedQuests.map(quest => `<li>${escape(quest.name)}</li>`).join('')}</ul></div>` : ''}</section>`;
}

export function calendarStats(entries, month, gameId) {
  const groups = new Map();
  let paymentCount = 0;
  for (const entry of entries) {
    if (!entry.date.startsWith(month + '-') || gameId && entry.gameId !== gameId) continue;
    if (!groups.has(entry.date)) groups.set(entry.date, []);
    groups.get(entry.date).push(entry);
    if (entry.kind === 'payment') paymentCount++;
  }
  const days = new Map([...groups].map(([date, list]) => [date, {
    entries: list, ...totals(list), payments: list.filter(entry => entry.kind === 'payment').length,
  }]));
  const paidDays = [...days].filter(([, day]) => day.payments).sort(([dateA, a], [dateB, b]) => b.paid - a.paid || dateA.localeCompare(dateB));
  return { days, paymentCount, paidDays: paidDays.length, peak: paidDays[0], ...totals(entries, { month, gameId }) };
}

export const calendarView = { month: localDate().slice(0, 7), date: localDate(), gameId: '' };
const colors = ['#71efd9', '#a89bff', '#ffc873', '#7edaff', '#ff9eb5'];
const dot = index => `<span class="calendar-dot" style="--dot:${colors[index % colors.length]}" aria-hidden="true"></span>`;

export function calendar(state) {
  const { month, date, gameId } = calendarView;
  const today = localDate();
  const { blanks, days } = calendarDays(month);
  const stats = calendarStats(state.transactions, month, gameId);
  const active = stats.days.get(date);
  const entries = active?.entries || [];
  const games = new Map(state.userGames.map((game, index) => [game.id, { game, index }]));
  const byGame = new Map();
  for (const entry of entries) {
    if (!byGame.has(entry.gameId)) byGame.set(entry.gameId, []);
    byGame.get(entry.gameId).push(entry);
  }
  const monthLabel = month.replace('-', '년 ') + '월';
  return `<section aria-labelledby="calendar-title">
    <div class="page-heading"><h1 id="calendar-title">과금 캘린더</h1>
    <div class="field-filters calendar-filter"><label>게임<select data-calendar-game>
      <option value="">모든 게임</option>${state.userGames.map(game => `<option value="${escape(game.id)}"${game.id === gameId ? ' selected' : ''}>${escape(gameName(game))}</option>`).join('')}</select></label></div></div>
    <div class="calendar-heading"><button class="button secondary" data-month="-1" aria-label="이전 달">‹</button><h2>${monthLabel}</h2>
      <button class="button secondary" data-month="1" aria-label="다음 달">›</button><button class="button secondary" data-today>오늘</button></div>
    <dl class="metrics calendar-metrics"><div><dt>총결제</dt><dd>${money(stats.paid)}</dd></div><div><dt>환불</dt><dd>${money(stats.refunded)}</dd></div>
      <div><dt>순지출</dt><dd>${money(stats.net)}</dd></div><div><dt>결제 건수</dt><dd>${stats.paymentCount}건</dd></div>
      <div><dt>결제한 날짜</dt><dd>${stats.paidDays}일</dd></div><div><dt>최대 결제일</dt><dd>${stats.peak ? `${Number(stats.peak[0].slice(8))}일 · ${money(stats.peak[1].paid)}` : '—'}</dd></div></dl>
    <div class="calendar-grid" aria-label="${monthLabel} 과금 캘린더">
      ${['일','월','화','수','목','금','토'].map(day => `<span class="weekday">${day}</span>`).join('')}
      ${'<span aria-hidden="true"></span>'.repeat(blanks)}
      ${days.map(day => {
        const entry = stats.days.get(day);
        const indexes = [...new Set(entry?.entries.map(item => games.get(item.gameId).index))];
        const label = `${day}, 결제 ${entry?.payments || 0}건, 총결제 ${money(entry?.paid || 0)}, 환불 ${money(entry?.refunded || 0)}`;
        return `<button class="calendar-day${entry ? ' has-entry' : ''}" data-date="${day}" aria-label="${label}" aria-pressed="${day === date}" ${day === today ? 'aria-current="date"' : ''}>
          <strong>${Number(day.slice(8))}</strong>${entry ? `<span class="calendar-value">${entry.payments ? money(entry.paid) : ''}</span>
          <small>${entry.payments ? `${entry.payments}건` : ''}${entry.refunded ? `${entry.payments ? ' · ' : ''}환불` : ''}</small>
          <span class="calendar-dots">${indexes.map(dot).join('')}</span>` : ''}</button>`;
      }).join('')}</div>
    ${games.size ? `<div class="calendar-legend">${[...games.values()].filter(({ game }) => !gameId || game.id === gameId).map(({ game, index }) => `<span>${dot(index)}${escape(gameName(game))}</span>`).join('')}</div>` : ''}
    <section class="directory"><div class="page-heading"><h2>${date || '날짜를 선택하세요'}</h2>
    ${date && date <= today && state.userGames.length ? `<button class="button" data-action="entry" data-id="${escape(gameId)}" data-entry-date="${date}">선택한 날에 과금 추가</button>` : ''}
    </div>
    ${byGame.size ? `<div class="calendar-detail-games">${[...games.values()].filter(({ game }) => byGame.has(game.id)).map(({ game, index }) =>
      `<section class="calendar-detail-game" style="--game-color:${colors[index % colors.length]}">
        <h3>${dot(index)}${escape(gameName(game))}</h3>
        ${entryList(state, byGame.get(game.id))}
      </section>`).join('')}</div>`
      : `${games.has(gameId) ? `<p class="calendar-game-name">${escape(gameName(games.get(gameId).game))}</p>` : ''}${entryList(state, [])}`}
    </section></section>`;
}
