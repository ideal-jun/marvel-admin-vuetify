# ProTable

[ProTable](../src/components/advanced/pro-table.vue) 使用 VXE Table 4 的 VxeGrid。列定义、插槽、排序、固定列、列宽拖拽和树形行为使用 VXE API。菜单管理使用树形表格，用户管理与角色管理使用服务端分页。

新建页面可从[三种管理页模板](../examples/management/README.md)开始，组件参数与用法见[公共组件指南](components.md)。

## 管理页布局

[ListPageLayout](../src/components/advanced/list-page-layout.vue) 提供可选的筛选区、默认表格卡片和独立的弹层插槽。父容器应有可用高度，表格设置 height="100%" 后将填满剩余空间。没有筛选区时可直接省略 #search。

```vue
<ListPageLayout>
  <template #search>
    <ProSearchPanel v-model:model="searchParams" @search="getDataByPage" @reset="getDataByPage">
      <VCol>
        <VTextField v-model="searchParams.userName" label="用户名" />
      </VCol>
    </ProSearchPanel>
  </template>

  <ProTable
    v-model="selected"
    v-model:column-checks="columnChecks"
    v-model:page="page"
    v-model:page-size="pageSize"
    :toolbar="{ title: '用户列表', addLabel: canAdd ? '新增用户' : undefined, batchDelete: canRemove, refresh: true }"
    :columns="columns"
    :data="data"
    :loading="loading"
    :total="total"
    show-select
    height="100%"
    @add="editor?.open()"
    @batch-delete="remove(selected)"
    @refresh="getData"
  />

  <template #overlay>
    <Editor ref="editor" resource="user" @saved="getData" />
  </template>
</ListPageLayout>
```

[ProSearchPanel](../src/components/advanced/pro-search-panel.vue) 内置表单和紧凑栅格，桌面端默认展开，移动端或窗口高度不超过 620px 时默认收起，搜索后自动收起。点击搜索或按回车触发 search。请用 ref 保存筛选对象，重置时通过 v-model:model 返回初始值的副本，并触发 `reset`。页面在 `@reset` 中清除已应用的条件，再回到第一页查询。若保留单独的已应用条件，搜索时也要先同步它。

筛选面板展开时显示所有条件，只保留面板本身的折叠开关。日期范围计为一项。分页、切换标签和导出使用已应用条件。

### 筛选和日期

参考[用户搜索栏](../src/views/system/user/modules/user-search.vue)。直接在面板中放 `VCol`，普通字段按面板可用宽度分档，桌面端使用 184px、172px 或 156px。日期范围放入 `#range` 插槽，使用 `<VCol class="search-range">` 包裹，宽 280px，跟随操作按钮一起换行。筛选项与按钮从左向右排列，保留右侧留白。容器宽度不足 600px 时按两列排列，日期和按钮可分行，宽度不足 540px 时日期占整行，不足 380px 时改为单列。只展示接口支持的筛选项。

日期使用 Vuetify 的 `VDateInput`。起止日期共用一个 `multiple="range"` 输入框，复用 [DateRange](../src/components/advanced/date-range.vue)，不要手写日历弹层或使用原生日期输入框。

```vue
<DateRange v-model:start="searchParams.startDate" v-model:end="searchParams.endDate" label="创建时间" />
```

组件输出本地日期 `YYYY-MM-DD`，单日选择的起止日期相同，清空时两端都为 `null`。按接口要求在请求层补齐起止时间。用户查询与导出都覆盖开始日 00:00:00 到结束日 23:59:59。

### 高度与分栏

- 参考[用户管理](../src/views/system/user/index.vue)和[部门树](../src/views/system/user/modules/department-tree.vue)。桌面端左边是可收起的部门树，右边是完整的 `ListPageLayout`。用户页宽度不超过 900px 时，部门树移到上方并默认折叠。筛选面板沿用 Vuetify 自己的 `md` 断点。
- 外层容器分配剩余高度，Flex 子项设置 `min-height: 0`，网格可伸缩行使用 `minmax(0, 1fr)`，右列使用 `minmax(0, 1fr)`。部门树内容和表格主体各自滚动，避免树的内容高度撑开整页。
- 给工具栏、表头、分页留出空间。窗口缩小、筛选折叠和部门树开合时，表体跟随剩余高度变化。极小窗口允许外层滚动，保证表体仍可见、分页可达。不要把示例页的最小高度当成全部页面的固定高度。

## 普通列表

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { useColumnStorage } from '@/hooks/common/column-storage';
import { useProColumns } from '@/hooks/common/pro-table';
import ProTable from '@/components/advanced/pro-table.vue';

