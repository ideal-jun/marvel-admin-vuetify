import { effectScope, onScopeDispose, ref, shallowRef, watch } from 'vue';
import type { Ref } from 'vue';
import type { DataTableHeader } from 'vuetify';
import type { FlatResponseData } from '@sa/axios';
import { useBoolean, useTable } from '@sa/hooks';
import type { PaginationData, TableColumnCheck, UseTableOptions } from '@sa/hooks';
import { jsonClone } from '@sa/utils';
import { $t } from '@/locales';
import { useAppStore } from '@/store/modules/app';

type TableColumn = DataTableHeader;

export type UseVuetifyTableOptions<ResponseData, ApiData, Pagination extends boolean> = Omit<
  UseTableOptions<ResponseData, ApiData, TableColumn, Pagination>,
  'pagination' | 'getColumnChecks' | 'getColumns'
> & {
  /**
   * Get column visible
   *
   * @param column
   * @default true
   */
  getColumnVisible?: (column: TableColumn) => boolean;
};

/** Vuetify 表格的 useTable 包装：列定义使用 DataTableHeader，列显隐走 columnChecks */
export function useVuetifyTable<ResponseData, ApiData>(options: UseVuetifyTableOptions<ResponseData, ApiData, false>) {
  const scope = effectScope();
  const appStore = useAppStore();

  const result = useTable<ResponseData, ApiData, TableColumn, false>({
    ...options,
    getColumnChecks: cols => getColumnChecks(cols, options.getColumnVisible),
    getColumns
  });

  scope.run(() => {
    watch(
      () => appStore.locale,
      () => {
        result.reloadColumns();
      }
    );
  });

  onScopeDispose(() => {
    scope.stop();
  });

  return result;
}

type PaginationParams = { page: number; pageSize: number };

type UseVuetifyPaginatedTableOptions<ResponseData, ApiData> = UseVuetifyTableOptions<ResponseData, ApiData, true> & {
  /** 初始每页条数（默认 10） */
  initialPageSize?: number;
  onPaginationParamsChange?: (params: PaginationParams) => void | Promise<void>;
};

/** 带分页的 Vuetify useTable 包装，page/pageSize/total 可直接给 VDataTableServer 使用 */
export function useVuetifyPaginatedTable<ResponseData, ApiData>(
  options: UseVuetifyPaginatedTableOptions<ResponseData, ApiData>
) {
  const scope = effectScope();
  const appStore = useAppStore();

  const { onPaginationParamsChange, initialPageSize = 10, ...tableOptions } = options;

  const page = ref(1);
  const pageSize = ref(initialPageSize);
  const total = ref(0);

  const result = useTable<ResponseData, ApiData, TableColumn, true>({
    ...tableOptions,
    pagination: true,
    getColumnChecks: cols => getColumnChecks(cols, options.getColumnVisible),
    getColumns,
    onFetched: async data => {
      total.value = data.total;
      pageSize.value = data.pageSize;

      await options.onFetched?.(data);
    }
  });

  async function getDataByPage(pageNum = 1) {
    if (pageNum !== page.value) {
      page.value = pageNum;

      return;
    }

    await result.getData();
  }

  scope.run(() => {
    watch(
      () => appStore.locale,
      () => {
        result.reloadColumns();
      }
    );

    watch(pageSize, () => {
      page.value = 1;
    });

    watch([page, pageSize], async () => {
      await onPaginationParamsChange?.({ page: page.value, pageSize: pageSize.value });

      await result.getData();
    });
  });

  onScopeDispose(() => {
    scope.stop();
  });

  return {
    ...result,
    page,
    pageSize,
    total,
    getDataByPage
  };
}

export type TableOperateType = 'add' | 'edit';

export function useTableOperate<TableData, OperateType extends string = TableOperateType>(
  data: Ref<TableData[]>,
  idKey: keyof TableData,
  getData: () => Promise<void>
) {
  const { bool: drawerVisible, setTrue: openDrawer, setFalse: closeDrawer } = useBoolean();

  const operateType = shallowRef<OperateType>('add' as OperateType);

  /** 正在编辑的行数据 */
  const editingData = shallowRef<TableData | null>(null);

  /** 表格勾选的行 key */
  const checkedRowKeys = shallowRef<Array<string | number>>([]);

  function handleAdd() {
    operateType.value = 'add' as OperateType;
    editingData.value = null;
    openDrawer();
  }

  function handleEdit(id: TableData[keyof TableData]) {
    operateType.value = 'edit' as OperateType;
    const findItem = data.value.find(item => item[idKey] === id) || null;
    editingData.value = jsonClone(findItem);

    openDrawer();
  }

  /** 批量删除完成后的回调 */
  async function onBatchDeleted() {
    window.$message?.success($t('common.deleteSuccess'));

    checkedRowKeys.value = [];

    await getData();
  }

  /** 删除完成后的回调 */
  async function onDeleted() {
    window.$message?.success($t('common.deleteSuccess'));

    await getData();
  }

  return {
    drawerVisible,
    openDrawer,
    closeDrawer,
    operateType,
    handleAdd,
    editingData,
    handleEdit,
    checkedRowKeys,
    onBatchDeleted,
    onDeleted
  };
}

export function defaultTransform<ApiData>(
  response: FlatResponseData<any, Api.Common.PaginatingQueryRecord<ApiData>>
): PaginationData<ApiData> {
  const { data, error } = response;

  if (!error) {
    const { records, current, size, total } = data;

    return {
      data: records,
      pageNum: current,
      pageSize: size,
      total
    };
  }

  return {
    data: [],
    pageNum: 1,
    pageSize: 10,
    total: 0
  };
}

function getColumnChecks(cols: TableColumn[], getColumnVisible?: (column: TableColumn) => boolean) {
  const checks: TableColumnCheck[] = [];

  cols.forEach(column => {
    if (!column.key || !column.title) return;

    checks.push({
      key: column.key,
      title: column.title,
      checked: true,
      visible: getColumnVisible ? getColumnVisible(column) : true,
      fixed: column.fixed === 'start' ? 'left' : column.fixed === 'end' ? 'right' : 'unFixed'
    });
  });

  return checks;
}

function getColumns(columns: TableColumn[], checks: TableColumnCheck[]) {
  const columnMap = new Map<string, TableColumn>();

  columns.forEach(column => {
    if (column.key) columnMap.set(column.key, column);
  });

  return checks
    .filter(check => check.checked)
    .map(check => {
      const column = columnMap.get(check.key);

      if (!column) return undefined;

      return {
        ...column,
        fixed: check.fixed === 'left' ? 'start' : check.fixed === 'right' ? 'end' : undefined
      } as TableColumn;
    })
    .filter((column): column is TableColumn => Boolean(column));
}
