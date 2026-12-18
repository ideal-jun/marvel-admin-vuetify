import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { execute, plan } from './real/batch';

const local = 'http://127.0.0.1:9527';
const remote = 'https://example.org';

test('批量回归默认只读，写入需显式开启且仅允许本地地址', () => {
  assert.deepEqual(plan(['batch'], remote), ['management', 'layout', 'recovery']);
  assert.deepEqual(plan(['batch', '--write', '--revive'], local), [
    'management',
    'layout',
    'recovery',
    'crud',
    'workflow',
    'timer',
    'permissions',
    'files'
  ]);
  for (const args of [
    ['batch', '--write'],
    ['crud'],
    ['permissions'],
    ['files'],
    ['workflow'],
    ['timer', '--revive']
  ]) {
    assert.throws(() => plan(args, remote), /本地测试站点/);
  }
  assert.deepEqual(plan(['layout', '--update'], local), ['layout']);
  for (const args of [['batch', '--revive'], ['batch', '--update'], ['management', '--write'], ['../crud']]) {
    assert.throws(() => plan(args, local));
  }
});

for (const fail of [false, true]) {
  test(fail ? '执行失败时保留通过项，跳过后续写入，报告不保存原始异常' : '按计划串行执行并关联每项报告', async t => {
    const root = mkdtempSync(join(tmpdir(), 'marvel-batch-'));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    const calls: string[] = [];
    const run = execute(
      ['management', 'layout', 'crud'],
      async (suite, report) => {
        calls.push(suite);
        await Promise.resolve();
        assert.equal(calls.at(-1), suite);
        report.pass('检查');
        if (fail && suite === 'layout') throw Error('private-value');
      },
      root
    );
    if (fail) await assert.rejects(run, /private-value/);
    else await run;
    assert.deepEqual(calls, fail ? ['management', 'layout'] : ['management', 'layout', 'crud']);
    const folder = join(root, readdirSync(root)[0]);
    function read(file: string) {
      const text = readFileSync(join(folder, file), 'utf8');
      assert.doesNotMatch(text, /private-value/);
      return JSON.parse(text);
    }
    const summary = read('summary.json');
    assert.equal(summary.passed, !fail);
    assert.deepEqual(
      summary.entries.map((e: { status: string }) => e.status),
      fail ? ['passed', 'failed', 'skipped'] : ['passed', 'passed', 'passed']
    );
    for (const item of summary.entries) {
      if (item.status === 'skipped') assert.equal(item.report, undefined);
      else {
        const report = read(item.report);
        assert.equal(report.suite, item.suite);
        assert.equal(report.passed, item.status === 'passed');
        assert.equal(item.checks, 1);
      }
    }
  });
}
