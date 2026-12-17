<script setup lang="ts">
import { message } from '@/utils/ui';
import { useColumnStorage } from '@/hooks/common/column-storage';
import { useProColumns } from '@/hooks/common/pro-table';
import { ref, watch } from 'vue';
import { request } from '@/service/request';
import { useNavigation, usePageParams } from '@/hooks/common/navigation';
import { useAuth } from '@/hooks/business/auth';
type Row = { roleId: string; roleName: string; roleKey: string; remark?: string; status: string; flag: boolean };
type User = { userName: string; nickName: string };
const params = usePageParams('system/user/authRole', p =>
  typeof p.userId === 'string' && /^\d+$/.test(p.userId) ? { userId: p.userId } : null
);
const { push } = useNavigation();
const { hasAuth } = useAuth();
const roles = ref<Row[]>([]),
  selected = ref<(string | number)[]>([]),
  user = ref<User>();
const { columns, columnChecks, resetColumns } = useProColumns<Row>(
  () => [
    { field: 'roleName', title: '角色名称', minWidth: 160 },
    { field: 'roleKey', title: '权限字符', minWidth: 140 },
    { field: 'remark', title: '备注', minWidth: 160 }
  ],
  useColumnStorage('system.user.authRole')
);
const loading = ref(false);
const busy = ref(false);
watch(
  params,
  async p => {
    user.value = undefined;
    roles.value = [];
    selected.value = [];
    loading.value = Boolean(p);
    if (!p) return;
    const { data, error } = await request<{ roles: Row[]; user: User }>({ url: '/system/user/authRole/' + p.userId });
    if (p !== params.value) return;
    loading.value = false;
    if (error) return;
    user.value = data.user;
    roles.value = data.roles;
    selected.value = data.roles.filter(r => r.flag).map(r => String(r.roleId));
  },
  { immediate: true }
);
async function save() {
  if (!user.value || !params.value || busy.value) return;
  busy.value = true;
  const assigned = new Set(selected.value);
  for (const role of roles.value) {
    if (role.status !== '0' && role.flag) assigned.add(String(role.roleId));
  }
  if (!assigned.size) {
    busy.value = false;
    message.warning('请至少选择一个角色');
    return;
  }
  const { error } = await request({
    url: '/system/user/authRole',
    method: 'put',
    params: { userId: params.value.userId, roleIds: [...assigned].join(',') }
  });
  busy.value = false;
  if (!error) {
    message.success('已分配角色');
    push('system/user/index');
  }
}
</script>

<template>
  <ListPageLayout>
    <ProTable
      v-model="selected"
      v-model:column-checks="columnChecks"
      :toolbar="{ title: '分配角色 · ' + (user?.nickName ?? '') + ' ' + (user?.userName ?? '') }"
      :columns="columns"
      :data="roles"
      row-key="roleId"
      show-select
      :selectable="row => row.status === '0'"
      :loading="loading"
      height="100%"
      style="min-height: 260px"
      @reset-columns="resetColumns"
    >
      <template #toolbarActions>
        <VBtn variant="text" @click="push('system/user/index')">返回</VBtn>
        <VBtn
          v-if="hasAuth('system:user:edit')"
          color="primary"
          :loading="busy"
          :disabled="!user || params?.userId === '1761100000000000001'"
          @click="save"
        >
          保存
        </VBtn>
      </template>
    </ProTable>
  </ListPageLayout>
</template>
