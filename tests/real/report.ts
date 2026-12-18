import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from 'playwright-core';

export class RunReport {
  readonly folder: string;
  private readonly started = Date.now();
  private readonly checks: string[] = [];
  private readonly images: string[] = [];
  constructor(
    private readonly suite: string,
    root = 'test-results'
  ) {
    mkdirSync(root, { recursive: true, mode: 0o700 });
    this.folder = mkdtempSync(join(root, suite + '-' + this.started + '-'));
    console.log('回归报告', this.folder);
  }
  pass(check: string) {
    this.checks.push(check);
    console.log('通过', check);
  }
  async capture(page: Page) {
    if (page.isClosed() || new URL(page.url()).pathname.endsWith('/login')) return;
    const file = 'failure-' + (this.images.length + 1) + '.png';
    try {
      await page.screenshot({ path: join(this.folder, file), timeout: 5000, mask: [page.locator('input,textarea')] });
      this.images.push(file);
    } catch {
      console.warn('无法保存失败截图');
    }
  }
  finish(passed: boolean) {
    // 错误堆栈可能包含表单值，详情只保留在运行终端。
    const result = {
      suite: this.suite,
      passed,
      startedAt: new Date(this.started).toISOString(),
      durationMs: Date.now() - this.started,
      checks: this.checks,
      images: this.images
    };
    writeFileSync(join(this.folder, 'report.json'), JSON.stringify(result, null, 2) + '\n', { mode: 0o600 });
    return result;
  }
}
