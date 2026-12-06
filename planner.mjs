import { localDate, types } from './domain.mjs';
import { action, escape, form, gameName, gameOptions, money, option, options } from './records.mjs';
import { budgetPreview, budgetStatus, budgetWarnRatio, hasBudget } from './budget.mjs';
import { daysUntil, dDay, plannedInMonth, sortWishlist, wishKinds } from './wishlist.mjs';
import { gameBreakdown, monthlyAverage, monthlySeries } from './stats.mjs';
import { plannedSubscriptions } from './subscriptions.mjs';

const levelText = { ok: '여유', near: '주의', full: '도달', over: '초과' };
const levelIcon = { ok: '●', near: '▲', full: '■', over: '✕' };

function budgetBar(label, item, wished = 0, subscribed = 0) {
  const planned = wished + subscribed;
  const percent = Math.max(0, Math.round(item.ratio * 100));
  const plannedPercent = planned ? Math.min(100, Math.round((Math.max(item.spent, 0) + planned) / item.limit * 100)) : 0;
  const left = item.left >= 0 ? `${money(item.left)} 남음` : `${money(-item.left)} 초과`;
  return `<div class="budget-line level-${item.level}">
    <div class="budget-line-head"><strong>${escape(label)}</strong>
      <span class="budget-badge">${levelIcon[item.level]} ${levelText[item.level]} ${percent}%</span></div>
    <div class="budget-track" role="progressbar" aria-label="${escape(label)} 예산 사용률" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.min(percent, 100)}">
      ${plannedPercent > percent ? `<span class="budget-planned" style="width:${plannedPercent}%"></span>` : ''}
      <span class="budget-used" style="width:${Math.min(percent, 100)}%"></span></div>
    <small>${money(item.spent)} / ${money(item.limit)} · ${left}${wished ? ` · 위시리스트 예정 ${money(wished)}` : ''}${subscribed ? ` · 정기 결제 예정 ${money(subscribed)}` : ''}</small>
  </div>`;
}

// Budget summary for one month. Shows a set-up button when nothing is set.
export function budgetPanel(state, month = localDate().slice(0, 7), compact = false) {
  const status = budgetStatus(state, month);
  const label = month.replace('-', '년 ') + '월';
  if (!hasBudget(state)) {
    return compact ? '' : `<section class="budget-panel empty-budget"><div><strong>월 예산</strong>
      <p class="muted">이번 달에 쓸 한도를 정해 두면 ${Math.round(budgetWarnRatio * 100)}%를 넘을 때와 초과할 때 알려드려요.</p></div>
      ${action('budget', '예산 설정')}</section>`;
  }
  const lines = [];
  const today = localDate();
  if (status.total) lines.push(budgetBar('전체', status.total, plannedInMonth(state.wishlist, month), plannedSubscriptions(state, month, today)));
  for (const item of status.games) {
    const game = state.userGames.find(entry => entry.id === item.gameId);
    lines.push(budgetBar(gameName(game), item, plannedInMonth(state.wishlist, month, item.gameId), plannedSubscriptions(state, month, today, item.gameId)));
  }
  const alerts = [status.total, ...status.games].filter(item => item && item.level !== 'ok');
  return `<section class="budget-panel${compact ? ' compact' : ''}" aria-label="${label} 예산">
    <div class="budget-panel-head"><strong>${label} 예산</strong>${compact ? '<a class="image-source" href="#spending">과금 관리 ↗</a>' : action('budget', '예산 설정')}</div>
    ${alerts.length && !compact ? `<p class="budget-alert" role="status">${alerts.some(item => item.level === 'over') ? '✕ 예산을 초과한 항목이 있어요.' : '▲ 예산의 ' + Math.round(budgetWarnRatio * 100) + '% 이상을 썼어요.'}</p>` : ''}
    <div class="budget-lines">${lines.join('')}</div></section>`;
}

export function budgetForm(state) {
  const budgets = state.budgets || {};
  return form('budget', `<p class="muted">한 달 동안 쓸 한도를 원 단위로 적으세요. 비워 두면 한도 없이 지냅니다. 환불은 빼고 계산해요.</p>
    <label>전체 월 예산 (원)<input name="total" type="number" inputmode="numeric" min="1" max="999999999" step="1" value="${escape(budgets.total)}"></label>
    ${state.userGames.length ? `<fieldset class="budget-games"><legend>게임별 월 예산 (선택)</legend>
      ${state.userGames.map(game => `<label>${escape(gameName(game))}<input name="game-${escape(game.id)}" type="number" inputmode="numeric" min="1" max="999999999" step="1" value="${escape(budgets.games?.[game.id])}"></label>`).join('')}
    </fieldset>` : ''}`, 'budgets');
}

