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

interface FlatNode {
  id: number;
  label: string;
  depth: number;
  parentId: number;
}

const tree = shallowRef<Api.SystemManage.MenuTree[]>([]);

const pages = shallowRef<string[]>([]);

const home = ref('home');

const checks = ref<number[]>([]);

const title = computed(() => $t('common.edit') + $t('page.manage.role.menuAuth'));

const pageOptions = computed(() => pages.value.map(page => ({ title: page, value: page })));

const flatNodes = computed(() => {
  const nodes: FlatNode[] = [];

  function walk(items: Api.SystemManage.MenuTree[], depth: number) {
    items.forEach(item => {
      nodes.push({ id: item.id, label: item.label, depth, parentId: item.pId });

      if (item.children?.length) {
        walk(item.children, depth + 1);
      }
    });
  }

  walk(tree.value, 0);

  return nodes;
});

const childrenMap = computed(() => {
  const map = new Map<number, number[]>();

  function walk(items: Api.SystemManage.MenuTree[]) {
    items.forEach(item => {
      map.set(
        item.id,
        (item.children ?? []).map(child => child.id)
      );

      if (item.children?.length) {
        walk(item.children);
      }
    });
  }

  walk(tree.value);

  return map;
});

const nodeMap = computed(() => new Map(flatNodes.value.map(node => [node.id, node])));

function descendantIds(id: number): number[] {
  const children = childrenMap.value.get(id) ?? [];

  return children.flatMap(child => [child, ...descendantIds(child)]);
}

function toggle(node: FlatNode, checked: boolean) {
  const ids = [node.id, ...descendantIds(node.id)];

  if (checked) {
    checks.value = [...new Set([...checks.value, ...ids])];
  } else {
    checks.value = checks.value.filter(id => !ids.includes(id));
  }

  // 子节点全部勾选时补齐父级，全部取消时移除父级
  let parentId = node.parentId;

  while (parentId && parentId !== 0) {
    const parent = nodeMap.value.get(parentId);

    if (!parent) break;

    const siblings = [parent.id, ...descendantIds(parent.id)];

    if (siblings.every(id => checks.value.includes(id))) {
      checks.value = [...new Set([...checks.value, parent.id])];
    } else if (!siblings.some(id => checks.value.includes(id))) {
      checks.value = checks.value.filter(id => id !== parent.id);
    }

    parentId = parent.parentId;
  }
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
  checks.value = flatNodes.value.slice(0, 21).map(node => node.id);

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
  <VDialog v-model="visible" max-width="560">
    <VCard :title="title">
      <VCardText>
        <div class="d-flex align-center ga-4 mb-4">
          <span class="text-body-2">{{ $t('page.manage.menu.home') }}</span>
          <VSelect
            v-model="home"
            :items="pageOptions"
            density="compact"
            variant="outlined"
            hide-details
            style="max-width: 200px"
          />
        </div>

        <div class="auth-tree">
          <div
            v-for="node in flatNodes"
            :key="node.id"
            class="d-flex align-center"
            :style="{ paddingLeft: node.depth * 24 + 'px' }"
          >
            <VCheckbox
              :model-value="checks.includes(node.id)"
              density="compact"
              hide-details
              @update:model-value="value => toggle(node, Boolean(value))"
            />
            <span class="text-body-2">{{ node.label }}</span>
          </div>

          <div v-if="!flatNodes.length" class="text-body-2 text-medium-emphasis pa-4">
            {{ $t('common.noData') }}
          </div>
        </div>
      </VCardText>

      <VCardActions>
        <VSpacer />
        <VBtn variant="text" @click="visible = false">{{ $t('common.cancel') }}</VBtn>
        <VBtn color="primary" variant="flat" @click="handleSubmit">
          {{ $t('common.confirm') }}
        </VBtn>
      </VCardActions>
    </VCard>
  </VDialog>
</template>

<style scoped>
.auth-tree {
  max-height: 320px;
  overflow-y: auto;
}
</style>
