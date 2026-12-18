import { leaveTypes, leaveInput, leaveTypeLabel, flowStatusLabel } from '../src/views/workflow/modules/runtime';
import { taskOptions } from '../src/views/workflow/modules/operations';
import { statuses, events, timerParams } from '../src/views/workflow/timer/modules/options';
import { defineListPage } from '../src/views/system/modules/list-page';
import { definition, formatCell } from '../src/views/system/modules/resources';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import en from '../src/locales/langs/en-us';
import zh from '../src/locales/langs/zh-cn';
import { $t, getLocale, setLocale } from '../src/locales/core';
import { editorFields } from '../src/views/system/modules/use-editor';

test('中英文词条完整，插值参数保持一致', () => {
  function check(source: object, target: object, path = '') {
    assert.deepEqual(Object.keys(source).sort(), Object.keys(target).sort(), path);
    for (const [key, value] of Object.entries(source)) {
      const name = path + key;
      const translated = Reflect.get(target, key);
      if (typeof value === 'string') {
        assert.ok(typeof translated === 'string' && translated.trim(), name);
        const params = (text: string) => text.match(/\{\w+\}/g)?.sort() ?? [];
        for (const variant of translated.split(' | ')) assert.deepEqual(params(variant), params(value), name);
      } else check(value, translated, name + '.');
    }
  }
  check(zh, en);
});

test('同一用户表单切换语言后使用对应的字段名、校验及确认文案', t => {
  const previous = getLocale();
  t.after(() => setLocale(previous));
  const { field } = editorFields<{ userName: string }>('user', { userName: 'page.manage.user.account' });
  setLocale('zh-CN');
  assert.equal(field('userName').rules[0](''), '请填写用户账号');
  assert.equal($t('page.manage.user.disableQuestion', { name: 'test' }), '确认停用用户 test？');
  setLocale('en-US');
  assert.equal(field('userName').rules[0](''), 'Username is required');
  assert.equal(field('userName').rules[0]('a'.repeat(31)), 'Username must be at most 30 characters');
  assert.equal($t('page.manage.user.disableQuestion', { name: 'test' }), 'Disable user test?');
});

test('切换语言后同一资源的标题、列、选项和校验同步更新，保留业务值', t => {
  const previous = getLocale();
  t.after(() => setLocale(previous));
  const menu = definition('menu');
  const type = menu.filters.find(f => f.key === 'menuType')!;
  const name = menu.display[0];
  const { field } = editorFields<{ menuName: string }>('menu');
  const row = { menuType: 'M', menuName: '系统管理' };
  setLocale('zh-CN');
  assert.equal(menu.title, '菜单');
  assert.equal(name.label, '菜单名称');
  assert.equal(formatCell(type, row), '目录');
  assert.equal(field('menuName').rules[0](''), '请填写菜单名称');
  setLocale('en-US');
  assert.equal(menu.title, 'Menu');
  assert.equal(name.label, 'Menu name');
  assert.equal(formatCell(type, row), 'Folder');
  assert.equal(formatCell(name, row), '系统管理');
  assert.equal(field('menuName').rules[0](''), 'Menu name is required');
});

test('切换语言时自定义管理页同步更新标题、列、筛选项与状态', t => {
  const previous = getLocale();
  t.after(() => setLocale(previous));
  setLocale('zh-CN');
  const page = defineListPage({
    get title() {
      return $t('page.flowDefinition.spel');
    },
    url: '/workflow/spel',
    permission: 'workflow:spel',
    id: 'id',
    fields: {
      status: {
        get label() {
          return $t('page.manage.system.status');
        },
        get choices() {
          return { '0': $t('page.manage.system.normal') };
        }
      }
    },
    columns: ['status'],
    search: ['status']
  });
  assert.equal(page.title, '流程表达式');
  assert.equal(page.display[0].label, '状态');
  assert.equal(formatCell(page.filters[0], { status: '0' }), '正常');
  setLocale('en-US');
  assert.equal(page.title, 'Workflow expression');
  assert.equal(page.display[0].label, 'Status');
  assert.equal(formatCell(page.filters[0], { status: '0' }), 'Active');
});

test('工作流切换语言保留请假类型、审批操作和定时任务筛选值', t => {
  const previous = getLocale();
  t.after(() => setLocale(previous));
  setLocale('zh-CN');
  const options = taskOptions({ buttonList: [{ code: 'transfer', show: true }] }, true);
  const leave = leaveTypes.value.find(item => item.title === '事假')!;
  const timer = () => timerParams({ statuses: [statuses.value[0].value], eventTypes: [events.value[0].value] });
  const query = timer();
  assert.equal(options[0].title, '转办');
  assert.equal(statuses.value[0].title, '待触发');
  assert.equal(flowStatusLabel({ flowStatus: 'waiting', flowStatusName: '审批中' }), '审批中');
  setLocale('en-US');
  assert.equal(options[0].title, 'Transfer');
  assert.equal(options[0].value, 'transferTask');
  assert.deepEqual(timer(), query);
  assert.equal(statuses.value[0].title, 'Waiting');
  assert.equal(events.value[0].title, 'Timer start');
  assert.equal(flowStatusLabel({ flowStatus: 'custom', flowStatusName: '自定义状态' }), '自定义状态');
  const selected = leaveTypes.value.find(item => item.title === 'Personal leave')!;
  assert.equal(selected.value, leave.value);
  const payload = leaveInput({ start: '2026-01-01', end: '2026-01-01', leaveType: selected.value, remark: '' });
  assert.equal(payload?.leaveType, '事假');
  assert.equal(leaveTypeLabel('其他假期'), '其他假期');
  assert.equal($t('page.leave.summary', { type: selected.title, count: 1 }), 'Personal leave · 1 day');
  assert.equal($t('page.leave.summary', { type: selected.title, count: 2 }), 'Personal leave · 2 days');
});
