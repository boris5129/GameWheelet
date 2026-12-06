import { games } from './data.mjs';
import { localDate, platforms, statuses, totals, types } from './domain.mjs';
import { storeProducts } from './store-products.mjs';
import { catalogResets, cycleLabels, dailyChecks, gameQuests, gameReset, gameToday, isQuestDone, msUntilReset, questCheckedDate, questProgress, resetCheckedDate } from './quests.mjs';
import { checkinDates, checkinToday, gameCheckin } from './checkin.mjs';

export const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
export const won = new Intl.NumberFormat('ko-KR', { style: 'currency', currency: 'KRW' });
export const money = amount => won.format(amount);
export const gameName = (record, catalog = games) => record.name || catalog.find(game => game.id === record.catalogId)?.name || '게임';
export const option = (value, label, current) => `<option value="${escape(value)}"${value === current ? ' selected' : ''}>${escape(label)}</option>`;
export const options = (values, current) => values.map(value => option(value, value, current)).join('');
export const gameOptions = (state, current) => state.userGames.map(game => option(game.id, gameName(game), current)).join('');
export const action = (command, label, id = '') => `<button type="button" class="button" data-action="${command}" data-id="${escape(id)}">${label}</button>`;
export const addPayment = id => action('entry', '과금 기록 추가', id);
export const checkinLink = (checkin, secondary = false) => `<a class="button${secondary ? ' secondary' : ''}" href="${escape(checkin.url)}" target="_blank" rel="noopener noreferrer">${escape(checkin.label)} ↗</a>`;
export const checkinToggle = (game, date) => {
  const done = checkinDates(game).has(date);
  return `<button type="button" class="button secondary checkin-toggle" data-checkin data-id="${escape(game.id)}" aria-pressed="${done}">오늘 출석 ${done ? '완료' : '표시'}</button>`;
};

export function questProgressBar(game, now = new Date()) {
  const { done, total, complete } = questProgress(game, now);
  if (!total) return '';
  const percent = Math.round(done / total * 100);
  return `<div class="quest-progress${complete ? ' complete' : ''}" data-quest-progress>
    <div class="quest-progress-text"><strong>${complete ? '모두 완료!' : '지금 할 수 있는 퀘스트'}</strong><span>${done} / ${total} 완료</span></div>
    <div class="quest-progress-track" role="progressbar" aria-label="${escape(gameName(game))} 퀘스트 진행률" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}"><span style="width:${percent}%"></span></div>
  </div>`;
}

export function resetNote(game, now = new Date()) {
  const reset = gameReset(game);
  const left = msUntilReset(game, now);
  const hours = Math.floor(left / 3600000);
  const minutes = Math.floor(left % 3600000 / 60000);
  const remaining = `다음 초기화까지 ${hours ? hours + '시간 ' : ''}${minutes}분`;
  if (!reset) return `일일 초기화: 기기 날짜 자정 · ${remaining}`;
  return `일일 초기화: ${escape(reset.label)} · ${remaining}${reset.source ? ` · <a class="image-source" href="${escape(reset.source)}" target="_blank" rel="noopener noreferrer">출처</a> 확인일 ${resetCheckedDate}` : ''}`;
}

export function questControls(game, editable = false, now = new Date()) {
  const quests = gameQuests(game, now);
  return `<div class="quest-checks" role="group" aria-label="${escape(gameName(game))} 퀘스트 완료">
    ${Object.entries(cycleLabels).map(([cycle, label]) => {
      const matching = quests.filter(quest => quest.cycle === cycle);
      if (!matching.length) return '';
      const done = matching.filter(quest => isQuestDone(game, quest)).length;
      return `<div class="quest-group${done === matching.length ? ' complete' : ''}"><strong>${label}<span class="quest-group-count">${done}/${matching.length}</span></strong>
        ${matching.map(quest => {
          const checked = isQuestDone(game, quest);
          return `<div class="quest-row"><button type="button" class="button secondary" data-quest="${escape(quest.id)}" data-id="${escape(game.id)}"
          aria-pressed="${checked}">${escape(quest.name)}${quest.cycle === 'monthly' ? ` · ${quest.day}일` : ''}</button>
          ${quest.source ? `<a class="image-source" href="${quest.source}" target="_blank" rel="noopener noreferrer" aria-label="${escape(quest.name)} 공식 출처, ${questCheckedDate} 확인">출처</a>` : ''}
          ${editable && quest.id.startsWith('personal-') ? `<button type="button" class="button secondary quest-remove" data-remove-quest="${escape(quest.id)}" data-id="${escape(game.id)}" aria-label="${escape(quest.name)} 삭제">삭제</button>` : ''}</div>`;
        }).join('')}
      </div>`;
    }).join('')}
  </div>`;
}

