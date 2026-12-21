<script setup lang="ts">
import { message } from '@/utils/ui';
import { ref, watch } from 'vue';
import { useMediaQuery } from '@vueuse/core';
import { $t } from '@/locales';
import { fetchGetUserList, fetchUserDetail } from '@/service/api';
import { enableStatusRecord, userGenderRecord } from '@/constants/business';
import { useColumnStorage } from '@/hooks/common/column-storage';
import { useProColumns, useProPagination } from '@/hooks/common/pro-table';
import { useAuth } from '@/hooks/business/auth';
import { useAuthStore } from '@/store/modules/auth';
import { removeUsers, unlockUser, changeUserStatus } from '@/service/api/system/user';
import { userFilters } from '@/service/api/system/user-params';
import { useNavigation } from '@/hooks/common/navigation';
import { importUsers } from '@/service/api/files';
import { confirmAction, download } from '../modules/actions';
import { managementAccess } from '../modules/permissions';
import { cleanFilters } from '../modules/filters';
import UserEditor from './modules/user-editor.vue';
import DepartmentTree from './modules/department-tree.vue';
import UserSearch from './modules/user-search.vue';
import UserOperateDrawer from './modules/user-operate-drawer.vue';

defineOptions({ name: 'ManageUser' });
type Row = Api.SystemManage.User;
type Filters = Api.SystemManage.UserSearchParams;
const { hasAuth } = useAuth();
const auth = useAuthStore();
const { push, hasPage } = useNavigation();
const editor = ref<InstanceType<typeof UserEditor>>();
const importing = ref(false);
const access = managementAccess('user', 'system:user:', hasAuth);
const { can } = access;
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
  if (ids.some(cannotRemove) || !(await confirmAction($t('page.manage.user.deleteQuestion', { count: ids.length }))))
    return;
  const { error } = await removeUsers(ids);
  if (!error) {
    message.success($t('common.deleteSuccess'));
    getData();
  }
}
async function change(row: Row, unlock = false) {
  const status = row.status === '1' ? '1' : '0';
  if (
    !(await confirmAction(
      $t(
        unlock
          ? 'page.manage.user.unlockQuestion'
          : status === '1'
            ? 'page.manage.user.disableQuestion'
            : 'page.manage.user.enableQuestion',
        { name: row.userName }
      )
    ))
  )
    return;
  const { error } = await (unlock ? unlockUser(row.id) : changeUserStatus(row.id, status));
  if (!error) {
    message.success($t('common.done'));
    getData();
  }
}
function exportUsers() {
  download('/system/user/export', $t('page.manage.user.title') + '.xlsx', userFilters(applied.value));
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

const { columns, columnChecks, resetColumns } = useProColumns<Row, 'index' | 'operate'>(
  () => [
    { field: 'index', type: 'seq', title: $t('common.index'), width: 56, align: 'center' },
    { field: 'userName', title: $t('page.manage.user.userName'), minWidth: 115, slots: { default: 'userName' } },
    {
      field: 'userGender',
      title: $t('page.manage.user.userGender'),
      width: 80,
      visible: false,
      align: 'center',
      slots: { default: 'userGender' }
    },
    { field: 'nickName', title: $t('page.manage.user.nickName'), minWidth: 108 },
    { field: 'userPhone', title: $t('page.manage.user.userPhone'), width: 134 },
    { field: 'userEmail', title: $t('page.manage.user.userEmail'), minWidth: 185, visible: false },
    {
      field: 'status',
      title: $t('page.manage.user.userStatus'),
      width: 100,
      align: 'center',
      slots: { default: 'status' }
    },
    { field: 'deptName', title: $t('page.manage.user.department'), minWidth: 120, visible: false },
    { field: 'createTime', title: $t('page.manage.user.created'), width: 176, visible: false },
    { field: 'id', title: $t('page.manage.user.userId'), width: 195, visible: false },
    {
      field: 'operate',
      title: $t('common.operate'),
      width: 108,
      align: 'center',
      headerAlign: 'center',
      fixed: 'right',
      resizable: false,
      slots: { default: 'operate' }
    }
  ],
  useColumnStorage('system.user')
);
</script>

<template>
  <div class="user-layout" :class="{ collapsed }">
    <DepartmentTree
      ref="tree"
      v-model:collapsed="collapsed"
      :selected="applied.deptId"
      @update:selected="selectDepartment"
    />
    <ListPageLayout>
      <template #search>
        <UserSearch v-model:model="filters" :applied="applied" @search="search" @reset="reset" />
      </template>
      <ProTable
        v-model="checked"
        v-model:column-checks="columnChecks"
        v-model:page="page"
        v-model:page-size="pageSize"
        :filtered="Object.keys(applied).length > 0"
        :toolbar="{
          title: $t('page.manage.user.title'),
          addLabel: access.add ? $t('page.manage.user.addUser') : undefined,
          batchDelete: can('remove'),
          refresh: true
        }"
        :show-select="can('remove')"
        :selectable="row => !cannotRemove(row.id)"
        :total="total"
        :aria-label="$t('page.manage.user.title')"
        :columns="columns"
        :data="data"
        :loading="loading"
        height="100%"
        @reset-columns="resetColumns"
        @add="editor?.open()"
        @batch-delete="remove(checked)"
        @refresh="getData"
      >
        <template #toolbarInfo>
          <VChip
            v-if="applied.deptId && tree?.selectedLabel"
            :title="tree.selectedLabel.path"
            size="small"
            color="primary"
            class="department-filter"
            closable
            @click:close="selectDepartment(null)"
          >
            {{ tree.selectedLabel.text }}
          </VChip>
        </template>
        <template #toolbarActions>
          <VMenu>
            <template #activator="{ props: trigger }">
              <VBtn
                v-bind="trigger"
                :aria-label="$t('common.moreListActions')"
                icon="mdi-dots-horizontal"
                size="small"
                variant="text"
                color="default"
              />
            </template>
            <VList density="compact">
              <VListItem
                :title="collapsed ? $t('page.manage.user.showTree') : $t('page.manage.user.hideTree')"
                prepend-icon="mdi-file-tree-outline"
                @click="collapsed = !collapsed"
              />
              <VListItem
                v-if="can('import')"
                :title="$t('page.manage.user.importUsers')"
                prepend-icon="mdi-import"
                @click="importing = true"
              />
              <VListItem
                v-if="can('export')"
                :title="$t('page.manage.user.exportUsers')"
                prepend-icon="mdi-export"
                @click="exportUsers"
              />
            </VList>
          </VMenu>
        </template>
        <template #userGender="{ row }">
          <ProTableCell v-if="row.userGender" chip :tone="row.userGender === '1' ? 'accent' : 'danger'">
            {{ $t(userGenderRecord[row.userGender]) }}
          </ProTableCell>
          <ProTableCell v-else tone="muted">—</ProTableCell>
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
            delete-in-menu
            :on-edit="!protectedId(row.id) && access.edit ? () => editor?.open(row.id) : undefined"
            :on-delete="can('remove') && !cannotRemove(row.id) ? () => remove([row.id]) : undefined"
          >
            <template v-if="!protectedId(row.id) && (can('edit') || can('resetPwd'))" #more>
              <VListItem
                v-if="access.edit && hasPage('system/user/authRole')"
                :title="$t('page.manage.user.assignRoles')"
                @click="push('system/user/authRole', { userId: String(row.id) })"
              />
              <VListItem
                v-if="can('resetPwd')"
                :title="$t('page.manage.user.resetPassword')"
                @click="editor?.openPassword(String(row.id))"
              />
              <VListItem v-if="can('edit')" :title="$t('page.manage.user.unlock')" @click="change(row, true)" />
              <VListItem
                v-if="can('edit') && !cannotRemove(row.id)"
                :title="row.status === '1' ? $t('page.manage.user.disable') : $t('page.manage.user.enable')"
                @click="change(row)"
              />
            </template>
            <template v-else #after>
              <VBtn variant="text" size="small" @click="showDetails(row)">{{ $t('common.details') }}</VBtn>
            </template>
          </ProTableActions>
        </template>
      </ProTable>
      <template #overlay>
        <UserEditor ref="editor" @saved="getData" />
        <ImportDialog
          v-model="importing"
          :title="$t('page.manage.user.importUsers')"
          :hint="$t('page.manage.user.importHint')"
          :submit="importUsers"
          :update-label="$t('page.manage.user.updateExisting')"
          @template="download('/system/user/importTemplate', $t('page.manage.user.templateName') + '.xlsx', {})"
          @imported="getDataByPage"
        />
        <UserOperateDrawer v-if="selected" v-model:visible="visible" :row-data="selected" />
      </template>
    </ListPageLayout>
  </div>
</template>

<style scoped>
.department-filter {
  max-width: 100%;
  height: auto;
  min-height: 24px;
}
.department-filter :deep(.v-chip__content) {
  white-space: normal;
  overflow-wrap: anywhere;
}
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
  font-size: var(--app-font-size-title);
  font-weight: 600;
}
.user-layout :deep(button.panel-heading:hover) {
  background: rgba(var(--v-theme-on-surface), 0.035);
}

@media (max-width: 900px) {
  .user-layout {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr);
    gap: 12px;
  }
}
</style>
