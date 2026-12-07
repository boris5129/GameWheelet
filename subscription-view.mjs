import { platforms, types } from './domain.mjs';
import { action, escape, form, gameName, gameOptions, money, option, options } from './records.mjs';
import { budgetPreview } from './budget.mjs';
import { cycleLabel, daysLeft, nextDueDate, subscriptionAlertDays, upcomingSubscriptionAlerts } from './subscriptions.mjs';

const weekdays = ['일', '월', '화', '수', '목', '금', '토'];
export const shortDate = date => `${Number(date.slice(5, 7))}월 ${Number(date.slice(8))}일(${weekdays[new Date(date + 'T00:00:00Z').getUTCDay()]})`;
const dLabel = days => days === 0 ? 'D-Day' : 'D-' + days;
const subscriptionTypes = ['월정액', '시즌패스', ...types.filter(type => !['월정액', '시즌패스'].includes(type))];

// 결제되면 그 달 예산이 어떻게 되는지(기존 '결제 예산 미리알림'과 같은 계산).
function budgetNote(state, alert) {
  const lines = alert.days === 0 ? [] : budgetPreview(state, { gameId: alert.item.gameId, date: alert.date, amount: alert.item.amount, kind: 'payment' });
  const worst = ['over', 'full', 'near'].map(level => lines.find(line => line.level === level)).find(Boolean);
  if (!worst) return '';
  const percent = Math.round(worst.ratio * 100);
  return `<small class="level-${worst.level}">${worst.level === 'over' ? `✕ 결제되면 ${escape(worst.label)} 예산을 ${money(-worst.left)} 넘어요 (${percent}%)`
    : worst.level === 'full' ? `■ 결제되면 ${escape(worst.label)} 예산을 딱 다 써요` : `▲ 결제되면 ${escape(worst.label)} 예산의 ${percent}%를 써요`}</small>`;
}

// 결제일까지 남은 날이 3일 이하인 정기 결제 알림(홈·과금 관리 위쪽).
export function subscriptionAlerts(state, today, recorded = []) {
  const alerts = upcomingSubscriptionAlerts(state, today);
  if (!alerts.length && !recorded.length) return '';
  const total = recorded.reduce((sum, entry) => sum + entry.amount, 0);
  return `<section class="subscription-alert" role="status" aria-label="정기 결제 알림">
    <div class="subscription-alert-head"><strong><span aria-hidden="true">🔔</span> 정기 결제 알림</strong><a class="image-source" href="#spending/subscriptions">정기 결제 관리 ↗</a></div>
    ${recorded.length ? `<p class="subscription-recorded">✓ 결제일이 된 정기 결제 ${recorded.length}건(${money(total)})을 과금 기록에 자동으로 넣었어요.</p>` : ''}
    ${alerts.length ? `<ul>${alerts.map(alert => {
      const game = state.userGames.find(entry => entry.id === alert.item.gameId);
      return `<li class="${alert.days === 0 ? 'today' : ''}"><span class="wish-dday">${dLabel(alert.days)}</span>
        <div><strong>${escape(gameName(game || {}))} · ${escape(alert.item.name)}</strong>
        <small>${alert.days === 0 ? '오늘 결제일 · 과금 기록에 자동으로 넣었어요' : `${shortDate(alert.date)} 결제 예정 · ${alert.days}일 남음 · 그날 자동으로 기록돼요`}</small>
        ${budgetNote(state, alert)}</div>
        <span class="wish-price">${money(alert.item.amount)}</span></li>`;
    }).join('')}</ul>` : ''}</section>`;
}

const notifyText = {
  on: '알림 켜짐 · 결제 3일 전부터 하루 한 번, 겜계부를 열어 둔 동안 알려드려요.',
  off: '알림 꺼짐 · 켜면 결제 3일 전부터 하루 한 번 휴대폰·PC 알림으로도 알려드려요.',
  denied: '브라우저에서 알림이 차단되어 있어요. 주소창 왼쪽의 사이트 설정에서 알림을 허용하면 켤 수 있어요.',
  unsupported: '이 브라우저나 열기 방식에서는 시스템 알림을 쓸 수 없어요. 화면 위 알림 배너로 알려드려요.'
};

