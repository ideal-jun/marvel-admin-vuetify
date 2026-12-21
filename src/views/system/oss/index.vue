<script setup lang="ts">
import { ref } from 'vue';
import type { MediaSource } from '@/components/common/media-preview.vue';
import { prepareMediaStream } from '@/service/api/files';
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
const media = ref<MediaSource>();
const preparing = ref('');
const mediaDownload = ref('');

async function openMedia(id: string, name: string, type: MediaSource['type']) {
  if (preparing.value || !hasAuth('system:oss:download')) return;
  preparing.value = id;
  try {
    const src = await prepareMediaStream(id);
    if (src) {
      mediaDownload.value = '/resource/oss/download/' + id;
      media.value = { name, type, src };
    }
  } finally {
    preparing.value = '';
  }
}
</script>

<template>
  <Management resource="oss">
    <template #filePreview="{ row, spec, id }">
      <FilePreview
        :id="id"
        thumbnail
        :name="fileName(row.originalName)"
        :url="hasAuth('system:oss:download') ? spec.url + '/download/' + id : undefined"
        :loading="preparing === id"
        @preview-pdf="pdf = $event"
        @preview-media="openMedia(id, fileName(row.originalName), $event)"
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
      <FilePreview
        :name="fileName(row.originalName)"
        :url="spec.url + '/download/' + id"
        :loading="preparing === id"
        @preview-pdf="pdf = $event"
        @preview-media="openMedia(id, fileName(row.originalName), $event)"
      />
    </template>
    <template v-if="hasAuth('system:oss:download')" #overlay>
      <PdfPreview v-model="pdf" />
      <MediaPreview v-model="media">
        <template #fallback="{ file }">
          <VBtn prepend-icon="mdi-download-outline" @click="download(mediaDownload, file.name)">
            {{ $t('common.download') }}
          </VBtn>
        </template>
      </MediaPreview>
    </template>
  </Management>
</template>
