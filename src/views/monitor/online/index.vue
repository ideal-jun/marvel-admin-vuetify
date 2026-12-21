<script setup lang="ts">
import { $t } from '@/locales/core';
import { message } from '@/utils/ui';
import { computed, onMounted, ref } from 'vue';

import { useColumnStorage } from '@/hooks/common/column-storage';
import { useProColumns, type ProColumn } from '@/hooks/common/pro-table';
import { useAuth } from '@/hooks/business/auth';
import { useAuthStore } from '@/store/modules/auth';
import { formatTimestamp } from '@/utils/timestamp';
import { fetchSessions, logoutSession, type Session } from '@/service/api/monitor/online';
import { confirmAction } from '../../system/modules/actions';
import { cleanFilters } from '../../system/modules/filters';

const auth = useAuthStore();
const { hasAuth } = useAuth();
const query = ref({ userName: '', ipaddr: '' });
const applied = ref<Partial<typeof query.value>>({});
const rows = ref<(Session & { id: number })[]>([]);
const loading = ref(false);
const busy = ref(false);
const page = ref(1);
const pageSize = ref(10);
const canLogout = computed(() => hasAuth('monitor:online:forceLogout'));
const { columns, columnChecks, resetColumns } = useProColumns<Session, 'operate'>(() => {
  const list: ProColumn<Session, 'operate'>[] = [
    { field: 'userName', title: $t('page.manage.system.username'), minWidth: 145, slots: { default: 'userName' } },
    { field: 'deptName', title: $t('page.manage.system.deptId'), minWidth: 130 },
    { field: 'ipaddr', title: $t('page.manage.system.loginIp'), minWidth: 150 },
    { field: 'loginLocation', title: $t('page.manage.system.location'), minWidth: 130 },
    { field: 'browser', title: $t('page.manage.system.browser'), minWidth: 125, visible: false },
    { field: 'os', title: $t('page.manage.system.os'), minWidth: 130, visible: false },
    { field: 'loginTime', title: $t('page.manage.system.loginTime'), minWidth: 180, slots: { default: 'loginTime' } },
    { field: 'deviceType', title: $t('page.manage.system.deviceType'), minWidth: 110 }
  ];
  if (canLogout.value)
    list.push({
      field: 'operate',
      title: $t('common.operate'),
      width: 105,
      align: 'center',
      fixed: 'right',
      slots: { default: 'operate' }
    });
  return list;
}, useColumnStorage('monitor.online'));
// 在线会话接口返回全部匹配项，分页只切换本地数据。
const visibleRows = computed(() => rows.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value));
let revision = 0;
async function load() {
  const version = ++revision;
  loading.value = true;
  const { data, error } = await fetchSessions('admin', applied.value);
  if (version !== revision) return;
  loading.value = false;
  if (error) return;
  rows.value = data.rows.map((row, index) => ({ ...row, id: index + 1 }));
  page.value = Math.min(page.value, Math.max(1, Math.ceil(rows.value.length / pageSize.value)));
}
function search() {
  applied.value = cleanFilters(query.value);
  page.value = 1;
  load();
}
function changeSize(size: number) {
  pageSize.value = size;
  page.value = 1;
}
async function logout(row: Session) {
  if (!canLogout.value || busy.value || !row.tokenId || auth.token === row.tokenId) return;
  if (!(await confirmAction($t('page.monitor.force', { name: row.userName, ip: row.ipaddr })))) return;
  busy.value = true;
  try {
    const { error } = await logoutSession(row.tokenId, 'admin');
    if (!error) {
      message.success($t('page.monitor.ended'));
      await load();
    }
  } finally {
    busy.value = false;
  }
}
onMounted(load);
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
            :placeholder="$t('page.monitor.nameHint')"
          />
        </VCol>
        <VCol>
          <VTextField
            v-model="query.ipaddr"
            :label="$t('page.manage.system.loginIp')"
            :placeholder="$t('page.monitor.ipHint')"
          />
        </VCol>
      </ProSearchPanel>
    </template>
    <ProTable
      v-model:page="page"
      v-model:column-checks="columnChecks"
      :filtered="Object.keys(applied).length > 0"
      :page-size="pageSize"
      :columns="columns"
      :data="visibleRows"
      :loading="loading"
      :total="rows.length"
      height="100%"
      :toolbar="{ title: $t('page.monitor.online'), refresh: true }"
      @reset-columns="resetColumns"
      @update:page-size="changeSize"
      @refresh="load"
    >
      <template #userName="{ row }">
        <ProTableCell>{{ row.userName }}</ProTableCell>
        <VChip v-if="row.tokenId === auth.token" size="x-small" color="primary">{{ $t('page.monitor.current') }}</VChip>
      </template>
      <template #loginTime="{ row }">
        {{ formatTimestamp(row.loginTime) }}
      </template>
      <template #operate="{ row }">
        <ProTableActions>
          <VBtn
            v-if="canLogout && row.tokenId !== auth.token"
            variant="text"
            size="small"
            slim
            color="error"
            :disabled="busy || loading || !row.tokenId"
            @click="logout(row)"
          >
            {{ $t('page.monitor.logout') }}
          </VBtn>
          <ProTableCell v-else tone="muted">—</ProTableCell>
        </ProTableActions>
      </template>
    </ProTable>
  </ListPageLayout>
</template>
