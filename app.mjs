import { calendar, calendarView, dailyQuestCalendar, shiftMonth } from './calendar.mjs';
import { gameImagesCheckedDate, games } from './data.mjs';
import { readRawState, readState, replaceState, resetState, updateState } from './storage.mjs';
import { backupFileName, createBackup, parseBackup } from './backup.mjs';
import { localDate, statuses, totals, validateEntry } from './domain.mjs';
import { action, addPayment, gamesBySpend, checkinLink, checkinToggle, deleteForm, deleteGameForm, gameRecords, entryForm, entryList, entryProducts, escape, form, gameForm, gameName, library, money, option, personalQuestForm, questControls, questProgressBar, resetNote, spending, summary } from './records.mjs';
import { dailyChecks, deleteQuestCompletions, gameQuests, gameToday, questCheckedDate, questCompletionsOn, questProgress, setQuestDone, validPersonalQuest, validResetHour } from './quests.mjs';
import { officialCheckout } from './store-products.mjs';
import { budgetForm, budgetPanel, budgetPreviewText, deleteWishForm, spendingTabs, statsView, upcomingWishes, wishForm, wishlistView } from './planner.mjs';
import { parseBudgets, removeGameBudget } from './budget.mjs';
import { wishError, wishFromFields } from './wishlist.mjs';
import { recordDueSubscriptions, subscriptionError, subscriptionFromFields, upcomingSubscriptionAlerts } from './subscriptions.mjs';
import { deleteSubscriptionForm, gameSubscriptionStrip, shortDate, subscriptionAlerts, subscriptionForm, subscriptionsView } from './subscription-view.mjs';
import { checkinCheckedDate, checkinDates, checkinResetNote, checkinToday, gameCheckin, setCheckinUrl, toggleCheckin } from './checkin.mjs';

const main = document.querySelector('#main');
const search = document.querySelector('input[type=search]');
const dialog = document.querySelector('dialog');
const warning = document.querySelector('#storage-warning');
const themeToggle = document.querySelector('#theme-toggle');
const themeKey = 'game-wallet-theme';
let preferredTheme;
try {
  preferredTheme = localStorage.getItem(themeKey);
} catch {}

function applyTheme() {
  const theme = ['light', 'dark'].includes(preferredTheme) ? preferredTheme : 'light';
  document.documentElement.dataset.theme = theme;
  const next = theme === 'light' ? '다크 모드로 전환' : '화이트 모드로 전환';
  themeToggle.textContent = theme === 'light' ? '☾' : '☀';
  themeToggle.title = next;
  themeToggle.setAttribute('aria-label', next);
}

themeToggle.addEventListener('click', () => {
  preferredTheme = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  applyTheme();
  try {
    localStorage.setItem(themeKey, preferredTheme);
  } catch {}
});
applyTheme();
const filters = { gameId: '', month: '', type: '' };
const questMonths = new Map();
const questMonth = gameId => questMonths.get(gameId) || localDate().slice(0, 7);
let filter = 'all';
let state;
// 이번에 화면을 연 뒤 자동으로 기록한 정기 결제(알림 배너에 한 번 보여 줌).
let autoRecorded = [];
const generatedId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');

// 결제일이 된 정기 결제를 과금 기록에 넣습니다. 넣은 것이 있으면 true.
function recordSubscriptions() {
  if (!state.subscriptions?.length) return false;
  const today = localDate();
  let created = [];
  try {
    state = updateState(next => {
      created = recordDueSubscriptions(next, today, new Date().toISOString(), generatedId);
    });
  } catch {
    return false;
  }
  autoRecorded = [...autoRecorded, ...created];
  return created.length > 0;
}

function load() {
  try {
    state = readState();
    warning.hidden = true;
    recordSubscriptions();
  } catch {
    state = { userGames: [], transactions: [], products: [] };
    let raw = null;
    try {
      raw = readRawState();
    } catch {}
    warning.innerHTML = raw === null
      ? '저장된 데이터를 읽을 수 없습니다. 브라우저 저장소 설정을 확인하세요.'
      : `저장된 기록이 손상되어 읽을 수 없습니다. 원본을 내보내 보관한 뒤 초기화하면 다시 사용할 수 있습니다.
        <span class="recovery-actions"><button type="button" class="button secondary" data-recovery="export">원본 데이터 내보내기</button>
        <button type="button" class="button secondary" data-recovery="reset">초기화</button></span>`;
    warning.hidden = false;
  }
}

function exportRawState() {
  const raw = readRawState();
  if (raw === null) return;
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([raw], { type: 'text/plain' }));
  link.download = `game-wallet-backup-${localDate()}.txt`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 0);
}

warning.addEventListener('click', event => {
  const command = event.target.closest('[data-recovery]')?.dataset.recovery;
  const actions = warning.querySelector('.recovery-actions');
  if (!command || !actions) return;
  try {
    if (command === 'export') exportRawState();
    if (command === 'reset') {
      actions.innerHTML = `<span>내보내지 않은 원본은 되돌릴 수 없습니다. 초기화할까요?</span>
        <button type="button" class="button" data-recovery="confirm-reset">초기화 확인</button>
        <button type="button" class="button secondary" data-recovery="cancel-reset">취소</button>`;
      actions.querySelector('[data-recovery="cancel-reset"]').focus();
    }
    if (command === 'cancel-reset') load();
    if (command === 'confirm-reset') {
      resetState();
      load();
      render();
    }
  } catch {
    warning.textContent = '브라우저 저장소에 접근할 수 없습니다. 브라우저 저장소 설정을 확인하세요.';
  }
});

