import type { GenColumn, GenTable } from '@/service/api/gen';

export const flags = {
  isRequired: '必填',
  isInsert: '新增',
  isEdit: '编辑',
  isList: '列表',
  isQuery: '查询'
} as const;
export const controls = {
  input: '文本框',
  inputNumber: '数字框',
  textarea: '文本域',
  select: '下拉框',
  radio: '单选框',
  checkbox: '复选框',
  datetime: '日期时间',
  switch: '开关',
  imageUpload: '图片上传',
  fileUpload: '文件上传',
  editor: '富文本'
};
export const required = (v: unknown) => !!String(v ?? '').trim() || '不能为空';
export const identifier = (v: string) =>
  /^[a-zA-Z][a-zA-Z0-9_]*$/.test(v || '') || '请以字母开头，仅使用字母、数字和下划线';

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
  if (!options || Array.isArray(options) || typeof options !== 'object') throw new Error('无效的生成配置');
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
  if (!rows.length || rows.some(row => row.tableId !== tableId)) throw new Error('字段与当前表不匹配，请重新加载');
  if (params.enableUnique && !params.uniqueFields?.length) throw new Error('请选择唯一字段');
  if (params.enableStatus && !params.statusField) throw new Error('请选择状态字段');
  if (params.enableSort && !params.sortField) throw new Error('请选择排序字段');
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
  if (new Set(columns.map(c => c.javaField)).size !== columns.length) throw new Error('Java 属性名不能重复');
  if (
    tplCategory === 'tree' &&
    (!params.treeCode || !params.treeParentCode || !params.treeName || params.treeCode === params.treeParentCode)
  )
    throw new Error('请检查树编码、父编码和名称字段');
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
