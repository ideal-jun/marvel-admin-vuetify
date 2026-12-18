<script setup lang="ts">
import { $t } from '@/locales';
import { message } from '@/utils/ui';
import { useColumnStorage } from '@/hooks/common/column-storage';
import { useProColumns } from '@/hooks/common/pro-table';
import { ref, watch } from 'vue';
import {
  fetchUserRoles,
  assignUserRoles,
  type AssignedRole as Row,
  type AssignmentUser as User
} from '@/service/api/system/user';
import { useNavigation, usePageParams } from '@/hooks/common/navigation';
import { useAuth } from '@/hooks/business/auth';
const params = usePageParams('system/user/authRole', p =>
  typeof p.userId === 'string' && /^\d+$/.test(p.userId) ? { userId: p.userId } : null
);
const { push } = useNavigation();
const { hasAuth } = useAuth();
const canQuery = hasAuth('system:user:query');
const canSave = canQuery && hasAuth('system:user:edit');
const roles = ref<Row[]>([]),
  selected = ref<(string | number)[]>([]),
  user = ref<User>();
const { columns, columnChecks, resetColumns } = useProColumns<Row>(
  () => [
    { field: 'roleName', title: $t('page.manage.role.roleName'), minWidth: 160 },
    { field: 'roleKey', title: $t('page.manage.user.permissionKey'), minWidth: 140 },
    { field: 'remark', title: $t('common.remark'), minWidth: 160 }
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
    loading.value = canQuery && Boolean(p);
    if (!canQuery || !p) return;
    const { data, error } = await fetchUserRoles(p.userId);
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
  if (!canSave || !user.value || !params.value || busy.value) return;
  busy.value = true;
  const assigned = new Set(selected.value);
  for (const role of roles.value) {
    if (role.status !== '0' && role.flag) assigned.add(String(role.roleId));
  }
  if (!assigned.size) {
    busy.value = false;
    message.warning($t('page.manage.user.roleRequired'));
    return;
  }
  const { error } = await assignUserRoles(params.value.userId, [...assigned]);
  busy.value = false;
  if (!error) {
    message.success($t('page.manage.user.assigned'));
    push('system/user/index');
  }
}
</script>

<template>
  <ListPageLayout>
    <ProTable
      v-model="selected"
      v-model:column-checks="columnChecks"
      :toolbar="{
        title: $t('page.manage.user.assignRoles') + ' · ' + (user?.nickName ?? '') + ' ' + (user?.userName ?? '')
      }"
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
        <VBtn variant="text" @click="push('system/user/index')">{{ $t('common.back') }}</VBtn>
        <VBtn
          v-if="canSave"
          color="primary"
          :loading="busy"
          :disabled="!user || params?.userId === '1761100000000000001'"
          @click="save"
        >
          {{ $t('common.save') }}
        </VBtn>
      </template>
    </ProTable>
  </ListPageLayout>
</template>