const title = (name, note = '') => `<div class="section-title"><h2>${name}</h2>${note ? `<span>${note}</span>` : ''}</div>`;
const symbol = game => `<span class="symbol ${game.art}" aria-hidden="true">${game.initial}</span>`;
// Cards show the whole official picture (scaled down, never cropped) over a blurred copy of itself, like the detail banner.
const gameImage = (game, loading = 'lazy') => !game.image ? '' : ['art-fill', 'art-main'].map(name => `<img class="${name}" src="${escape(game.image)}" alt="" loading="${loading}" decoding="async" referrerpolicy="no-referrer">`).join('');
// The detail banner shows the whole official picture (scaled down, never cropped) over a blurred copy of itself.
const detailImage = game => !game.image ? '' : `<img class="art-fill" src="${escape(game.image)}" alt="" loading="eager" decoding="async" referrerpolicy="no-referrer"><img class="art-main" src="${escape(game.image)}" alt="" loading="eager" decoding="async" referrerpolicy="no-referrer">`;
const hero = `<section class="hero hybrid amber"><div class="hero-copy">
  <span class="eyebrow">GAME WALLET</span><h1>게임을 즐기는<br>나만의 플레이북</h1>
  <p>즐겨 하는 게임을 모아 보고, 내 게임의 지출을 기록하세요.</p>
  <a class="button" href="#library">내 게임 보기 <span aria-hidden="true">↗</span></a>
</div></section>`;

function matchingGames() {
  const query = search.value.trim().toLocaleLowerCase('ko-KR').replace(/\s+/g, '');
  return games.filter(game => (filter === 'all' || game.genre === filter)
    && [game.name, game.genre, ...(game.aliases || [])].some(value => value.toLocaleLowerCase('ko-KR').replace(/\s+/g, '').includes(query)));
}
function directory(layout = 'cards') {
  const matches = matchingGames();
  return `<section aria-label="게임 목록" class="directory">
    ${title('게임 둘러보기', `${matches.length}개 게임`)}
    <div class="filters" aria-label="장르 필터">${[['all', '전체'], ...[...new Set(games.map(game => game.genre))].map(genre => [genre, genre])].map(([id, label]) =>
      `<button data-filter="${id}" aria-pressed="${id === filter}">${label}</button>`).join('')}</div>
    ${matches.length ? `<div class="${layout}">${matches.map(game => `<a class="game ${game.art}" href="#game/${game.id}">
      <span class="game-art" aria-hidden="true">${gameImage(game)}</span>
      <span class="game-info">${symbol(game)}<span><strong>${game.name}</strong><small>${game.genre}</small></span></span>
      <span class="game-platform">${game.platform}</span><span class="arrow" aria-hidden="true">↗</span></a>`).join('')}</div>`
      : '<p class="empty" role="status">검색 조건에 맞는 게임이 없습니다.</p>'}
  </section>`;
}
const sourceLink = game => `<a href="${game.source}" target="_blank" rel="noopener noreferrer">${symbol(game)}<span>${game.name}</span><span aria-hidden="true">↗</span></a>`;
const sourcesShown = 4;
function sources() {
  const rest = games.slice(sourcesShown);
  return `<aside class="source-panel">${title('공식 사이트')}${games.slice(0, sourcesShown).map(sourceLink).join('')}
    ${rest.length ? `<details class="source-more"><summary>더보기 (${rest.length}개)</summary>${rest.map(sourceLink).join('')}</details>` : ''}</aside>`;
}

// Home shows up to five of the user's own games; the full catalog lives on the 게임 정보 page.
const homeGameCount = 5;
function homeGames(userGames, transactions) {
  const shown = gamesBySpend(userGames, transactions).slice(0, homeGameCount);
  const browse = '<a class="button" href="#catalog">게임 둘러보기 <span aria-hidden="true">↗</span></a>';
  return `<section class="directory home-games" aria-labelledby="home-games-title">
    <div class="section-title"><h2 id="home-games-title">내 게임</h2><span>${userGames.length > homeGameCount ? `<a href="#library">전체 ${userGames.length}개 보기 ↗</a>` : `${userGames.length}개 게임`}</span></div>
    ${shown.length ? `<div class="cards">${shown.map(game => {
      const catalog = games.find(item => item.id === game.catalogId);
      const art = catalog?.art || 'amber';
      return `<a class="game ${art}" href="#my-game/${encodeURIComponent(game.id)}">
      <span class="game-art" aria-hidden="true">${catalog ? gameImage(catalog) : ''}</span>
      <span class="game-info">${symbol(catalog || { art, initial: escape((gameName(game) || '?').slice(0, 1)) })}<span><strong>${escape(gameName(game))}</strong><small>${escape(catalog?.genre || game.status || '')}</small></span></span>
      <span class="arrow" aria-hidden="true">↗</span></a>`;
    }).join('')}</div>` : '<p class="empty">아직 등록한 게임이 없습니다. 게임 둘러보기에서 즐기는 게임을 찾아 추가해 보세요.</p>'}
    <div class="home-games-actions">${browse}</div>
  </section>`;
}

function homeQuests(userGames, now) {
  if (!userGames.length) return '';
  return `<section class="directory" aria-labelledby="home-quest-title">
    <div class="section-title"><h2 id="home-quest-title">내 게임 퀘스트</h2></div>
    <div class="record-grid">${userGames.map(game => {
      const dailyDone = dailyChecks(game).has(gameToday(game, now));
      const checkedIn = checkinDates(game).has(checkinToday(game, now));
      const progress = questProgress(game, now);
      const weekly = gameQuests(game, now).filter(quest => quest.cycle === 'weekly');
      const weeklyDone = weekly.filter(quest => game.questChecks?.[quest.id] === quest.period).length;
      return `<a class="record-card home-quest-card${progress.complete ? ' complete' : ''}" href="#my-game/${encodeURIComponent(game.id)}/quests">
        <h3>${escape(gameName(game))}${progress.complete ? ` <span class="done-badge">✓ ${!gameCheckin(game) || checkedIn ? '모두 완료' : '퀘스트 완료'}</span>` : ''}</h3>
        ${progress.total ? `<div class="quest-progress-track mini" aria-hidden="true"><span style="width:${Math.round(progress.done / progress.total * 100)}%"></span></div>` : ''}
        <dl><div><dt>오늘 일퀘</dt><dd class="${dailyDone ? 'accent' : ''}">${dailyDone ? '완료' : '미완료'}</dd></div>
        ${gameCheckin(game) ? `<div><dt>웹 출석</dt><dd class="${checkedIn ? 'accent' : ''}">${checkedIn ? '완료' : '미완료'}</dd></div>` : ''}
        <div><dt>이번 주 주간퀘</dt><dd class="${weekly.length && weeklyDone === weekly.length ? 'accent' : ''}">${weekly.length ? `${weeklyDone}/${weekly.length} 완료` : '대상 없음'}</dd></div></dl>
      </a>`;
    }).join('')}</div></section>`;
}