// Shown inside the payment form while the user types.
export function budgetPreviewText(state, values) {
  const lines = budgetPreview(state, values);
  if (!lines.length) return '';
  return lines.map(item => {
    const percent = Math.round(item.ratio * 100);
    const text = item.level === 'over' ? `✕ 저장하면 ${item.label} 예산을 ${money(-item.left)} 초과해요 (${percent}%).`
      : item.level === 'full' ? `■ 저장하면 ${item.label} 예산을 딱 다 써요.`
      : item.level === 'near' ? `▲ 저장하면 ${item.label} 예산의 ${percent}%를 써요. ${money(item.left)} 남아요.`
      : `● ${item.label} 예산 ${percent}% 사용 · ${money(item.left)} 남음`;
    return `<span class="level-${item.level}">${text}</span>`;
  }).join('');
}

export function spendingTabs(tab) {
  const links = [['', '내역'], ['stats', '통계'], ['subscriptions', '정기 결제'], ['wishlist', '위시리스트']];
  return `<div class="game-tabs detail-tabs" role="group" aria-label="과금 관리 보기">${links.map(([id, label]) =>
    `<a class="button secondary" href="#spending${id ? '/' + id : ''}" ${tab === id ? 'aria-current="true"' : ''}>${label}</a>`).join('')}</div>`;
}

// Monthly net spending (12 months) and per-game totals as plain HTML bars, no external library.
export function statsView(state, filters) {
  const entries = state.transactions.filter(entry => (!filters.gameId || entry.gameId === filters.gameId) && (!filters.type || entry.type === filters.type));
  const endMonth = filters.month || localDate().slice(0, 7);
  const series = monthlySeries(entries, endMonth, 12);
  const max = Math.max(1, ...series.map(item => item.net));
  const sum = series.reduce((total, item) => total + item.net, 0);
  const best = series.reduce((top, item) => item.net > top.net ? item : top, series[0]);
  const { average, months: avgMonths } = monthlyAverage(series, entries);
  const periodEntries = entries.filter(entry => entry.date.slice(0, 7) >= series[0].month && entry.date.slice(0, 7) <= endMonth);
  const breakdown = gameBreakdown(periodEntries, state.userGames);
  const gameMax = Math.max(1, ...breakdown.map(item => item.net));
  const range = `${series[0].month.replace('-', '.')} ~ ${endMonth.replace('-', '.')}`;
  return `<div class="field-filters"><label>게임<select data-ledger="gameId">${option('', '모든 게임', filters.gameId)}${gameOptions(state, filters.gameId)}</select></label>
    <label>마지막 달<input type="month" data-ledger="month" value="${escape(filters.month)}"></label>
    <label>구매 유형<select data-ledger="type">${option('', '모든 유형', filters.type)}${options(types, filters.type)}</select></label>
    <button class="button secondary" data-reset-ledger>초기화</button></div>
    <dl class="metrics"><div><dt>12개월 순지출</dt><dd>${money(sum)}</dd></div><div><dt>월 평균${avgMonths && avgMonths < 12 ? ` · ${avgMonths}개월` : ''}</dt><dd>${money(average)}</dd></div>
      <div><dt>가장 많이 쓴 달</dt><dd>${best.net > 0 ? `${Number(best.month.slice(5))}월 · ${money(best.net)}` : '—'}</dd></div></dl>
    <section class="chart-box" aria-labelledby="monthly-chart-title">
      <div class="section-title"><h2 id="monthly-chart-title">월별 순지출</h2><span>${range} · 결제 − 환불</span></div>
      <div class="month-chart" role="list">${series.map(item => {
        const height = item.net > 0 ? Math.max(2, Math.round(item.net / max * 100)) : 0;
        const tip = `${item.month.replace('-', '년 ')}월 순지출 ${money(item.net)} (결제 ${money(item.paid)}, 환불 ${money(item.refunded)})`;
        return `<div class="month-bar${item.month === endMonth ? ' current' : ''}" role="listitem" title="${tip}" aria-label="${tip}" tabindex="0">
          <span class="month-value">${item.net > 0 && (item.net === best.net || item.month === endMonth) ? compactMoney(item.net) : ''}</span>
          <span class="month-fill" style="height:${height}%"></span>
          <span class="month-label">${Number(item.month.slice(5))}월</span></div>`;
      }).join('')}</div>
    </section>
    <section class="chart-box" aria-labelledby="game-chart-title">
      <div class="section-title"><h2 id="game-chart-title">게임별 순지출</h2><span>${range}</span></div>
      ${breakdown.length ? `<ul class="game-chart">${breakdown.map(item => {
        const game = state.userGames.find(entry => entry.id === item.gameId);
        const share = sum > 0 ? Math.round(Math.max(item.net, 0) / sum * 100) : 0;
        return `<li title="${escape(gameName(game))} 순지출 ${money(item.net)}"><span class="game-chart-name">${escape(gameName(game))}</span>
          <span class="game-chart-track"><span style="width:${item.net > 0 ? Math.max(1, Math.round(item.net / gameMax * 100)) : 0}%"></span></span>
          <span class="game-chart-value">${money(item.net)}<small>${share}%</small></span></li>`;
      }).join('')}</ul>` : '<p class="empty">이 기간에 과금 기록이 없습니다.</p>'}
    </section>`;
}

