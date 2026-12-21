<script setup lang="ts">
import { flowTone } from '@/hooks/common/table-status';
import { $t } from '@/locales/core';
import { computed, ref } from 'vue';
import { onReactivated } from '@/hooks/common/on-reactivated';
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
import { canResubmit, flowStatusLabel } from './runtime';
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
    { field: 'index', title: $t('common.index'), type: 'seq', width: 56, align: 'center' },
    { field: 'flowName', title: $t('page.flowDefinition.name'), minWidth: 175, slots: { default: 'flowName' } },
    { field: 'nodeName', title: $t('page.workflow.node'), minWidth: 135 },
    { field: 'createByName', title: $t('page.workflow.initiator'), minWidth: 118 },
    {
      field: 'flowStatus',
      title: $t('page.workflow.status'),
      width: 110,
      align: 'center',
      slots: { default: 'flowStatus' }
    },
    { field: 'createTime', title: $t('page.manage.system.created'), minWidth: 178 },
    { field: 'flowCode', title: $t('page.flowDefinition.code'), minWidth: 160, visible: false },
    { field: 'businessId', title: $t('page.workflow.businessId'), minWidth: 188, visible: false },
    {
      field: 'operate',
      title: $t('common.operate'),
      fixed: 'right',
      align: 'center',
      width: props.source === 'mine' ? 166 : 116,
      slots: { default: 'operate' }
    }
  ],
  useColumnStorage('workflow.' + props.source)
);
const { data, loading, page, pageSize, total, getData, getDataByPage } = useProPagination<WorkItem>(
  ({ current, size }) => fetchWorkItems(source.value, { ...applied.value, pageNum: current, pageSize: size })
);
onReactivated(getData);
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
      message.success($t('common.done'));
      getData();
    }
  } finally {
    sending.value = false;
  }
}
function remove(row: WorkItem) {
  const finished = source.value === 'finished';
  change($t('page.workflow.removeInstance', { name: row.flowName }), () => deleteInstance(row.id, finished));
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
      message.success($t('page.workflow.voided'));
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
        <VCol>
          <VTextField
            v-model="filters.flowName"
            :label="$t('page.flowDefinition.name')"
            :placeholder="$t('page.flowDefinition.nameHint')"
          />
        </VCol>
        <VCol>
          <VTextField
            v-model="filters.flowCode"
            :label="$t('page.flowDefinition.code')"
            :placeholder="$t('page.flowDefinition.codeHint')"
          />
        </VCol>
        <VCol>
          <VTextField
            v-model="filters.nodeName"
            :label="$t('page.workflow.node')"
            :placeholder="$t('page.workflow.nodeHint')"
          />
        </VCol>
      </ProSearchPanel>
    </template>
    <ProTable
      v-model:column-checks="columnChecks"
      v-model:page="page"
      v-model:page-size="pageSize"
      :empty-text="instances ? undefined : $t('page.home.noTasks')"
      :filtered="Object.keys(applied).length > 0"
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
          <VBtn :value="props.source">{{ instances ? $t('page.workflow.running') : $t('page.workflow.pending') }}</VBtn>
          <VBtn :value="secondary">{{ instances ? $t('page.workflow.finished') : $t('page.workflow.completed') }}</VBtn>
        </VBtnToggle>
      </template>
      <template #flowName="{ row }">
        <ProTableCell tone="strong">{{ row.flowName }}</ProTableCell>
      </template>
      <template #flowStatus="{ row }">
        <ProTableStatus :tone="running && row.activityStatus === 0 ? 'muted' : flowTone(row.flowStatus)">
          {{ running && row.activityStatus === 0 ? $t('page.workflow.suspended') : flowStatusLabel(row) }}
        </ProTableStatus>
      </template>
      <template #operate="{ row }">
        <ProTableActions delete-in-menu :on-delete="instances && can('remove') ? () => remove(row) : undefined">
          <VBtn variant="text" size="small" slim @click="dialog?.open(row, source)">
            {{ source === 'waiting' ? $t('page.workflow.approve') : $t('common.details') }}
          </VBtn>
          <VBtn
            v-if="source === 'mine' && can('currentList') && canResubmit(row)"
            variant="text"
            size="small"
            slim
            @click="dialog?.open(row, 'mine', true)"
          >
            {{ $t('page.workflow.resubmit') }}
          </VBtn>
          <VBtn
            v-if="source === 'mine' && row.flowStatus === 'waiting' && can('cancel')"
            variant="text"
            size="small"
            slim
            @click="change($t('page.workflow.cancelQuestion'), () => cancelApplication(row.businessId))"
          >
            {{ $t('page.workflow.cancel') }}
          </VBtn>
          <template v-if="showMore" #more>
            <VListItem v-if="manageTask" :title="$t('page.workflow.remind')" @click="admin?.open(row, 'remind')" />
            <VListItem
              v-if="manageTask && hasAuth('system:user:query')"
              :title="$t('page.workflow.assign')"
              @click="admin?.open(row, 'assign')"
            />
            <VListItem
              v-if="instances && can('variableQuery')"
              :title="$t('page.workflow.variables')"
              @click="variables?.open(row)"
            />
            <VListItem
              v-if="running && can('active')"
              :title="row.activityStatus === 1 ? $t('page.flowDefinition.suspend') : $t('page.flowDefinition.activate')"
              @click="
                change(
                  row.activityStatus === 1 ? $t('page.workflow.suspendQuestion') : $t('page.workflow.activateQuestion'),
                  () => toggleInstance(row.id, row.activityStatus !== 1)
                )
              "
            />
            <VListItem
              v-if="running && can('invalid')"
              :title="$t('page.workflow.invalidate')"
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
        :title="$t('page.workflow.invalidateTitle')"
        :loading="sending"
        :confirm-disabled="!comment.trim()"
        :confirm-text="$t('page.workflow.invalidateConfirm')"
        @update:model-value="invalid = undefined"
        @confirm="invalidate"
      >
        <VTextarea v-model="comment" :label="$t('page.workflow.reason')" rows="3" />
      </AppDialog>
    </template>
  </ListPageLayout>
</template>
