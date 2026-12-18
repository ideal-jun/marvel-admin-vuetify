import { $t } from '@/locales/core';
import type { GenColumn, GenTable } from '@/service/api/gen';

export const flags = {
  isRequired: 'page.generator.required',
  isInsert: 'page.generator.insert',
  isEdit: 'common.edit',
  isList: 'page.generator.list',
  isQuery: 'page.generator.search'
} as const;
export const controls = {
  input: 'page.generator.input',
  inputNumber: 'page.generator.number',
  textarea: 'page.generator.textarea',
  select: 'page.generator.select',
  radio: 'page.generator.radio',
  checkbox: 'page.generator.checkbox',
  datetime: 'page.generator.datetime',
  switch: 'page.generator.switch',
  imageUpload: 'page.generator.image',
  fileUpload: 'page.generator.fileUpload',
  editor: 'page.generator.rich'
} as const;
export const required = (v: unknown) => !!String(v ?? '').trim() || $t('page.generator.empty');
export const identifier = (v: string) => /^[a-zA-Z][a-zA-Z0-9_]*$/.test(v || '') || $t('page.generator.identifier');

export interface Options extends Record<string, unknown> {
  parentMenuId?: string;
  treeCode?: string;
  treeParentCode?: string;
  treeName?: string;
  treeRootValue?: string;
  enableExport?: boolean;
  enableUnique?: boolean;
  uniqueFields?: string[];
  enableSort?: boolean;
  sortField?: string;
  enableStatus?: boolean;
  statusField?: string;
}
export function tableOptions(info: GenTable): Options {
  const options = info.options ? JSON.parse(info.options) : {};
  if (!options || Array.isArray(options) || typeof options !== 'object') throw new Error($t('page.generator.invalid'));
  return { enableExport: true, ...options, ...info.params };
}

// 后端详情包含派生属性，只提交配置字段，避免布尔别名覆盖字符串标记。
export function buildPayload(info: GenTable, rows: GenColumn[], params: Options) {
  const {
    tableId,
    dataName,
    tableName,
    tableComment,
    className,
    tplCategory,
    frontendType,
    packageName,
    moduleName,
    businessName,
    functionName,
    functionAuthor,
    remark
  } = info;
  if (!rows.length || rows.some(row => row.tableId !== tableId)) throw new Error($t('page.generator.mismatch'));
  if (params.enableUnique && !params.uniqueFields?.length) throw new Error($t('page.generator.needUnique'));
  if (params.enableStatus && !params.statusField) throw new Error($t('page.generator.needStatus'));
  if (params.enableSort && !params.sortField) throw new Error($t('page.generator.needSort'));
  const columns = rows.map(
    ({
      columnId,
      columnName,
      columnType,
      columnComment,
      javaType,
      javaField,
      isPk,
      isInsert,
      isEdit,
      isList,
      isQuery,
      isRequired,
      queryType,
      htmlType,
      dictType,
      sort
    }) => ({
      tableId,
      columnId,
      columnName,
      columnType,
      columnComment,
      javaType,
      javaField,
      isPk,
      isInsert,
      isEdit,
      isList,
      isQuery,
      isRequired,
      queryType,
      htmlType,
      dictType,
      sort
    })
  );
  if (new Set(columns.map(c => c.javaField)).size !== columns.length) throw new Error($t('page.generator.duplicate'));
  if (
    tplCategory === 'tree' &&
    (!params.treeCode || !params.treeParentCode || !params.treeName || params.treeCode === params.treeParentCode)
  )
    throw new Error($t('page.generator.checkTree'));
  return {
    tableId,
    dataName,
    tableName,
    tableComment,
    className,
    tplCategory,
    frontendType,
    packageName,
    moduleName,
    businessName,
    functionName,
    functionAuthor,
    remark,
    params,
    columns
  };
}
