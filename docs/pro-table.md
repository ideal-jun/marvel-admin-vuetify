# ProTable

[ProTable](../src/components/advanced/pro-table.vue) 使用 VXE Table 4 的 VxeGrid。列定义、插槽、排序、固定列、列宽拖拽和树形行为使用 VXE API。菜单管理使用树形表格，用户管理与角色管理使用服务端分页。

## 管理页布局

[ListPageLayout](../src/components/advanced/list-page-layout.vue) 提供可选的筛选区、默认表格卡片和独立的弹层插槽。父容器应有可用高度，表格设置 height="100%" 后将填满剩余空间。没有筛选区时可直接省略 #search。

```vue
<ListPageLayout>
  <template #search>
    <ProSearchPanel v-model:model="searchParams" @search="getDataByPage">
      <VCol cols="12" sm="6" md="3">
        <VTextField v-model="searchParams.userName" label="用户名" clearable />
      </VCol>
    </ProSearchPanel>
  </template>

  <ProTable :columns="columns" :data="data" :loading="loading" height="100%" />

  <template #overlay>
    <UserOperateDrawer v-model:visible="drawerVisible" :operate-type="operateType" @submitted="getDataByPage" />
  </template>
</ListPageLayout>
```

[ProSearchPanel](../src/components/advanced/pro-search-panel.vue) 内置表单和紧凑栅格，桌面端默认展开，移动端默认收起。点击搜索或按回车触发 search。请用 ref 保存筛选对象，重置时通过 v-model:model 返回初始值的副本，不自动发起查询。

## 普通列表

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { useProColumns } from '@/hooks/common/pro-table';
import ProTable from '@/components/advanced/pro-table.vue';

type Item = { id: number; name: string; children?: Item[] };
const data = ref<Item[]>([{ id: 1, name: '系统管理' }]);
const selected = ref<(string | number)[]>([]);
const { columns, columnChecks } = useProColumns<Item>(() => [
  { field: 'name', title: '名称', minWidth: 240, sortable: true },
  { field: 'id', title: '编号', width: 100, visible: false },
  { field: 'detail', title: '详情', width: 120, fixed: 'right', slots: { default: 'detail' } }
]);
</script>

<template>
  <ProTable
    v-model="selected"
    v-model:column-checks="columnChecks"
    :toolbar="{ title: '列表' }"
    :columns="columns"
    :data="data"
    show-select
  >
    <template #detail="{ row }">{{ row.name }}</template>
  </ProTable>
