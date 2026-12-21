<script setup lang="ts">
import { $t } from '@/locales/core';
import NoticeAudience from './notice-audience.vue';
import NoticeComposer from './notice-composer.vue';
import { ref } from 'vue';
import { fetchNotice, saveNotice, type NoticeForm } from '@/service/api/system/notice';
import EditorDialog from '../../modules/editor-dialog.vue';
import { useEditor, editorFields, fillForm } from '../../modules/use-editor';

defineProps<{ persistent?: boolean }>();
const emit = defineEmits<{ saved: [] }>();
const { visible, busy, open: prepare, submit } = useEditor(() => emit('saved'));
const { field, choices } = editorFields<NoticeForm>('notice');
const uploading = ref(false);
const editorKey = ref(0);
const form = ref<NoticeForm>();

function open(id?: string) {
  return prepare(async () => {
    const detail = id ? await fetchNotice(id) : null;
    if (detail?.error) return false;
    uploading.value = false;
    editorKey.value += 1;
    form.value = fillForm<NoticeForm>(
      {
        noticeId: id,
        noticeTitle: '',
        noticeType: '1',
        noticeScope: 'ALL',
        targetIds: '',
        noticeContent: '',
        remark: ''
      },
      detail?.data
    );

    return true;
  });
}
function save() {
  const values = form.value;
  if (values && !uploading.value) return submit(() => saveNotice(values));
}
defineExpose({ open });
</script>

<template>
  <EditorDialog
    v-model="visible"
    :loading="busy || uploading"
    :max-width="920"
    :persistent="persistent"
    :title="
      $t(form?.noticeId ? 'page.manage.system.edit' : 'page.manage.system.add', {
        name: $t('page.manage.system.notice')
      })
    "
    :confirm-text="$t('page.manage.system.saveDraft')"
    @submit="save"
  >
    <VRow v-if="form">
      <VCol cols="12" sm="12" md="8">
        <VTextField v-model="form.noticeTitle" v-bind="field('noticeTitle')" autocomplete="off" />
      </VCol>
      <VCol cols="12" sm="12" md="4">
        <DictSelect
          v-model="form.noticeType"
          v-bind="field('noticeType')"
          type="sys_notice_type"
          searchable
          :fallback="choices('noticeType')"
        />
      </VCol>
      <VCol cols="12">
        <NoticeAudience :key="editorKey" v-model:scope="form.noticeScope" v-model:target-ids="form.targetIds" />
      </VCol>
      <VCol cols="12">
        <NoticeComposer
          :key="editorKey"
          v-model="form.noticeContent"
          v-model:uploading="uploading"
          v-bind="field('noticeContent')"
        />
      </VCol>
      <VCol cols="12"><VTextarea v-model="form.remark" v-bind="field('remark')" :rows="2" /></VCol>
    </VRow>
  </EditorDialog>
</template>
