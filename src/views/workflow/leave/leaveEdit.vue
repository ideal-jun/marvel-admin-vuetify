<script setup lang="ts">
import { ref, watch } from 'vue';
import { usePageParams } from '@/hooks/common/navigation';
import { useAuth } from '@/hooks/business/auth';
import { fetchLeave, type Leave } from '@/service/api/workflow-runtime';
import { statusLabel, canRevise } from '../modules/runtime';
import Editor from './modules/editor.vue';
import WorkDialog from '../modules/work-dialog.vue';
const { hasAuth } = useAuth();
const params = usePageParams('workflow/leave/leaveEdit', raw => {
  const id = raw.businessId ?? raw.id;
  return typeof id === 'string' && /^\d+$/.test(id) ? { businessId: id } : null;
});
const editor = ref<InstanceType<typeof Editor>>();
const detail = ref<InstanceType<typeof WorkDialog>>();
const record = ref<Leave>();
const loading = ref(false);
let version = 0;
async function load() {
  const current = ++version;
  record.value = undefined;
  loading.value = false;
  if (!params.value || !hasAuth('workflow:leave:query')) return;
  loading.value = true;
  const result = await fetchLeave(params.value.businessId);
  if (current !== version) return;
  loading.value = false;
  if (!result.error) record.value = result.data;
}
watch(params, load, { immediate: true });
</script>

<template>
  <VCard title="请假申请" :loading="loading">
    <VCardText v-if="record">
      <VRow>
        <VCol cols="12" sm="6">申请编号　{{ record.applyCode }}</VCol>
        <VCol cols="12" sm="6">状态　{{ statusLabel(record.status) }}</VCol>
        <VCol cols="12" sm="6">请假类型　{{ record.leaveType }}</VCol>
        <VCol cols="12" sm="6">请假天数　{{ record.leaveDays }}</VCol>
        <VCol cols="12">请假日期　{{ record.startDate.slice(0, 10) }} 至 {{ record.endDate.slice(0, 10) }}</VCol>
        <VCol cols="12" class="break-words">请假原因　{{ record.remark || '—' }}</VCol>
      </VRow>
    </VCardText>
    <VCardText v-else-if="!loading">未找到请假申请或无查询权限。</VCardText>
    <VCardActions v-if="record">
      <VBtn
        v-if="record.status !== 'draft' && hasAuth('workflow:instance:query')"
        @click="detail?.open(undefined, undefined, record)"
      >
        审批记录
      </VBtn>
      <VBtn
        v-if="canRevise(record.status) && hasAuth('workflow:leave:edit')"
        color="primary"
        @click="editor?.open(record.id)"
      >
        编辑
      </VBtn>
    </VCardActions>
    <Editor ref="editor" @saved="load" />
    <WorkDialog ref="detail" />
  </VCard>
</template>
