<script setup lang="ts">
import { computed, ref, onActivated } from 'vue';
import { useAuth } from '@/hooks/business/auth';
import { useColumnStorage } from '@/hooks/common/column-storage';
import { useProColumns, useProPagination } from '@/hooks/common/pro-table';
import {
  fetchWorkItems,
  cancelApplication,
  toggleInstance,
  deleteInstance,
  invalidateInstance,
  type Queue,
  type WorkItem
} from '@/service/api/workflow-runtime';
import { cleanFilters } from '@/views/system/modules/filters';
import { confirmAction } from '@/views/system/modules/actions';
import { message } from '@/utils/ui';
import { statusLabel } from './runtime';
import Variables from './variables.vue';
import TaskAdmin from './task-admin.vue';
import WorkDialog from './work-dialog.vue';

const props = defineProps<{ source: Queue; title: string }>();
const { hasAuth } = useAuth();
const can = (key: string) => hasAuth('workflow:instance:' + key);
const source = ref<Queue>(props.source);
const instances = props.source === 'running';
const monitor = instances || props.source === 'all';
const secondary = instances ? 'finished' : 'allDone';
const running = computed(() => source.value === 'running');
const dialog = ref<InstanceType<typeof WorkDialog>>();
const variables = ref<InstanceType<typeof Variables>>();
const admin = ref<InstanceType<typeof TaskAdmin>>();
const manageTask = computed(() => source.value === 'all' && hasAuth('workflow:task:edit'));
const showMore = computed(
  () => manageTask.value || (instances && can('variableQuery')) || (running.value && (can('active') || can('invalid')))
);
const filters = ref<{ flowName?: string; flowCode?: string; nodeName?: string }>({});
const applied = ref<typeof filters.value>({});
const { columns, columnChecks, resetColumns } = useProColumns<WorkItem, 'index' | 'operate'>(
  () => [
    { field: 'index', title: '序号', type: 'seq', width: 72, align: 'center' },
    { field: 'flowName', title: '流程名称', minWidth: 175, slots: { default: 'flowName' } },
    { field: 'nodeName', title: '流程节点', minWidth: 135 },
    { field: 'createByName', title: '发起人', minWidth: 118 },
    { field: 'flowStatus', title: '流程状态', minWidth: 116, slots: { default: 'flowStatus' } },
    { field: 'createTime', title: '创建时间', minWidth: 178 },
    { field: 'flowCode', title: '流程编码', minWidth: 160 },
    { field: 'businessId', title: '业务编号', minWidth: 188 },
    {
      field: 'operate',
      title: '操作',
      fixed: 'right',
      align: 'center',
      width: instances ? 190 : 150,
      slots: { default: 'operate' }
    }
  ],
  useColumnStorage('workflow.' + props.source)
);
const { data, loading, page, pageSize, total, getData, getDataByPage } = useProPagination<WorkItem>(
  async ({ current, size }) => {
    const result = await fetchWorkItems(source.value, { ...applied.value, pageNum: current, pageSize: size });
    return {
      data: result.error ? null : { records: result.data.rows, total: Number(result.data.total), current, size }
    };
  }
);
let activated = false;
onActivated(() => {
  if (activated) getData();
  activated = true;
});
function search() {
  applied.value = cleanFilters(filters.value);
  getDataByPage();
}
function changeQueue(value: Queue) {
  source.value = value;
  getDataByPage();
}
const sending = ref(false);
async function change(question: string, send: () => Promise<{ error: unknown; data: unknown }>) {
  if (sending.value || !(await confirmAction(question))) return;
  sending.value = true;
  try {
    const result = await send();
    if (!result.error && result.data !== false) {
      message.success('操作成功');
      getData();
    }
  } finally {
    sending.value = false;
  }
}
function remove(row: WorkItem) {
  const finished = source.value === 'finished';
  change('确认删除《' + row.flowName + '》的流程实例和审批记录？', () => deleteInstance(row.id, finished));
}
const invalid = ref<WorkItem>();
const comment = ref('');
async function invalidate() {
  if (!invalid.value || !comment.value.trim() || sending.value) return;
  sending.value = true;
  try {
    const result = await invalidateInstance(invalid.value.id, comment.value.trim());
    if (!result.error && result.data !== false) {
      invalid.value = undefined;
      getData();
      message.success('流程已作废');
    }
  } finally {
    sending.value = false;
  }
}
</script>

