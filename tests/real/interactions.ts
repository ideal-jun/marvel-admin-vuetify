import assert from 'node:assert/strict';
import type { Locator, Page } from 'playwright-core';

const body = '.pro-table__body';
// 列宽未超出容器时，VXE 在主表渲染勾选框，不创建固定列副本。
const fixed =
  ':is(.vxe-table--fixed-left-wrapper, .vxe-table--viewport-wrapper:not(:has(.vxe-table--fixed-left-wrapper)) .vxe-table--main-wrapper)';
const selectAll = fixed + ' .vxe-header--column .vxe-cell--checkbox';
const button = (root: Locator, name: string) => root.getByRole('button', { name, exact: true });

async function query(page: Page, path: string, action: Locator, num = 1) {
  const [response] = await Promise.all([
    page.waitForResponse(r => new URL(r.url()).pathname.endsWith('/system/' + path + '/list')),
    action.click()
  ]);
  const params = new URL(response.url()).searchParams;
  assert.equal(params.get('pageNum'), String(num));
  assert.equal((await response.json()).code, 200);
  await page.locator(body + '[aria-busy=false]').waitFor();
  return params;
}

export async function pagination(page: Page) {
  const next = page.locator('.pro-table__pagination .v-pagination__next button');
  assert.ok(await next.isEnabled(), '字典类型需至少两页数据');
  const original = page.viewportSize();
  try {
    await page.setViewportSize({ width: 390, height: 844 });
    const toolbar = page.locator('.pro-table__toolbar');
    await button(toolbar, '更多列表操作').click();
    await page.locator('.v-menu:visible').getByText('刷新缓存', { exact: true }).waitFor();
    await page.keyboard.press('Escape');
    const title = await toolbar.locator('.text-section-title').boundingBox();
    const refresh = await button(toolbar, '刷新').boundingBox();
    assert.ok(
      title && refresh && Math.abs(title.y + title.height / 2 - refresh.y - refresh.height / 2) < 2,
      '手机列表标题与刷新按钮应垂直居中对齐'
    );
    const tools = toolbar.locator('.pro-table__tools');
    const actions = await tools.boundingBox();
    assert.ok(actions && actions.y >= refresh.y + refresh.height, '手机列表业务操作应在标题下方');
    assert.ok(
      await tools.evaluate(el => el.scrollWidth <= el.clientWidth && el.clientHeight <= 40),
      '手机工具栏应在一行内'
    );
    await page.setViewportSize({ width: 1024, height: 600 });
    const toggle = page.locator('.v-expansion-panel-title').first();
    await page.locator('.search-form').waitFor({ state: 'hidden' });
    await toggle.click();
    await page.locator('.search-form').waitFor();
    await page.waitForFunction(() => {
      const pager = document.querySelector('.pro-table__pagination')!;
      const card = pager.closest('.v-card')!;
      return pager.getBoundingClientRect().bottom <= card.getBoundingClientRect().bottom + 1;
    });
    const grid = page.locator('.vxe-table--body-inner-wrapper').first();
    await grid.evaluate(el => {
      el.scrollTop = el.scrollHeight;
    });
    await page.waitForFunction(() => document.querySelector('.vxe-table--body-inner-wrapper')!.scrollTop > 0);
    await query(page, 'dict/type', next, 2);
    await page.waitForFunction(() => document.querySelector('.vxe-table--body-inner-wrapper')!.scrollTop === 0);
  } finally {
    if (original) await page.setViewportSize(original);
  }
  await query(page, 'dict/type', button(page.locator('.pro-table__toolbar'), '刷新'), 2);
  await query(page, 'dict/type', page.locator('.search-form button[type=submit]'));
}

export async function menuTree(page: Page) {
  const toolbar = page.locator('.pro-table__toolbar');
  const scroll = page.locator('.vxe-table--body-inner-wrapper').first();
  await button(toolbar, '全部展开').click();
  await page.waitForFunction(() => {
    const el = document.querySelector('.vxe-table--body-inner-wrapper')!;
    return el.scrollHeight > el.clientHeight;
  });
  await page.locator(selectAll).click();
  const count = toolbar
    .locator('.pro-table__danger span')
    .getByText(/（\d+）/)
    .first();
  const selected = async () => Number((await count.innerText()).match(/\d+/)?.[0]);
  const expanded = await selected();
  await scroll.evaluate(el => {
    el.scrollTop = el.scrollHeight;
  });
  await page.waitForFunction(() => {
    const el = document.querySelector('.vxe-table--body-inner-wrapper')!;
    return el.scrollTop > 0 && el.scrollHeight - el.clientHeight - el.scrollTop < 2;
  });
  await button(toolbar, '全部收起').click();
  await page.waitForFunction(n => {
    const text = document.querySelector('.pro-table__danger')?.textContent;
    return Number(text?.match(/\d+/)?.[0]) < n;
  }, expanded);
  const remaining = await selected();
  assert.ok(remaining > 0);
  await page.waitForFunction(
    n => document.querySelectorAll('.vxe-table--main-wrapper tbody tr[rowid]').length === n,
    remaining
  );
}

