import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { execute, plan } from './batch';
import { baseURL, withBrowser } from './session';

const args = process.argv.slice(2);
const suites = plan(args, baseURL);
if (suites.includes('layout') && !args.includes('--update')) {
  assert.ok(existsSync('test-results/baseline'), '请先运行 pnpm test:real:layout --update 建立本地基准');
}
if (args.includes('--revive')) {
  const {
    MARVEL_TIMER_MYSQL_CONFIG: config,
    MARVEL_TIMER_SOCKET: socket,
    MARVEL_TIMER_DATABASE: database
  } = process.env;
  assert.ok(
    config && existsSync(config) && socket && existsSync(socket) && database && /^\w+$/.test(database),
    '请核对测试库、MySQL 配置和本地 socket'
  );
}

await execute(suites, async (suite, report) => {
  const { run } = await import('./' + suite + '.ts');
  await withBrowser(report, run);
});
