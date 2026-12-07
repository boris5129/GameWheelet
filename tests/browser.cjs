const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { mkdir } = require('node:fs/promises');
const { test } = require('node:test');
const { chromium } = require('playwright');

const baseURL = process.env.GAME_WALLET_URL || pathToFileURL(resolve(__dirname, '../겜계부.html')).href;
const captures = process.env.GAME_WALLET_CAPTURES;

test('게임과 과금 기록을 등록하고 수정·환불·삭제하며 로컬 상태를 복원한다', async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(baseURL);
    assert.ok(await page.evaluate(async () => {
      const art = getComputedStyle(document.documentElement).getPropertyValue('--art');
      if (!art.includes('data:image/webp;base64,')) return false;
      const image = new Image();
      image.src = art.trim().replace(/^url\(["']?|["']?\)$/g, '');
      await image.decode();
      return image.naturalWidth > 0;
    }));
    assert.match(await page.locator('.wallet').innerText(), /₩0/);
    assert.equal(await page.locator('.home-games .game').count(), 0);
    assert.equal(await page.locator('.source-panel > a').count(), 4);
    await page.getByText(/더보기 \(\d+개\)/).click();
    assert.equal(await page.locator('.source-panel a:visible').count(), 21);
    await page.getByRole('link', { name: /게임 둘러보기/ }).click();
    await page.getByRole('heading', { name: '게임 정보' }).waitFor();
    assert.equal(await page.locator('.directory .game').count(), 21);
    const menu = page.getByRole('navigation');
    const dialog = page.getByRole('dialog');
    const save = () => dialog.getByRole('button', { name: '저장' }).click();
    const money = (amount, target) => page.locator(target).getByText(amount, { exact: true }).waitFor();
    const entry = async (name, amount, kind = 'payment') => {
      await page.getByRole('button', { name: '과금 기록 추가' }).click();
      await dialog.getByLabel('상품명').fill(name);
      await dialog.getByLabel('금액 (원)').fill(amount);
      await dialog.getByLabel('거래 구분').selectOption(kind);
      await save();
    };
    await page.getByRole('link', { name: '홈', exact: true }).click();
    await page.getByRole('searchbox').fill('넥슨');
    await page.getByRole('heading', { name: '게임 정보' }).waitFor();
    assert.equal(await page.locator('.directory .game').count(), 0);
    await page.getByRole('searchbox').fill('던파');
    assert.equal(await page.locator('.directory .game').count(), 1);
    await page.getByRole('searchbox').fill('스타레일');
    assert.equal(await page.locator('.game').count(), 1);
    await page.getByRole('link', { name: /붕괴: 스타레일.*턴제/ }).click();
    await page.getByRole('heading', { name: '붕괴: 스타레일' }).waitFor();
    assert.match(await page.getByRole('link', { name: '공식 사이트 ↗' }).getAttribute('href'), /^https:/);
    await page.getByRole('button', { name: '내 게임에 추가' }).click();
    await save();
    await page.getByRole('heading', { name: '내 과금 내역' }).waitFor();
    await entry('<테스트 패스>', '15000');
    await money('₩15,000', '.metrics div:last-child');
    await entry('<테스트 패스>', '15000');
    assert.match(await dialog.getByRole('alert').innerText(), /같은 기록/);
    await dialog.getByRole('button', { name: '취소' }).click();
    await entry('부분 환불', '3000', 'refund');
    await money('₩12,000', '.metrics div:last-child');

    await menu.getByRole('link', { name: '내 게임' }).click();
    await page.getByRole('button', { name: '게임 추가' }).click();
    await dialog.getByLabel('게임 이름').fill('직접 등록 게임');
    await dialog.getByLabel('웹 출석체크 주소 (선택)').fill('javascript:alert(1)');
    await save();
    assert.match(await dialog.getByRole('alert').innerText(), /https/);
    await dialog.getByLabel('웹 출석체크 주소 (선택)').fill('https://example.com/attend');
    await save();
    assert.equal(await page.locator('.library-card').filter({ hasText: '직접 등록 게임' }).getByRole('link', { name: '웹 출석체크 ↗' }).getAttribute('href'), 'https://example.com/attend');
    await page.getByRole('link', { name: /직접 등록 게임/ }).waitFor();
    await page.reload();
    await page.getByRole('link', { name: /직접 등록 게임/ }).waitFor();
    await page.getByRole('link', { name: /붕괴: 스타레일/ }).click();
    const checkinLink = page.getByRole('link', { name: 'HoYoLAB 출석체크 ↗' });
    assert.match(await checkinLink.getAttribute('href'), /^https:\/\/act\.hoyolab\.com\/.*act_id=e202303301540311/);
    assert.equal(await checkinLink.getAttribute('target'), '_blank');
    await page.getByRole('button', { name: '오늘 출석 표시' }).click();
    assert.equal(await page.getByRole('button', { name: '오늘 출석 완료' }).getAttribute('aria-pressed'), 'true');
    const daily = page.locator('[data-quest=daily]');
    const todayQuest = page.locator('[data-quest-date][aria-current=date]');
    await daily.click();
    assert.equal(await daily.getAttribute('aria-pressed'), 'true');
    assert.equal(new URL(page.url()).hash.endsWith('/quest-calendar'), false);
    await page.locator('[data-quest-status]').getByText(/기본 일퀘 보상 완료!/).waitFor();
    await page.locator('[data-quest=hsr-points]').click();
    assert.match(await page.locator('[data-quest-progress]').innerText(), /2 \/ \d+ 완료/);
    await page.reload();
    assert.equal(await page.locator('[data-quest=hsr-points]').getAttribute('aria-pressed'), 'true');
    await page.getByRole('link', { name: '일퀘 달력', exact: true }).click();
    await page.getByRole('heading', { name: '일퀘 완료 달력' }).waitFor();
    assert.match(await todayQuest.innerText(), /일퀘 완료/);
    assert.match(await todayQuest.innerText(), /웹 출석 완료/);
    await page.getByText('화폐 전쟁 · 시뮬레이션 우주 통합 포인트', { exact: true }).waitFor();
    await page.getByRole('button', { name: '이전 일퀘 달' }).click();
    const pastQuest = page.locator('[data-quest-date]').first();
    assert.equal(await pastQuest.isDisabled(), true);
    await page.reload();
    await todayQuest.click();
    await dialog.getByLabel('일퀘 완료', { exact: true }).check();
    await dialog.getByRole('button', { name: '삭제' }).click();
    assert.doesNotMatch(await todayQuest.innerText(), /일퀘 완료/);
    assert.match(await todayQuest.innerText(), /화폐전쟁.*완료/);
    await page.getByRole('link', { name: '과금 내역', exact: true }).click();
    await page.getByRole('heading', { name: '내 과금 내역' }).waitFor();
    await page.getByRole('button', { name: '게임 설정' }).click();
    await dialog.getByLabel('플레이 상태').selectOption('플레이 종료');
    await save();
    await money('₩12,000', '.metrics div:last-child');
    await page.locator('main').getByText('플레이 종료', { exact: true }).waitFor();

    await menu.getByRole('link', { name: '과금 관리' }).click();
    const transaction = page.locator('.entry-list li', { hasText: '<테스트 패스>' });
    await transaction.getByRole('button', { name: '수정' }).click();
    await dialog.getByLabel('금액 (원)').fill('18000');
    await dialog.getByLabel('구매 유형').selectOption('시즌패스');
    await save();
    await money('₩15,000', '.metrics div:last-child');
    await page.locator('[data-ledger=type]').selectOption('시즌패스');
    assert.equal(await page.locator('.entry-list li').count(), 1);
    await page.getByRole('button', { name: '초기화' }).click();
    await page.locator('.entry-list li', { hasText: '부분 환불' }).getByRole('button', { name: '삭제' }).click();
    await dialog.getByRole('button', { name: '삭제' }).click();
    await money('₩18,000', '.metrics div:last-child');
    await page.reload();
    await transaction.waitFor();
    assert.equal(await page.locator('.entry-list li').count(), 1);

    await page.getByRole('searchbox').clear();
    await menu.getByRole('link', { name: '홈', exact: true }).click();
    await money('₩18,000', '.wallet .amount');
    assert.equal(await page.locator('.home-games .game').count(), 2);
    assert.ok(await page.locator('.entry-list .entry-game').count() >= 1);
    if (captures) {
      await mkdir(captures, { recursive: true });
      await page.screenshot({ path: captures + '/home.png', fullPage: true });
    }
    await menu.getByRole('link', { name: '캘린더', exact: true }).click();
    await page.getByRole('heading', { name: '과금 캘린더' }).waitFor();
    await page.getByRole('button', { name: '이전 달' }).click();
    const chosen = page.locator('[data-date$="-15"]');
    const date = await chosen.getAttribute('data-date');
    await chosen.click();
    await page.getByRole('button', { name: '선택한 날에 과금 추가' }).click();
    assert.equal(await dialog.getByLabel('결제·환불일').inputValue(), date);
    await dialog.getByLabel('상품명').fill('달력 결제');
    await dialog.getByLabel('금액 (원)').fill('2000');
    await save();
    await page.locator('.entry-list').getByText('달력 결제').waitFor();
    await page.locator('.calendar-detail-game').getByRole('heading', { name: '붕괴: 스타레일' }).waitFor();
    assert.match(await chosen.getAttribute('aria-label'), /결제 1건, 총결제 ₩2,000/);
    await page.getByRole('button', { name: '수정' }).click();
    await dialog.getByLabel('거래 구분').selectOption('refund');
    await save();
    assert.match(await chosen.getAttribute('aria-label'), /결제 0건, 총결제 ₩0, 환불 ₩2,000/);
    await page.locator('[data-calendar-game]').selectOption({ label: '직접 등록 게임' });
    assert.match(await chosen.getAttribute('aria-label'), /환불 ₩0/);
    await page.locator('[data-calendar-game]').selectOption('');
    if (captures) await page.screenshot({ path: captures + '/calendar.png', fullPage: true });
    await page.getByRole('button', { name: '삭제', exact: true }).click();
    await dialog.getByRole('button', { name: '삭제' }).click();
    assert.match(await chosen.getAttribute('aria-label'), /환불 ₩0/);
    await page.getByRole('button', { name: '다음 달' }).click();
    await page.getByRole('button', { name: '오늘', exact: true }).click();
    assert.equal(await page.locator('[aria-current=date]').getAttribute('aria-pressed'), 'true');
    await menu.getByRole('link', { name: '내 게임' }).click();
    await page.locator('main').getByRole('link', { name: /붕괴: 스타레일/ }).click();
    assert.equal(await page.getByRole('link', { name: '상품 비교' }).count(), 0);
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.waitForFunction(() => document.documentElement.dataset.theme === 'light');
    await page.getByRole('button', { name: '다크 모드로 전환' }).click();
    await page.reload();
    await page.getByRole('button', { name: '화이트 모드로 전환' }).waitFor();
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
    await page.getByRole('button', { name: '화이트 모드로 전환' }).click();
    await page.setViewportSize({ width: 390, height: 844 });
    for (const name of ['홈', '내 게임', '게임 정보', '과금 관리', '캘린더']) {
      await menu.getByRole('link', { name, exact: true }).click();
      await menu.getByRole("link", { name, exact: true }).and(menu.locator("[aria-current=page]")).waitFor();
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth === document.documentElement.clientWidth), name);
    }
    if (captures) await page.screenshot({ path: captures + '/mobile.png', fullPage: true });
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});

