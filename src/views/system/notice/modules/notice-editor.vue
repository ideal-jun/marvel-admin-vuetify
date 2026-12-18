<script setup lang="ts">
import { $t } from '@/locales/core';
import { ref } from 'vue';
import { fetchNotice, saveNotice, type NoticeForm } from '@/service/api/system/notice';
import EditorDialog from '../../modules/editor-dialog.vue';
import { useEditor, editorFields, fillForm } from '../../modules/use-editor';

defineProps<{ persistent?: boolean }>();
const emit = defineEmits<{ saved: [] }>();
const { visible, busy, open: prepare, submit } = useEditor(() => emit('saved'));
const { field, choices } = editorFields<NoticeForm>('notice');
const form = ref<NoticeForm>();
function open(id?: string) {
  return prepare(async () => {
    const detail = id ? await fetchNotice(id) : null;
    if (detail?.error) return false;
    form.value = fillForm<NoticeForm>(
      { noticeId: id, noticeTitle: '', noticeType: '1', status: '0', noticeContent: '', remark: '' },
      detail?.data
    );

    return true;
  });
}
function save() {
  const values = form.value;
  if (values) return submit(() => saveNotice(values));
}
defineExpose({ open });
</script>

<template>
  <EditorDialog
    v-model="visible"
    :loading="busy"
    :persistent="persistent"
    :title="
      $t(form?.noticeId ? 'page.manage.system.edit' : 'page.manage.system.add', {
        name: $t('page.manage.system.notice')
      })
    "
    @submit="save"
  >
    <VRow v-if="form">
      <VCol cols="12" sm="6">
        <VTextField v-model="form.noticeTitle" v-bind="field('noticeTitle')" autocomplete="off" />
      </VCol>
      <VCol cols="12" sm="6">
        <DictSelect
          v-model="form.noticeType"
          v-bind="field('noticeType')"
          type="sys_notice_type"
          searchable
          :fallback="choices('noticeType')"
        />
      </VCol>
      <VCol cols="12" sm="6">
        <DictSelect
          v-model="form.status"
          v-bind="field('status')"
          type="sys_notice_status"
          searchable
          :fallback="choices('status')"
        />
      </VCol>
      <VCol cols="12"><VTextarea v-model="form.noticeContent" v-bind="field('noticeContent')" :rows="8" /></VCol>
      <VCol cols="12"><VTextarea v-model="form.remark" v-bind="field('remark')" :rows="2" /></VCol>
    </VRow>
  </EditorDialog>
</template>
