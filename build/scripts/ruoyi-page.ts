import { format } from 'oxfmt';
import type { Field } from '../../src/views/system/modules/resources';

type Data = Record<string, unknown>;
const audit = new Set([
  'createDept',
  'createBy',
  'createTime',
  'updateBy',
  'updateTime',
  'tenantId',
  'delFlag',
  'version'
]);
const reserved = new Set([
  'constructor',
  'prototype',
  'index',
  'operate',
  'beginTime',
  'endTime',
  'pageNum',
  'pageSize',
  'toolbarActions',
  'toolbarInfo'
]);

function object(value: unknown): Data {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('若依表配置格式错误');
  return value as Data;
}

function name(value: unknown) {
  if (typeof value !== 'string' || !/^[a-z][a-zA-Z0-9]*$/.test(value))
    throw new Error('模块、业务和字段名必须使用小驼峰');
  return value;
}

function flag(row: Data, key: string) {
  const value = row['is' + key[0].toUpperCase() + key.slice(1)] ?? row[key];
  return value === '1' || value === 1 || value === true;
}

/** GenController.getInfo 返回的 data.info 为表信息，data.rows 决定字段顺序。 */
export function readGenTable(input: unknown) {
  const root = object(input);
  const data = object(root.data ?? root);
  const info = object(data.info);
  const rows = data.rows ?? info.columns;
  if (info.tplCategory !== 'crud') throw new Error('仅支持若依单表 CRUD 模板');
  if (!Array.isArray(rows) || !rows.length) throw new Error('缺少业务字段');
  const moduleName = name(info.moduleName);
  const businessName = name(info.businessName);
  const title = info.functionName;
  if (typeof title !== 'string' || !title.trim()) throw new Error('缺少功能名称');
  const fields: Record<string, Omit<Field, 'key'> & { readonly?: boolean }> = {};
  const search: string[] = [];
  const columns: string[] = [];
  let id = '';
  let dateField: string | undefined;
  const seen = new Set<string>();
  for (const raw of rows) {
    const row = object(raw);
    const key = name(row.javaField);
    if (seen.has(key) || reserved.has(key)) throw new Error('重复或保留字段名 ' + key);
    seen.add(key);
    const pk = flag(row, 'pk');
    if (pk) {
      if (id) throw new Error('不支持复合主键');
      id = key;
    }
    const create = !pk && !audit.has(key) && flag(row, 'insert');
    const edit = !pk && !audit.has(key) && flag(row, 'edit');
    const query = flag(row, 'query');
    const list = flag(row, 'list');
    if (!create && !edit && !query && !list) continue;
    const label = (typeof row.columnComment === 'string' && row.columnComment.trim()) || key;
    const field: (typeof fields)[string] = { label };
    fields[key] = field;
    if (list) columns.push(key);
    if (!create && !edit) field.readonly = true;
    else if (create !== edit) field.writeOn = create ? 'create' : 'edit';
    if (flag(row, 'required')) field.required = true;
    const range = query && row.queryType === 'BETWEEN';
    if (range) {
      if (dateField || row.htmlType !== 'datetime') throw new Error('仅支持一个日期范围，检查字段 ' + key);
      dateField = key;
    } else if (query) search.push(key);
    if (row.dictType) {
      if (typeof row.dictType !== 'string' || !/^[\w-]+$/.test(row.dictType)) throw new Error('无效字典类型 ' + key);
      field.dict = row.dictType;
    }
    if (!create && !edit && (!query || range)) continue;
    switch (row.htmlType) {
      case 'input':
        break;
      case 'inputNumber':
        field.kind = 'number';
        break;
      case 'textarea':
        field.kind = 'area';
        break;
      case 'radio':
      case 'select':
      case 'switch':
        if (!field.dict) throw new Error('请指定字典类型 ' + key);
        break;
      default:
        throw new Error('请为字段编写独立控件 ' + key);
    }
  }
  if (!id || !columns.length) throw new Error('需要主键和至少一个列表字段');
  if (
    !Object.values(fields).some(f => !f.readonly && f.writeOn !== 'edit') ||
    !Object.values(fields).some(f => !f.readonly && f.writeOn !== 'create')
  )
    throw new Error('新增和编辑都需要可写字段');
  const path = moduleName + '/' + businessName;
  return {
    path,
    page: {
      title,
      url: '/' + path,
      permission: moduleName + ':' + businessName,
      id,
      fields,
      search,
      columns,
      dateField,
      dateLabel: dateField && fields[dateField].label
    }
  };
}

export async function renderGenPage(input: unknown) {
  const { path, page } = readGenTable(input);
  const config = JSON.stringify(page).replaceAll('<', '\\u003c');
  const result = await format(
    'index.vue',
    `<script setup lang="ts">
import Management from '@/views/system/modules/management.vue';
import { defineListPage } from '@/views/system/modules/list-page';

const page = defineListPage(${config});
</script>

<template><Management :resource="page" /></template>
`,
    { singleQuote: true, printWidth: 120, trailingComma: 'none', htmlWhitespaceSensitivity: 'ignore' }
  );
  if (result.errors.length) throw new Error('生成的页面格式错误');
  return { path, source: result.code };
}