test('기록을 JSON 백업으로 내보내고 다른 상태에서 복원한다', async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const game = { id: 'g', catalogId: '', name: '백업 게임', status: '플레이 중', createdAt: '', updatedAt: '' };
    const entry = { id: 'e', gameId: 'g', date: '2026-11-03', name: '백업 결제', kind: 'payment', type: '월정액',
      platform: 'Steam', amount: 7700, createdAt: '', updatedAt: '' };
    await page.goto(baseURL);
    await page.evaluate(saved => localStorage.setItem('game-wallet', JSON.stringify(saved)),
      { schemaVersion: 2, userGames: [game], transactions: [entry], products: [] });
    await page.reload();
    const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: '백업 내보내기' }).click()]);
    assert.match(download.suggestedFilename(), /^gamewallet-backup-\d{4}-\d{2}-\d{2}\.json$/);
    const file = await download.path();
    const backup = JSON.parse(require('node:fs').readFileSync(file, 'utf8'));
    assert.equal(backup.data.transactions[0].name, '백업 결제');

    await page.evaluate(() => localStorage.clear());
    await page.reload();
    const dialog = page.getByRole('dialog');
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: '백업 가져오기' }).click();
    await (await chooser).setFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{') });
    await page.locator('#storage-warning').getByText('백업 파일이 올바른 JSON 형식이 아닙니다.').waitFor();
    const second = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: '백업 가져오기' }).click();
    await (await second).setFiles(file);
    await dialog.getByText('게임 1개, 과금 기록 1건').waitFor();
    await dialog.getByRole('button', { name: '복원' }).click();
    await page.getByRole('navigation').getByRole('link', { name: '과금 관리', exact: true }).click();
    await page.locator('.entry-list').getByText('백업 결제').waitFor();
    assert.equal(await page.locator('#storage-warning').isHidden(), true);
    await page.reload();
    await page.locator('.entry-list').getByText('백업 결제').waitFor();
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});

