import assert from 'node:assert/strict';
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import type { Page } from 'playwright-core';

// 只处理后端生成的用户工作簿，保留模板原有样式、数据校验和隐藏工作表。
export async function userWorkbook(page: Page, file: Buffer, tag?: string) {
  const files = unzipSync(file);
  const path = 'xl/worksheets/sheet1.xml';
  assert.ok(files[path], '缺少用户数据工作表');
  const shared = files['xl/sharedStrings.xml'];
  const result = await page.evaluate(
    ({ sheet, strings, account }) => {
      const parser = new DOMParser();
      const xml = parser.parseFromString(sheet, 'application/xml');
      const values = strings
        ? Array.from(parser.parseFromString(strings, 'application/xml').querySelectorAll('si'), el => el.textContent)
        : [];
      const rows = Array.from(xml.querySelectorAll('sheetData > row'), row => {
        const cells: Record<string, string> = {};
        for (const cell of row.querySelectorAll('c')) {
          const col = cell.getAttribute('r')!.replace(/\d+$/, '');
          const raw = cell.querySelector('v')?.textContent ?? '';
          const type = cell.getAttribute('t');
          cells[col] =
            type === 's'
              ? (values[Number(raw)] ?? '')
              : type === 'inlineStr'
                ? (cell.querySelector('is')?.textContent ?? '')
                : raw;
        }
        return cells;
      });
      const headers = Object.entries(rows[0] ?? {});
      const names = ['用户账号', '用户昵称', '账号状态'];
      const columns = names.map(name => {
        const match = headers.filter(([, label]) => label === name);
        if (match.length !== 1) throw Error('模板列缺失或重复 ' + name);
        return match[0][0];
      });
      if (!account) return { records: rows.slice(1).map(row => columns.map(col => row[col])) };
      if (rows.length !== 1) throw Error('仅允许向空模板添加测试账号');
      const row = xml.createElementNS(xml.documentElement.namespaceURI, 'row');
      row.setAttribute('r', '2');
      for (const [index, col] of columns.entries()) {
        const cell = xml.createElementNS(row.namespaceURI, 'c');
        cell.setAttribute('r', col + '2');
        cell.setAttribute('t', 'inlineStr');
        const value = xml.createElementNS(row.namespaceURI, 'is');
        const text = xml.createElementNS(row.namespaceURI, 't');
        text.textContent = index === 2 ? '停用' : account;
        value.appendChild(text);
        cell.appendChild(value);
        row.appendChild(cell);
      }
      xml.querySelector('sheetData')!.appendChild(row);
      return { sheet: new XMLSerializer().serializeToString(xml) };
    },
    { sheet: strFromU8(files[path]), strings: shared ? strFromU8(shared) : '', account: tag }
  );
  if (!result.sheet) return { records: result.records };
  files[path] = strToU8(result.sheet);
  return { buffer: Buffer.from(zipSync(files)) };
}