export function personalQuestForm(game) {
  return form('quest', `<label>항목 이름<input name="name" required maxlength="80"></label>
    <label>주기<select name="cycle">${['weekly', 'biweekly', 'monthly'].map(cycle => option(cycle, cycleLabels[cycle])).join('')}</select></label>
    <label data-quest-start hidden>격주 시작일<input type="date" name="start" max="${localDate()}" value="${localDate()}"></label>
    <label data-quest-day hidden>매월 시작일 (1~28일)<input type="number" name="day" min="1" max="28" value="1"></label>`, game.id);
}

// Most money spent (net) first; ties keep the order the games were added.
export function gamesBySpend(userGames, transactions) {
  const spent = new Map(userGames.map(game => [game.id, totals(transactions, { gameId: game.id }).net]));
  return userGames.map((game, index) => ({ game, index }))
    .sort((a, b) => spent.get(b.game.id) - spent.get(a.game.id) || a.index - b.index)
    .map(item => item.game);
}

export function library(state) {
  return `<div class="page-heading"><h1>내 게임</h1>${action('game', '게임 추가')}</div>
    ${state.userGames.length ? `<div class="record-grid">${gamesBySpend(state.userGames, state.transactions).map(game => `<article class="record-card library-card">
      <a href="#my-game/${encodeURIComponent(game.id)}"><strong>${escape(gameName(game))}</strong><small>${escape(game.status)} · 오늘 일퀘 ${dailyChecks(game).has(gameToday(game)) ? '완료' : '미완료'}${gameCheckin(game) ? ` · 웹 출석 ${checkinDates(game).has(checkinToday(game)) ? '완료' : '미완료'}` : ''}</small><span>${money(totals(state.transactions, { gameId: game.id }).net)} 순지출 ↗</span></a>
      <div class="game-entry-shortcut">${addPayment(game.id)}${gameCheckin(game) ? checkinLink(gameCheckin(game), true) : ''}</div></article>`).join('')}</div>`
    : '<p class="empty">등록한 게임이 없습니다. 게임 추가에서 목록 선택 또는 직접 등록을 할 수 있습니다.</p>'}`;
}

export function summary(entries, options) {
  const { paid, refunded, net } = totals(entries, options);
  return `<dl class="metrics"><div><dt>총결제</dt><dd>${money(paid)}</dd></div><div><dt>환불</dt><dd>${money(refunded)}</dd></div><div><dt>순지출</dt><dd>${money(net)}</dd></div></dl>`;
}

export function entryList(state, entries, editable = true) {
  if (!entries.length) return '<p class="empty">표시할 과금 기록이 없습니다.</p>';
  return `<ul class="entry-list">${[...entries].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)).map(entry => {
    const name = gameName(state.userGames.find(game => game.id === entry.gameId) || {});
    const refund = entry.kind === 'refund';
    return `<li><div>${name ? `<strong class="entry-game">${escape(name)}</strong><span class="entry-product">${escape(entry.name)}</span>` : `<strong>${escape(entry.name)}</strong>`}<small>${escape(entry.date)} · ${escape(entry.type)} · ${escape(entry.platform)}${refund ? ' · 환불' : ''}${entry.subscriptionId ? ' · <span class="auto-badge">정기 결제 자동</span>' : ''}</small>${entry.eventName ? `<small class="record-memo">이벤트 · ${escape(entry.eventName)}</small>` : ''}${entry.reward ? `<small class="record-memo">획득 재화 · ${escape(entry.reward)}</small>` : ''}${entry.memo ? `<small class="record-memo">${escape(entry.memo)}</small>` : ''}</div>
      <span class="${refund ? 'refund' : ''}">${money(refund ? -entry.amount : entry.amount)}</span>
      ${editable ? `<div class="entry-actions">${action('edit-entry', '수정', entry.id)}${action('delete-entry', '삭제', entry.id)}</div>` : ''}</li>`;
  }).join('')}</ul>`;
}