test('손상된 저장 기록은 원본을 내보내고 확인 후 초기화할 수 있다', async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  try {
    const page = await browser.newPage({ acceptDownloads: true });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(baseURL);
    const broken = '{"schemaVersion":2,"userGames":[';
    await page.evaluate(raw => localStorage.setItem('game-wallet', raw), broken);
    await page.reload();
    const warning = page.locator('#storage-warning');
    await warning.getByText('손상되어').waitFor();
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      warning.getByRole('button', { name: '원본 데이터 내보내기' }).click(),
    ]);
    assert.match(download.suggestedFilename(), /^game-wallet-backup-\d{4}-\d{2}-\d{2}\.txt$/);
    const chunks = [];
    for await (const chunk of await download.createReadStream()) chunks.push(chunk);
    assert.equal(Buffer.concat(chunks).toString('utf8'), broken);

    await warning.getByRole('button', { name: '초기화', exact: true }).click();
    await warning.getByRole('button', { name: '취소' }).click();
    assert.equal(await page.evaluate(() => localStorage.getItem('game-wallet')), broken);
    await warning.getByRole('button', { name: '초기화', exact: true }).click();
    await warning.getByRole('button', { name: '초기화 확인' }).click();
    await warning.waitFor({ state: 'hidden' });
    assert.equal(await page.evaluate(() => localStorage.getItem('game-wallet')), null);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});

