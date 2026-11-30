import { calendar, calendarView, shiftMonth } from './calendar.mjs';
import { games } from './data.mjs';
import { readState, updateState } from './storage.mjs';
import { localDate, statuses, totals, validateEntry } from './domain.mjs';
import { addPayment, deleteForm, entryForm, entryList, escape, gameForm, gameName, library, money, spending, summary } from './records.mjs';

const main = document.querySelector('#main');
const search = document.querySelector('input[type=search]');
const dialog = document.querySelector('dialog');
const warning = document.querySelector('#storage-warning');
const filters = { gameId: '', month: '', type: '' };
let filter = 'all';
let state;

function load() {
  try {
    state = readState();
    warning.hidden = true;
  } catch {
    state = { userGames: [], transactions: [] };
    warning.textContent = '저장된 데이터를 읽을 수 없습니다. 브라우저 저장소 설정을 확인하세요.';
    warning.hidden = false;
  }
}

const title = (name, note = '') => `<div class="section-title"><h2>${name}</h2>${note ? `<span>${note}</span>` : ''}</div>`;
const symbol = game => `<span class="symbol ${game.art}" aria-hidden="true">${game.initial}</span>`;
const hero = `<section class="hero hybrid amber"><div class="hero-copy">
  <span class="eyebrow">GAME WALLET</span><h1>게임을 즐기는<br>나만의 플레이북</h1>
  <p>즐겨 하는 게임을 모아 보고, 내 게임의 지출을 기록하세요.</p>
  <a class="button" href="#library">내 게임 보기 <span aria-hidden="true">↗</span></a>
</div></section>`;

function matchingGames() {
  const query = search.value.trim().toLocaleLowerCase('ko-KR').replace(/\s+/g, '');
  return games.filter(game => (filter === 'all' || game.genre === filter)
    && [game.name, game.genre, game.studio].some(value => value.toLocaleLowerCase('ko-KR').replace(/\s+/g, '').includes(query)));
}
function directory(layout = 'cards') {
  const matches = matchingGames();
  return `<section aria-label="게임 목록" class="directory">
    ${title('게임 둘러보기', `${matches.length}개 게임`)}
    <div class="filters" aria-label="장르 필터">${[['all', '전체'], ...[...new Set(games.map(game => game.genre))].map(genre => [genre, genre])].map(([id, label]) =>
      `<button data-filter="${id}" aria-pressed="${id === filter}">${label}</button>`).join('')}</div>
    ${matches.length ? `<div class="${layout}">${matches.map(game => `<a class="game ${game.art}" href="#game/${game.id}">
      <span class="game-art" aria-hidden="true"></span><span class="game-info">${symbol(game)}<span><strong>${game.name}</strong><small>${game.genre}</small></span></span>
      <span class="game-platform">${game.platform}</span><span class="arrow" aria-hidden="true">↗</span></a>`).join('')}</div>`
      : '<p class="empty" role="status">검색 조건에 맞는 게임이 없습니다.</p>'}
  </section>`;
}
function sources() {
  return `<aside class="source-panel">${title('공식 사이트')}${games.map(game =>
    `<a href="${game.source}" target="_blank" rel="noopener noreferrer">${symbol(game)}<span>${game.name}</span><span aria-hidden="true">↗</span></a>`).join('')}</aside>`;
}
function home() {
  const { paid, refunded, net } = totals(state.transactions, { month: localDate().slice(0, 7) });
  const recent = [...state.transactions].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)).slice(0, 4);
  return `<div class="hero-grid">${hero}
    <aside class="wallet" aria-label="이번 달 과금 요약">
      <div class="wallet-head">이달의 겜계부</div><span class="muted">이번 달 순지출</span><strong class="amount">${money(net)}</strong>
      <div class="wallet-total"><span>결제</span><strong>${money(paid)}</strong></div>
      <div class="wallet-total"><span>환불</span><strong>${money(refunded)}</strong></div>
      <a class="wallet-link" href="#spending">과금 관리 ↗</a>
    </aside></div>
    ${directory()}<div class="lower-grid"><section>${title('최근 과금 기록')}${entryList(state, recent, false)}</section>${sources()}</div>`;
}

