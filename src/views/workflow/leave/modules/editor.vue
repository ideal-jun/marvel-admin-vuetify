<script setup lang="ts">
import { computed, ref } from 'vue';
import { useAuth } from '@/hooks/business/auth';
import { fetchLeave, saveLeave, type Leave } from '@/service/api/workflow-runtime';
import { fetchDefinitions, type Definition } from '@/service/api/workflow';
import { message } from '@/utils/ui';
import EditorDialog from '@/views/system/modules/editor-dialog.vue';
import { useEditor } from '@/views/system/modules/use-editor';
import { canRevise, availableLeaveFlow, leaveInput, leaveTypes } from '../../modules/runtime';

const emit = defineEmits<{ saved: [] }>();
const { visible, busy, open: prepare, submit } = useEditor(() => emit('saved'));
const { hasAuth } = useAuth();
const current = ref<Leave>();
const startFlow = ref(false);
const flows = ref<Definition[]>([]);
const form = ref<{ start: string | null; end: string | null; leaveType: string; remark: string; flowCode?: string }>({
  start: null,
  end: null,
  leaveType: '',
  remark: ''
});
const values = computed(() => leaveInput(form.value, current.value));
const canStart = hasAuth('workflow:leave:add');
async function loadFlows() {
  flows.value = [];
  if (!canStart || !hasAuth('workflow:definition:list')) return;
  let pageNum = 1;
  while (true) {
    const { data, error } = await fetchDefinitions(true, { pageNum, pageSize: 100 });
    if (error) return;
    flows.value.push(...data.rows.filter(availableLeaveFlow));
    if (!data.rows.length || pageNum * 100 >= Number(data.total)) break;
    pageNum++;
  }
}
function open(id?: string, start = false) {
  return prepare(async () => {
    let item: Leave | undefined;
    if (id) {
      const { data, error } = await fetchLeave(id);
      if (error || !data) return false;
      if (!canRevise(data.status)) {
        message.warning('当前申请状态已变化，请刷新列表');
        return false;
      }
      item = data;
    }
    await loadFlows();
    current.value = item;
    startFlow.value = start;
    form.value = {
      start: item?.startDate.slice(0, 10) ?? null,
      end: item?.endDate.slice(0, 10) ?? null,
      leaveType: item?.leaveType ?? '',
      remark: item?.remark ?? '',
      flowCode: item?.flowCode ?? (flows.value.length === 1 ? flows.value[0].flowCode : undefined)
    };
    return true;
  });
}
function save() {
  const input = values.value;
  if (!input) {
    message.warning('请选择完整的请假日期');
    return;
  }
  if (startFlow.value && !input.flowCode) {
    message.warning('请选择已发布的请假流程');
    return;
  }
  return submit(() => saveLeave(input, startFlow.value));
}
defineExpose({ open });
</script>

<template>
  <EditorDialog
    v-model="visible"
    :title="startFlow ? '提交请假申请' : current ? '编辑请假申请' : '新增请假申请'"
    :loading="busy"
    @submit="save"
  >
    <VRow>
      <VCol cols="12" sm="6">
        <VSelect
          v-model="form.leaveType"
          :items="leaveTypes"
          label="请假类型"
          :rules="[v => !!v || '请选择请假类型']"
        />
      </VCol>
      <VCol cols="12" sm="6">
        <DateRange
          v-model:start="form.start"
          v-model:end="form.end"
          label="请假日期"
          :rules="[() => (!!form.start && !!form.end) || '请选择请假日期']"
        />
      </VCol>
      <VCol cols="12" sm="6"><VTextField :model-value="values?.leaveDays" label="请假天数" readonly /></VCol>
      <VCol v-if="canStart" cols="12" sm="6">
        <VSelect
          v-model="startFlow"
          :items="[
            { title: '仅保存', value: false },
            { title: '提交审批', value: true }
          ]"
          label="保存方式"
        />
      </VCol>
      <VCol v-if="startFlow" cols="12">
        <VSelect
          v-if="hasAuth('workflow:definition:list')"
          v-model="form.flowCode"
          :items="flows"
          item-title="flowName"
          item-value="flowCode"
          label="请假流程"
          :readonly="!!current?.flowCode"
          no-data-text="暂无已发布且激活的请假流程"
          :rules="[v => !!v || '请选择请假流程']"
        />
        <VTextField
          v-else
          v-model.trim="form.flowCode"
          label="请假流程编码"
          :readonly="!!current?.flowCode"
          :rules="[v => !!v || '请输入请假流程编码']"
        />
      </VCol>
      <VCol cols="12"><VTextarea v-model="form.remark" rows="3" maxlength="255" label="请假原因" /></VCol>
    </VRow>
  </EditorDialog>
</template>
