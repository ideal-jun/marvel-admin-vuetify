<script setup lang="ts">
import { ref, watch } from 'vue';
import { useMediaQuery } from '@vueuse/core';
import { $t } from '@/locales';
import { fetchGetUserList, fetchUserDetail } from '@/service/api';
import { enableStatusRecord, userGenderRecord } from '@/constants/business';
import { useProColumns, useProPagination } from '@/hooks/common/pro-table';
import { useAuth } from '@/hooks/business/auth';
import { useAuthStore } from '@/store/modules/auth';
import { request } from '@/service/request';
import { useNavigation } from '@/hooks/common/navigation';
import { confirmAction, download, upload } from '../modules/actions';
import { cleanFilters } from '../modules/filters';
import Editor from '../modules/editor.vue';
import DepartmentTree from './modules/department-tree.vue';
import UserSearch from './modules/user-search.vue';
import UserOperateDrawer from './modules/user-operate-drawer.vue';

defineOptions({ name: 'ManageUser' });
type Row = Api.SystemManage.User;
type Filters = Api.SystemManage.UserSearchParams;
const { hasAuth } = useAuth();
const auth = useAuthStore();
const { push } = useNavigation();
const editor = ref<InstanceType<typeof Editor>>();
const importing = ref(false),
  updating = ref(false),
  sending = ref(false);
const file = ref<File>();
const can = (action: string) => hasAuth('system:user:' + action);
const protectedId = (id: string | number) => String(id) === '1761100000000000001';
const cannotRemove = (id: string | number) => protectedId(id) || String(id) === auth.userInfo.userId;
const tree = ref<InstanceType<typeof DepartmentTree>>();
const smallScreen = useMediaQuery('(max-width: 900px)');
const collapsed = ref(smallScreen.value);
watch(smallScreen, small => {
  collapsed.value = small;
});
const filters = ref<Filters>({});
const applied = ref<Filters>({});
const checked = ref<(string | number)[]>([]);
const selected = ref<Row>();
const visible = ref(false);
const { loading, data, page, pageSize, total, getData, getDataByPage } = useProPagination<Row>(params =>
  fetchGetUserList({ ...applied.value, ...params })
);
watch(data, () => {
  checked.value = [];
});

async function remove(ids: (string | number)[]) {
  if (ids.some(cannotRemove) || !(await confirmAction('确认删除选中的 ' + ids.length + ' 名用户？'))) return;
  const { error } = await request({ url: '/system/user/' + ids.join(','), method: 'delete' });
  if (!error) {
    window.$message?.success('删除成功');
    getData();
  }
}
async function change(row: Row, unlock = false) {
  const status = row.status === '1' ? '1' : '0';
  if (
    !(await confirmAction(
      '确认' + (unlock ? '解锁' : status === '1' ? '停用' : '启用') + '用户 ' + row.userName + '？'
    ))
  )
    return;
  const { error } = await request(
    unlock
      ? { url: '/system/user/unlock/' + row.id }
      : { url: '/system/user/changeStatus', method: 'put', data: { userId: row.id, status } }
  );
  if (!error) {
    window.$message?.success('操作成功');
    getData();
  }
}
function exportUsers() {
  const f = applied.value;
  download('/system/user/export', '用户列表.xlsx', {
    userName: f.userName,
    nickName: f.nickName,
    deptId: f.deptId,
    phoneNumber: f.userPhone,
    status: f.status ? Number(f.status) - 1 : undefined,
    'params[beginTime]': f.startDate ? f.startDate + ' 00:00:00' : undefined,
    'params[endTime]': f.endDate ? f.endDate + ' 23:59:59' : undefined
  });
}
function openImport() {
  file.value = undefined;
  updating.value = false;
  importing.value = true;
}
async function importUsers() {
  if (!file.value || sending.value) return;
  sending.value = true;
  if (await upload(file.value, true, updating.value)) {
    importing.value = false;
    getDataByPage();
  }
  sending.value = false;
}
function search() {
  applied.value = cleanFilters({ ...filters.value, deptId: applied.value.deptId });
  getDataByPage();
}

function selectDepartment(id: string | null) {
  applied.value.deptId = id;
  getDataByPage();
}

function reset() {
  tree.value?.clear();
  filters.value = {};
  applied.value = {};
  getDataByPage();
}