export function spending(state, filters, extra = '') {
  const entries = state.transactions.filter(entry => (!filters.gameId || entry.gameId === filters.gameId)
    && (!filters.month || entry.date.startsWith(filters.month + '-')) && (!filters.type || entry.type === filters.type));
  return `<div class="page-heading"><h1>과금 관리</h1>${state.userGames.length ? addPayment() : action('game', '게임 먼저 추가')}</div>
    ${extra}<div class="field-filters"><label>게임<select data-ledger="gameId">${option('', '모든 게임', filters.gameId)}${gameOptions(state, filters.gameId)}</select></label>
    <label>월<input type="month" data-ledger="month" value="${escape(filters.month)}"></label>
    <label>구매 유형<select data-ledger="type">${option('', '모든 유형', filters.type)}${options(types, filters.type)}</select></label>
    <button class="button secondary" data-reset-ledger>초기화</button></div>
    ${summary(entries)}${entryList(state, entries)}`;
}

export const form = (mode, fields, id) => `<form data-form="${mode}" data-id="${escape(id)}" class="record-form">${fields}
  <p class="form-error" role="alert" hidden></p>
  <div class="form-actions"><button type="button" class="button secondary" data-close>취소</button><button class="button" type="submit">${mode.startsWith('delete') ? '삭제' : '저장'}</button></div></form>`;

export function gameForm(state, catalogId = '', record) {
  const available = games.filter(game => !state.userGames.some(item => item.catalogId === game.id));
  return form('game', `${record ? '' : `<label>게임 선택<select name="catalogId"><option value="">직접 등록</option>${available.map(game => option(game.id, game.name, catalogId)).join('')}</select></label>`}
    <label data-custom-name>게임 이름<input name="name" maxlength="80" value="${escape(record?.name)}"></label>
    <label>플레이 상태<select name="status">${options(statuses, record?.status || statuses[0])}</select></label>
    <label>웹 출석체크 주소 (선택)<input name="checkinUrl" type="url" inputmode="url" maxlength="500" placeholder="https://" value="${escape(record?.checkinUrl)}"></label>
    <p class="muted field-hint">원신·스타레일·젠레스는 비워 두면 HoYoLAB 공식 출석체크로 연결됩니다. 다른 게임은 출석 이벤트 페이지 주소를 직접 넣으세요.</p>
    ${resetField(record, catalogId)}
    ${record ? `<div class="danger-zone"><p class="muted">과금·퀘스트 기록이 없는 게임만 삭제할 수 있습니다. 그만둔 게임은 플레이 종료로 바꾸면 기록이 유지됩니다.</p>
      <button type="button" class="button secondary danger" data-action="delete-game" data-id="${escape(record.id)}">게임 삭제</button></div>` : ''}`, record?.id);
}

function resetField(record, catalogId) {
  const builtIn = catalogResets[record?.catalogId || catalogId || ''];
  const current = Number.isInteger(record?.resetHour) ? String(record.resetHour) : '';
  const hours = Array.from({ length: 24 }, (_, hour) => option(String(hour), String(hour).padStart(2, '0') + ':00 (한국 시간)', current)).join('');
  return `<label>일퀘 초기화 시각<select name="resetHour">${option('', builtIn ? '기본값 · ' + builtIn.label : record ? '기본값 · 기기 날짜 자정' : '기본값 · 게임별 공식 시각 (직접 등록은 자정)', current)}${hours}</select></label>`;
}

export function gameRecords(state, game) {
  const entries = state.transactions.filter(entry => entry.gameId === game.id);
  const products = state.products.filter(product => product.gameId === game.id).length;
  const quests = dailyChecks(game).size + (Array.isArray(game.questHistory) ? game.questHistory.length : 0);
  const personal = Array.isArray(game.personalQuests) ? game.personalQuests.length : 0;
  const checkins = checkinDates(game).size;
  const wishes = (state.wishlist || []).filter(item => item.gameId === game.id).length;
  const subscriptions = (state.subscriptions || []).filter(item => item.gameId === game.id).length;
  return [entries.length && `과금 기록 ${entries.length}건 (순지출 ${money(totals(entries).net)})`,
    quests && `퀘스트 완료 기록 ${quests}건`, personal && `개인 퀘스트 ${personal}개`, checkins && `웹 출석 기록 ${checkins}건`, products && `사용자 확인 상품 ${products}개`, wishes && `위시리스트 ${wishes}개`, subscriptions && `정기 결제 ${subscriptions}개`].filter(Boolean);
}

