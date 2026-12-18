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
        assert.deepEqual(params(translated), params(value), name);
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
