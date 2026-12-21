import assert from 'node:assert/strict';
import test from 'node:test';
import { renderNotice } from '../src/utils/notice-markdown';

test('公告渲染标题、强调、列表并保留普通换行', () => {
  const html = renderNotice('## 通知\n\n今天\n**维护**\n\n- 暂停服务');
  assert.match(html, /<h2>通知<\/h2>/);
  assert.match(html, /今天<br>\n<strong>维护<\/strong>/);
  assert.match(html, /<li>暂停服务<\/li>/);
});

test('公告不执行 HTML、不加载图片或生成脚本链接', () => {
  const html = renderNotice('<script>alert(1)</script>\n![图](https://example.org/a) [链接](javascript:alert(1))');
  assert.doesNotMatch(html, /<script|<img|href="javascript:/i);
});
