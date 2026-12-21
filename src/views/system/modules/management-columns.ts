import { useColumnStorage } from '@/hooks/common/column-storage';
import { useProColumns, type ProColumn } from '@/hooks/common/pro-table';
import { $t } from '@/locales';
import type { ManagementKey, Row, definition } from './resources';

export function useManagementColumns(key: ManagementKey, spec: ReturnType<typeof definition>) {
  function label(field: string, fallback: string) {
    if (key === 'role') {
      if (field === 'roleKey') return $t('page.manage.role.roleCode');
      if (field === 'remark') return $t('page.manage.role.roleDesc');
      if (field === 'status') return $t('page.manage.role.roleStatus');
      if (field === 'roleName') return $t('page.manage.role.roleName');
    }
    if (key === 'menu') {
      if (field === 'path') return $t('page.manage.menu.routePath');
      if (field === 'visible') return $t('page.manage.menu.hideInMenu');
      if (field === 'status') return $t('page.manage.menu.menuStatus');
    }
    return fallback;
  }
  function filterLabel(field: string, fallback: string) {
    if (key === 'menu' && field === 'visible') return $t('page.manage.system.visibility');
    if (key === 'notice' && field === 'createByName') return $t('page.manage.system.creatorAccount');
    if (key === 'oss' && field === 'originalName') return $t('page.manage.system.originalFile');
    if (key === 'logininfo' && field === 'status') return $t('page.manage.system.loginResult');
    if (key === 'operlog' && field === 'status') return $t('page.manage.system.operationResult');
    return label(field, fallback);
  }
  const { columns, columnChecks, resetColumns } = useProColumns<Row>(
    () => {
      const defs: ProColumn<Row>[] = spec.tree
        ? []
        : [{ field: 'index', type: 'seq', title: $t('common.index'), width: 72, align: 'center' }];
      if (key === 'oss') {
        defs.push({
          field: 'filePreview',
          title: $t('common.preview'),
          width: 88,
          align: 'center',
          slots: { default: 'filePreview' }
        });
      }
      for (const [i, f] of spec.display.entries()) {
        const col: ProColumn<Row> = {
          field: f.key,
          title: label(f.key, f.label),
          treeNode: spec.tree && i === 0,
          slots: { default: f.key }
        };
        const widths: Record<string, number> = {
          status: key === 'menu' ? 94 : 126,
          menuType: 92,
          icon: 64,
          orderNum: 70,
          visible: 94,
          ...(key === 'data' && { dictSort: 80, isDefault: 96, listClass: 120 })
        };
        if (widths[f.key]) {
          col.width = widths[f.key];
          col.align = 'center';
        } else
          col.minWidth =
            (spec.tree && i === 0) || f.key === 'remark'
              ? 210
              : f.key.endsWith('Time')
                ? 178
                : f.key === 'path'
                  ? 164
                  : 150;
        if (key === 'oss' && f.key === 'originalName') col.minWidth = 180;
        if ((key === 'role' && ['roleSort', 'createTime'].includes(f.key)) || (key === 'menu' && f.key === 'perms'))
          col.visible = false;
        defs.push(col);
      }
      defs.push({
        field: 'operate',
        title: $t('common.operate'),
        fixed: 'right',
        align: 'center',
        headerAlign: 'center',
        resizable: false,
        width: spec.tree || key === 'dict' || key === 'notice' ? 220 : 170,
        slots: { default: 'operate' }
      });
      return defs;
    },
    useColumnStorage(key === 'custom' ? spec.url : `system.${key}`)
  );
  return { columns, columnChecks, resetColumns, filterLabel };
}
