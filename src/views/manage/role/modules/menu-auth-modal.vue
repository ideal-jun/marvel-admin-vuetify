<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue';
import { fetchGetAllPages, fetchGetMenuTree } from '@/service/api';
import { $t } from '@/locales';

defineOptions({ name: 'MenuAuthModal' });

interface Props {
  /** the role id */
  roleId: number;
}

const props = defineProps<Props>();

const visible = defineModel<boolean>('visible', { default: false });

const tree = shallowRef<Api.SystemManage.MenuTree[]>([]);

const pages = shallowRef<string[]>([]);

const home = ref('home');

const checks = ref<number[]>([]);

const title = computed(() => $t('common.edit') + $t('page.manage.role.menuAuth'));

const pageOptions = computed(() => pages.value.map(page => ({ title: page, value: page })));

function flatten(items: Api.SystemManage.MenuTree[]): number[] {
  return items.flatMap(item => [item.id, ...flatten(item.children ?? [])]);
}

async function init() {
  const [pagesRes, treeRes] = await Promise.all([fetchGetAllPages(), fetchGetMenuTree()]);

  if (!pagesRes.error) {
    pages.value = pagesRes.data;
  }

  if (!treeRes.error) {
    tree.value = treeRes.data;
  }

  // 演示接口只读：默认勾选前 21 个菜单
  checks.value = flatten(tree.value).slice(0, 21);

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
  <VDialog v-model="visible" max-width="560" scrollable>
    <VCard :title="title">
      <VCardText>
        <VRow>
          <VCol cols="12" sm="6">
            <VSelect v-model="home" :items="pageOptions" :label="$t('page.manage.menu.home')" clearable />
          </VCol>
        </VRow>

        <VTreeview
          v-model:selected="checks"
          :items="tree"
          item-title="label"
          item-value="id"
          item-children="children"
          selectable
          open-all
          density="compact"
        />
      </VCardText>

      <VCardActions>
        <VSpacer />
        <VBtn variant="text" @click="visible = false">{{ $t('common.cancel') }}</VBtn>
        <VBtn color="primary" variant="flat" @click="handleSubmit">{{ $t('common.confirm') }}</VBtn>
      </VCardActions>
    </VCard>
  </VDialog>
</template>