function compactMoney(amount) {
  if (amount >= 10000) return (Math.round(amount / 1000) / 10).toLocaleString('ko-KR') + '만';
  return amount.toLocaleString('ko-KR');
}

function wishCard(state, item, today, editable) {
  const game = state.userGames.find(entry => entry.id === item.gameId);
  const days = daysUntil(item.date, today);
  const soon = days !== null && days >= 0 && days <= 7;
  return `<li class="wish-item${soon ? ' soon' : ''}${days !== null && days < 0 ? ' past' : ''}">
    <span class="wish-dday">${dDay(days)}</span>
    <div><strong>${escape(item.name)}</strong><small>${escape(gameName(game))} · ${escape(item.kind)}${item.date ? ' · ' + escape(item.date) : ''}</small>
    ${item.memo ? `<small class="record-memo">${escape(item.memo)}</small>` : ''}</div>
    <span class="wish-price${item.price ? '' : ' unknown'}">${item.price ? money(item.price) : '가격 미정'}</span>
    ${editable ? `<div class="entry-actions">${action('buy-wish', '구매 기록', item.id)}${action('edit-wish', '수정', item.id)}${action('delete-wish', '삭제', item.id)}</div>` : ''}</li>`;
}

export function wishlistView(state) {
  const today = localDate();
  const list = sortWishlist(state.wishlist);
  const month = today.slice(0, 7);
  const planned = plannedInMonth(state.wishlist, month);
  const total = list.reduce((sum, item) => sum + (item.price || 0), 0);
  return `<div class="page-heading"><h2>위시리스트</h2>${state.userGames.length ? action('wish', '위시 추가') : action('game', '게임 먼저 추가')}</div>
    <p class="quest-period muted">사고 싶은 패키지나 다음 픽업 캐릭터를 적어 두세요. 날짜와 예상 가격을 넣으면 예산에 미리 반영해 보여드려요.</p>
    ${list.length ? `<dl class="metrics"><div><dt>담아 둔 항목</dt><dd>${list.length}개</dd></div><div><dt>이번 달 예정</dt><dd>${money(planned)}</dd></div><div><dt>예상 합계</dt><dd>${money(total)}</dd></div></dl>
      <ul class="entry-list wish-list">${list.map(item => wishCard(state, item, today, true)).join('')}</ul>`
      : '<p class="empty">아직 담아 둔 항목이 없습니다. ‘위시 추가’로 갖고 싶은 패키지나 픽업 캐릭터를 등록하세요.</p>'}`;
}

// Next few dated wishes for the home page.
export function upcomingWishes(state, limit = 4) {
  const today = localDate();
  const list = sortWishlist(state.wishlist).filter(item => item.date && item.date >= today).slice(0, limit);
  if (!list.length) return '';
  return `<section class="directory" aria-labelledby="home-wish-title"><div class="section-title"><h2 id="home-wish-title">다가오는 위시리스트</h2><a class="image-source" href="#spending/wishlist">전체 보기 ↗</a></div>
    <ul class="entry-list wish-list">${list.map(item => wishCard(state, item, today, false)).join('')}</ul></section>`;
}

export function wishForm(state, item, gameId) {
  return form('wish', `<div class="form-grid">
    <label>게임<select name="gameId" required>${gameOptions(state, item?.gameId || gameId)}</select></label>
    <label>종류<select name="kind">${options(wishKinds, item?.kind || wishKinds[0])}</select></label></div>
    <label>이름<input name="name" required maxlength="100" placeholder="예: 다음 픽업 캐릭터, 신년 패키지" value="${escape(item?.name)}"></label>
    <div class="form-grid">
    <label>출시·구매 예정일 (선택)<input type="date" name="date" value="${escape(item?.date)}"></label>
    <label>예상 가격 (원, 선택)<input name="price" type="number" inputmode="numeric" min="1" max="999999999" step="1" value="${escape(item?.price)}"></label></div>
    <label>메모 (선택)<textarea name="memo" maxlength="200" rows="2">${escape(item?.memo)}</textarea></label>`, item?.id);
}

export const deleteWishForm = item => form('delete-wish', `<p>‘${escape(item.name)}’을(를) 위시리스트에서 삭제하시겠습니까?</p>`, item.id);
