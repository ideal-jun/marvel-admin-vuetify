import { $t } from '@/locales/core';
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
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error($t('page.generator.badTable'));
  return value as Data;
}

function name(value: unknown) {
  if (typeof value !== 'string' || !/^[a-z][a-zA-Z0-9]*$/.test(value)) throw new Error($t('page.generator.camelCase'));
  return value;
}

function flag(row: Data, key: string) {
  const value = row['is' + key[0].toUpperCase() + key.slice(1)] ?? row[key];
  return value === '1' || value === 1 || value === true;
}

/** GenController.getInfo 返回的 data.info 为表信息，data.rows 决定字段顺序。 */
export function readGenTable(input: unknown) {
  const response = object(input);
  const data = object(response.data ?? response);
  const info = object(data.info);
  const rows = data.rows ?? info.columns;
  if (!['crud', 'tree'].includes(String(info.tplCategory))) throw new Error($t('page.generator.unsupported'));
  if (!Array.isArray(rows) || !rows.length) throw new Error($t('page.generator.noFields'));
  const moduleName = name(info.moduleName);
  const businessName = name(info.businessName);
  const title = info.functionName;
  if (typeof title !== 'string' || !title.trim()) throw new Error($t('page.generator.noName'));
  const fields: Record<string, Omit<Field, 'key'> & { readonly?: boolean }> = {};
  const search: string[] = [];
  const columns: string[] = [];
  let id = '';
  const ranges: string[] = [];
  const keys = new Map<string, string>();
  const seen = new Set<string>();
  for (const raw of rows) {
    const row = object(raw);
    const key = name(row.javaField);
    if (seen.has(key) || reserved.has(key)) throw new Error($t('page.generator.reserved', { key }));
    seen.add(key);
    keys.set(key, key);
    if (typeof row.columnName === 'string') keys.set(row.columnName, key);
    const pk = flag(row, 'pk');
    if (pk) {
      if (id) throw new Error($t('page.generator.compound'));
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
      if (row.htmlType !== 'datetime') throw new Error($t('page.generator.dateRange', { key }));
      ranges.push(key);
    } else if (query) search.push(key);
    if (row.dictType) {
      if (typeof row.dictType !== 'string' || !/^[\w-]+$/.test(row.dictType))
        throw new Error($t('page.generator.badDict', { key }));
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
        if (!field.dict) throw new Error($t('page.generator.needDict', { key }));
        break;
      default:
        throw new Error($t('page.generator.custom', { key }));
    }
  }
  if (!id || !columns.length) throw new Error($t('page.generator.noId'));
  if (
    !Object.values(fields).some(f => !f.readonly && f.writeOn !== 'edit') ||
    !Object.values(fields).some(f => !f.readonly && f.writeOn !== 'create')
  )
    throw new Error($t('page.generator.noWrite'));
  const [dateField, ...extraDates] = ranges;
  let hierarchy;
  if (info.tplCategory === 'tree') {
    const opts = object(
      info.options && typeof info.options === 'string' ? JSON.parse(info.options) : (info.params ?? {})
    );
    const code = keys.get(String(info.treeCode || opts.treeCode));
    const parent = keys.get(String(info.treeParentCode || opts.treeParentCode));
    const label = keys.get(String(info.treeName || opts.treeName));
    if (
      code !== id ||
      !parent ||
      parent === id ||
      !fields[parent] ||
      fields[parent].readonly ||
      !label ||
      !columns.includes(label)
    )
      throw new Error($t('page.generator.treeInvalid'));
    const root = String(info.treeRootValue ?? opts.treeRootValue ?? '0') || '0';
    hierarchy = { parent, label, root };
    fields[parent].initial = root;
    columns.splice(columns.indexOf(label), 1);
    columns.unshift(label);
  }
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
      hierarchy,
      extraDates: extraDates.length ? extraDates : undefined,
      dateField,
      dateLabel: dateField && fields[dateField].label
    }
  };
}

export function generatePage(input: unknown) {
  const { path, page } = readGenTable(input);
  const config = JSON.stringify(page, null, 2).replaceAll('<', '\\u003c');
  return {
    path,
    source: `<script setup lang="ts">
import Management from '@/views/system/modules/management.vue';
import { defineListPage } from '@/views/system/modules/list-page';

const page = defineListPage(${config});
</script>

<template><Management :resource="page" /></template>
`
  };
}