<template>
  <ListPageLayout>
    <template #search>
      <ProSearchPanel
        v-model:model="filters"
        :active-count="Object.keys(applied).length"
        @search="search"
        @reset="search"
      >
        <VCol><VTextField v-model="filters.flowName" label="流程名称" placeholder="请输入流程名称" /></VCol>
        <VCol><VTextField v-model="filters.flowCode" label="流程编码" placeholder="请输入流程编码" /></VCol>
        <VCol><VTextField v-model="filters.nodeName" label="流程节点" placeholder="请输入流程节点" /></VCol>
      </ProSearchPanel>
    </template>
    <ProTable
      v-model:column-checks="columnChecks"
      v-model:page="page"
      v-model:page-size="pageSize"
      :toolbar="{ title, refresh: true }"
      :columns="columns"
      :data="data"
      :loading="loading || sending"
      :total="total"
      height="100%"
      row-key="id"
      @reset-columns="resetColumns"
      @refresh="getData"
    >
      <template v-if="monitor" #toolbarInfo>
        <VBtnToggle
          :model-value="source"
          mandatory
          divided
          variant="outlined"
          density="compact"
          color="primary"
          @update:model-value="changeQueue"
        >
          <VBtn :value="props.source">{{ instances ? '运行中' : '待办' }}</VBtn>
          <VBtn :value="secondary">{{ instances ? '已结束' : '已办' }}</VBtn>
        </VBtnToggle>
      </template>
      <template #flowName="{ row }">
        <ProTableCell tone="strong">{{ row.flowName }}</ProTableCell>
      </template>
      <template #flowStatus="{ row }">
        <ProTableStatus :active="row.flowStatus === 'finish' || row.flowStatus === 'waiting'">
          {{ running && row.activityStatus === 0 ? '已挂起' : row.flowStatusName || statusLabel(row.flowStatus) }}
        </ProTableStatus>
      </template>
      <template #operate="{ row }">
        <ProTableActions :on-delete="instances && can('remove') ? () => remove(row) : undefined">
          <VBtn variant="text" size="small" slim @click="dialog?.open(row, source)">
            {{ source === 'waiting' ? '审批' : '详情' }}
          </VBtn>
          <VBtn
            v-if="source === 'mine' && row.flowStatus === 'waiting' && can('cancel')"
            variant="text"
            size="small"
            slim
            @click="change('确认撤销这份申请？', () => cancelApplication(row.businessId))"
          >
            撤销
          </VBtn>
          <template v-if="showMore" #more>
            <VListItem v-if="manageTask" title="催办" @click="admin?.open(row, 'remind')" />
            <VListItem
              v-if="manageTask && hasAuth('system:user:query')"
              title="修改办理人"
              @click="admin?.open(row, 'assign')"
            />
            <VListItem v-if="instances && can('variableQuery')" title="流程变量" @click="variables?.open(row)" />
            <VListItem
              v-if="running && can('active')"
              :title="row.activityStatus === 1 ? '挂起' : '激活'"
              @click="
                change(row.activityStatus === 1 ? '确认挂起该流程？' : '确认激活该流程？', () =>
                  toggleInstance(row.id, row.activityStatus !== 1)
                )
              "
            />
            <VListItem
              v-if="running && can('invalid')"
              title="作废"
              @click="
                comment = '';
                invalid = row;
              "
            />
          </template>
        </ProTableActions>
      </template>
    </ProTable>
    <template #overlay>
      <Variables v-if="instances" ref="variables" />
      <TaskAdmin v-if="props.source === 'all'" ref="admin" @saved="getData" />
      <WorkDialog ref="dialog" @saved="getData" />
      <AppDialog
        :model-value="!!invalid"
        title="作废流程"
        :loading="sending"
        :confirm-disabled="!comment.trim()"
        confirm-text="确认作废"
        @update:model-value="invalid = undefined"
        @confirm="invalidate"
      >
        <VTextarea v-model="comment" label="作废原因" rows="3" />
      </AppDialog>
    </template>
  </ListPageLayout>
</template>