function detail(id, personal) {
  const record = state.userGames.find(game => personal ? game.id === id : game.catalogId === id);
  const catalog = games.find(game => game.id === (personal ? record?.catalogId : id));
  if (personal ? !record : !catalog) return '<div class="page-heading"><h1>게임을 찾을 수 없습니다</h1></div><a class="button" href="#library">내 게임</a>';
  const name = catalog?.name || gameName(record);
  const entries = state.transactions.filter(entry => entry.gameId === record?.id);
  return `<section class="hero detail-hero ${catalog?.art || 'cyan'}"><div class="hero-copy">
    <span class="eyebrow">${escape(record?.status || '게임 정보')}</span><h1>${escape(name)}</h1>
    ${catalog ? `<p>${catalog.studio} · ${catalog.genre} · ${catalog.platform}</p>
    <a class="button" href="${catalog.source}" target="_blank" rel="noopener noreferrer">공식 사이트 ↗</a>` : ''}
    ${record ? `<button class="button secondary" data-action="edit-game" data-id="${escape(record.id)}">게임 설정</button>`
      : `<button class="button secondary" data-action="game" data-id="${catalog.id}">내 게임에 추가</button>`}
    </div></section>
    ${record ? `<section class="directory"><div class="page-heading"><h2>내 과금 내역</h2>${addPayment(record.id)}</div>${summary(entries)}${entryList(state, entries)}</section>` : ''}`;
}

function render() {
  const [route, id] = location.hash.slice(1).split('/');
  const top = route === 'game' ? 'catalog' : route === 'my-game' ? 'library' : route || 'home';
  for (const link of document.querySelectorAll('.modes a')) {
    if (link.hash === `#${top}`) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (route === 'library') main.innerHTML = library(state);
  else if (route === 'catalog') main.innerHTML = `<div class="page-heading"><h1>게임 정보</h1></div><div class="portal-grid"><div>${directory('rows')}</div>${sources()}</div>`;
  else if (route === 'spending') main.innerHTML = spending(state, filters);
  else if (route === 'calendar') main.innerHTML = calendar(state);
  else if (route === 'my-game' || route === 'game') main.innerHTML = detail(id, route === 'my-game');
  else main.innerHTML = home();
}

function syncGameName() {
  const choice = dialog.querySelector('[name=catalogId]');
  const name = dialog.querySelector('[name=name]');
  if (!choice || !name) return;
  name.closest('label').hidden = Boolean(choice.value);
  name.required = !choice.value;
}

function openForm(command, id, selectedDate) {
  const game = state.userGames.find(item => item.id === id);
  const entry = state.transactions.find(item => item.id === id);
  const heading = { game: '게임 추가', 'edit-game': '게임 설정', entry: '과금 기록 추가', 'edit-entry': '과금 기록 수정', 'delete-entry': '과금 기록 삭제' }[command];
  let fields;
  if (command === 'game' || game && command === 'edit-game') fields = gameForm(state, id, game);
  if (command === 'entry' || entry && command === 'edit-entry') fields = entryForm(state, id, entry, selectedDate);
  if (entry && command === 'delete-entry') fields = deleteForm(entry);
  if (!fields) return;
  dialog.innerHTML = `<h2 id="dialog-title">${heading}</h2>${fields}`;
  syncGameName();
  dialog.showModal();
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
  if (existing) Object.assign(existing, game);
  else next.userGames.push(game);
}

dialog.addEventListener('submit', event => {
  event.preventDefault();
  const form = event.target;
  const fields = Object.fromEntries(new FormData(form));
  const id = form.dataset.id || crypto.randomUUID();
  const timestamp = new Date().toISOString();
  const error = form.querySelector('.form-error');
  try {
    state = updateState(next => {
      const entry = next.transactions.find(item => item.id === id);
      if (form.dataset.id && !(form.dataset.form === 'game' ? next.userGames.some(game => game.id === id) : entry)) {
        throw new Error('기록이 변경되었습니다. 닫은 뒤 다시 열어주세요.');
      }
      if (form.dataset.form === 'game') saveGame(fields, next, id, timestamp);
      else if (form.dataset.form === 'delete') next.transactions = next.transactions.filter(item => item.id !== id);
      else {
        const value = { ...fields, id, name: fields.name.trim(), amount: Number(fields.amount), createdAt: entry?.createdAt || timestamp, updatedAt: timestamp };
        validateEntry(value, next);
        if (entry) Object.assign(entry, value);
        else next.transactions.push(value);
      }
    });
    warning.hidden = true;
    const opener = document.activeElement;
    dialog.close();
    render();
    if (opener) main.querySelector('[data-action="entry"], [data-action="game"], [data-action="edit-game"]')?.focus();
  } catch (failure) {
    error.textContent = failure.name === 'Error' ? failure.message : '기록을 저장할 수 없습니다. 브라우저 저장 설정을 확인하세요.';
    error.hidden = false;
  }
});
dialog.addEventListener('change', event => {
  if (event.target.name === 'catalogId') syncGameName();
});
dialog.addEventListener('click', event => {
  if (event.target.closest('[data-close]')) dialog.close();
});
main.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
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
  if (!['', '#home', '#catalog'].includes(location.hash)) location.hash = 'catalog';
  render();
});
window.addEventListener('hashchange', () => {
  filter = 'all';
  render();
});
window.addEventListener('storage', () => {
  load();
  render();
});
load();
render();
