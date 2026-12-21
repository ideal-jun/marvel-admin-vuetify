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
        : [{ field: 'index', type: 'seq', title: $t('common.index'), width: 56, align: 'center' }];
      if (key === 'oss') {
        defs.push({
          field: 'filePreview',
          title: $t('common.preview'),
          width: 76,
          align: 'center',
          slots: { default: 'filePreview' }
        });
      }
      const centered: Record<string, number> = {
        status: spec.log ? 76 : 100,
        menuType: 84,
        icon: 60,
        orderNum: 68,
        visible: 96,
        postSort: 88,
        roleSort: 88,
        dictSort: 80,
        isDefault: 96,
        listClass: 120,
        noticeType: 92,
        noticeScope: 100,
        configType: 100,
        fileSuffix: 92,
        businessType: 84,
        requestMethod: 96,
        costTime: 108,
        isHttps: 100
      };
      const minimums: Record<string, number> = {
        noticeTitle: 228,
        originalName: 200,
        viewSpel: 200,
        remark: 154,
        path: 128,
        operIp: 120,
        ipaddr: 128,
        userName: 102,
        operName: 84,
        createByName: 92,
        title: 108
      };
      const hidden: Partial<Record<ManagementKey, string[]>> = {
        role: ['roleSort', 'createTime'],
        menu: ['perms', 'component'],
        notice: ['createByName'],
        dict: ['remark'],
        logininfo: ['os', 'browser'],
        operlog: ['requestMethod'],
        config: ['remark']
      };
      for (const [i, f] of spec.display.entries()) {
        const col: ProColumn<Row> = {
          field: f.key,
          title: label(f.key, f.label),
          treeNode: spec.tree && i === 0,
          slots: { default: f.key }
        };
        if (centered[f.key]) {
          col.width = centered[f.key];
          col.align = 'center';
        } else if (f.key.endsWith('Time')) {
          col.width = 176;
        } else {
          col.minWidth = col.treeNode ? 210 : (minimums[f.key] ?? 128);
        }
        if (hidden[key]?.includes(f.key)) col.visible = false;
        defs.push(col);
      }
      defs.push({
        field: 'operate',
        title: $t('common.operate'),
        fixed: 'right',
        align: 'center',
        headerAlign: 'center',
        resizable: false,
        width: spec.tree ? 168 : key === 'dict' || key === 'notice' ? 158 : 104,
        slots: { default: 'operate' }
      });
      return defs;
    },
    useColumnStorage(key === 'custom' ? spec.url : `system.${key}`)
  );
  return { columns, columnChecks, resetColumns, filterLabel };
}
