import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();

import { spawnSync } from 'node:child_process';

if (!process.env.DATABASE_URL) {
  console.log('[mikoAMD] DATABASE_URL belum diisi. Build tanpa sinkronisasi database; login akun akan tetap nonaktif.');
  process.exit(0);
}

const result = spawnSync('npx', ['prisma', 'db', 'push', '--skip-generate'], {
  stdio: 'inherit',
  env: process.env,
  shell: process.platform === 'win32',
});

if (result.status !== 0) {
  process.exit(result.status ?? 1);
}