type Item = { id: number; name: string; children?: Item[] };
const data = ref<Item[]>([{ id: 1, name: '系统管理' }]);
const selected = ref<(string | number)[]>([]);
const { columns, columnChecks, resetColumns } = useProColumns<Item, 'detail'>(
  () => [
    { field: 'name', title: '名称', minWidth: 240, sortable: true },
    { field: 'id', title: '编号', width: 100, visible: false },
    { field: 'detail', title: '详情', width: 120, fixed: 'right', slots: { default: 'detail' } }
  ],
  useColumnStorage('system.example')
);
</script>

<template>
  <ProTable
    v-model="selected"
    v-model:column-checks="columnChecks"
    :toolbar="{ title: '列表' }"
    :columns="columns"
    :data="data"
    show-select
    @reset-columns="resetColumns"
  >
    <template #detail="{ row }">{{ row.name }}</template>
  </ProTable>
</template>
```

- 管理列表通过 `useProColumns` 定义列，为每列指定唯一 field 和 title。叶列的 field 使用行类型中的字段，序号、操作等额外字段通过第二个泛型参数声明，如 `useProColumns<User, 'index' | 'operate'>`。
- 通过第二个参数 `useColumnStorage(tableKey)` 按账号和表格在当前浏览器保存显隐、固定位置和顺序。tableKey 使用稳定的业务标识，不拼接查询条件或翻译后的标题。列标题和锁定状态始终来自当前定义。绑定 `@reset-columns="resetColumns"` 后列设置菜单提供重置操作。
- row-key 默认 id，键值必须稳定且在所有层级唯一。v-model 保存勾选的主键。后端长整型 ID 保留字符串。通过 `selectable` 禁选受保护行。列表重新加载及删除后清理失效的选中项。
- height="100%" 需要父级具有确定高度。在 flex 容器中可使用 class="grow min-h-0"。表格容器宽度小于 640px 时解除业务列固定，保留选择列。小于 480px 时临时隐藏序号，保留桌面偏好。
- 通过组件实例的 grid 调用原生 VXE 方法。组件还暴露 expandAll() 和 collapseAll()。

## 树形列表

使用 `Management` 的树形列表搜索时会自动补全并展开匹配行的上级，重置后恢复原有展开状态。自定义页面通过 `defineListPage` 的 `id` 和 `hierarchy.parent` 指定主键和父级字段。列表接口需要支持无筛选条件时返回当前用户可见的完整扁平数组，供搜索命中后补齐路径。

给名称列设置 treeNode 为 true，并为 ProTable 传入 `:tree-config="{ childrenField: 'children' }"`。内置列设置自动锁定树形列，避免用户隐藏展开入口。

[菜单管理](../src/views/system/menu/index.vue)和[部门管理](../src/views/system/dept/index.vue)通过[共用列表](../src/views/system/modules/management.vue)处理后端扁平数据。设置 `transform: true`，`rowField` 与 `row-key` 使用同一个业务主键，`parentField` 使用 `parentId`。用 `searching` 标记搜索状态，清空时恢复展开状态。父子独立勾选，折叠后不能把隐藏的子项带入批量删除。

## 工具栏和单元格

管理列表统一使用内置 `toolbar`，复用紧凑按钮的图标、颜色、顺序和间距。不要在表格上方另写同功能的标题和按钮组。

- 工具栏的密度菜单切换 VXE 原生尺寸，宽松、标准、紧凑分别对应 `large`、`default`、`small`。默认标准，同一浏览器内按账号保存，各表格共用。传入 `size` 可固定某张表的尺寸并隐藏密度菜单。
- title 设置标题。绑定 v-model:column-checks 后显示列设置。
- search 开启搜索框，配合 v-model:search 读取关键词。页面负责过滤数据，searching 控制搜索期间的树形展开行为。
- expandLabel 和 collapseLabel 为树形表格提供展开和收起按钮。
- addLabel、batchDelete、refresh 分别启用新增、批量删除、刷新，监听 @add、@batch-delete、@refresh 处理业务。批量删除需要 show-select，从 v-model 读取选中的主键。
- `#toolbarInfo` 放当前部门等上下文，`#toolbarActions` 放导入、导出等业务操作。可以收纳的次要操作放入 toolbar.actions，传入 label、icon、run 和可选的 danger。容器宽度小于 760px 时与树的展开、收起一起放入更多菜单，批量删除仅在勾选后出现。
- 普通分页列表保留序号，文本列左对齐，状态和操作列居中。操作列固定在右侧，窄屏由组件解除固定。菜单树保留图标、类型标签、状态圆点和新增下级入口。
- ProTableCell 支持 chip、icon 和 tone（accent、danger、muted、strong）。ProTableStatus 的 active 为 true、false 或 null，分别显示启用圆点、停用圆点或仅显示文案。多状态字段用 tone 指定 success、info、warning、error 或 muted，保留文字说明。
- 表格使用 AppEmptyState。将 filtered 绑定到已应用的筛选条件，未筛选时可用 empty-text 指定业务提示。自定义单元格通过 ProTableCell 的 muted 样式展示空值 `—`。
- ProTableActions 根据 @edit、@delete 显示对应按钮，可用 delete-in-menu 将删除移入更多菜单。通过 extra-label 和 @extra 添加业务操作，也可用默认插槽追加自定义按钮。低频操作放在 `#more` 插槽，直接写 `VListItem`。用 `<template v-if="hasActions(row)" #more>` 控制整个菜单的显隐，避免显示空菜单。末尾的普通按钮可放入 `#after`。页面负责权限、确认框和接口调用。
- 弹窗的 `persistent` 默认为 `false`，需要禁止点击遮罩或按 Esc 关闭时由调用方传入 `persistent`。
- 可选的 `before-close` 返回布尔值或 Promise，返回 false 阻止用户取消，不拦截父组件直接更新 v-model。按需使用 `confirm-disabled`、`show-close`、`mobile-fullscreen` 和 `#headerActions`，窄屏默认不强制全屏。新增、编辑统一使用 [EditorDialog](../src/views/system/modules/editor-dialog.vue)，内部用 [AppDialog](../src/components/common/app-dialog.vue) 承载表单。

