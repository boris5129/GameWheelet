const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { test } = require('node:test');
const { chromium } = require('playwright');

const baseURL = process.env.GAME_WALLET_URL || pathToFileURL(resolve(__dirname, '../겜계부.html')).href;
const captures = process.env.GAME_WALLET_CAPTURES;

test('로그인 전에는 준비 중으로 보이고, 체험용 로그인으로 기록 옮기기·동기화·로그아웃이 동작한다', async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const dialog = page.getByRole('dialog');
    const account = page.locator('[data-account-open]');

    await page.goto(baseURL);
    await account.click();
    await dialog.getByText('로그인 방식은 준비 중입니다').waitFor();
    assert.equal(await dialog.getByRole('button', { name: '구글로 로그인' }).isDisabled(), true);
    if (captures) await page.screenshot({ path: resolve(captures, '로그인-준비중.png') });
    await dialog.getByRole('button', { name: '로그인 없이 계속 쓰기' }).click();

    // 로그인 없이 게임 하나를 기록해 둔다.
    await page.goto(baseURL + '?login=test#catalog');
    await page.getByRole('link', { name: /붕괴: 스타레일/ }).first().click();
    await page.getByRole('button', { name: '내 게임에 추가' }).click();
    await dialog.getByRole('button', { name: '저장' }).click();
    await page.getByRole('heading', { name: '내 과금 내역' }).waitFor();

    await account.click();
    await dialog.getByLabel('이메일').fill('me@test.com');
    await dialog.getByLabel('비밀번호').fill('secret1');
    if (captures) await page.screenshot({ path: resolve(captures, '로그인-화면.png') });
    await dialog.getByRole('button', { name: '가입하기' }).click();
    await dialog.getByText(/계정으로 옮길까요/).waitFor();
    if (captures) await page.screenshot({ path: resolve(captures, '로그인-기록옮기기.png') });
    await dialog.getByRole('button', { name: '계정으로 옮기기' }).click();
    await page.locator('[data-account-label]', { hasText: 'me@test.com' }).waitFor();
    await page.locator('[data-account-open][data-status=saved]').waitFor();
    const cloud = await page.evaluate(() => Object.keys(localStorage).find(key => key.startsWith('game-wallet-test-cloud:')));
    assert.ok(cloud);
    assert.equal((await page.evaluate(key => JSON.parse(localStorage.getItem(key)), cloud)).userGames.length, 1);

    // 다시 열어도 로그인이 유지되고 계정 기록이 보인다.
    await page.goto(baseURL + '?login=test#library');
    await page.locator('[data-account-label]', { hasText: 'me@test.com' }).waitFor();
    await page.getByText('붕괴: 스타레일').first().waitFor();
    await page.getByText(/me@test.com 계정에 저장됩니다/).waitFor();

    // 로그아웃하면 이 기기 사본은 지워지고 로그인 전 기록으로 돌아간다.
    await account.click();
    await dialog.getByRole('button', { name: '로그아웃' }).click();
    await page.locator('[data-account-label]', { hasText: '로그인' }).waitFor();
    assert.equal(await page.evaluate(() => Object.keys(localStorage).some(key => key.startsWith('game-wallet:account:'))), false);

    // 다른 기기처럼 이 브라우저 기록을 비우고 로그인하면 계정 기록을 바로 받아 온다.
    await page.evaluate(() => localStorage.removeItem('game-wallet'));
    await page.goto(baseURL + '?login=test#library');
    await account.click();
    await dialog.getByLabel('이메일').fill('me@test.com');
    await dialog.getByLabel('비밀번호').fill('secret1');
    await dialog.getByRole('button', { name: '로그인', exact: true }).click();
    await page.locator('[data-account-label]', { hasText: 'me@test.com' }).waitFor();
    await page.getByText('붕괴: 스타레일').first().waitFor();

    await page.setViewportSize({ width: 390, height: 844 });
    await account.click();
    if (captures) await page.screenshot({ path: resolve(captures, '로그인-모바일.png') });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth === document.documentElement.clientWidth));
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});
