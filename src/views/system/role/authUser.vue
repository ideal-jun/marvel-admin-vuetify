<script setup lang="ts">
import { message } from '@/utils/ui';
import { useColumnStorage } from '@/hooks/common/column-storage';
import { useProColumns, useProPagination } from '@/hooks/common/pro-table';
import { ref, watch } from 'vue';
import { request } from '@/service/request';
import { useNavigation, usePageParams } from '@/hooks/common/navigation';
import { useAuthStore } from '@/store/modules/auth';
import { canAssignUser } from '../modules/permissions';
import { useAuth } from '@/hooks/business/auth';
import { cleanFilters } from '../modules/filters';
import { confirmAction } from '../modules/actions';

type Row = { userId: string; userName: string; nickName: string; phoneNumber?: string; deptName?: string };
const params = usePageParams('system/role/authUser', p =>
  typeof p.roleId === 'string' && /^\d+$/.test(p.roleId) ? { roleId: p.roleId } : null
);
const { push } = useNavigation();
const { hasAuth } = useAuth();
const auth = useAuthStore();
const selectable = (row: Row) =>
  canAssignUser(row.userId, auth.userInfo.userId) && params.value?.roleId !== '1761300000000000001';
const selected = ref<(string | number)[]>([]);
const allocated = ref(true),
  busy = ref(false),
  query = ref({ userName: '', phoneNumber: '' });
const applied = ref<Partial<typeof query.value>>({});

const base = '/system/role/authUser/';
const { columns, columnChecks, resetColumns } = useProColumns<Row>(
  () => [
    { field: 'userName', title: '用户名', minWidth: 140 },
    { field: 'nickName', title: '昵称', minWidth: 140 },
    { field: 'phoneNumber', title: '手机号', minWidth: 140 },
    { field: 'deptName', title: '部门', minWidth: 130 }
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
  if (!params.value) return { data: null };
  const { data, error } = await request<{ rows: Row[]; total: number }>({
    url: base + (allocated.value ? 'allocatedList' : 'unallocatedList'),
    params: {
      ...params.value,
      ...applied.value,
      pageNum: current,
      pageSize: size
    }
  });
  return { data: error ? null : { records: data.rows, total: Number(data.total), current, size } };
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
  const cancel = allocated.value;
  const roleId = params.value?.roleId;
  if (
    !ids ||
    selected.value.some(id => !canAssignUser(id, auth.userInfo.userId)) ||
    roleId === '1761300000000000001' ||
    !roleId ||
    !(await confirmAction('确认' + (cancel ? '取消授权' : '授权') + '选中的 ' + selected.value.length + ' 名用户？'))
  )
    return;
  busy.value = true;
  const { error } = await request({
    url: base + (cancel ? 'cancelAll' : 'selectAll'),
    method: 'put',
    params: { roleId, userIds: ids }
  });
  busy.value = false;
  if (!error) {
    message.success('授权已更新');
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
          <VTextField v-model="query.userName" label="用户名" placeholder="请输入用户名" />
        </VCol>
        <VCol>
          <VTextField v-model="query.phoneNumber" label="手机号" placeholder="请输入手机号" />
        </VCol>
      </ProSearchPanel>
    </template>
    <ProTable
      v-model="selected"
      v-model:page="page"
      v-model:page-size="pageSize"
      v-model:column-checks="columnChecks"
      :toolbar="{ title: '分配用户', refresh: true }"
      :columns="columns"
      :data="rows"
      :total="total"
      :loading="loading"
      row-key="userId"
      show-select
      :selectable="selectable"
      height="100%"
      style="min-height: 260px"
      @reset-columns="resetColumns"
      @refresh="load"
    >
      <template #toolbarInfo>
        <VTabs v-model="allocated" color="primary">
          <VTab :value="true">已授权</VTab>
          <VTab :value="false">未授权</VTab>
        </VTabs>
      </template>
      <template #toolbarActions>
        <VBtn
          v-if="hasAuth('system:role:edit')"
          :loading="busy"
          :disabled="loading || !selected.length || params?.roleId === '1761300000000000001'"
          color="primary"
          @click="submit"
        >
          {{ allocated ? '取消授权' : '确认授权' }}
        </VBtn>
        <VBtn prepend-icon="mdi-arrow-left" @click="push('system/role/index')">返回角色列表</VBtn>
      </template>
    </ProTable>
  </ListPageLayout>
</template>