## 服务端分页

使用 useProPagination(params => fetchGetUserList({ ...searchParams.value, ...params })) 获取当前页数据。params 提供 current 和 size。将 page、pageSize 分别绑定到 v-model:page、v-model:page-size，并传入 :total="total"。省略 total 或总数为零时隐藏分页栏。每页条数可通过 page-sizes 配置。

后端接口可直接返回带 `rows`、`total` 的分页响应，树表可直接返回节点数组。已有的 `records` 分页格式仍可用。页面负责传入已应用的筛选条件和 `pageNum`、`pageSize`，无需逐页转换响应。参考[流程定义](../src/views/workflow/processDefinition/index.vue)。

需要从缓存返回时刷新列表的页面使用 `onReactivated(getData)`。首次加载由 `useProPagination` 负责，避免首次激活时重复请求。

序号列使用 type: 'seq'，ProTable 根据页码计算跨页序号。刷新调用 getData()，搜索调用 getDataByPage() 回到第一页。参考[用户管理](../src/views/system/user/index.vue)和[角色管理](../src/views/system/modules/management.vue)。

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

## 布局验收清单

- [ ] 在 1024×600 展开操作日志和字典管理的筛选栏。滚动页面应能看到完整分页，表内可滚到末行，字典可翻到第二页。恢复桌面高度后表格应填满剩余空间。
- [ ] 同一窗口尺寸对照改动前后。检查搜索栏、工具栏、列顺序、状态、行操作和分页。可从 1280×720 桌面窗口和 632×850 窄屏开始。
- [ ] 从高窗口缩到矮窗口再拉高，展开和收起筛选面板。用足够多的行验证能滚到末行、分页可达，没有大块空白或遮挡。
- [ ] 有部门树时，检查左右独立滚动、选择部门联动查询、重置和窄屏折叠。树形列表检查全选、收起后选中数量及禁选行。
- [ ] 验证搜索回第一页、刷新保留页码、列设置生效。日期筛选检查单日、跨日、取消、清空和重置后的请求参数。
- [ ] 检查新增、编辑弹窗和权限控制。验证删除入口时可取消确认，避免修改已有业务数据。

## 管理页公共组件

