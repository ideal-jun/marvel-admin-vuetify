import type { Field, Row, definition } from './resources';

export interface ListOptions<K extends string> {
  title: string;
  url: string;
  permission: string;
  id: string;
  fields: Record<K, Omit<Field, 'key'> & { readonly?: boolean }>;
  search: NoInfer<K>[];
  columns: [NoInfer<K>, ...NoInfer<K>[]];
  hierarchy?: { parent: NoInfer<K>; label: NoInfer<K>; root: string; requireParent?: boolean };
  extraDates?: NoInfer<K>[];
  dateLabel?: string;
  dateField?: NoInfer<K>;
  batchDelete?: boolean;
  exportable?: boolean;
  protectedRow?: (row: Row) => boolean;
}

export type ListPage = ReturnType<typeof definition> &
  Pick<ListOptions<string>, 'hierarchy' | 'dateLabel' | 'dateField' | 'protectedRow' | 'batchDelete' | 'exportable'> & {
    ranges: Field[];
  };

/** 用字段名约束筛选项和表格列。只读字段不进编辑表单及提交参数。 */
export function defineListPage<K extends string>(options: ListOptions<K>): ListPage {
  const { fields, search, columns, permission, ...rest } = options;
  const lookup = (key: K): Field => ({
    ...fields[key],
    key,
    get label() {
      return fields[key].label;
    },
    get choices() {
      return fields[key].choices;
    }
  });
  const editable = (Object.keys(fields) as K[]).filter(key => key !== options.id && !fields[key].readonly);
  return {
    ...rest,
    get title() {
      return options.title;
    },
    permission: permission + ':',
    tree: Boolean(options.hierarchy),
    ranges: (options.extraDates ?? []).map(lookup),
    log: false,
    fields: editable.map(lookup),
    search,
    columns,
    filters: search.map(lookup),
    display: columns.map(lookup)
  };
}
