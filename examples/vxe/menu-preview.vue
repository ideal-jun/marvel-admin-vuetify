<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue';
import { VxeColumn, VxeTable } from 'vxe-table';
import type { VxeTableInstance, VxeTablePropTypes } from 'vxe-table';

interface Menu {
  id: number;
  name: string;
  icon: string;
  path: string;
  enabled: boolean;
  hasChildren: boolean;
  children?: Menu[];
}

function menu(id: number, name: string, icon: string, path: string, children?: Menu[]): Menu {
  return { id, name, icon: 'mdi-' + icon, path, enabled: id !== 23, hasChildren: Boolean(children), children };
}

const menus = [
  menu(1, '系统管理', 'cog-outline', '/manage', [
    menu(11, '用户管理', 'account-outline', '/manage/user'),
    menu(12, '角色管理', 'shield-account-outline', '/manage/role'),
    menu(13, '菜单管理', 'menu', '/manage/menu')
  ]),
  menu(2, '组织架构', 'sitemap-outline', '/organization', [
    menu(21, '部门管理', 'office-building-outline', '/organization/departments', [
      menu(211, '研发中心', 'code-tags', '/organization/departments/dev'),
      menu(212, '运营中心', 'chart-line', '/organization/departments/ops')
    ]),
    menu(22, '岗位管理', 'briefcase-outline', '/organization/positions'),
    menu(23, '成员归档', 'archive-outline', '/organization/archive')
  ]),
  menu(3, '系统监控', 'monitor-dashboard', '/monitor', [
    menu(31, '在线用户', 'account-multiple-outline', '/monitor/online'),
    menu(32, '操作日志', 'text-box-outline', '/monitor/logs')
  ]),
  menu(4, '个人中心', 'account-circle-outline', '/profile')
];
const table = shallowRef<VxeTableInstance<Menu>>();
const lazy = ref(false);
const dark = ref(false);
const accent = computed(() => (dark.value ? '#BDC3FF' : '#434CBA'));
const requests = ref(0);
const revision = ref(0);
const selected = ref(0);
const rows = ref(structuredClone(menus));
const source = new Map<number, Menu[]>();
function roots(items: Menu[]): Menu[] {
  return items.map(({ children, ...item }) => {
    if (children) source.set(item.id, children);
    return item;
  });
}
function reset(mode: boolean) {
  lazy.value = mode;
  requests.value = 0;
  selected.value = 0;
  rows.value = mode ? roots(menus) : structuredClone(menus);
  revision.value++;
}
const tree = computed<VxeTablePropTypes.TreeConfig<Menu>>(() => ({
  childrenField: 'children',
  hasChildField: 'hasChildren',
  showLine: true,
  showRootLine: false,
  indent: 24,
  lineType: 'solid',
  lineColor: 'var(--outline)',
  iconOpen: 'mdi mdi-chevron-down',
  iconClose: 'mdi mdi-chevron-right',
  expandRowKeys: lazy.value ? [] : [1, 2],
  lazy: lazy.value,
  async loadMethod({ row }) {
    requests.value++;
    await new Promise(resolve => setTimeout(resolve, 400));
    return roots(source.get(row.id) ?? []);
  }
}));
function countSelected() {
  selected.value = table.value?.getCheckboxRecords().length ?? 0;
}
</script>

