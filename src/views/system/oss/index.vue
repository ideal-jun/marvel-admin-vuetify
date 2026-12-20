<script setup lang="ts">
import Management from '@/views/system/modules/management.vue';
import { $t } from '@/locales';
import { useNavigation } from '@/hooks/common/navigation';
import { useAuth } from '@/hooks/business/auth';
import { download } from '../modules/actions';
import FilePreview from './modules/file-preview.vue';
const { push, hasPage } = useNavigation();
const { hasAuth } = useAuth();
</script>

<template>
  <Management resource="oss">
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
        :title="$t('page.manage.system.download')"
        @click="download(spec.url + '/download/' + id, String(row.originalName))"
      />
    </template>
    <template v-if="hasAuth('system:oss:download')" #preview="{ row, spec, id }">
      <FilePreview
        v-if="/\.(png|jpe?g|webp|gif|avif)$/i.test(String(row.originalName))"
        :url="spec.url + '/download/' + id"
      />
    </template>
  </Management>
</template>