- 字典通过 `useDict(type)` 获取 `items` 和 `labels`。同一登录会话共享请求，退出时清空。维护字典数据后调用 `useDictStore().refresh(type)`，修改类型或手动刷新缓存后调用 `refresh()`。值统一使用字符串，保留 `'0'`。
- `DictSelect` 默认使用 VSelect，编辑表单加 `searchable` 启用 VAutocomplete。单选和多选分别传入字符串和字符串数组。单选组、复选组分别用 DictRadio、DictCheckbox。DictTag 默认使用字典颜色，原有文本列用 plain，状态圆点继续用 ProTableStatus。
- `TreeSelect` 传入含 id、label、disabled、children 的节点。点击箭头折叠，点击名称选择，输入关键词搜索路径。选部门时用 DeptSelect，指定 `source="user"` 或 `source="post"`，岗位筛选加 show-path。编辑表单可传入已加载的 items，用户切换部门时清空岗位并重新请求。角色和负责人使用 RoleSelect、UserSelect，直接传入接口返回的可选项。
- 详情用 AppDescriptions 和 AppDescriptionsItem。默认自适应分栏，长文本用 full 独占一行。标签与内容左右排列时在父组件传入 rows。现有编辑页继续用 AppDialog，需要侧边面板时使用 AppDrawer。
- [MediaPreview](../src/components/common/media-preview.vue) 通过 `v-model` 接收 `{ name, type: 'audio' | 'video', src }`，关闭时清空选中项。调用方负责鉴权。文件列表点击预览后调用 `prepareMediaStream(id)`，将返回的同源流地址传入组件。播放器按需发送 Range 请求，不能先将整个文件下载为 Blob。无法播放时可通过 `#fallback` 提供下载入口。
- [ImagePreview](../src/components/common/image-preview.vue) 点击图片打开预览。传入 `src` 和 `alt`，有独立大图时传入 `preview-src`。用 `width`、`height` 和 `fit` 设置缩略图。默认工具栏依次包含 `rotateLeft`、`rotateRight`、`actualSize`、`zoomOut`、`zoomIn`、`fullscreen`、`close`。传入 `:toolbar="false"` 隐藏工具栏，或用数组选择操作并排序。下载按钮需显式加入，例如 `:toolbar="['zoomIn', 'zoomOut', 'download', 'close']"`。可用 `download-name` 指定文件名。调用方负责鉴权、加载私有文件和释放临时 URL。
- FileUpload 使用文件服务上传，成功时通过 uploaded 返回 ossId、fileName 和 url。ImageUpload 的 v-model 保存同一对象，移除只解除当前表单引用。ImportDialog 通过 submit 接收业务导入函数，监听 template 下载模板、imported 刷新列表，传入 update-label 才展示更新选项。

## 管理页业务扩展

[Management](../src/views/system/modules/management.vue) 处理查询、表格、通用详情和删除确认。业务动作由对应页面提供，新增页面时优先复用已有插槽。

- `#toolbarActions` 接收 `reload`。上传成功后重新加载当前列表，参考[文件管理](../src/views/system/oss/index.vue)。
- `#actions` 接收 `row`，用于直接展示的行内操作。`#overlay` 放独立弹层。保存成功后可监听 `saved` 刷新关联缓存，参考[字典管理](../src/views/system/dict/index.vue)。
- `#editMore` 只在未受保护且允许编辑的行显示，额外权限由页面判断，参考[角色管理](../src/views/system/role/index.vue)。独立下载、解锁操作使用 `#more`，在插槽上按权限设置 `v-if`，避免出现空菜单。
- `#preview` 在详情弹窗中接收当前行、字符串 ID 和资源定义。预览组件负责在关闭弹窗或切换文件时释放对象 URL。
- 树形页面默认以父节点 ID 新建子节点。通过 `childAction` 提供额外默认值和按钮名称，返回 `undefined` 时隐藏入口，参考[菜单管理](../src/views/system/menu/index.vue)。

## 编辑表单与接口

- 用户、角色、菜单、通知公告、存储配置分别在页面目录的 modules 中维护独立表单。参考 [用户编辑](../src/views/system/user/modules/user-editor.vue) 和 [菜单编辑](../src/views/system/menu/modules/menu-editor.vue)。复杂联动直接用 Vue 模板表达，沿用 VRow、VCol 的字段顺序、列宽和原有组件。
- 在使用 Management 的页面入口通过 `:editor-component="MenuEditor"` 指定编辑器。组件暴露 `open(id?, defaults?)`，新增加载默认值，编辑读取详情。角色编辑器额外暴露 openScope。保存成功触发 saved，由列表刷新当前页。简单表单继续使用 [通用编辑器](../src/views/system/modules/editor.vue)。
- [EditorDialog](../src/views/system/modules/editor-dialog.vue) 负责统一样式、表单校验、回车和确认按钮提交。[useEditor](../src/views/system/modules/use-editor.ts) 管理打开、加载和防重复提交。读取失败不打开，保存失败保留输入。editorFields 从 resources 读取标签和校验，字段名用表单模型的键约束。
- 请求和接口类型按业务放在 [系统管理](../src/service/api/system/) 或 [系统监控](../src/service/api/monitor/)。提交只带允许编辑的字段，保留字符串 ID、空值语义和必要的加密。用户搜索和导出共用 userFilters，只有列表请求添加分页参数。菜单按类型组装提交字段，角色普通编辑不提交权限。