let detailRequest = 0;
async function showDetails(row: Row) {
  const current = ++detailRequest;
  const detail = can('query') ? await fetchUserDetail(row.id) : row;
  if (!detail || current !== detailRequest) return;
  selected.value = detail;
  visible.value = true;
}

const { columns, columnChecks } = useProColumns<Row>(() => [
  { field: 'index', type: 'seq', title: $t('common.index'), width: 72, align: 'center' },
  { field: 'userName', title: $t('page.manage.user.userName'), minWidth: 136, slots: { default: 'userName' } },
  {
    field: 'userGender',
    title: $t('page.manage.user.userGender'),
    width: 100,
    align: 'center',
    slots: { default: 'userGender' }
  },
  { field: 'nickName', title: $t('page.manage.user.nickName'), minWidth: 130 },
  { field: 'userPhone', title: $t('page.manage.user.userPhone'), minWidth: 150 },
  { field: 'userEmail', title: $t('page.manage.user.userEmail'), minWidth: 200 },
  {
    field: 'status',
    title: $t('page.manage.user.userStatus'),
    width: 126,
    align: 'center',
    slots: { default: 'status' }
  },
  { field: 'deptName', title: $t('page.manage.user.department'), minWidth: 120, visible: false },
  { field: 'createTime', title: $t('page.manage.user.created'), width: 176, visible: false },
  { field: 'id', title: $t('page.manage.user.userId'), width: 195, visible: false },
  {
    field: 'operate',
    title: $t('common.operate'),
    width: 170,
    align: 'center',
    headerAlign: 'center',
    fixed: 'right',
    resizable: false,
    slots: { default: 'operate' }
  }
]);
</script>

<template>
  <div class="user-layout" :class="{ collapsed }">
    <DepartmentTree
      ref="tree"
      v-model:collapsed="collapsed"
      :selected="applied.deptId"
      @update:selected="selectDepartment"
    />
    <ListPageLayout class="main-panel">
      <template #search>
        <UserSearch v-model:model="filters" :applied="applied" @search="search" @reset="reset" />
      </template>
      <ProTable
        v-model="checked"
        v-model:column-checks="columnChecks"
        v-model:page="page"
        v-model:page-size="pageSize"
        :toolbar="{
          title: $t('page.manage.user.title'),
          addLabel: can('add') ? $t('page.manage.user.addUser') : undefined,
          batchDelete: can('remove'),
          refresh: true
        }"
        show-select
        :selectable="row => !cannotRemove(row.id)"
        :total="total"
        :aria-label="$t('page.manage.user.title')"
        :columns="columns"
        :data="data"
        :loading="loading"
        height="100%"
        @add="editor?.open()"
        @batch-delete="remove(checked)"
        @refresh="getData"
      >
        <template #toolbarInfo>
          <VChip
            v-if="applied.deptId && tree?.selectedName"
            size="small"
            color="primary"
            class="ms-2"
            closable
            @click:close="selectDepartment(null)"
          >
            {{ tree.selectedName }}
          </VChip>
        </template>
        <template #toolbarActions>
          <VMenu>
            <template #activator="{ props: trigger }">
              <VBtn
                v-bind="trigger"
                aria-label="更多列表操作"
                icon="mdi-dots-horizontal"
                size="small"
                variant="text"
                color="default"
              />
            </template>
            <VList density="compact">
              <VListItem
                :title="collapsed ? '显示部门树' : '收起部门树'"
                prepend-icon="mdi-file-tree-outline"
                @click="collapsed = !collapsed"
              />
              <VListItem v-if="can('import')" title="导入用户" prepend-icon="mdi-import" @click="openImport" />
              <VListItem v-if="can('export')" title="导出用户" prepend-icon="mdi-export" @click="exportUsers" />
            </VList>
          </VMenu>
        </template>
        <template #userGender="{ row }">
          <ProTableCell v-if="row.userGender" chip :tone="row.userGender === '1' ? 'accent' : 'danger'">
            {{ $t(userGenderRecord[row.userGender]) }}
          </ProTableCell>
          <span v-else>—</span>
        </template>
        <template #userName="{ row }">
          <button type="button" class="user-link" @click="showDetails(row)">{{ row.userName }}</button>
        </template>
        <template #status="{ row }">
          <ProTableStatus :active="row.status ? row.status === '1' : null">
            {{ row.status ? $t(enableStatusRecord[row.status]) : '—' }}
          </ProTableStatus>
        </template>
        <template #operate="{ row }">
          <ProTableActions
            :on-edit="!protectedId(row.id) && can('edit') ? () => editor?.open(row.id) : undefined"
            :on-delete="can('remove') && !cannotRemove(row.id) ? () => remove([row.id]) : undefined"
          >
            <template #more>
              <template v-if="!protectedId(row.id) && (can('edit') || can('resetPwd'))">
                <VMenu>
                  <template #activator="{ props }">
                    <VBtn v-bind="props" icon="mdi-dots-horizontal" variant="text" size="small" aria-label="更多操作" />
                  </template>
                  <VList density="compact">
                    <VListItem
                      v-if="can('edit')"
                      title="分配角色"
                      @click="push('system/user/authRole', { userId: String(row.id) })"
                    />
                    <VListItem
                      v-if="can('resetPwd')"
                      title="重置密码"
                      @click="editor?.open(String(row.id), {}, 'password')"
                    />
                    <VListItem v-if="can('edit')" title="解锁账户" @click="change(row, true)" />
                    <VListItem
                      v-if="can('edit') && !cannotRemove(row.id)"
                      :title="row.status === '1' ? '停用' : '启用'"
                      @click="change(row)"
                    />
                  </VList>
                </VMenu>
              </template>
              <VBtn v-else variant="text" size="small" @click="showDetails(row)">详情</VBtn>
            </template>
          </ProTableActions>
        </template>
      </ProTable>
      <template #overlay>
        <Editor ref="editor" resource="user" @saved="getData" />
        <VDialog v-model="importing" max-width="480" :persistent="sending">
          <VCard title="导入用户">
            <VCardText>
              <p class="mb-4 text-body-2 text-medium-emphasis">部门名称请按模板填写完整路径，例如「总公司/市场部」。</p>
              <VFileInput v-model="file" :disabled="sending" accept=".xls,.xlsx" label="选择 Excel 文件" />
              <VCheckbox v-model="updating" :disabled="sending" label="更新已存在的用户" hide-details />
              <VBtn
                variant="text"
                color="primary"
                @click="download('/system/user/importTemplate', '用户导入模板.xlsx', {})"
              >
                下载导入模板
              </VBtn>
            </VCardText>
            <VCardActions>
              <VSpacer />
              <VBtn :disabled="sending" @click="importing = false">取消</VBtn>
              <VBtn color="primary" :disabled="!file" :loading="sending" @click="importUsers">确认导入</VBtn>
            </VCardActions>
          </VCard>
        </VDialog>
        <UserOperateDrawer v-if="selected" v-model:visible="visible" :row-data="selected" />
      </template>
    </ListPageLayout>
  </div>