async function dates(page: Page) {
  const form = page.locator('.search-form');
  const field = form.locator('.search-range');
  const picker = page.locator('.v-date-picker:visible');
  const search = () => query(page, 'user', form.locator('button[type=submit]'));
  const reset = () => query(page, 'user', button(form, '重置'));
  const start = 'params[beginTime]';
  const end = 'params[endTime]';
  const empty = (params: URLSearchParams) => {
    assert.equal(params.has(start), false);
    assert.equal(params.has(end), false);
  };
  const day = (d: number) => picker.locator('[data-v-date$="-' + d + '"]').first();
  async function choose(range: boolean, cancel = false) {
    await field.locator('input').click();
    const from = await day(12).getAttribute('data-v-date');
    const to = range ? await day(15).getAttribute('data-v-date') : from;
    await day(12).click();
    if (range) await day(15).click();
    await button(picker, cancel ? '取消' : '确定').click();
    await picker.waitFor({ state: 'hidden' });
    const params = await search();
    if (cancel) empty(params);
    else {
      assert.equal(params.get(start), from + ' 00:00:00');
      assert.equal(params.get(end), to + ' 23:59:59');
    }
  }
  await choose(true, true);
  await choose(false);
  await field.hover();
  await field.locator('.v-field__clearable .v-icon').click();
  empty(await search());
  await choose(true);
  empty(await reset());
}

export async function userPage(page: Page) {
  const panel = page.locator('.department-panel');
  const heading = panel.locator('.panel-heading');
  const form = page.locator('.search-form');
  const table = page.locator('.pro-table');
  const protectedBox = page.locator(fixed + ' tbody .vxe-cell--checkbox.is--disabled');
  await protectedBox.first().waitFor();
  await page.locator(selectAll).click();
  await page
    .locator(fixed + ' tbody .vxe-cell--checkbox.is--checked')
    .first()
    .waitFor();
  assert.equal(await page.locator(fixed + ' tbody .vxe-cell--checkbox.is--disabled.is--checked').count(), 0);
  await page.locator(selectAll).click();
  const dept = panel.locator('[role=treeitem]:not(.v-list-item--disabled) .v-list-item-title').first();
  const params = await query(page, 'user', dept);
  assert.ok(params.get('deptId'));
  assert.equal((await query(page, 'user', button(form, '重置'))).has('deptId'), false);
  await panel.locator('[aria-selected=true]').waitFor({ state: 'hidden' });
  await dates(page);
  await button(table, '列设置').click();
  const menu = page.locator('.v-menu:visible');
  const column = table.locator('.vxe-cell--title').getByText('部门', { exact: true }).first();
  await menu.getByText('部门', { exact: true }).click();
  await column.waitFor();
  await button(menu, '重置').click();
  await column.waitFor({ state: 'detached' });
  await page.keyboard.press('Escape');
  await heading.click();
  await page.locator('.department-panel.compact').waitFor();
  await heading.click();
  await panel.locator('.tree-viewport').waitFor();
  await resize(page);
}

async function resize(page: Page) {
  const form = page.locator('.search-form');
  const toggle = page.locator('.v-expansion-panel-title').first();
  const tableHeight = async () => (await page.locator(body).boundingBox())!.height;
  const initial = await tableHeight();
  await toggle.click();
  await form.waitFor({ state: 'hidden' });
  await page.waitForFunction(h => document.querySelector('.pro-table__body')!.clientHeight > h + 30, initial);
  await toggle.click();
  await page.waitForFunction(h => Math.abs(document.querySelector('.pro-table__body')!.clientHeight - h) < 2, initial);
  for (const size of [
    { width: 1280, height: 640 },
    { width: 1280, height: 850 },
    { width: 632, height: 850 },
    { width: 1280, height: 720 }
  ]) {
    await page.setViewportSize(size);
    await page.waitForFunction(({ width, height }) => {
      const narrow = width <= 900;
      const panel = document.querySelector('.department-panel')!;
      const rect = document.querySelector('.pro-table__pagination')!.getBoundingClientRect();
      return (
        panel.classList.contains('compact') === narrow &&
        rect.bottom <= height + 1 &&
        rect.bottom > height - 120 &&
        rect.right <= width + 1
      );
    }, size);
    if (size.height === 640) {
      assert.ok((await tableHeight()) < initial);
      await page.waitForFunction(() => {
        const grid = document.querySelector('.vxe-table--body-inner-wrapper')!;
        return grid.scrollHeight > grid.clientHeight;
      });
      const independent = await page.evaluate(() => {
        const grid = document.querySelector('.vxe-table--body-inner-wrapper')!;
        const tree = document.querySelector('.tree-body')!;
        grid.scrollTop = grid.scrollHeight;
        const offset = grid.scrollTop;
        if (!offset || tree.scrollTop !== 0) return false;
        tree.scrollTop = tree.scrollHeight;
        return grid.scrollTop === offset && (tree.scrollHeight === tree.clientHeight || tree.scrollTop > 0);
      });
      assert.ok(independent, '表格与部门树应独立滚动');
    } else if (size.width === 1280) {
      await page.waitForFunction(
        ({ initial: original, tall }) => {
          const actual = document.querySelector('.pro-table__body')!.clientHeight;
          return tall ? actual > original + 100 : Math.abs(actual - original) < 2;
        },
        { initial, tall: size.height > 720 }
      );
    } else {
      const heading = page.locator('.department-panel .panel-heading');
      await heading.click();
      await page.locator('.department-panel:not(.compact) .tree-body').waitFor();
      await heading.click();
      await page.locator('.department-panel.compact').waitFor();
    }
  }
}