function home() {
  const now = new Date();
  const { paid, refunded, net } = totals(state.transactions, { month: localDate(now).slice(0, 7) });
  const recent = [...state.transactions].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)).slice(0, 5);
  return `<div class="hero-grid">${hero}
    <aside class="wallet" aria-label="이번 달 과금 요약">
      <div class="wallet-head">이달의 겜계부</div><span class="muted">이번 달 순지출</span><strong class="amount">${money(net)}</strong>
      <div class="wallet-total"><span>결제</span><strong>${money(paid)}</strong></div>
      <div class="wallet-total"><span>환불</span><strong>${money(refunded)}</strong></div>
      <a class="wallet-link" href="#spending">과금 관리 ↗</a>
    </aside></div>
    ${subscriptionAlerts(state, localDate(now), autoRecorded)}
    ${budgetPanel(state, localDate(now).slice(0, 7), true)}
    ${homeQuests(state.userGames, now)}
    ${upcomingWishes(state)}
    ${homeGames(state.userGames, state.transactions)}<div class="lower-grid"><section>${title('최근 과금 기록')}${entryList(state, recent, false)}</section>${sources()}</div>`;
}

function detail(id, personal, tab) {
  const record = state.userGames.find(game => personal ? encodeURIComponent(game.id) === id : game.catalogId === id);
  const catalog = games.find(game => game.id === (personal ? record?.catalogId : id));
  if (personal ? !record : !catalog) return '<div class="page-heading"><h1>게임을 찾을 수 없습니다</h1></div><a class="button" href="#library">내 게임</a>';
  const name = catalog?.name || gameName(record);
  const entries = state.transactions.filter(entry => entry.gameId === record?.id);
  const path = record ? '#my-game/' + encodeURIComponent(record.id) : '';
  const activityTab = ['spending', 'quest-calendar'].includes(tab) ? tab : 'quests';
  const checkin = gameCheckin(record, catalog?.id);
  return `${personal && state.userGames.length > 1 ? `<div class="game-tabs" role="group" aria-label="내 게임 전환">${state.userGames.map(game =>
    `<a class="button secondary" href="#my-game/${encodeURIComponent(game.id)}/${activityTab}" ${game.id === record.id ? 'aria-current="true"' : ''}>${escape(gameName(game))}</a>`).join('')}</div>` : ''}
    <section class="hero detail-hero ${catalog?.art || 'cyan'}">
    ${catalog ? `<div class="detail-art" aria-hidden="true">${detailImage(catalog)}</div>` : ''}
    <div class="hero-copy">
    <span class="eyebrow">${escape(record?.status || '게임 정보')}</span><h1>${escape(name)}</h1>
    ${catalog ? `<p>${catalog.studio} · ${catalog.genre} · ${catalog.platform}</p>
    <a class="button" href="${catalog.source}" target="_blank" rel="noopener noreferrer">공식 사이트 ↗</a>` : ''}
    ${checkin ? checkinLink(checkin) : ''}${checkin && record ? checkinToggle(record, checkinToday(record)) : ''}
    ${record ? `<button class="button secondary" data-action="edit-game" data-id="${escape(record.id)}">게임 설정</button>`
      : `<button class="button secondary" data-action="game" data-id="${catalog.id}">내 게임에 추가</button>`}
    </div></section>
    ${catalog ? `<p class="caption">게임 이미지 <a class="image-source" href="${escape(catalog.imageSource || catalog.source)}" target="_blank" rel="noopener noreferrer">공식 출처 ↗</a> · 확인일 ${catalog.imageCheckedDate || gameImagesCheckedDate}${checkin?.official ? ` · ${checkinResetNote} 출석 주소 확인일 ${checkinCheckedDate}` : ''}</p>` : ''}
    ${checkin ? '<p class="caption">출석체크 버튼은 새 탭에서 공식 페이지를 엽니다. 출석은 그 페이지에서 로그인해 직접 받고, 받은 뒤 ‘오늘 출석’을 눌러 표시하세요.</p>' : ''}
    ${personal ? `<div class="game-entry-shortcut">${addPayment(record.id)}</div>
    ${activityTab !== 'spending' ? gameSubscriptionStrip(state, record.id, localDate()) : ''}
    <div class="game-tabs detail-tabs" role="group" aria-label="게임 관리">
      <a class="button secondary" href="${path}/quests" ${activityTab === 'quests' ? 'aria-current="true"' : ''}>퀘스트</a>
      <a class="button secondary" href="${path}/quest-calendar" ${activityTab === 'quest-calendar' ? 'aria-current="true"' : ''}>일퀘 달력</a>
      <a class="button secondary" href="${path}/spending" ${activityTab === 'spending' ? 'aria-current="true"' : ''}>과금 내역</a>
    </div>` : ''}
    ${record && (!personal || activityTab === 'quests') ? `<section class="directory"><div class="page-heading"><h2>퀘스트 체크</h2>${action('quest', '개인 항목 추가', record.id)}</div>
    <p class="quest-period muted">${resetNote(record)} · 공식 항목 확인일 ${questCheckedDate}</p>
    <p class="quest-period muted">누르면 바로 저장됩니다. 잘못 눌렀으면 한 번 더 누르면 취소돼요.</p>
    ${questProgressBar(record)}
    ${questControls(record, true)}
    <p class="quest-status" data-quest-status role="status" aria-live="polite"></p></section>` : ''}
    ${personal && activityTab === 'quest-calendar' ? dailyQuestCalendar(record, questMonth(record.id), entries, state) : ''}
    ${record && (!personal || activityTab === 'spending') ? `<section class="directory"><div class="page-heading"><h2>내 과금 내역</h2>${personal ? '' : addPayment(record.id)}</div>
    ${summary(entries)}${entryList(state, entries)}</section>` : ''}`;
}