test('기록이 없는 게임만 확인 후 삭제하고 기록이 있으면 플레이 종료를 안내한다', async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(baseURL);
    const dialog = page.getByRole('dialog');
    const save = () => dialog.getByRole('button', { name: '저장' }).click();
    const menu = page.getByRole('navigation');
    const addGame = async name => {
      await page.getByRole('button', { name: '게임 추가' }).click();
      await dialog.getByLabel('게임 이름').fill(name);
      await save();
    };
    const openDelete = async name => {
      await menu.getByRole('link', { name: '내 게임' }).click();
      await page.getByRole('link', { name: new RegExp(name) }).click();
      await page.getByRole('button', { name: '게임 설정' }).click();
      await dialog.getByRole('button', { name: '게임 삭제' }).click();
      await dialog.getByRole('heading', { name: '게임 삭제' }).waitFor();
    };
    await menu.getByRole('link', { name: '내 게임' }).click();
    await addGame('기록 있는 게임');
    await addGame('잘못 등록한 게임');
    await page.locator('.library-card', { hasText: '기록 있는 게임' }).getByRole('button', { name: '과금 기록 추가' }).click();
    await dialog.getByLabel('상품명').fill('보존 결제');
    await dialog.getByLabel('금액 (원)').fill('5000');
    await save();
    await page.getByRole('link', { name: /기록 있는 게임/ }).click();
    await page.locator('[data-quest=daily]').click();
    await page.locator('[data-quest=daily][aria-pressed=true]').waitFor();

    await openDelete('기록 있는 게임');
    const notice = await dialog.innerText();
    assert.match(notice, /삭제할 수 없습니다/);
    assert.match(notice, /과금 기록 1건 \(순지출 ₩5,000\)/);
    assert.match(notice, /퀘스트 완료 기록 1건/);
    assert.match(notice, /플레이 종료/);
    assert.equal(await dialog.getByRole('button', { name: '삭제', exact: true }).count(), 0);
    await dialog.getByRole('button', { name: '닫기' }).click();
    assert.equal(await page.getByRole('heading', { name: '기록 있는 게임' }).count(), 1);

    await page.goto(baseURL + '#calendar');
    await page.locator('[data-calendar-game]').selectOption({ label: '잘못 등록한 게임' });
    await openDelete('잘못 등록한 게임');
    assert.match(await dialog.innerText(), /기록이 없습니다/);
    await dialog.getByRole('button', { name: '취소' }).click();
    assert.equal(await page.getByRole('heading', { name: '잘못 등록한 게임' }).count(), 1);
    await page.getByRole('button', { name: '게임 설정' }).click();
    await dialog.getByRole('button', { name: '게임 삭제' }).click();
    await dialog.getByRole('button', { name: '삭제', exact: true }).click();
    await page.getByRole('heading', { name: '내 게임' }).waitFor();
    assert.equal(new URL(page.url()).hash, '#library');
    await page.reload();
    assert.equal(await page.locator('#storage-warning').isHidden(), true);
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('game-wallet')));
    assert.deepEqual(stored.userGames.map(game => game.name), ['기록 있는 게임']);
    assert.deepEqual(stored.transactions.map(entry => entry.name), ['보존 결제']);
    assert.equal(stored.userGames[0].dailyChecks.length, 1);
    await menu.getByRole('link', { name: '캘린더', exact: true }).click();
    assert.equal(await page.locator('[data-calendar-game]').inputValue(), '');
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});

