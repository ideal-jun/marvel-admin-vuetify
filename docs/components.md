# 公共组件使用手册

普通管理页先用 [defineListPage](../src/views/system/modules/list-page.ts) 声明接口、字段和权限，再把结果传给 [Management](../src/views/system/modules/management.vue)。需要自定义工具栏、行操作或跨区域联动时，参考[用户管理](../src/views/system/user/index.vue)组合下列组件。[生成三种页面](../examples/management/README.md)和[完整表格示例](pro-table.md)分别提供可复制的文件与布局细节。

## 组件从哪里引入

`src/components/common` 和 `src/components/advanced` 下的公共组件在 Vue 模板中按名称使用。业务模块中的 `Management`、`EditorDialog`、`DepartmentTree` 和组合式函数需显式导入。类型由 [components.d.ts](../src/typings/components.d.ts) 和组件源码提供。

## 列表与权限

| 组件或函数                                                                                                                         | 使用方式                                                                                               | 容易遗漏的细节                                                               |
| ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| [ListPageLayout](../src/components/advanced/list-page-layout.vue)                                                                  | `#search` 放筛选，默认插槽直接放表格，`#overlay` 放弹层                                                | 外层需要可收缩的剩余高度，表格使用 `height="100%"`                           |
| [ProSearchPanel](../src/components/advanced/pro-search-panel.vue)                                                                  | `v-model:model` 绑定输入值，`@search` 应用，`@reset` 同步已应用值                                      | 内部已经支持折叠、回车和初值重置。筛选项用 `VCol`                            |
| [ProTable](../src/components/advanced/pro-table.vue)                                                                               | `:columns`、`:data`、`row-key`、`:loading`，服务端分页再传 `:total`                                    | `v-model` 是已勾选的 ID 数组。设置 `show-select` 和 `:selectable` 控制禁选行 |
| [useProColumns](../src/hooks/common/pro-table.ts)                                                                                  | 返回 `columns`、`columnChecks` 和 `resetColumns`，后两者绑定 `v-model:column-checks`、`@reset-columns` | 第二参可传 `useColumnStorage('sales.order')`，表格标识保持稳定               |
| [useProPagination](../src/hooks/common/pro-table.ts)                                                                               | 请求函数收到 `current` 和 `size`，映射到 `pageNum`、`pageSize`                                         | 首次自动加载。查询用 `getDataByPage()`，刷新用 `getData()`。树表不传 `total` |
| [ProTableActions](../src/components/advanced/pro-table-actions.vue)                                                                | 传 `:on-edit`、`:on-delete`，低频操作放 `#more`                                                        | 没有权限时传 `undefined`，删除前确认并再次检查保护条件                       |
| [ProTableCell](../src/components/advanced/pro-table-cell.vue) 和 [ProTableStatus](../src/components/advanced/pro-table-status.vue) | 单元格可配置 `chip`、`tone`、`icon`。状态文字放默认插槽                                                | `active` 传布尔值，`null` 隐藏圆点。先把状态码转成业务含义                   |