function render() {
  const [route, id, tab] = location.hash.slice(1).split('/');
  const top = route === 'game' ? 'catalog' : route === 'my-game' ? 'library' : route || 'home';
  for (const link of document.querySelectorAll('.modes a')) {
    if (link.hash === `#${top}`) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (route === 'library') main.innerHTML = library(state);
  else if (route === 'catalog') main.innerHTML = `<div class="page-heading"><h1>게임 정보</h1></div><div class="portal-grid"><div>${directory('rows')}</div>${sources()}</div>`;
  else if (route === 'spending') {
    const view = ['stats', 'wishlist', 'subscriptions'].includes(id) ? id : '';
    const alerts = subscriptionAlerts(state, localDate(), autoRecorded);
    const heading = `<div class="page-heading"><h1>과금 관리</h1></div>${spendingTabs(view)}${alerts}`;
    main.innerHTML = view === 'wishlist' ? heading + wishlistView(state)
      : view === 'subscriptions' ? heading + subscriptionsView(state, localDate(), notifyState())
      : view === 'stats' ? `${heading}${budgetPanel(state)}${statsView(state, filters)}`
      : spending(state, filters, spendingTabs(view) + alerts + budgetPanel(state));
  }
  else if (route === 'calendar') main.innerHTML = calendar(state);
  else if (route === 'my-game' || route === 'game') main.innerHTML = detail(id, route === 'my-game', tab);
  else main.innerHTML = home();
}

function syncGameName() {
  const choice = dialog.querySelector('[name=catalogId]');
  const name = dialog.querySelector('[name=name]');
  if (!choice || !name) return;
  name.closest('label').hidden = Boolean(choice.value);
  name.required = !choice.value;
}

function syncEntryProducts(form) {
  const picker = form?.querySelector('[data-entry-product]');
  if (!picker) return;
  const products = entryProducts(state, form.elements.gameId.value);
  const game = state.userGames.find(item => item.id === form.elements.gameId.value);
  const checkout = officialCheckout(game?.catalogId);
  const checkoutRow = form.querySelector('[data-entry-checkout]');
  checkoutRow.hidden = !checkout;
  if (checkout) checkoutRow.querySelector('a').href = checkout;
  picker.innerHTML = option('', '직접 입력 · 이벤트 할인 포함') + products.map(product =>
    option(product.id, `${product.name} · ${product.priceLabel || (product.price === null ? '금액 직접 입력' : money(product.price))} · ${product.label}`)).join('');
  picker.disabled = form.elements.kind.value === 'refund';
  form.querySelector('[data-entry-bonus-field]').hidden = true;
  form.querySelector('[data-entry-bonus]').value = 'repeat';
  form.querySelector('[data-entry-source]').textContent = picker.disabled ? '실제 환불 금액을 입력하세요.'
    : products.length ? '선택 후 실제 결제 금액과 획득 재화를 수정할 수 있습니다.' : '등록된 상품이 없습니다. 직접 입력할 수 있습니다.';
}

function applyEntryProduct(form, id) {
  const product = entryProducts(state, form.elements.gameId.value).find(item => item.id === id);
  const note = form.querySelector('[data-entry-source]');
  form.querySelector('[data-entry-bonus-field]').hidden = !product?.firstReward;
  form.querySelector('[data-entry-bonus]').value = 'repeat';
  if (!product) {
    note.textContent = '실제 결제 금액과 획득 재화를 입력하세요.';
    return;
  }
  const values = { name: product.name.slice(0, 100), amount: product.price ?? '', reward: product.reward, platform: product.platform, type: product.type };
  for (const [field, value] of Object.entries(values)) form.elements[field].value = value;
  note.innerHTML = `${escape(product.label)} · 확인일 ${escape(product.checkedDate)}
    ${product.source ? `· <a class="image-source" href="${escape(product.source)}" target="_blank" rel="noopener noreferrer">출처 ↗</a>` : ''}
    <br>${escape(product.conditions)}`;
}

const wishTypes = { '패키지': '한정 패키지', '픽업 캐릭터': '재화 충전', '스킨': '스킨', '시즌패스': '시즌패스', '월정액': '월정액', '기타': '기타' };

function fillFromWish(form, wish) {
  form.elements.name.value = wish.name;
  form.elements.amount.value = wish.price ?? '';
  form.elements.type.value = wishTypes[wish.kind] || '기타';
  form.elements.wishId.value = wish.id;
  form.querySelector('[data-entry-source]').textContent = '실제 결제 금액을 확인하세요. 저장하면 위시리스트에서 빠집니다.';
}

// 정기 결제 양식의 상품 목록: 고른 게임의 월정액·시즌패스(사용자 확인 상품 포함)를 고르면 이름·금액·유형·플랫폼을 채웁니다.
const subscriptionProducts = gameId => entryProducts(state, gameId).filter(product => ['월정액', '시즌패스'].includes(product.type));

function syncSubscriptionProducts(form) {
  const picker = form?.querySelector('[data-subscription-product]');
  if (!picker) return;
  const products = subscriptionProducts(form.elements.gameId.value);
  picker.innerHTML = option('', products.length ? '직접 입력' : '이 게임은 등록된 월정액·패스가 없어요 · 직접 입력')
    + products.map(product => option(product.id, `${product.name} · ${product.priceLabel || (product.price === null ? '금액 직접 입력' : money(product.price))} · ${product.type}`)).join('');
  picker.disabled = !products.length;
  form.querySelector('[data-subscription-source]').textContent = products.length ? '목록에서 고르면 이름과 금액이 자동으로 채워져요. 실제 결제 금액이 다르면 고치세요.' : '';
}

function applySubscriptionProduct(form, id) {
  const product = subscriptionProducts(form.elements.gameId.value).find(item => item.id === id);
  const note = form.querySelector('[data-subscription-source]');
  if (!product) {
    note.textContent = '이름과 금액을 직접 입력하세요.';
    return;
  }
  form.elements.name.value = product.name.slice(0, 100);
  form.elements.amount.value = product.price ?? '';
  form.elements.type.value = product.type;
  form.elements.platform.value = product.platform;
  note.innerHTML = `${escape(product.label)} · 확인일 ${escape(product.checkedDate)}
    ${product.source ? `· <a class="image-source" href="${escape(product.source)}" target="_blank" rel="noopener noreferrer">출처 ↗</a>` : ''}
    ${product.price === null ? '<br><strong>공식 원화 가격을 확인하지 못한 상품이에요. 금액을 직접 입력하세요.</strong>' : ''}`;
  if (product.price === null) form.elements.amount.focus();
}

function syncBudgetPreview(form) {
  const preview = form?.querySelector('[data-budget-preview]');
  if (!preview) return;
  preview.innerHTML = budgetPreviewText(state, { gameId: form.elements.gameId.value, date: form.elements.date.value,
    amount: Number(form.elements.amount.value), kind: form.elements.kind.value, id: form.dataset.id });
}

function openForm(command, id, selectedDate) {
  const game = state.userGames.find(item => item.id === id);
  const entry = state.transactions.find(item => item.id === id);
  const heading = { game: '게임 추가', 'edit-game': '게임 설정', entry: '과금 기록 추가', 'edit-entry': '과금 기록 수정',
    'delete-entry': '과금 기록 삭제', 'delete-game': '게임 삭제', quest: '개인 퀘스트 추가', budget: '월 예산 설정',
    wish: '위시리스트 추가', 'edit-wish': '위시리스트 수정', 'delete-wish': '위시리스트 삭제', 'buy-wish': '위시 구매 기록',
    subscription: '정기 결제 추가', 'edit-subscription': '정기 결제 수정', 'delete-subscription': '정기 결제 삭제' }[command];
  const wish = (state.wishlist || []).find(item => item.id === id);
  const subscription = (state.subscriptions || []).find(item => item.id === id);
  let fields;
  if (command === 'game' || game && command === 'edit-game') fields = gameForm(state, id, game);
  if (command === 'entry' || entry && command === 'edit-entry') fields = entryForm(state, id, entry, selectedDate);
  if (entry && command === 'delete-entry') fields = deleteForm(entry);
  if (game && command === 'delete-game') fields = deleteGameForm(state, game);
  if (game && command === 'quest') fields = personalQuestForm(game);
  if (command === 'budget') fields = budgetForm(state);
  if (command === 'wish' && state.userGames.length) fields = wishForm(state, null, id);
  if (wish && command === 'edit-wish') fields = wishForm(state, wish);
  if (wish && command === 'delete-wish') fields = deleteWishForm(wish);
  if (wish && command === 'buy-wish') fields = entryForm(state, wish.gameId);
  if (command === 'subscription' && state.userGames.length) fields = subscriptionForm(state, null, id, localDate());
  if (subscription && command === 'edit-subscription') fields = subscriptionForm(state, subscription, '', localDate());
  if (subscription && command === 'delete-subscription') fields = deleteSubscriptionForm(subscription);
  if (!fields) return;
  dialog.innerHTML = `<h2 id="dialog-title">${heading}</h2>${fields}`;
  syncGameName();
  syncEntryProducts(dialog.querySelector('form'));
  syncSubscriptionProducts(dialog.querySelector('form'));
  if (wish && command === 'buy-wish') fillFromWish(dialog.querySelector('form'), wish);
  syncBudgetPreview(dialog.querySelector('form'));
  if (dialog.open) dialog.querySelector('[data-close]')?.focus();
  else dialog.showModal();
}

function saveGame(data, next, id, timestamp) {
  const existing = next.userGames.find(game => game.id === id);
  const catalogId = existing?.catalogId || data.catalogId || '';
  const name = catalogId ? '' : data.name.trim();
  if (!statuses.includes(data.status) || !catalogId && !name) throw new Error('게임 이름과 플레이 상태를 확인하세요.');
  if (catalogId && !games.some(game => game.id === catalogId)) throw new Error('목록에서 게임을 선택하세요.');
  if (next.userGames.some(game => game.id !== id && (catalogId ? game.catalogId === catalogId : gameName(game).toLocaleLowerCase('ko-KR') === name.toLocaleLowerCase('ko-KR')))) {
    throw new Error('이미 등록한 게임입니다.');
  }
  const game = { id, catalogId, name, status: data.status, createdAt: existing?.createdAt || timestamp, updatedAt: timestamp };
  setCheckinUrl(game, data.checkinUrl);
  if (existing && !game.checkinUrl) delete existing.checkinUrl;
  if (data.resetHour !== undefined && data.resetHour !== '') {
    const hour = Number(data.resetHour);
    if (!validResetHour(hour)) throw new Error('일퀘 초기화 시각을 확인하세요.');
    game.resetHour = hour;
  } else if (existing) delete existing.resetHour;
  if (existing) Object.assign(existing, game);
  else next.userGames.push(game);
}

dialog.addEventListener('submit', event => {
  event.preventDefault();
  const form = event.target;
  const formData = new FormData(form);
  const fields = Object.fromEntries(formData);
  const id = form.dataset.id || generatedId();
  const mode = form.dataset.form;
  const timestamp = new Date().toISOString();
  const error = form.querySelector('.form-error');
  try {
    state = updateState(next => {
      if (mode === 'delete-game') {
        const game = next.userGames.find(item => item.id === id);
        if (!game) throw new Error('기록이 변경되었습니다. 닫은 뒤 다시 열어주세요.');
        if (gameRecords(next, game).length) throw new Error('과금·퀘스트 기록이 남아 있어 삭제할 수 없습니다. 플레이 종료로 바꾸세요.');
        next.userGames = next.userGames.filter(item => item.id !== id);
        removeGameBudget(next, id);
        return;
      }
      if (mode === 'delete-quest-records') {
        const game = next.userGames.find(item => item.id === id);
        const keys = new Set(formData.getAll('questCheck'));
        if (!keys.size) throw new Error('삭제할 완료 기록을 선택하세요.');
        if (!game) throw new Error('등록된 게임을 찾을 수 없습니다.');
        deleteQuestCompletions(game, fields.date, keys);
        return;
      }
      if (mode === 'budget') {
        const budgets = parseBudgets(fields, next.userGames.map(game => game.id));
        if (Object.keys(budgets).length) next.budgets = budgets;
        else delete next.budgets;
        return;
      }
      if (mode === 'wish' || mode === 'delete-wish') {
        const existing = (next.wishlist || []).find(item => item.id === id);
        if (form.dataset.id && !existing) throw new Error('기록이 변경되었습니다. 닫은 뒤 다시 열어주세요.');
        if (mode === 'delete-wish') {
          next.wishlist = next.wishlist.filter(item => item.id !== id);
          return;
        }
        const item = wishFromFields(fields, id, timestamp, existing);
        const problem = wishError(item, new Set(next.userGames.map(game => game.id)));
        if (problem) throw new Error(problem);
        next.wishlist ??= [];
        if (existing) {
          for (const key of ['date', 'price', 'memo']) delete existing[key];
          Object.assign(existing, item);
        } else next.wishlist.push(item);
        return;
      }
      if (mode === 'subscription' || mode === 'delete-subscription') {
        const existing = (next.subscriptions || []).find(item => item.id === id);
        if (form.dataset.id && !existing) throw new Error('기록이 변경되었습니다. 닫은 뒤 다시 열어주세요.');
        if (mode === 'delete-subscription') {
          next.subscriptions = next.subscriptions.filter(item => item.id !== id);
          if (!next.subscriptions.length) delete next.subscriptions;
          return;
        }
        const today = localDate();
        const item = subscriptionFromFields(fields, id, timestamp, existing);
        const problem = subscriptionError(item, new Set(next.userGames.map(game => game.id)), today, existing);
        if (problem) throw new Error(problem);
        next.subscriptions ??= [];
        if (existing) {
          for (const key of ['interval', 'end', 'paused', 'memo', 'recordedUntil']) delete existing[key];
          Object.assign(existing, item);
        } else next.subscriptions.push(item);
        // 첫 결제일이 오늘이면 바로 기록합니다.
        autoRecorded = [...autoRecorded, ...recordDueSubscriptions(next, today, timestamp, generatedId)];
        return;
      }
      if (mode === 'quest') {
        const game = next.userGames.find(item => item.id === id);
        if (!game) throw new Error('내 게임에서 다시 시도하세요.');
        const quest = { id: 'personal-' + generatedId(), name: fields.name.trim(), cycle: fields.cycle };
        if (quest.cycle === 'monthly') quest.day = Number(fields.day);
        if (quest.cycle === 'biweekly') quest.start = fields.start;
        if (!validPersonalQuest(quest) || quest.start > localDate()) throw new Error('항목 이름과 주기 시작일을 확인하세요.');
        const personal = Array.isArray(game.personalQuests) ? game.personalQuests : [];
        if (personal.some(item => item.name === quest.name && item.cycle === quest.cycle)) throw new Error('같은 이름과 주기의 항목이 있습니다.');
        game.personalQuests = [...personal, quest];
        return;
      }
      const entry = next.transactions.find(item => item.id === id);
      if (form.dataset.id && !(form.dataset.form === 'game' ? next.userGames.some(game => game.id === id) : entry)) {
        throw new Error('기록이 변경되었습니다. 닫은 뒤 다시 열어주세요.');
      }
      if (form.dataset.form === 'game') saveGame(fields, next, id, timestamp);
      else if (form.dataset.form === 'delete') next.transactions = next.transactions.filter(item => item.id !== id);
      else {
        const { wishId, ...entryFields } = fields;
        const value = { ...entryFields, id, name: fields.name.trim(), eventName: fields.eventName.trim(), amount: Number(fields.amount), createdAt: entry?.createdAt || timestamp, updatedAt: timestamp };
        validateEntry(value, next);
        if (entry) Object.assign(entry, value);
        else next.transactions.push(value);
        if (wishId && next.wishlist) next.wishlist = next.wishlist.filter(item => item.id !== wishId);
      }
    });
    warning.hidden = true;
    const opener = document.activeElement;
    dialog.close();
    if (mode === 'delete-game') {
      questMonths.delete(id);
      if (filters.gameId === id) filters.gameId = '';
      if (calendarView.gameId === id) calendarView.gameId = '';
      if (location.hash !== '#library') history.replaceState(null, '', '#library');
    }
    render();
    if (mode === 'delete-game') main.querySelector('[data-action="game"]')?.focus();
    else if (mode === 'delete-quest-records') {
      (main.querySelector(`[data-quest-date="${CSS.escape(fields.date)}"]:enabled`) || main.querySelector('#quest-calendar-heading'))?.focus();
    } else if (opener) main.querySelector(mode === 'quest' ? '[data-action="quest"]' : mode === 'budget' ? '[data-action="budget"]'
      : mode.includes('wish') ? '[data-action="wish"]'
      : mode.includes('subscription') ? '[data-action="subscription"]'
      : '[data-action="entry"], [data-action="game"], [data-action="edit-game"]')?.focus();
  } catch (failure) {
    error.textContent = failure.name === 'Error' ? failure.message : '기록을 저장할 수 없습니다. 브라우저 저장 설정을 확인하세요.';
    error.hidden = false;
  }
});
dialog.addEventListener('input', event => {
  if (event.target.form?.dataset.form === 'entry') syncBudgetPreview(event.target.form);
});
dialog.addEventListener('change', event => {
  const field = event.target;
  if (field.form?.dataset.form === 'entry') queueMicrotask(() => syncBudgetPreview(field.form));
  if (field.name === 'catalogId') syncGameName();
  if (field.name === 'cycle' && field.form.dataset.form === 'subscription') {
    field.form.querySelector('[data-subscription-interval]').hidden = field.value !== 'days';
  } else if (field.name === 'cycle') {
    field.form.querySelector('[data-quest-start]').hidden = field.value !== 'biweekly';
    field.form.querySelector('[data-quest-day]').hidden = field.value !== 'monthly';
  }
  if (field.hasAttribute('data-entry-product')) applyEntryProduct(field.form, field.value);
  if (field.hasAttribute('data-subscription-product')) applySubscriptionProduct(field.form, field.value);
  if (field.name === 'gameId' && field.form.dataset.form === 'subscription') {
    if (field.form.querySelector('[data-subscription-product]').value) {
      field.form.elements.name.value = '';
      field.form.elements.amount.value = '';
    }
    syncSubscriptionProducts(field.form);
  }
  if (field.hasAttribute('data-entry-bonus')) {
    const form = field.form;
    const product = entryProducts(state, form.elements.gameId.value).find(item => item.id === form.querySelector('[data-entry-product]').value);
    if (product?.firstReward) form.elements.reward.value = field.value === 'first' ? product.firstReward : product.reward;
  }
  if (field.name === 'kind' || field.name === 'gameId') {
    const picker = field.form.querySelector('[data-entry-product]');
    if (picker?.value) {
      for (const name of ['name', 'amount', 'reward']) field.form.elements[name].value = '';
      field.form.elements.platform.value = '기타';
      field.form.elements.type.value = '기타';
    }
    syncEntryProducts(field.form);
  }
});
dialog.addEventListener('click', event => {
  if (event.target.closest('[data-close]')) dialog.close();
  const command = event.target.closest('[data-action="delete-game"]');
  if (command) openForm('delete-game', command.dataset.id);
});

// Saves one quest check right away and plays a short check animation on the re-rendered button.
function toggleQuest(gameId, questId, checked) {
  const before = state.userGames.find(item => item.id === gameId);
  const wasComplete = before ? questProgress(before).complete : false;
  let quest;
  try {
    state = updateState(next => {
      const game = next.userGames.find(item => item.id === gameId);
      if (game) quest = setQuestDone(game, questId, checked);
    });
    warning.hidden = true;
  } catch {
    warning.textContent = '퀘스트 체크를 저장할 수 없습니다. 브라우저 저장 설정을 확인하세요.';
    warning.hidden = false;
    return;
  }
  if (!quest) return;
  const scroll = window.scrollY;
  render();
  window.scrollTo(0, scroll);
  const button = main.querySelector(`[data-quest="${CSS.escape(questId)}"][data-id="${CSS.escape(gameId)}"]`);
  button?.focus({ preventScroll: true });
  const game = state.userGames.find(item => item.id === gameId);
  const progress = game && questProgress(game);
  const status = main.querySelector('[data-quest-status]');
  if (!checked) {
    if (status) status.textContent = `${quest.name} 완료를 취소했어요.`;
    return;
  }
  button?.classList.add('just-checked');
  button?.closest('.quest-group')?.classList.add('just-checked');
  const bar = main.querySelector('[data-quest-progress]');
  bar?.classList.add('just-checked');
  if (progress?.complete && !wasComplete) {
    bar?.classList.add('celebrate');
    if (status) status.textContent = `${quest.name} 완료! 지금 할 수 있는 퀘스트를 모두 끝냈어요.`;
  } else if (status) {
    status.textContent = `${quest.name} 완료! (${progress.done}/${progress.total})`;
  }
}

main.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.notify) {
    setNotify(button.dataset.notify);
    return;
  }
  if (button.dataset.quest) {
    toggleQuest(button.dataset.id, button.dataset.quest, button.getAttribute('aria-pressed') !== 'true');
    return;
  }
  if (button.hasAttribute('data-checkin')) {
    const id = button.dataset.id;
    try {
      state = updateState(next => {
        const game = next.userGames.find(item => item.id === id);
        if (game) toggleCheckin(game, checkinToday(game));
      });
      warning.hidden = true;
      render();
      main.querySelector('[data-checkin]')?.focus();
    } catch {
      warning.textContent = '출석 표시를 저장할 수 없습니다. 브라우저 저장 설정을 확인하세요.';
      warning.hidden = false;
    }
    return;
  }
  if (button.dataset.questMonth) {
    const id = button.dataset.id;
    const range = button.dataset.questMonth;
    const current = localDate().slice(0, 7);
    const target = range === 'today' ? current : shiftMonth(questMonth(id), Number(range));
    if (target <= current) questMonths.set(id, target);
    render();
    const next = main.querySelector(`[data-quest-month="${range}"]`);
    (next.disabled ? main.querySelector('[data-quest-month="today"]') : next).focus();
    return;
  }
  if (button.dataset.questDate) {
    const game = state.userGames.find(item => item.id === button.dataset.id);
    const date = button.dataset.questDate;
    const items = game ? questCompletionsOn(game, date) : [];
    if (!items.length) return;
    dialog.innerHTML = `<h2 id="dialog-title">퀘스트 완료 기록 삭제</h2>${form('delete-quest-records', `
      <input type="hidden" name="date" value="${escape(date)}">
      <fieldset class="quest-delete-list"><legend>${escape(gameName(game))} · ${escape(date)}</legend>
        ${items.map(({ key, name }) => `<label><input type="checkbox" name="questCheck" value="${escape(key)}"> ${escape(name)}</label>`).join('')}
      </fieldset>`, game.id)}`;
    dialog.showModal();
    return;
  }
  if (button.dataset.removeQuest) {
    const removal = button.dataset.removeQuest;
    if (!window.confirm('이 개인 퀘스트와 완료 표시를 삭제하시겠습니까?')) return;
    try {
      state = updateState(next => {
        const game = next.userGames.find(item => item.id === button.dataset.id);
        if (!game) return;
        game.personalQuests = (game.personalQuests || []).filter(item => item.id !== removal);
        if (game.questChecks) delete game.questChecks[removal];
        if (game.questHistory) game.questHistory = game.questHistory.filter(item => item.id !== removal);
      });
      warning.hidden = true;
      render();
      main.querySelector('[data-action="quest"]')?.focus();
    } catch {
      warning.textContent = '퀘스트 체크를 저장할 수 없습니다. 브라우저 저장 설정을 확인하세요.';
      warning.hidden = false;
    }
    return;
  }
  if (button.dataset.action) openForm(button.dataset.action, button.dataset.id || '', button.dataset.entryDate);
  if (button.dataset.month || button.dataset.date || button.hasAttribute('data-today')) {
    if (button.dataset.month) {
      calendarView.month = shiftMonth(calendarView.month, Number(button.dataset.month));
      calendarView.date = calendarView.month + '-01';
    } else {
      calendarView.date = button.dataset.date || localDate();
      calendarView.month = calendarView.date.slice(0, 7);
    }
    const selector = button.dataset.month ? `[data-month="${button.dataset.month}"]`
      : button.dataset.date ? `[data-date="${button.dataset.date}"]` : '[data-today]';
    render();
    main.querySelector(selector)?.focus();
  }
  if (button.dataset.filter) {
    filter = button.dataset.filter;
    render();
    main.querySelector(`[data-filter="${CSS.escape(filter)}"]`)?.focus();
  }
  if (button.hasAttribute('data-reset-ledger')) {
    Object.assign(filters, { gameId: '', month: '', type: '' });
    render();
    main.querySelector('[data-reset-ledger]').focus();
  }
});
main.addEventListener('error', event => {
  if (event.target.matches?.('.game-art img, .detail-art img')) event.target.hidden = true;
}, true);
main.addEventListener('change', event => {
  if (event.target.hasAttribute('data-calendar-game')) {
    calendarView.gameId = event.target.value;
    render();
    main.querySelector('[data-calendar-game]').focus();
    return;
  }
  const key = event.target.dataset.ledger;
  if (!key) return;
  filters[key] = event.target.value;
  render();
  main.querySelector(`[data-ledger="${key}"]`)?.focus();
});
search.addEventListener('input', () => {
  filter = 'all';
  if (location.hash !== '#catalog') location.hash = 'catalog';
  render();
});
window.addEventListener('hashchange', () => {
  filter = 'all';
  render();
  main.querySelector('#quest-calendar-heading')?.focus();
});
window.addEventListener('storage', () => {
  load();
  render();
});
const backupFile = document.querySelector('[data-backup-file]');
let pendingBackup = null;

