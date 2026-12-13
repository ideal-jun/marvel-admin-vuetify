<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { $t } from '@/locales';
import { fetchGetRoleList } from '@/service/api';
import { enableStatusRecord } from '@/constants/business';
import RoleSearch from './modules/role-search.vue';
import RoleOperateDrawer from './modules/role-operate-drawer.vue';

defineOptions({ name: 'ManageRole' });

const searchParams = reactive<Api.SystemManage.RoleSearchParams>({
  current: 1,
  size: 10,
  roleName: null,
  roleCode: null,
  status: null
});

const rows = ref<Api.SystemManage.Role[]>([]);

const total = ref(0);

const page = ref(1);

const pageSize = ref(10);

const loading = ref(false);

const checkedRowKeys = ref<number[]>([]);

const drawerVisible = ref(false);

const operateType = ref<'add' | 'edit'>('add');

const editingRow = ref<Api.SystemManage.Role | null>(null);

const headers = computed(() => [
  { title: $t('common.index'), key: 'index', sortable: false, width: 64 },
  { title: $t('page.manage.role.roleName'), key: 'roleName', sortable: false },
  { title: $t('page.manage.role.roleCode'), key: 'roleCode', sortable: false },
  { title: $t('page.manage.role.roleDesc'), key: 'roleDesc', sortable: false },
  { title: $t('page.manage.role.roleStatus'), key: 'status', sortable: false, width: 100 },
  { title: $t('common.operate'), key: 'operate', sortable: false, width: 120, align: 'center' as const }
]);

async function getData() {
  searchParams.current = page.value;
  searchParams.size = pageSize.value;

  loading.value = true;

  const { data, error } = await fetchGetRoleList(searchParams);

  loading.value = false;

  if (error) return;

  rows.value = data.records;
  total.value = data.total;
}

function getDataByPage() {
  page.value = 1;
  getData();
}

function openAddDialog() {
  operateType.value = 'add';
  editingRow.value = null;
  drawerVisible.value = true;
}

function openEditDialog(row: Api.SystemManage.Role) {
  operateType.value = 'edit';
  editingRow.value = row;
  drawerVisible.value = true;
}

async function confirmDelete() {
  return (
    (await window.$dialog?.warning({
      title: $t('common.tip'),
      content: $t('common.confirmDelete'),
      positiveText: $t('common.confirm'),
      negativeText: $t('common.cancel')
    })) ?? false
  );
}

async function handleDelete() {
  if (!(await confirmDelete())) return;

  window.$message?.success($t('common.deleteSuccess'));
  getData();
}

async function handleBatchDelete() {
  if (!checkedRowKeys.value.length) return;

  if (!(await confirmDelete())) return;

  window.$message?.success($t('common.deleteSuccess'));
  checkedRowKeys.value = [];
  getData();
}

watch(pageSize, () => {
  page.value = 1;
});

watch([page, pageSize], () => {
  getData();
});

onMounted(() => {
  getData();
});
</script>

<template>
  <div>
    <VRow>
      <VCol cols="12">
        <RoleSearch v-model:model="searchParams" @search="getDataByPage" />
      </VCol>

      <VCol cols="12">
        <VCard>
          <VCardTitle class="d-flex align-center">
            {{ $t('page.manage.role.title') }}
            <VSpacer />
            <VBtn
              variant="tonal"
              color="error"
              prepend-icon="mdi-delete-sweep-outline"
              :disabled="!checkedRowKeys.length"
              @click="handleBatchDelete"
            >
              {{ $t('common.batchDelete') }}
            </VBtn>
            <VBtn color="primary" variant="flat" prepend-icon="mdi-plus" class="ml-2" @click="openAddDialog">
              {{ $t('page.manage.role.addRole') }}
            </VBtn>
          </VCardTitle>

          <VDataTableServer
            v-model="checkedRowKeys"
            v-model:page="page"
            v-model:items-per-page="pageSize"
            :headers="headers"
            :items="rows"
            :items-length="total"
            :items-per-page-options="[10, 15, 20, 25, 30]"
            :loading="loading"
            item-value="id"
            show-select
          >
            <template #item.index="{ index }">
              {{ (page - 1) * pageSize + index + 1 }}
            </template>

            <template #item.status="{ item }">
              <VChip
                v-if="item.status"
                :color="item.status === '1' ? 'success' : 'warning'"
                size="small"
                variant="tonal"
              >
                {{ $t(enableStatusRecord[item.status]) }}
              </VChip>
            </template>

            <template #item.operate="{ item }">
              <VBtn
                icon="mdi-pencil-outline"
                size="small"
                variant="text"
                color="primary"
                :title="$t('common.edit')"
                @click="openEditDialog(item)"
              />
              <VBtn
                icon="mdi-delete-outline"
                size="small"
                variant="text"
                color="error"
                :title="$t('common.delete')"
                @click="handleDelete()"
              />
            </template>
          </VDataTableServer>
        </VCard>
      </VCol>
    </VRow>

    <RoleOperateDrawer
      v-model:visible="drawerVisible"
      :operate-type="operateType"
      :row-data="editingRow"
      @submitted="getData"
    />
  </div>
</template>
