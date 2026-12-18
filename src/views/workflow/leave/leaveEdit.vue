<script setup lang="ts">
import { $t } from '@/locales/core';
import { ref, watch } from 'vue';
import { usePageParams } from '@/hooks/common/navigation';
import { useAuth } from '@/hooks/business/auth';
import { fetchLeave, type Leave } from '@/service/api/workflow-runtime';
import { statusLabel, canRevise, leaveTypeLabel } from '../modules/runtime';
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
  <VCard :title="$t('page.leave.title')" :loading="loading">
    <VCardText v-if="record">
      <VRow>
        <VCol cols="12" sm="6">{{ $t('page.leave.code') }}　{{ record.applyCode }}</VCol>
        <VCol cols="12" sm="6">{{ $t('page.manage.system.status') }}　{{ statusLabel(record.status) }}</VCol>
        <VCol cols="12" sm="6">{{ $t('page.leave.type') }}　{{ leaveTypeLabel(record.leaveType) }}</VCol>
        <VCol cols="12" sm="6">{{ $t('page.leave.duration') }}　{{ record.leaveDays }}</VCol>
        <VCol cols="12">
          {{ $t('page.leave.dates') }}　{{
            $t('page.leave.dateRange', { start: record.startDate.slice(0, 10), end: record.endDate.slice(0, 10) })
          }}
        </VCol>
        <VCol cols="12" class="break-words">{{ $t('page.leave.reason') }}　{{ record.remark || '—' }}</VCol>
      </VRow>
    </VCardText>
    <VCardText v-else-if="!loading">{{ $t('page.leave.missing') }}</VCardText>
    <VCardActions v-if="record">
      <VBtn
        v-if="record.status !== 'draft' && hasAuth('workflow:instance:query')"
        @click="detail?.open(undefined, undefined, record)"
      >
        {{ $t('page.workflow.history') }}
      </VBtn>
      <VBtn
        v-if="canRevise(record.status) && hasAuth('workflow:leave:edit')"
        color="primary"
        @click="editor?.open(record.id)"
      >
        {{ $t('common.edit') }}
      </VBtn>
    </VCardActions>
    <Editor ref="editor" @saved="load" />
    <WorkDialog ref="detail" />
  </VCard>
</template>