列表顶部通过 `toolbar` 声明新增、刷新和批量操作。额外信息放 `#toolbarInfo`，导入、导出等业务按钮放 `#toolbarActions`。将筛选草稿与已应用条件分开，确保编辑中的内容不会影响翻页和导出。树表与分页分别见[树形列表](pro-table.md#树形列表)和[服务端分页](pro-table.md#服务端分页)。

### 部门分栏

[分栏模板](../examples/management/split.vue)把同一个 `ref<string | null>` 绑定到部门树的 `v-model:selected` 和列表的 `v-model:department-id`。部门改变后列表自动回到第一页，查询、刷新和导出都沿用 `deptId`。重置还会发出 `reset`，通过 `@reset="tree?.clear()"` 清除侧栏关键词。避免再为同一选择额外发请求。

新增表单默认使用当前部门。自定义字段 `deptId: { label: '所属部门', kind: 'department', required: true }` 使用用户部门树选择器，编辑已有记录时详情值优先。

## 表单控件

| 需求             | 组件与数据约定                                                                                                                                                                       |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 日期             | 单日使用 `VDateInput`。区间使用 [DateRange](../src/components/advanced/date-range.vue)，模型是本地日期字符串或 `null`，同日选择两端相同                                              |
| 字典             | [DictSelect](../src/components/advanced/dict-select.vue) 支持 `searchable` 和 `fallback`。`DictRadio` 绑定单值，`DictCheckbox` 绑定字符串数组，`DictTag` 通过 `type` 和 `value` 回显 |
| 层级选择         | [TreeSelect](../src/components/advanced/tree-select.vue) 接受 `{ id, label, disabled?, children? }` 节点，`show-path` 展示路径，模型为字符串 ID 或 `null`                            |
| 部门、角色、人员 | `DeptSelect` 使用 `source="user"` 或 `source="post"`，可传 `items` 复用结果。`RoleSelect` 传 `roleId/roleName` 并绑定 ID 数组。`UserSelect` 传 `userId/nickName` 并绑定单值          |

```vue
<VCol><DictSelect v-model="query.status" type="sys_normal_disable" label="状态" /></VCol>
<VCol class="search-range">
  <DateRange v-model:start="query.startDate" v-model:end="query.endDate" label="创建时间" />
</VCol>
```

上述片段放在 `ProSearchPanel` 内。字典值 `'0'` 是有效值，清空判断要和 `null`、空字符串区分。长 ID 从接口到组件均保持字符串。绑定日期只负责选择，具体参数名和日界时间由接口层转换。

## 弹窗与详情

- [EditorDialog](../src/views/system/modules/editor-dialog.vue) 用于新增和编辑。内部包含 `VForm` 并应用 `editDefaults`，在组件内使用 `VRow`、`VCol`。校验通过触发 `submit`，调用方负责保存、处理失败和关闭。
- [AppDialog](../src/components/common/app-dialog.vue) 用于自定义内容。`persistent` 默认关闭，由调用方决定是否允许点击外部关闭。支持 `beforeClose`、`confirmDisabled`、`headerActions` 和 `footer`。右侧面板使用 [AppDrawer](../src/components/common/app-drawer.vue)。
- 详情使用 `AppDescriptions` 与 `AppDescriptionsItem`，父级传 `rows` 切换为逐行显示，长内容设置 `full`。

以下是独立编辑器的最小结构。外层通过 `ref` 调用 `open()`，监听 `saved` 刷新列表。示例假设服务已提供 `POST /sales/order`。

```vue
<script setup lang="ts">
import { ref } from 'vue';
import EditorDialog from '@/views/system/modules/editor-dialog.vue';
import { useEditor } from '@/views/system/modules/use-editor';
import { saveManagementRecord } from '@/service/api/system/management';

const emit = defineEmits<{ saved: [] }>();
const name = ref('');
const { visible, busy, open: prepare, submit } = useEditor(() => emit('saved'));

function open() {
  return prepare(async () => {
    name.value = '';
    return true;
  });
}
function save() {
  return submit(() => saveManagementRecord('/sales/order', { orderName: name.value.trim() }, false));
}
defineExpose({ open });
</script>

<template>
  <EditorDialog v-model="visible" title="新增订单" :loading="busy" @submit="save">
    <VRow>
      <VCol cols="12">
        <VTextField v-model="name" label="订单名称" :rules="[v => Boolean(v?.trim()) || '请输入订单名称']" />
      </VCol>
    </VRow>
  </EditorDialog>
</template>
```

已有编辑器可参考[公告](../src/views/system/notice/modules/notice-editor.vue)与[角色](../src/views/system/role/modules/role-editor.vue)。上面的示例只展示新增。编辑时先在 `prepare` 内读取详情，失败返回 `false`，提交时传主键并把第三个参数改为 `true`。

## 文件与反馈

- [FileUpload](../src/components/advanced/file-upload.vue) 的 `uploaded` 事件传出 `{ ossId, url, fileName }`。保存业务数据时按接口取 `ossId`。上传失败后可重选同一文件。
- [ImageUpload](../src/components/advanced/image-upload.vue) 使用 `v-model` 绑定上传结果或 `null`。移除仅清空当前模型。业务确需删除存储对象时，先核对权限和其他引用。
- [ImportDialog](../src/components/advanced/import-dialog.vue) 的 `submit(file, updateSupport)` 返回含 `error` 的异步结果。`@template` 下载模板，`@imported` 刷新。是否传 `update-label` 决定是否提供更新选项。
- [download](../src/views/system/modules/actions.ts) 不传参数时执行 GET 文件下载，传筛选对象时使用 POST 生成表格。请求层已提示服务端错误，调用方检查 `error` 后再处理成功状态，避免重复提示。

修改公共组件后，检查实际引用页面的桌面与窄屏效果。按[回归手册](management-checks.md)区分浏览器模拟异常和真实文件写入，运行类型检查、单元测试和生产构建。