export function subscriptionsView(state, today, notify) {
  const list = [...(state.subscriptions || [])].map(item => ({ item, next: nextDueDate(item, today) }))
    .sort((a, b) => (a.next ? 0 : 1) - (b.next ? 0 : 1) || (a.next || '').localeCompare(b.next || '') || a.item.name.localeCompare(b.item.name, 'ko-KR'));
  const monthly = list.filter(({ item, next }) => next && item.cycle === 'monthly').reduce((sum, { item }) => sum + item.amount, 0);
  const daily = list.filter(({ item, next }) => next && item.cycle === 'days').reduce((sum, { item }) => sum + item.amount * 30 / item.interval, 0);
  return `<div class="page-heading"><h2>정기 결제</h2>${state.userGames.length ? action('subscription', '정기 결제 추가') : action('game', '게임 먼저 추가')}</div>
    <p class="quest-period muted">월정액·배틀패스처럼 주기마다 내는 결제를 한 번 등록하면 결제일마다 과금 기록에 자동으로 넣어요. 결제일까지 ${subscriptionAlertDays}일 이하로 남으면 홈과 이 화면 위에 알림을 띄워요.</p>
    <div class="notify-panel"><span data-notify-status>${notifyText[notify]}</span>
      ${notify === 'on' ? '<button type="button" class="button secondary" data-notify="off">알림 끄기</button>'
        : notify === 'off' ? '<button type="button" class="button" data-notify="on">휴대폰·PC 알림 켜기</button>' : ''}</div>
    ${list.length ? `<dl class="metrics"><div><dt>등록한 정기 결제</dt><dd>${list.length}개</dd></div><div><dt>한 달 예상</dt><dd>${money(Math.round(monthly + daily))}</dd></div>
      <div><dt>다음 결제</dt><dd>${list[0].next ? `${shortDate(list[0].next)}` : '—'}</dd></div></dl>
      <ul class="entry-list wish-list subscription-list">${list.map(({ item, next }) => {
        const game = state.userGames.find(entry => entry.id === item.gameId);
        const days = next ? daysLeft(next, today) : null;
        const status = item.paused ? '멈춤' : next ? dLabel(days) : '종료';
        return `<li class="wish-item${days !== null && days <= subscriptionAlertDays ? ' soon' : ''}${next ? '' : ' past'}">
          <span class="wish-dday">${status}</span>
          <div><strong>${escape(item.name)}</strong><small>${escape(gameName(game || {}))} · ${escape(item.type)} · ${cycleLabel(item)}${next ? ` · 다음 결제 ${shortDate(next)}` : ''}${item.end ? ` · ${escape(item.end)}까지` : ''}</small>
          ${item.recordedUntil ? `<small class="record-memo">마지막 자동 기록 ${escape(item.recordedUntil)}</small>` : ''}
          ${item.memo ? `<small class="record-memo">${escape(item.memo)}</small>` : ''}</div>
          <span class="wish-price">${money(item.amount)}</span>
          <div class="entry-actions">${action('edit-subscription', '수정', item.id)}${action('delete-subscription', '삭제', item.id)}</div></li>`;
      }).join('')}</ul>`
      : '<p class="empty">아직 등록한 정기 결제가 없습니다. ‘정기 결제 추가’로 월정액이나 배틀패스를 등록하세요.</p>'}`;
}

export function subscriptionForm(state, item, gameId, today) {
  const cycle = item?.cycle || 'monthly';
  return form('subscription', `<div class="form-grid">
    <label>게임<select name="gameId" required>${gameOptions(state, item?.gameId || gameId)}</select></label>
    <label>구매 유형<select name="type">${options(subscriptionTypes, item?.type || '월정액')}</select></label></div>
    <label>상품 목록<select data-subscription-product></select></label>
    <p class="muted" data-subscription-source aria-live="polite"></p>
    <div class="form-grid">
    <label>상품명<input name="name" required maxlength="100" placeholder="예: 공월 축복, 배틀패스" value="${escape(item?.name)}"></label>
    <label>금액 (원)<input name="amount" type="number" inputmode="numeric" min="1" max="999999999" step="1" required value="${escape(item?.amount)}"></label>
    <label>결제 플랫폼<select name="platform">${options(platforms, item?.platform || '기타')}</select></label>
    <label>반복 주기<select name="cycle">${Object.entries({ monthly: '매달 같은 날', days: '며칠마다 (예: 30일 월정액)' }).map(([value, label]) => option(value, label, cycle)).join('')}</select></label>
    <label data-subscription-interval${cycle === 'days' ? '' : ' hidden'}>며칠마다<input name="interval" type="number" inputmode="numeric" min="1" max="366" step="1" value="${escape(item?.interval || 30)}"></label>
    <label>첫 결제일<input type="date" name="start" required min="${item?.start && item.start < today ? escape(item.start) : today}" value="${escape(item?.start || today)}"></label>
    <label>종료일 (선택)<input type="date" name="end" value="${escape(item?.end)}"></label></div>
    <p class="muted field-hint">결제일이 되면 이 내용으로 과금 기록이 자동으로 만들어져요. 금액이 바뀌면 여기서 고치세요. 이미 만들어진 기록은 그대로 남아요.</p>
    <label class="check-field"><input type="checkbox" name="paused"${item?.paused ? ' checked' : ''}> 잠시 멈춤 (자동 기록과 알림을 쉬어요)</label>
    <label>메모 (선택)<textarea name="memo" maxlength="200" rows="2">${escape(item?.memo)}</textarea></label>`, item?.id);
}

export const deleteSubscriptionForm = item => form('delete-subscription', `<p>‘${escape(item.name)}’ 정기 결제를 삭제하시겠습니까?</p>
  <p class="muted">앞으로의 자동 기록과 알림만 멈춥니다. 이미 과금 기록에 들어간 결제는 그대로 남아요.</p>`, item.id);

// 게임 상세(퀘스트·일퀘 달력)에서 이 게임의 정기 결제까지 남은 날만 보여 줍니다. 등록·수정은 과금 관리에서 합니다.
export function gameSubscriptionStrip(state, gameId, today) {
  const list = (state.subscriptions || []).filter(item => item.gameId === gameId)
    .map(item => ({ item, next: nextDueDate(item, today) })).filter(({ next }) => next)
    .sort((a, b) => a.next.localeCompare(b.next));
  if (!list.length) return '';
  return `<section class="game-subscriptions" aria-label="정기 결제 남은 기간">
    <strong>정기 결제</strong>
    <ul>${list.map(({ item, next }) => {
      const days = daysLeft(next, today);
      return `<li class="${days <= subscriptionAlertDays ? 'soon' : ''}"><span class="wish-dday">${dLabel(days)}</span>
        <span>${escape(item.name)}<small>${days === 0 ? '오늘 결제' : `${days}일 남음 · ${shortDate(next)}`} · ${money(item.amount)}</small></span></li>`;
    }).join('')}</ul></section>`;
}
