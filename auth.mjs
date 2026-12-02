import { hasRecords } from './storage.mjs';

// 로그인 기능의 틀입니다. 실제 로그인 서비스(Firebase, Supabase 등)는 아직 정하지 않았으므로
// 아래 "로그인 서비스 약속"만 지키면 어떤 서비스든 끼워 넣을 수 있게 만들었습니다.
//
// 로그인 서비스 약속 (provider)
//   id, label            서비스 이름
//   ready                실제로 로그인할 수 있으면 true
//   methods              지원하는 방식: 'google', 'email' 중 일부
//   restore()            예전에 로그인한 사용자가 있으면 돌려줌 (없으면 null)
//   signIn(method, form) 로그인 후 사용자 { id, name, email } 를 돌려줌
//   signUp(form)         이메일 가입 후 사용자를 돌려줌
//   signOut()            로그아웃
//   loadRecords(user)    계정에 저장된 기록 (없으면 null)
//   saveRecords(user, state) 계정에 기록 저장
// 모든 함수는 Promise를 돌려줍니다.

const sessionKey = 'game-wallet-test-session';
const accountsKey = 'game-wallet-test-accounts';
const cloudKey = id => 'game-wallet-test-cloud:' + id;

export const loginMethods = { google: '구글로 로그인', email: '이메일로 로그인' };

export function userLabel(user) {
  return user?.name || user?.email || '내 계정';
}

export function validEmailForm(form) {
  const email = String(form?.email || '').trim().toLowerCase();
  const password = String(form?.password || '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('이메일 주소를 확인하세요.');
  if (password.length < 6) throw new Error('비밀번호는 6자 이상 입력하세요.');
  return { email, password };
}

// 처음 로그인할 때 이 기기 기록과 계정 기록을 어떻게 합칠지 정합니다.
//   'empty'      둘 다 비어 있음 → 새로 시작
//   'account'    계정에만 기록 → 계정 기록 사용
//   'move'       이 기기에만 기록 → 계정으로 옮길지 묻기
//   'choose'     둘 다 기록 → 어느 쪽을 쓸지 묻기
export function migrationPlan(deviceState, accountState) {
  const device = hasRecords(deviceState);
  const account = hasRecords(accountState);
  if (device && account) return 'choose';
  if (device) return 'move';
  if (account) return 'account';
  return 'empty';
}

export function recordSummary(state) {
  const count = value => Array.isArray(value) ? value.length : 0;
  return `게임 ${count(state?.userGames)}개, 과금 기록 ${count(state?.transactions)}건`;
}

// 아직 서비스를 정하지 않았을 때 쓰는 자리 표시용 서비스입니다. 로그인 버튼은 "준비 중"으로 보입니다.
export function pendingProvider() {
  const notReady = () => Promise.reject(new Error('로그인 방식은 준비 중입니다. 지금은 이 브라우저에 저장됩니다.'));
  return {
    id: 'pending', label: '준비 중', ready: false, methods: ['google', 'email'],
    restore: () => Promise.resolve(null), signIn: notReady, signUp: notReady,
    signOut: () => Promise.resolve(), loadRecords: () => Promise.resolve(null), saveRecords: notReady,
  };
}

// 체험용 서비스: 진짜 서버 대신 이 브라우저 안에 "가짜 계정"과 "가짜 온라인 저장소"를 만듭니다.
// 주소 끝에 ?login=test 를 붙였을 때만 켜지며, 화면 흐름을 확인하는 용도입니다.
export function testProvider(storage = globalThis.localStorage) {
  const read = (name, fallback) => {
    const raw = storage.getItem(name);
    return raw === null ? fallback : JSON.parse(raw);
  };
  const remember = user => {
    storage.setItem(sessionKey, JSON.stringify(user));
    return user;
  };
  return {
    id: 'test', label: '체험용 로그인', ready: true, methods: ['google', 'email'],
    async restore() {
      return read(sessionKey, null);
    },
    async signIn(method, form) {
      if (method === 'google') return remember({ id: 'test-google', name: '체험 사용자', email: 'test@example.com' });
      const { email, password } = validEmailForm(form);
      const account = read(accountsKey, {})[email];
      if (!account || account.password !== password) throw new Error('이메일 또는 비밀번호가 맞지 않습니다.');
      return remember({ id: account.id, name: '', email });
    },
    async signUp(form) {
      const { email, password } = validEmailForm(form);
      const accounts = read(accountsKey, {});
      if (accounts[email]) throw new Error('이미 가입된 이메일입니다. 로그인하세요.');
      accounts[email] = { id: 'test-' + Object.keys(accounts).length + '-' + email.replace(/[^a-z0-9]/g, ''), password };
      storage.setItem(accountsKey, JSON.stringify(accounts));
      return remember({ id: accounts[email].id, name: '', email });
    },
    async signOut() {
      storage.removeItem(sessionKey);
    },
    async loadRecords(user) {
      return read(cloudKey(user.id), null);
    },
    async saveRecords(user, state) {
      storage.setItem(cloudKey(user.id), JSON.stringify(state));
    },
  };
}

export function chooseProvider(search = '') {
  return new URLSearchParams(search).get('login') === 'test' ? testProvider() : pendingProvider();
}
