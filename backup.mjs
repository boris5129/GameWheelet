const app = 'game-wallet';
const maxSize = 5 * 1024 * 1024;

export const backupFileName = date => `gamewallet-backup-${date}.json`;

export function createBackup(state, exportedAt = new Date().toISOString()) {
  return JSON.stringify({ app, backupVersion: 1, exportedAt, data: state }, null, 2);
}

export function parseBackup(text) {
  if (typeof text !== 'string' || text.length > maxSize) throw new Error('백업 파일이 너무 크거나 읽을 수 없습니다.');
  let backup;
  try {
    backup = JSON.parse(text);
  } catch {
    throw new Error('백업 파일이 올바른 JSON 형식이 아닙니다.');
  }
  if (backup?.app !== app || backup.backupVersion !== 1 || typeof backup.data !== 'object' || backup.data === null) {
    throw new Error('겜계부에서 내보낸 백업 파일이 아닙니다.');
  }
  return { exportedAt: typeof backup.exportedAt === 'string' ? backup.exportedAt : '', data: backup.data };
}
