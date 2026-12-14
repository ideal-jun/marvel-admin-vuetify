<script setup lang="ts">
import { computed, ref, toRaw, watch } from 'vue';
import { jsonClone } from '@sa/utils';
import { useDisplay } from 'vuetify';
import { enableStatusOptions } from '@/constants/business';
import { $t } from '@/locales';
import { translateOptions } from '@/utils/common';

defineOptions({ name: 'RoleSearch' });

interface Emits {
  (e: 'search'): void;
}

const emit = defineEmits<Emits>();

const model = defineModel<Api.SystemManage.RoleSearchParams>('model', { required: true });

const { mdAndUp } = useDisplay();

/** 桌面端默认展开筛选条件，移动端默认收起以留出列表空间 */
const opened = ref(mdAndUp.value ? ['search'] : []);

watch(mdAndUp, value => {
  opened.value = value ? ['search'] : [];
});

const statusOptions = computed(() => translateOptions(enableStatusOptions));

const defaultModel = jsonClone(toRaw(model.value));

function reset() {
  Object.assign(model.value, jsonClone(defaultModel));
}

function search() {
  emit('search');
}
</script>

<template>
  <VExpansionPanels v-model="opened" multiple static :hover="false" flat>
    <VExpansionPanel value="search" :title="$t('common.search')" class="shadow-sm">
      <VExpansionPanelText>
        <VForm class="flex flex-col gap-4" @submit.prevent="search">
          <VRow>
            <VCol cols="12" sm="6" md="3">
              <VTextField
                v-model="model.roleName"
                :label="$t('page.manage.role.roleName')"
                :placeholder="$t('page.manage.role.form.roleName')"
                clearable
              />
            </VCol>
            <VCol cols="12" sm="6" md="3">
              <VTextField
                v-model="model.roleCode"
                :label="$t('page.manage.role.roleCode')"
                :placeholder="$t('page.manage.role.form.roleCode')"
                clearable
              />
            </VCol>
            <VCol cols="12" sm="6" md="3">
              <VSelect
                v-model="model.status"
                :items="statusOptions"
                item-title="label"
                item-value="value"
                :label="$t('page.manage.role.roleStatus')"
                :placeholder="$t('page.manage.role.form.roleStatus')"
                clearable
              />
            </VCol>
          </VRow>

          <div class="flex justify-end gap-2">
            <VBtn variant="text" prepend-icon="mdi-refresh" @click="reset">
              {{ $t('common.reset') }}
            </VBtn>
            <VBtn color="primary" variant="flat" prepend-icon="mdi-magnify" @click="search">
              {{ $t('common.search') }}
            </VBtn>
          </div>
        </VForm>
      </VExpansionPanelText>
    </VExpansionPanel>
  </VExpansionPanels>
</template>
