<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue';
import { $t } from '@/locales';

defineOptions({ name: 'ButtonAuthModal' });

interface Props {
  /** the role id */
  roleId: number;
}

const props = defineProps<Props>();

const visible = defineModel<boolean>('visible', { default: false });

type ButtonConfig = {
  id: number;
  label: string;
  code: string;
};

const buttons = shallowRef<ButtonConfig[]>([]);

const checks = ref<number[]>([]);

const title = computed(() => $t('common.edit') + $t('page.manage.role.buttonAuth'));

function getAllButtons() {
  // request
  buttons.value = Array.from({ length: 10 }, (_, index) => ({
    id: index + 1,
    label: `button${index + 1}`,
    code: `code${index + 1}`
  }));
}

function init() {
  getAllButtons();

  // 演示数据：默认勾选前 5 个
  checks.value = [1, 2, 3, 4, 5];

  console.log('roleId', props.roleId);
}

function handleSubmit() {
  // request
  window.$message?.success($t('common.modifySuccess'));

  visible.value = false;
}

watch(visible, value => {
  if (value) {
    init();
  }
});
</script>

<template>
  <VDialog v-model="visible" max-width="480">
    <VCard :title="title">
      <VCardText class="auth-buttons">
        <div v-for="item in buttons" :key="item.id" class="d-flex align-center">
          <VCheckbox v-model="checks" :value="item.id" density="compact" hide-details />
          <span class="text-body-2">{{ item.label }}</span>
          <span class="text-caption text-medium-emphasis ml-2">{{ item.code }}</span>
        </div>
      </VCardText>

      <VCardActions>
        <VSpacer />
        <VBtn variant="text" @click="visible = false">{{ $t('common.cancel') }}</VBtn>
        <VBtn color="primary" variant="flat" @click="handleSubmit">{{ $t('common.confirm') }}</VBtn>
      </VCardActions>
    </VCard>
  </VDialog>
</template>

<style scoped>
.auth-buttons {
  max-height: 320px;
  overflow-y: auto;
}
</style>