test('월 예산을 설정하고 결제 입력 중 초과 경고, 통계 그래프, 위시리스트 구매 기록을 처리한다', async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(baseURL);
    const today = await page.evaluate(() => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(v => String(v).padStart(2, '0')).join('-'); });
    const game = { id: 'g', catalogId: '', name: '예산 게임', status: '플레이 중', createdAt: '', updatedAt: '' };
    const entry = { id: 'e', gameId: 'g', date: today, name: '이번 달 결제', kind: 'payment', type: '재화 충전', platform: 'Steam', amount: 40000, createdAt: '', updatedAt: '' };
    await page.evaluate(saved => localStorage.setItem('game-wallet', JSON.stringify(saved)), { schemaVersion: 2, userGames: [game], transactions: [entry], products: [] });
    await page.goto(baseURL + '#spending');
    await page.reload();
    const dialog = page.getByRole('dialog');
    await page.getByRole('button', { name: '예산 설정' }).click();
    await dialog.getByLabel('전체 월 예산 (원)').fill('50000');
    await dialog.getByLabel('예산 게임').fill('45000');
    await dialog.getByRole('button', { name: '저장' }).click();
    await page.locator('.budget-line', { hasText: '전체' }).getByText('주의 80%').waitFor();
    await page.getByText('예산의 80% 이상을 썼어요').waitFor();

    await page.getByRole('button', { name: '과금 기록 추가' }).first().click();
    await dialog.getByLabel('금액 (원)').fill('20000');
    assert.match(await dialog.locator('[data-budget-preview]').innerText(), /전체 예산을 ₩10,000 초과/);
    await dialog.getByLabel('거래 구분').selectOption('refund');
    await dialog.locator('[data-budget-preview]').getByText(/전체 예산 40%/).waitFor();
    await dialog.getByRole('button', { name: '취소' }).click();

    await page.getByRole('link', { name: '통계', exact: true }).click();
    await page.getByRole('heading', { name: '월별 순지출' }).waitFor();
    assert.equal(await page.locator('.month-bar').count(), 12);
    assert.match(await page.locator('.month-bar.current').getAttribute('aria-label'), /순지출 ₩40,000/);
    await page.locator('.game-chart').getByText('예산 게임').waitFor();

    await page.getByRole('link', { name: '위시리스트', exact: true }).click();
    await page.getByRole('button', { name: '위시 추가' }).click();
    await dialog.getByLabel('이름').fill('다음 픽업 캐릭터');
    await dialog.getByLabel('종류').selectOption('픽업 캐릭터');
    await dialog.getByLabel('출시·구매 예정일 (선택)').fill(today);
    await dialog.getByLabel('예상 가격 (원, 선택)').fill('15000');
    await dialog.getByRole('button', { name: '저장' }).click();
    const wish = page.locator('.wish-item', { hasText: '다음 픽업 캐릭터' });
    await wish.getByText('D-Day').waitFor();
    await page.getByRole('navigation').getByRole('link', { name: '홈', exact: true }).click();
    await page.getByRole('heading', { name: '다가오는 위시리스트' }).waitFor();
    await page.locator('.budget-panel').getByText(/위시리스트 예정 ₩15,000/).first().waitFor();

    await page.goto(baseURL + '#spending/wishlist');
    await wish.getByRole('button', { name: '구매 기록' }).click();
    assert.equal(await dialog.getByLabel('상품명').inputValue(), '다음 픽업 캐릭터');
    assert.equal(await dialog.getByLabel('금액 (원)').inputValue(), '15000');
    await dialog.getByRole('button', { name: '저장' }).click();
    await page.getByText('아직 담아 둔 항목이 없습니다').waitFor();
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('game-wallet')));
    assert.deepEqual(stored.budgets, { total: 50000, games: { g: 45000 } });
    assert.deepEqual(stored.wishlist, []);
    assert.equal(stored.transactions.find(item => item.name === '다음 픽업 캐릭터').amount, 15000);
    assert.equal('wishId' in stored.transactions[1], false);
    await page.setViewportSize({ width: 390, height: 844 });
    for (const hash of ['#spending', '#spending/stats', '#spending/wishlist']) {
      await page.goto(baseURL + hash);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth === document.documentElement.clientWidth), hash);
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});

