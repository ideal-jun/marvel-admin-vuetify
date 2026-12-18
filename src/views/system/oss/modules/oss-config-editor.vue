<script setup lang="ts">
import { $t } from '@/locales/core';
import { ref } from 'vue';
import { fetchOssConfig, saveOssConfig, type OssConfigForm } from '@/service/api/system/oss-config';
import EditorDialog from '../../modules/editor-dialog.vue';
import { useEditor, editorFields, fillForm } from '../../modules/use-editor';

defineProps<{ persistent?: boolean }>();
const emit = defineEmits<{ saved: [] }>();
const { visible, busy, open: prepare, submit } = useEditor(() => emit('saved'));
const { field, choices, options } = editorFields<OssConfigForm>('ossConfig');
const form = ref<OssConfigForm>();
function open(id?: string) {
  return prepare(async () => {
    const detail = id ? await fetchOssConfig(id) : null;
    if (detail?.error) return false;
    form.value = fillForm<OssConfigForm>(
      {
        ossConfigId: id,
        configKey: '',
        endpoint: '',
        bucketName: '',
        accessKey: '',
        secretKey: '',
        prefix: '',
        domainUrl: '',
        region: '',
        isHttps: 'N',
        accessPolicy: '1',
        remark: '',
        status: 'N'
      },
      detail?.data
    );

    return true;
  });
}
function save() {
  const values = form.value;
  if (values) return submit(() => saveOssConfig(values));
}
defineExpose({ open });
</script>

<template>
  <EditorDialog
    v-model="visible"
    :loading="busy"
    :persistent="persistent"
    :title="
      $t(form?.ossConfigId ? 'page.manage.system.edit' : 'page.manage.system.add', {
        name: $t('page.manage.system.storage')
      })
    "
    @submit="save"
  >
    <VRow v-if="form">
      <VCol cols="12" sm="6">
        <VTextField v-model="form.configKey" v-bind="field('configKey')" autocomplete="off" />
      </VCol>
      <VCol cols="12" sm="6"><VTextField v-model="form.endpoint" v-bind="field('endpoint')" autocomplete="off" /></VCol>
      <VCol cols="12" sm="6">
        <VTextField v-model="form.bucketName" v-bind="field('bucketName')" autocomplete="off" />
      </VCol>
      <VCol cols="12" sm="6">
        <VTextField v-model="form.accessKey" v-bind="field('accessKey')" autocomplete="off" />
      </VCol>
      <VCol cols="12" sm="6">
        <VTextField v-model="form.secretKey" v-bind="field('secretKey')" type="password" autocomplete="new-password" />
      </VCol>
      <VCol cols="12" sm="6"><VTextField v-model="form.prefix" v-bind="field('prefix')" autocomplete="off" /></VCol>
      <VCol cols="12" sm="6">
        <VTextField v-model="form.domainUrl" v-bind="field('domainUrl')" autocomplete="off" />
      </VCol>
      <VCol cols="12" sm="6"><VTextField v-model="form.region" v-bind="field('region')" autocomplete="off" /></VCol>
      <VCol cols="12" sm="6">
        <DictSelect
          v-model="form.isHttps"
          v-bind="field('isHttps')"
          type="sys_yes_no"
          searchable
          :fallback="choices('isHttps')"
        />
      </VCol>
      <VCol cols="12" sm="6">
        <VAutocomplete v-model="form.accessPolicy" v-bind="field('accessPolicy')" :items="options('accessPolicy')" />
      </VCol>
      <VCol cols="12"><VTextarea v-model="form.remark" v-bind="field('remark')" :rows="2" /></VCol>
    </VRow>
  </EditorDialog>
</template>
