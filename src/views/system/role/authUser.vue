<script setup lang="ts">
import { $t } from '@/locales/core';
import { message } from '@/utils/ui';
import { useColumnStorage } from '@/hooks/common/column-storage';
import { useProColumns, useProPagination } from '@/hooks/common/pro-table';
import { ref, watch } from 'vue';
import { fetchRoleUsers, changeRoleUsers, type RoleUser as Row } from '@/service/api/system/role';
import { useNavigation, usePageParams } from '@/hooks/common/navigation';
import { useAuthStore } from '@/store/modules/auth';
import { canAssignUser } from '../modules/permissions';
import { useAuth } from '@/hooks/business/auth';
import { cleanFilters } from '../modules/filters';
import { confirmAction } from '../modules/actions';

const params = usePageParams('system/role/authUser', p =>
  typeof p.roleId === 'string' && /^\d+$/.test(p.roleId) ? { roleId: p.roleId } : null
);
const { push } = useNavigation();
const { hasAuth } = useAuth();
const canList = hasAuth('system:role:list');
const canAssign = canList && hasAuth('system:role:edit');
const auth = useAuthStore();
const selectable = (row: Row) =>
  canAssignUser(row.userId, auth.userInfo.userId) && params.value?.roleId !== '1761300000000000001';
const selected = ref<(string | number)[]>([]);
const allocated = ref(true),
  busy = ref(false),
  query = ref({ userName: '', phoneNumber: '' });
const applied = ref<Partial<typeof query.value>>({});

const { columns, columnChecks, resetColumns } = useProColumns<Row>(
  () => [
    { field: 'userName', title: $t('page.manage.system.username'), minWidth: 140 },
    { field: 'nickName', title: $t('page.manage.system.nick'), minWidth: 140 },
    { field: 'phoneNumber', title: $t('page.manage.system.mobile'), minWidth: 140 },
    { field: 'deptName', title: $t('page.manage.system.dept'), minWidth: 130 }
  ],
  useColumnStorage('system.role.authUser')
);
const {
  data: rows,
  page,
  pageSize,
  total,
  loading,
  getData: load,
  getDataByPage
} = useProPagination<Row>(async ({ current, size }) => {
  if (!canList || !params.value) return { data: null };
  return fetchRoleUsers(allocated.value, {
    ...params.value,
    ...applied.value,
    pageNum: current,
    pageSize: size
  });
}, 15);
watch(rows, () => {
  selected.value = [];
});
watch([params, allocated], () => {
  selected.value = [];
  getDataByPage();
});
function search() {
  applied.value = cleanFilters(query.value);
  getDataByPage();
}
async function submit() {
  const ids = selected.value.join(',');
  if (!canAssign) return;
  const cancel = allocated.value;
  const roleId = params.value?.roleId;
  if (
    !ids ||
    selected.value.some(id => !canAssignUser(id, auth.userInfo.userId)) ||
    roleId === '1761300000000000001' ||
    !roleId ||
    !(await confirmAction(
      $t(cancel ? 'page.manage.system.revokeQuestion' : 'page.manage.system.grantQuestion', {
        count: selected.value.length
      })
    ))
  )
    return;
  busy.value = true;
  const { error } = await changeRoleUsers(roleId, ids, cancel);
  busy.value = false;
  if (!error) {
    message.success($t('page.manage.system.updated'));
    await load();
  }
}
</script>

<template>
  <ListPageLayout>
    <template #search>
      <ProSearchPanel
        v-model:model="query"
        :active-count="Object.keys(applied).length"
        @search="search"
        @reset="search"
      >
        <VCol>
          <VTextField
            v-model="query.userName"
            :label="$t('page.manage.system.username')"
            :placeholder="$t('page.manage.system.enter', { label: $t('page.manage.system.username') })"
          />
        </VCol>
        <VCol>
          <VTextField
            v-model="query.phoneNumber"
            :label="$t('page.manage.system.mobile')"
            :placeholder="$t('page.manage.system.enter', { label: $t('page.manage.system.mobile') })"
          />
        </VCol>
      </ProSearchPanel>
    </template>
    <ProTable
      v-model="selected"
      v-model:page="page"
      v-model:page-size="pageSize"
      v-model:column-checks="columnChecks"
      :filtered="Object.keys(applied).length > 0"
      :toolbar="{ title: $t('page.manage.system.assignUsers'), refresh: true }"
      :columns="columns"
      :data="rows"
      :total="total"
      :loading="loading"
      row-key="userId"
      :show-select="canAssign"
      :selectable="selectable"
      height="100%"
      @reset-columns="resetColumns"
      @refresh="load"
    >
      <template #toolbarInfo>
        <VTabs v-model="allocated" color="primary">
          <VTab :value="true">{{ $t('page.manage.system.assigned') }}</VTab>
          <VTab :value="false">{{ $t('page.manage.system.unassigned') }}</VTab>
        </VTabs>
      </template>
      <template #toolbarActions>
        <VBtn
          v-if="canAssign"
          :loading="busy"
          :disabled="loading || !selected.length || params?.roleId === '1761300000000000001'"
          :color="allocated ? 'error' : 'primary'"
          :variant="allocated ? 'tonal' : 'flat'"
          @click="submit"
        >
          {{ allocated ? $t('page.manage.system.revoke') : $t('page.manage.system.confirmGrant') }}
        </VBtn>
        <VBtn variant="text" prepend-icon="mdi-arrow-left" @click="push('system/role/index')">
          {{ $t('page.manage.system.backRoles') }}
        </VBtn>
      </template>
    </ProTable>
  </ListPageLayout>
</template>
