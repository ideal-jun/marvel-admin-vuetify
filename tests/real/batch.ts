import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { RunReport } from './report';

const readOnly = ['management', 'layout', 'recovery'] as const;
const writes = ['crud', 'workflow', 'timer', 'permissions', 'files'] as const;
export type Suite = (typeof readOnly)[number] | (typeof writes)[number];

export function plan(args: string[], url: string): Suite[] {
  const [command, ...flags] = args;
  const allowed: Record<string, string[]> = {
    batch: ['--write', '--revive'],
    layout: ['--update'],
    timer: ['--revive']
  };
  const suites = [...readOnly, ...writes];
  assert.ok(command === 'batch' || suites.some(s => s === command), '未知回归命令');
  assert.ok(
    flags.every(flag => allowed[command]?.includes(flag)),
    '回归参数不支持'
  );
  const write = flags.includes('--write');
  if (command === 'batch') assert.ok(write || !flags.includes('--revive'), '恢复测试需同时指定 --write');
  const selected = command === 'batch' ? (write ? suites : [...readOnly]) : suites.filter(s => s === command);
  if (writes.some(s => selected.includes(s))) {
    assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(new URL(url).hostname), '写入回归仅支持本地测试站点');
  }
  return selected;
}

interface Entry {
  suite: Suite;
  status: 'pending' | 'running' | 'passed' | 'failed' | 'skipped';
  report?: string;
  durationMs?: number;
  checks?: number;
}

export async function execute(
  suites: Suite[],
  run: (suite: Suite, report: RunReport) => Promise<void>,
  root = 'test-results'
) {
  const entries: Entry[] = suites.map(suite => ({ suite, status: 'pending' }));
  mkdirSync(root, { recursive: true, mode: 0o700 });
  const folder = entries.length > 1 ? mkdtempSync(join(root, 'batch-' + Date.now() + '-')) : root;
  function save() {
    if (entries.length === 1) return;
    const passed = entries.every(e => e.status === 'passed');
    writeFileSync(join(folder, 'summary.json'), JSON.stringify({ passed, entries }, null, 2) + '\n', { mode: 0o600 });
  }
  if (entries.length > 1) console.log('汇总报告', join(folder, 'summary.json'));
  for (const entry of entries) {
    const report = new RunReport(entry.suite, folder);
    entry.report = relative(folder, join(report.folder, 'report.json'));
    entry.status = 'running';
    save();
    try {
      await run(entry.suite, report);
      entry.status = 'passed';
    } catch (error) {
      entry.status = 'failed';
      for (const rest of entries) if (rest.status === 'pending') rest.status = 'skipped';
      throw error;
    } finally {
      const result = report.finish(entry.status === 'passed');
      entry.durationMs = result.durationMs;
      entry.checks = result.checks.length;
      save();
      if (entry.status === 'failed' || entry === entries.at(-1)) console.table(entries);
    }
  }
}