</template>

<style scoped>
.user-layout :deep(button.panel-heading),
.user-link {
  appearance: none;
  cursor: pointer;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  margin: 0;
  padding: 0;
}
.user-link {
  color: inherit;
}
.user-link:hover {
  text-decoration: underline;
}

.user-layout {
  display: grid;
  grid-template-columns: clamp(220px, 20.83%, 340px) minmax(0, 1fr);
  gap: 20px;
  flex: 1 1 0;
  min-height: 0;
  grid-template-rows: minmax(0, 1fr);
  min-width: 0;
}
@media (min-width: 901px) and (prefers-reduced-motion: no-preference) {
  .user-layout {
    transition: grid-template-columns 220ms ease-in-out;
  }
}
@media (min-width: 901px) {
  .user-layout.collapsed {
    grid-template-columns: 52px minmax(0, 1fr);
  }
}
.main-panel {
  gap: 16px;
}
.user-layout :deep(button.panel-heading) {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  white-space: nowrap;
  padding: 12px 16px;
  width: 100%;
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}
.user-layout :deep(button.panel-heading) {
  font-size: 15px;
  font-weight: 600;
}
.user-layout :deep(button.panel-heading:hover) {
  background: rgba(var(--v-theme-on-surface), 0.035);
}

.main-panel :deep(.v-expansion-panels) {
  flex-shrink: 0;
}
.main-panel > :deep(.v-card) {
  flex: 1 0 auto;
}
.main-panel :deep(.pro-table__body) {
  flex: 1 0 128px;
}
.main-panel :deep(.pro-table) {
  flex-shrink: 0;
}
@media (max-width: 900px) {
  .user-layout {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr);
    gap: 12px;
  }
}
</style>