test('정기 결제를 등록하면 결제 3일 전부터 알림을 띄우고 결제일에 과금 기록을 자동으로 남긴다', async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.clock.install({ time: new Date('2026-12-05T10:00:00') });
    await page.goto(baseURL);
    const game = { id: 'g', catalogId: '', name: '구독 게임', status: '플레이 중', createdAt: '', updatedAt: '' };
    await page.evaluate(saved => localStorage.setItem('game-wallet', JSON.stringify(saved)),
      { schemaVersion: 2, userGames: [game, { ...game, id: 'gs', catalogId: 'genshin', name: '' }], transactions: [], products: [], budgets: { total: 10000 } });
    await page.goto(baseURL + '#spending/subscriptions');
    await page.reload();
    const dialog = page.getByRole('dialog');
    // 목록에서 고르면 이름·금액이 자동으로 채워진다.
    await page.getByRole('button', { name: '정기 결제 추가' }).click();
    await dialog.locator('select[name=gameId]').selectOption('gs');
    await dialog.getByLabel('상품 목록').selectOption({ label: '공월 축복 · ₩6,800 · 월정액' });
    assert.equal(await dialog.getByLabel('상품명').inputValue(), '공월 축복');
    assert.equal(await dialog.getByLabel('금액 (원)').inputValue(), '6800');
    await dialog.getByLabel('상품 목록').selectOption({ label: '진주 기행 · ₩14,000 · 시즌패스' });
    assert.equal(await dialog.getByLabel('구매 유형').inputValue(), '시즌패스');
    assert.equal(await dialog.getByLabel('금액 (원)').inputValue(), '14000');
    await dialog.locator('select[name=gameId]').selectOption('g');
    assert.equal(await dialog.getByLabel('상품명').inputValue(), '');
    assert.ok(await dialog.getByLabel('상품 목록').isDisabled());
    await dialog.getByRole('button', { name: '취소' }).click();
    await page.getByRole('button', { name: '정기 결제 추가' }).click();
    await dialog.getByLabel('상품명').fill('월정액 패스');
    await dialog.getByLabel('금액 (원)').fill('9900');
    await dialog.getByLabel('첫 결제일').fill('2026-12-09');
    await dialog.getByRole('button', { name: '저장' }).click();
    const item = page.locator('.subscription-list li', { hasText: '월정액 패스' });
    await item.getByText('D-4').waitFor();
    assert.equal(await page.locator('.subscription-alert').count(), 0); // 4일 남음: 아직 알림 없음

    await page.clock.setSystemTime(new Date('2026-12-06T09:00:00'));
    await page.goto(baseURL + '#home');
    await page.reload();
    const alert = page.locator('.subscription-alert');
    await alert.getByText('D-3').waitFor();
    await alert.getByText(/3일 남음/).waitFor();
    await alert.getByText(/결제되면 전체 예산의 99%/).waitFor();
    await page.locator('.budget-panel').getByText(/정기 결제 예정 ₩9,900/).waitFor();
    // 게임 퀘스트·일퀘 달력 화면에서는 등록 버튼 없이 남은 기간만 보여 준다.
    await page.goto(baseURL + '#my-game/g/quests');
    const strip = page.locator('.game-subscriptions');
    await strip.getByText('D-3').waitFor();
    await strip.getByText(/3일 남음/).waitFor();
    assert.equal(await strip.getByRole('button').count(), 0);
    await page.goto(baseURL + '#my-game/g/quest-calendar');
    await page.locator('.quest-day-due').getByText('정기 결제 D-3 · ₩9,900').waitFor();
    await strip.getByText('D-3').waitFor();
    await page.goto(baseURL + '#home');

    await page.clock.setSystemTime(new Date('2026-12-09T08:00:00'));
    await page.reload();
    await alert.getByText('D-Day').waitFor();
    await alert.getByText(/1건\(₩9,900\)을 과금 기록에 자동으로/).waitFor();
    await page.goto(baseURL + '#spending');
    await page.locator('.entry-list li', { hasText: '월정액 패스' }).getByText('정기 결제 자동').waitFor();
    await page.reload();
    let stored = await page.evaluate(() => JSON.parse(localStorage.getItem('game-wallet')));
    assert.equal(stored.transactions.length, 1);
    assert.equal(stored.transactions[0].date, '2026-12-09');
    assert.equal(stored.subscriptions[0].recordedUntil, '2026-12-09');

    // 한 달 넘게 안 열었다면 밀린 결제일을 모두 기록한다.
    await page.clock.setSystemTime(new Date('2027-02-10T08:00:00'));
    await page.reload();
    stored = await page.evaluate(() => JSON.parse(localStorage.getItem('game-wallet')));
    assert.deepEqual(stored.transactions.map(entry => entry.date).sort(), ['2026-12-09', '2027-01-09', '2027-02-09']);
    // 게임 삭제는 정기 결제가 남아 있으면 막는다.
    await page.goto(baseURL + '#spending/subscriptions');
    await page.locator('.subscription-list li', { hasText: '월정액 패스' }).getByRole('button', { name: '삭제' }).click();
    await dialog.getByRole('button', { name: '삭제' }).click();
    await page.getByText('아직 등록한 정기 결제가 없습니다').waitFor();
    stored = await page.evaluate(() => JSON.parse(localStorage.getItem('game-wallet')));
    assert.equal(stored.transactions.length, 3);
    assert.equal('subscriptions' in stored, false);
    await page.setViewportSize({ width: 390, height: 844 });
    for (const hash of ['#home', '#spending/subscriptions']) {
      await page.goto(baseURL + hash);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth === document.documentElement.clientWidth), hash);
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});
