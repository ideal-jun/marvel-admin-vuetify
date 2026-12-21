<script setup lang="ts">
import { ref } from 'vue';
import Management from '@/views/system/modules/management.vue';
import { $t } from '@/locales';
import { useNavigation } from '@/hooks/common/navigation';
import { useAuth } from '@/hooks/business/auth';
import { download } from '../modules/actions';
import { fileName } from './modules/file-display';
import FilePreview from './modules/file-preview.vue';
import PdfPreview from './modules/pdf-preview.vue';

const pdf = ref<{ name: string; url: string }>();
const { push, hasPage } = useNavigation();
const { hasAuth } = useAuth();
</script>

<template>
  <Management resource="oss">
    <template #filePreview="{ row, spec, id }">
      <FilePreview
        thumbnail
        :name="fileName(row.originalName)"
        :url="hasAuth('system:oss:download') ? spec.url + '/download/' + id : undefined"
        @preview-pdf="pdf = $event"
      />
    </template>
    <template #field-originalName="{ row }">
      <span :title="fileName(row.originalName)">{{ fileName(row.originalName) }}</span>
    </template>
    <template #toolbarActions="{ reload }">
      <FileUpload v-if="hasAuth('system:oss:upload')" @uploaded="reload" />
      <VBtn
        v-if="hasAuth('system:ossConfig:list') && hasPage('system/oss/config')"
        prepend-icon="mdi-cog-outline"
        @click="push('system/oss/config')"
      >
        {{ $t('page.manage.system.storage') }}
      </VBtn>
    </template>
    <template v-if="hasAuth('system:oss:download')" #more="{ row, spec, id }">
      <VListItem
        :title="$t('common.download')"
        @click="download(spec.url + '/download/' + id, fileName(row.originalName))"
      />
    </template>
    <template v-if="hasAuth('system:oss:download')" #preview="{ row, spec, id }">
      <FilePreview :name="fileName(row.originalName)" :url="spec.url + '/download/' + id" @preview-pdf="pdf = $event" />
    </template>
    <template #overlay>
      <PdfPreview v-if="hasAuth('system:oss:download')" v-model="pdf" />
    </template>
  </Management>
</template>
