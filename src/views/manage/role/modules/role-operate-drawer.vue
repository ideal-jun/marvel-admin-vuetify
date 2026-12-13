<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { jsonClone } from '@sa/utils';
import { enableStatusOptions } from '@/constants/business';
import { $t } from '@/locales';
import { translateOptions } from '@/utils/common';
import { useForm, useFormRules } from '@/hooks/common/form';
import MenuAuthModal from './menu-auth-modal.vue';
import ButtonAuthModal from './button-auth-modal.vue';

defineOptions({ name: 'RoleOperateDrawer' });

interface Props {
  /** the type of operation */
  operateType: 'add' | 'edit';
  /** the edit row data */
  rowData?: Api.SystemManage.Role | null;
}

const props = defineProps<Props>();

interface Emits {
  (e: 'submitted'): void;
}

const emit = defineEmits<Emits>();

const visible = defineModel<boolean>('visible', { default: false });

const { formRef, validate, restoreValidation } = useForm();

const { defaultRequiredRule } = useFormRules();

const statusOptions = computed(() => translateOptions(enableStatusOptions));

const submitting = ref(false);

const menuAuthVisible = ref(false);

const buttonAuthVisible = ref(false);

const title = computed(() =>
  props.operateType === 'add' ? $t('page.manage.role.addRole') : $t('page.manage.role.editRole')
);

const isEdit = computed(() => props.operateType === 'edit');

const roleId = computed(() => props.rowData?.id || -1);

type Model = Pick<Api.SystemManage.Role, 'roleName' | 'roleCode' | 'roleDesc' | 'status'>;

function createDefaultModel(): Model {
  return {
    roleName: '',
    roleCode: '',
    roleDesc: '',
    status: null
  };
}

const model = ref<Model>(createDefaultModel());

async function handleSubmit() {
  if (!(await validate())) return;

  submitting.value = true;

  // 演示接口只提供查询，这里仅做前端反馈
  window.$message?.success($t(props.operateType === 'add' ? 'common.addSuccess' : 'common.updateSuccess'));

  submitting.value = false;
  visible.value = false;
  emit('submitted');
}

function closeDialog() {
  visible.value = false;
}

watch(visible, value => {
  if (!value) return;

  model.value = createDefaultModel();

  if (props.operateType === 'edit' && props.rowData) {
    Object.assign(model.value, jsonClone(props.rowData));
  }

  restoreValidation();
});
</script>

<template>
  <VDialog v-model="visible" max-width="520" persistent>
    <VCard :title="title">
      <VCardText>
        <VForm ref="formRef" @submit.prevent="handleSubmit">
          <VRow>
            <VCol cols="12" sm="6">
              <VTextField
                v-model="model.roleName"
                :label="$t('page.manage.role.roleName')"
                :placeholder="$t('page.manage.role.form.roleName')"
                :rules="[defaultRequiredRule]"
                density="compact"
                variant="outlined"
              />
            </VCol>
            <VCol cols="12" sm="6">
              <VTextField
                v-model="model.roleCode"
                :label="$t('page.manage.role.roleCode')"
                :placeholder="$t('page.manage.role.form.roleCode')"
                :rules="[defaultRequiredRule]"
                density="compact"
                variant="outlined"
              />
            </VCol>
            <VCol cols="12">
              <div class="text-body-2 mb-1">{{ $t('page.manage.role.roleStatus') }}</div>
              <VRadioGroup v-model="model.status" class="ga-4" inline hide-details>
                <VRadio v-for="item in statusOptions" :key="item.value" :label="item.label" :value="item.value" />
              </VRadioGroup>
            </VCol>
            <VCol cols="12">
              <VTextField
                v-model="model.roleDesc"
                :label="$t('page.manage.role.roleDesc')"
                :placeholder="$t('page.manage.role.form.roleDesc')"
                density="compact"
                variant="outlined"
              />
            </VCol>
          </VRow>
        </VForm>
      </VCardText>

      <VCardActions v-if="isEdit" class="px-6 pb-2">
        <VBtn variant="tonal" prepend-icon="mdi-lock-outline" @click="menuAuthVisible = true">
          {{ $t('page.manage.role.menuAuth') }}
        </VBtn>
        <VBtn variant="tonal" prepend-icon="mdi-license" @click="buttonAuthVisible = true">
          {{ $t('page.manage.role.buttonAuth') }}
        </VBtn>
      </VCardActions>

      <VCardActions>
        <VSpacer />
        <VBtn variant="text" @click="closeDialog">{{ $t('common.cancel') }}</VBtn>
        <VBtn color="primary" variant="flat" :loading="submitting" @click="handleSubmit">
          {{ $t('common.confirm') }}
        </VBtn>
      </VCardActions>
    </VCard>

    <MenuAuthModal v-model:visible="menuAuthVisible" :role-id="roleId" />
    <ButtonAuthModal v-model:visible="buttonAuthVisible" :role-id="roleId" />
  </VDialog>
</template>

<style scoped></style>