<template>
  <VApp :theme="dark ? 'dark' : 'light'">
    <main class="preview" :style="{ '--accent': accent }">
      <header>
        <div>
          <div class="eyebrow">Marvel Admin · VXE Table</div>
          <h1>菜单管理</h1>
        </div>
        <VBtn
          :icon="dark ? 'mdi-weather-sunny' : 'mdi-weather-night'"
          :aria-label="dark ? '切换浅色' : '切换深色'"
          variant="tonal"
          @click="dark = !dark"
        />
      </header>
      <section class="panel">
        <div class="tools">
          <VBtnToggle
            :model-value="lazy"
            mandatory
            rounded="pill"
            :color="accent"
            variant="outlined"
            density="comfortable"
            @update:model-value="reset"
          >
            <VBtn :value="false" :variant="lazy ? 'outlined' : 'tonal'">全量加载</VBtn>
            <VBtn :value="true" :variant="lazy ? 'tonal' : 'outlined'">懒加载</VBtn>
          </VBtnToggle>
          <VSpacer />
          <VBtn
            v-if="!lazy"
            variant="text"
            prepend-icon="mdi-unfold-more-horizontal"
            @click="table?.setAllTreeExpand(true)"
          >
            全部展开
          </VBtn>
          <VBtn variant="text" prepend-icon="mdi-unfold-less-horizontal" @click="table?.setAllTreeExpand(false)">
            全部收起
          </VBtn>
          <VBtn icon="mdi-refresh" aria-label="重置示例" variant="text" @click="reset(lazy)" />
        </div>
        <VxeTable
          :key="revision"
          ref="table"
          class="marvel-grid"
          :style="{ '--accent': accent }"
          fit
          auto-resize
          :data="rows"
          :tree-config="tree"
          :row-config="{ keyField: 'id', isHover: true }"
          :column-config="{ resizable: true }"
          :checkbox-config="{ highlight: true, checkStrictly: false }"
          :virtual-y-config="{ enabled: false }"
          :max-height="530"
          border="default"
          show-overflow="title"
          show-header-overflow="title"
          @checkbox-change="countSelected"
          @checkbox-all="countSelected"
        >
          <VxeColumn type="checkbox" width="56" align="center" />
          <VxeColumn field="name" title="菜单名称" tree-node sortable min-width="230" />
          <VxeColumn field="icon" title="图标" width="88" align="center">
            <template #default="{ row }"><VIcon :icon="row.icon" size="20" /></template>
          </VxeColumn>
          <VxeColumn field="hasChildren" title="菜单类型" width="110">
            <template #default="{ row }">
              <VChip size="small" :color="row.hasChildren ? undefined : accent" variant="tonal">
                {{ row.hasChildren ? '目录' : '菜单' }}
              </VChip>
            </template>
          </VxeColumn>
          <VxeColumn field="path" title="路由地址" sortable min-width="260" />
          <VxeColumn field="enabled" title="状态" width="102">
            <template #default="{ row }">
              <span class="status" :class="{ off: !row.enabled }">{{ row.enabled ? '启用' : '停用' }}</span>
            </template>
          </VxeColumn>
          <VxeColumn title="操作" width="100" :resizable="false" fixed="right" align="center">
            <template #default="{ row }">
              <VBtn rounded="pill" variant="text" :color="accent" @click="row.enabled = !row.enabled">
                {{ row.enabled ? '停用' : '启用' }}
              </VBtn>
            </template>
          </VxeColumn>
        </VxeTable>
        <footer aria-live="polite">
          <span>已选 {{ selected }} 项</span>
          <span v-if="lazy">子菜单请求 {{ requests }} 次</span>
          <VSpacer />
          <span>示例数据，仅在本页生效</span>
        </footer>
      </section>
    </main>
  </VApp>
</template>

<style scoped>
.preview {
  width: min(1160px, 94%);
  margin: clamp(16px, 4vh, 48px) auto;
  color: rgb(var(--v-theme-on-surface));
}
header,
.tools,
footer {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
header {
  justify-content: space-between;
  margin-bottom: 24px;
}

.eyebrow {
  font-size: 14px;
  font-weight: 500;
  color: var(--accent);
  letter-spacing: 0.4px;
}
h1 {
  margin: 4px 0 0;
  font-size: 30px;
  line-height: 42px;
  font-weight: 500;
}
.panel {
  --outline: color-mix(in srgb, rgb(var(--v-theme-on-surface)) 15%, rgb(var(--v-theme-surface)));
  background: rgb(var(--v-theme-surface));
  border-radius: 24px;
  overflow: hidden;
  border: 1px solid var(--outline);
}
.tools,
footer {
  padding: 16px 20px;
}
footer {
  font-size: 13px;
  color: rgba(var(--v-theme-on-surface), 0.7);
  gap: 18px;
}
.status {
  display: inline-flex;
  align-items: center;
  gap: 7px;
}
.status::before {
  content: '';
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: rgb(var(--v-theme-success));
}
.status.off::before {
  background: rgb(var(--v-theme-on-surface));
  opacity: 0.4;
}
</style>