function showBackupError(message) {
  warning.textContent = message;
  warning.hidden = false;
}

document.querySelector('[data-backup-export]').addEventListener('click', () => {
  let text;
  try {
    text = createBackup(readState());
  } catch {
    showBackupError('저장된 기록을 읽을 수 없어 백업을 만들지 못했습니다.');
    return;
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  link.download = backupFileName(localDate());
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});
document.querySelector('[data-backup-import]').addEventListener('click', () => backupFile.click());
backupFile.addEventListener('change', async () => {
  const [file] = backupFile.files;
  backupFile.value = '';
  if (!file) return;
  try {
    pendingBackup = parseBackup(await file.text());
  } catch (failure) {
    showBackupError(failure.name === 'Error' ? failure.message : '백업 파일을 읽을 수 없습니다.');
    return;
  }
  const { data, exportedAt } = pendingBackup;
  const count = value => Array.isArray(value) ? value.length : 0;
  dialog.innerHTML = `<h2 id="dialog-title">백업 가져오기</h2><form data-form="restore" class="record-form">
    <p>${escape(file.name)}${exportedAt ? ` · ${escape(exportedAt.slice(0, 10))} 내보냄` : ''}</p>
    <p>게임 ${count(data.userGames)}개, 과금 기록 ${count(data.transactions)}건${count(data.wishlist) ? `, 위시리스트 ${count(data.wishlist)}개` : ''}${count(data.subscriptions) ? `, 정기 결제 ${count(data.subscriptions)}개` : ''}${data.budgets ? ', 월 예산' : ''}을 불러옵니다. 지금 이 브라우저의 기록은 모두 백업 내용으로 바뀝니다.</p>
    <p class="form-error" role="alert" hidden></p>
    <div class="form-actions"><button type="button" class="button secondary" data-close>취소</button><button class="button" type="submit">복원</button></div></form>`;
  dialog.showModal();
});
dialog.addEventListener('submit', event => {
  if (event.target.dataset.form !== 'restore') return;
  event.preventDefault();
  event.stopImmediatePropagation();
  const error = event.target.querySelector('.form-error');
  try {
    if (!pendingBackup) throw new Error('백업 파일을 다시 선택하세요.');
    state = replaceState(pendingBackup.data);
  } catch (failure) {
    error.textContent = failure.name === 'Error' ? failure.message : '기록을 저장할 수 없습니다. 브라우저 저장 설정을 확인하세요.';
    error.hidden = false;
    return;
  }
  pendingBackup = null;
  warning.hidden = true;
  dialog.close();
  render();
}, true);
dialog.addEventListener('close', () => {
  pendingBackup = null;
});
// 정기 결제 시스템 알림. 사용자가 켠 경우에만, 결제 3일 전부터 알림마다 하루 한 번 보여 줍니다.
// 서버가 없으므로 겜계부가 열려 있거나(백그라운드 탭 포함) 다시 열 때 확인합니다.
const notifyKey = 'game-wallet-subscription-notify';
const notifiedKey = 'game-wallet-subscription-notified';
const canNotify = () => 'Notification' in window && window.isSecureContext;

function notifyState() {
  if (!canNotify()) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  let wanted = null;
  try {
    wanted = localStorage.getItem(notifyKey);
  } catch {}
  return wanted === 'on' && Notification.permission === 'granted' ? 'on' : 'off';
}

async function setNotify(value) {
  try {
    if (value === 'on' && canNotify() && Notification.permission !== 'granted') await Notification.requestPermission();
    localStorage.setItem(notifyKey, value);
  } catch {}
  render();
  main.querySelector('[data-notify]')?.focus();
  if (value === 'on') sendSubscriptionNotifications(true);
}

async function sendSubscriptionNotifications(force = false) {
  if (notifyState() !== 'on') return;
  const today = localDate();
  let sent = {};
  try {
    sent = JSON.parse(localStorage.getItem(notifiedKey) || '{}') || {};
  } catch {}
  const alerts = upcomingSubscriptionAlerts(state, today);
  const fresh = {};
  for (const alert of alerts) {
    const key = alert.item.id + '|' + alert.date;
    fresh[key] = sent[key];
    if (sent[key] === today && !force) continue;
    const game = state.userGames.find(entry => entry.id === alert.item.gameId);
    const title = alert.days === 0 ? `오늘 결제 · ${alert.item.name}` : `결제 ${alert.days}일 전 · ${alert.item.name}`;
    const body = `${gameName(game || {})} ${money(alert.item.amount)} · ${shortDate(alert.date)}${alert.days === 0 ? ' · 과금 기록에 자동으로 넣었어요' : ' 결제 예정'}`;
    const options = { body, tag: 'gyegyebu-' + key, icon: 'pwa/icon-192.png', badge: 'pwa/icon-192.png', data: { url: location.href.split('#')[0] + '#spending/subscriptions' } };
    try {
      const registration = await navigator.serviceWorker?.getRegistration();
      if (registration) await registration.showNotification(title, options);
      else new Notification(title, options);
      fresh[key] = today;
    } catch {}
  }
  try {
    localStorage.setItem(notifiedKey, JSON.stringify(fresh));
  } catch {}
}

// 날짜가 바뀌거나 앱으로 돌아오면 결제일을 다시 확인합니다.
let checkedDay = localDate();
function checkSubscriptions() {
  const changed = recordSubscriptions();
  if (changed || checkedDay !== localDate()) {
    checkedDay = localDate();
    if (!dialog.open) render();
  }
  sendSubscriptionNotifications();
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') checkSubscriptions();
});
setInterval(checkSubscriptions, 10 * 60 * 1000);

load();
render();
sendSubscriptionNotifications();