export function deleteGameForm(state, game) {
  const records = gameRecords(state, game);
  if (records.length) {
    return `<div class="record-form"><p>‘${escape(gameName(game))}’에 남아 있는 기록이 있어 삭제할 수 없습니다.</p>
      <ul class="delete-summary">${records.map(item => `<li>${item}</li>`).join('')}</ul>
      <p class="form-warning">기록을 보존하려면 플레이 상태를 ‘플레이 종료’로 바꾸세요. 삭제하려면 위 기록을 먼저 지운 뒤 다시 시도하세요.</p>
      <div class="form-actions"><button type="button" class="button" data-close>닫기</button></div></div>`;
  }
  return form('delete-game', `<p>‘${escape(gameName(game))}’을(를) 내 게임에서 삭제하시겠습니까?</p>
    <p class="muted">이 게임에는 과금·퀘스트 기록이 없습니다. 삭제한 게임은 다시 추가할 수 있습니다.</p>`, game.id);
}

export function entryProducts(state, gameId) {
  const game = state.userGames.find(item => item.id === gameId);
  const personal = state.products.filter(product => product.gameId === gameId && product.sourceType === 'manual').map(product => ({
    ...product, id: 'personal-' + product.id, label: '사용자 확인 · ' + product.region + ' · ' + product.platform,
    type: product.delivery === 'subscription' ? '월정액' : '기타',
    reward: product.paid ? product.currency.slice(0, 55) + ' ' + product.paid.toLocaleString('ko-KR') + '개' : ''
  }));
  return [...storeProducts(game?.catalogId), ...personal];
}

export function entryForm(state, gameId, entry, selectedDate) {
  return form('entry', `<div class="form-grid">
    <label>게임<select name="gameId" required>${gameOptions(state, entry?.gameId || gameId)}</select></label>
    <label>결제·환불일<input type="date" name="date" required max="${localDate()}" value="${escape(entry?.date || selectedDate || localDate())}"></label></div>
    <label>상품 목록<select data-entry-product></select></label>
    <label data-entry-bonus-field hidden>충전 보너스<select data-entry-bonus>
      <option value="repeat">일반 충전</option><option value="first">첫 충전 보너스 적용</option>
    </select></label>
    <p class="muted" data-entry-source aria-live="polite"></p>
    <p data-entry-checkout hidden><a class="image-source" target="_blank" rel="noopener noreferrer">게임 공식 상점·결제 안내 ↗</a></p>
    <div class="form-grid">
    <label>상품명<input name="name" required maxlength="100" value="${escape(entry?.name)}"></label>
    <label>금액 (원)<input name="amount" type="number" inputmode="numeric" min="1" max="999999999" step="1" required value="${escape(entry?.amount)}"></label>
    <label>거래 구분<select name="kind">${option('payment', '결제', entry?.kind)}${option('refund', '환불', entry?.kind)}</select></label>
    <label>결제 플랫폼<select name="platform">${options(platforms, entry?.platform || '기타')}</select></label>
    <label>구매 유형<select name="type">${options(types, entry?.type || '기타')}</select></label>
    <label>획득 재화<input name="reward" maxlength="80" value="${escape(entry?.reward)}"></label>
    <label>만족도<select name="rating">${option('', '미선택', entry?.rating)}${options(['만족', '보통', '후회'], entry?.rating)}</select></label></div>
    <label>할인 행사명 (선택)<input name="eventName" maxlength="100" value="${escape(entry?.eventName)}"></label>
    <label>메모<textarea name="memo" maxlength="400" rows="2">${escape(entry?.memo)}</textarea></label>
    <input type="hidden" name="wishId" value="">
    <p class="budget-preview" data-budget-preview aria-live="polite"></p>`, entry?.id);
}

export const deleteForm = entry => form('delete', `<p>‘${escape(entry.name)}’ 기록을 삭제하시겠습니까?</p>`, entry.id);
