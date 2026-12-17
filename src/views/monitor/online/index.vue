<script setup lang="ts">
import { message } from '@/utils/ui';
import { computed, onMounted, ref } from 'vue';

import { useColumnStorage } from '@/hooks/common/column-storage';
import { useProColumns, type ProColumn } from '@/hooks/common/pro-table';
import { useAuth } from '@/hooks/business/auth';
import { useAuthStore } from '@/store/modules/auth';
import { fetchSessions, logoutSession, loginTime, type Session } from '@/service/api/monitor/online';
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
    { field: 'userName', title: '用户名', minWidth: 145, slots: { default: 'userName' } },
    { field: 'deptName', title: '所属部门', minWidth: 130 },
    { field: 'ipaddr', title: '登录 IP', minWidth: 150 },
    { field: 'loginLocation', title: '登录地点', minWidth: 130 },
    { field: 'browser', title: '浏览器', minWidth: 125 },
    { field: 'os', title: '操作系统', minWidth: 130 },
    { field: 'loginTime', title: '登录时间', minWidth: 180, slots: { default: 'loginTime' } },
    { field: 'deviceType', title: '设备类型', minWidth: 110 },
    { field: 'clientKey', title: '客户端', minWidth: 130 }
  ];
  if (canLogout.value)
    list.push({
      field: 'operate',
      title: '操作',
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
  if (!(await confirmAction('确认强制下线 ' + row.userName + ' 在 ' + row.ipaddr + ' 上的会话？'))) return;
  busy.value = true;
  try {
    const { error } = await logoutSession(row.tokenId, 'admin');
    if (!error) {
      message.success('会话已下线');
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
        <VCol><VTextField v-model="query.userName" label="用户名" placeholder="请输入完整用户名" /></VCol>
        <VCol><VTextField v-model="query.ipaddr" label="登录 IP" placeholder="请输入完整 IP 地址" /></VCol>
      </ProSearchPanel>
    </template>
    <ProTable
      v-model:page="page"
      v-model:column-checks="columnChecks"
      :page-size="pageSize"
      :columns="columns"
      :data="visibleRows"
      :loading="loading"
      :total="rows.length"
      height="100%"
      :toolbar="{ title: '在线用户', refresh: true }"
      @reset-columns="resetColumns"
      @update:page-size="changeSize"
      @refresh="load"
    >
      <template #userName="{ row }">
        <ProTableCell>{{ row.userName }}</ProTableCell>
        <VChip v-if="row.tokenId === auth.token" size="x-small" color="primary">当前</VChip>
      </template>
      <template #loginTime="{ row }">
        {{ loginTime(row.loginTime) }}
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
            强退
          </VBtn>
          <span v-else>—</span>
        </ProTableActions>
      </template>
    </ProTable>
  </ListPageLayout>
</template>
