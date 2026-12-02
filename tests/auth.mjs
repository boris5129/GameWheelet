import assert from 'node:assert/strict';
import { test } from 'node:test';
import { migrationPlan, pendingProvider, testProvider, validEmailForm } from '../auth.mjs';
import { accountStorageKey } from '../storage.mjs';

const memory = () => {
  const items = new Map();
  return { getItem: key => items.has(key) ? items.get(key) : null, setItem: (key, value) => items.set(key, String(value)), removeItem: key => items.delete(key) };
};
const records = games => ({ schemaVersion: 2, userGames: games.map(id => ({ id })), transactions: [], products: [] });

test('처음 로그인할 때 이 기기와 계정 기록에 따라 옮기기 방법을 정한다', () => {
  assert.equal(migrationPlan(records([]), null), 'empty');
  assert.equal(migrationPlan(records(['a']), null), 'move');
  assert.equal(migrationPlan(records([]), records(['b'])), 'account');
  assert.equal(migrationPlan(records(['a']), records(['b'])), 'choose');
  assert.equal(accountStorageKey(null), 'game-wallet');
  assert.equal(accountStorageKey('u1'), 'game-wallet:account:u1');
});

test('이메일 형식과 비밀번호 길이를 확인한다', () => {
  assert.deepEqual(validEmailForm({ email: ' Me@Test.com ', password: '123456' }), { email: 'me@test.com', password: '123456' });
  assert.throws(() => validEmailForm({ email: 'me', password: '123456' }), /이메일/);
  assert.throws(() => validEmailForm({ email: 'me@test.com', password: '123' }), /6자/);
});

test('체험용 로그인은 가입·로그인·계정 저장·로그아웃을 흉내 낸다', async () => {
  const provider = testProvider(memory());
  assert.equal(await provider.restore(), null);
  const user = await provider.signUp({ email: 'a@b.com', password: 'secret1' });
  await assert.rejects(provider.signUp({ email: 'a@b.com', password: 'secret1' }), /이미 가입/);
  await provider.saveRecords(user, records(['x']));
  await provider.signOut();
  assert.equal(await provider.restore(), null);
  await assert.rejects(provider.signIn('email', { email: 'a@b.com', password: 'wrong12' }), /맞지 않습니다/);
  const again = await provider.signIn('email', { email: 'a@b.com', password: 'secret1' });
  assert.equal(again.id, user.id);
  assert.deepEqual(await provider.loadRecords(again), records(['x']));
  assert.deepEqual(await provider.restore(), again);
});

test('로그인 서비스를 정하기 전에는 로그인이 준비 중으로 막힌다', async () => {
  const provider = pendingProvider();
  assert.equal(provider.ready, false);
  await assert.rejects(provider.signIn('google'), /준비 중/);
});