</template>
```

- 使用原生 VxeGrid 列数组即可渲染。需要项目的列设置面板时再使用 useProColumns，并为每列指定唯一 field 和 title。语言切换保留显隐、固定位置和顺序。
- row-key 默认 id，键值必须稳定且在所有层级唯一。v-model 保存勾选的主键。默认父子独立勾选，搜索时保留其他分支已选项。业务删除后应清理无效主键。
- height="100%" 需要父级具有确定高度。在 flex 容器中可使用 class="grow min-h-0"。宽度小于 640px 时解除业务列固定，保留选择列，方便横向滚动。
- 通过组件实例的 grid 调用原生 VXE 方法。组件还暴露 expandAll() 和 collapseAll()。

## 树形列表

给名称列设置 treeNode 为 true，并为 ProTable 传入 `:tree-config="{ childrenField: 'children' }"`。内置列设置自动锁定树形列，避免用户隐藏展开入口。

[菜单管理](../src/views/manage/menu/index.vue) 使用 xe-utils 的 searchTree 生成保留祖先的结果树。将过滤后的数据传入 data，用 searching 标记搜索状态。搜索时临时展开匹配路径，清空时恢复原来的展开状态。编辑按主键从原始数据取行，避免把搜索结果中的裁剪分支带进编辑框。

## 工具栏和单元格

省略 toolbar 时只显示表格。传入 toolbar 对象后，按需开启各项功能。

- title 设置标题。绑定 v-model:column-checks 后显示列设置。
- search 开启搜索框，配合 v-model:search 读取关键词。页面负责过滤数据，searching 控制搜索期间的树形展开行为。
- expandLabel 和 collapseLabel 为树形表格提供展开和收起按钮。
- addLabel、batchDelete、refresh 分别启用新增、批量删除、刷新，监听 @add、@batch-delete、@refresh 处理业务。批量删除需要 show-select，从 v-model 读取选中的主键。
- ProTableCell 支持 chip、icon 和 tone（accent、danger、muted、strong）。ProTableStatus 的 active 为 true、false 或 null，分别显示启用圆点、停用圆点或仅显示文案。
- ProTableActions 根据 @edit、@delete 显示对应按钮，通过 extra-label 和 @extra 添加业务操作，也可用默认插槽追加自定义按钮。页面负责权限、确认框和接口调用。

## 服务端分页

使用 useProPagination(params => fetchGetUserList({ ...searchParams, ...params })) 获取当前页数据。params 提供 current 和 size。将 page、pageSize 分别绑定到 v-model:page、v-model:page-size，并传入 :total="total"。省略 total 时隐藏分页栏。每页条数可通过 page-sizes 配置。

序号列使用 type: 'seq'，ProTable 根据页码计算跨页序号。刷新调用 getData()，搜索调用 getDataByPage() 回到第一页。参考[用户管理](../src/views/manage/user/index.vue)和[角色管理](../src/views/manage/role/index.vue)。

## 懒加载

给 tree-config 设置 lazy、hasChildField 和 loadMethod。loadMethod 接收包含 row 的对象，返回子行数组的 Promise。搜索时 ProTable 不自动展开懒加载树，避免批量请求。真实菜单接口仍一次返回完整菜单树。

运行开发服务后可打开 [VXE 示例](http://127.0.0.1:9527/examples/vxe/) 对照全量和懒加载。示例数据仅留在浏览器内。[主题样式](../src/styles/vxe-table.css) 由菜单路由和示例共用。发布时保留 [依赖许可声明](../public/vxe-notices.txt)。

运行 `pnpm exec tsx --test tests/pro-table.test.ts` 验证列设置。

## 分组表头

启动开发服务后打开[高级示例](http://127.0.0.1:9527/examples/pro-table/)，也可以查看[示例代码](../examples/pro-table/advanced-table.vue)。

使用 useProColumns 时，分组和叶列都需要稳定、唯一的 field。分组的 field 只用于标识这一组，不需要在数据中添加同名字段。children 可以继续嵌套。

```ts
const { columns, columnChecks } = useProColumns<Row>(() => [
  {
    field: 'location',
    title: '门店信息',
    fixed: 'left',
    children: [
      { field: 'region', title: '区域', width: 120 },
      { field: 'shop', title: '门店', width: 150 }
    ]
  },
  { field: 'amount', title: '销售额', minWidth: 160 }
]);
```

列设置支持整组显隐和同级拖动。所有子列隐藏后组头自动隐藏。树形主列始终保留。固定位置由最外层分组控制，避免一个表头跨越固定区域。

## 合并单元格

每次选择一种方式。若同时传入，组件依次优先使用非空 merge-cells、span-method、merge-fields。

| 属性         | 适用场景         | 使用说明                                                                                                                                               |
| ------------ | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| merge-cells  | 固定区域         | 传入 [{ row: 0, col: 0, rowspan: 2, colspan: 1 }]，位置从 0 开始，包括勾选列。列顺序或显隐变化后，调用方需同步更新坐标。                               |
| span-method  | 自定义规则       | 回调使用 column.field、\_rowIndex 和 visibleData 判断位置。起始单元格返回跨度，覆盖的单元格返回 { rowspan: 0, colspan: 0 }。其他单元格返回 undefined。 |
| merge-fields | 普通列表相邻同值 | 传入 ['region', 'shop']。各字段独立按显示顺序纵向合并，不合并空字符串、null 和 undefined，不跨分页或树层级。树形模式下不启用。                         |

合并只改变显示，不汇总数值。自动合并使用字段原始值严格比较。跨组判断、格式化后比较等业务规则请用 span-method。

## 虚拟滚动

默认超过 20 列启用横向虚拟滚动，超过 100 行且设置了 height 或 max-height 时启用纵向虚拟滚动。大表建议提供明确列宽。示例将阈值改为 30 列和 200 行。

```vue
<ProTable
  :data="rows"
  :columns="columns"
  :height="480"
  :virtual-x-config="{ enabled: true, gt: 30 }"
  :virtual-y-config="{ enabled: true, gt: 200 }"
/>
```

- gt 为 0 时始终启用，enabled 为 false 时关闭对应方向。
- span-method 和 merge-fields 启用时，组件关闭双向虚拟滚动，保证合并范围完整。大表优先使用固定区域合并。
- 树形表格仅在 tree-config.transform 为 true 时允许纵向虚拟滚动。请使用含主键和父级键的扁平数据，配置 rowField 和 parentField。嵌套 children 树维持普通渲染。
