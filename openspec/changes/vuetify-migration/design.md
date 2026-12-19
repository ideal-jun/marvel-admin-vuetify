# Design

> 本文记录 Marvel Admin Vuetify 迁移到 Vuetify 4 时的设计和实施过程。当前应用外壳见 [BaseLayout](../../../src/layouts/base-layout/index.vue)，标签页使用 [@marvel/materials](../../../packages/materials/src/index.ts) 的 `PageTab`。

## Context

动机见 `proposal.md`。下面是影响实现方式的事实。

**现有约束**

- Vite 8 + Vue 3.5 + `sass@1.99`（`modern-compiler`，并通过 `additionalData` 全局注入 `src/styles/scss/global.scss`），已有一套 SCSS 体系。
- 主题现在是一条链：`ThemeSetting` → `createThemeToken()` 生成 CSS 变量（`--primary-500-color` 等）→ UnoCSS `theme.colors`；同时 `getNaiveTheme()` 生成 `GlobalThemeOverrides` 喂给 `NConfigProvider`。两个消费者，一个真源。
- 暗色只有一处开关：`DARK_CLASS = 'dark'` 作用于 `<html>`，UnoCSS 用 `dark: 'class'`。
- 迁移前的外壳使用共享组件库的 `AdminLayout`，它只认 `vertical` / `horizontal` 两种模式，其余 4 种是菜单渲染器与 header 内容的组合。
- UnoCSS 66.6.8，`@unocss/preset-wind4` 已在依赖图中。

**Vuetify 4 的关键差异**（决定了很多细节）

- 全部样式进入 `@layer`：`vuetify-core / vuetify-components / vuetify-overrides / vuetify-utilities / vuetify-final`；未分层的样式天然优先于它们。
- CSS reset 基本移除（不再有全局 `* { margin: 0 }`），按钮/输入恢复浏览器原生外观，需要 reset 的场景要显式声明。
- 默认主题从 `light` 改为 `system`；主题色支持透明度，`rgba(var(--v-theme-x), a)` 的写法作废。
- MD3 排版、断点（md 960→840、lg 1280→1145）、elevation 0-5、grid 改用 `gap`。

## Goals / Non-Goals

**Goals**

- 主题只有一条派生链，且运行期改色不需要重新挂载应用。
- 两套样式体系的边界写进代码与文档，冲突结果可预测。
- 命令式服务在迁移期不产生 20 处调用点 churn，同时能表达"需要结果"的对话框。
- 迁移能被切成"可回滚的基建"与"不可逆的换壳"两段。

**Non-Goals**

- 不重做登录页与首页的视觉设计，只做组件等价替换。
- 不引入表格体系（现有 `useNaiveTable` 系列本就无人使用，直接删）。
- 不处理横向菜单溢出。
- 不改造 i18n 文案与语言包结构（只增补 `$vuetify` 命名空间）。
- 不为 MD3 引入网络字体或 CDN 资产。

## Decisions

### D1 外壳交给 Vuetify 布局原语，不保留 AdminLayout

`VApp` 同时提供 theme class 与 overlay 挂载点，是 `VMenu` / `VTooltip` / `VSnackbar` 正确定位的前提。保留 AdminLayout 就等于保留第二套滚动容器与 z-index 体系，两套并存时每次弹层定位问题都要排查两遍。

替代方案：让 `VApp` 只当主题容器、布局仍由 AdminLayout 掌舵。否决原因——那样 `VNavigationDrawer` 的 `rail`、`app` 属性、overlay 定位都得不到正确上下文，等于把 Vuetify 当纯组件库用（即路线 A），与已选路线矛盾。

### D2 主题单向派生：ThemeSetting → 色板 → { CSS 变量, Vuetify 主题 }

```
ThemeSetting(themeColor/otherColor/themeRadius/themeScheme)
        |
        +-- getColorPalette() --> --{color}-{50..950}-color   (给 UnoCSS)
        |                   \--> themes.{light,dark}.colors.<role> = hex  (给 Vuetify)
        +-- themeRadius(0-16) --> defaults provider: { global: { rounded } }
```

Vuetify 的 `colors` 必须给**可解析的具体色值**（它要算对比色、做 `color-mix`），不能给 `rgb(var(--x))`；所以 CSS 变量与 Vuetify 主题是同一色板的两个投影，不是互相引用。运行期改色时在一个 `watch` 里同时写 `theme.themes.value[id].colors` 与 CSS 变量。

替代方案：以 Vuetify 主题为真源、CSS 变量从 `--v-theme-*` 派生。否决原因——Uno 的 `text-primary`、`bg-layout` 等 shortcuts 依赖现有的 `--primary-500-color` 命名，改命名会波及全部模板。

### D3 暗色开关仍是 `html.dark`

`toggleCssDarkMode()` 保持不动，`darkMode` watcher 里额外同步 `theme.global.name`。理由：Uno 的 `dark:'class'`、现有 `html.dark` 下的 CSS 变量块、以及主题抽屉里的判断全都依赖这个 class；改成以 `v-theme--dark` 为真源会牵动整个样式层。反向同步（Vuetify 内部改主题）不作为支持路径。

### D4 命令式服务保留 `window.$*` 外观，内部换引擎

```
window.$message  ->  VSnackbarQueue（messages 数组即队列）
window.$dialog   ->  自建 dialog host：VDialog + 一个 Promise 栈
window.$notification -> 复用消息队列 + 位置/动作参数
window.$loadingBar   -> nprogress（已存在）
```

`$dialog` 的调用形态从回调改为 `await`：

```ts
// 之前
window.$dialog?.info({ title, content, onPositiveClick: () => {...} });
// 之后
if (await confirmDialog({ title, content })) { ... }
```

替代方案：立刻改成 `import { toast, confirm } from '@/utils/ui'`。否决原因——20 处调用点中有接口拦截器与路由守卫，迁移期同时改调用形态会把"换引擎"和"改 API"两个风险叠加；先保持外观，收尾后单独评估。

### D5 菜单：一个递归组件，两种容器

`MenuList.vue` 只负责"给定 menu 数组，渲染子级"；竖排由 `VList` / `VListGroup` 承载，横排由 `VMenu` 的默认插槽承载。一级项在横排下是 `VBtn`（`variant="text"`，选中为 `tonal`），激活态用 `routeStore.getSelectedMenuKeyPath(selectedKey).includes(menu.key)` 判断。

替代方案：两种模式各写一套递归。否决原因——菜单结构是本项目里最容易分叉的地方，一份实现能避免"侧边栏好用、横向菜单坏掉"这类问题。

**rail 态的实测结论（spike 已跑）**：抽屉收成 rail 后，子级若继续用内联 `VListGroup`，每个 item 只剩图标宽度（实测 47px），文字被裁成 "Le…"，三层在视觉上无法区分，且子项仍占据垂直空间——不可用。

因此 rail 态下，含子级的一级项改由 `VMenu` 承载：`openOnHover: false`（hover 打开会在指针移入浮层的途中被 mouseleave 关掉，实测点击后浮层立即消失）、`openOnClick: true`、`closeOnContentClick: true`、`location: 'end top'`。浮层内把子树**平铺缩进**渲染，不再嵌套 `VListGroup`（实测嵌套时首次点击只折叠不选中）。展开态仍用内联 `VListGroup`；两种形态共用同一份 `menus` 数据与同一个递归组件。

spike 已验证：rail 下点一级 → 浮层展示完整子树 → 点三级能正确更新选中；切回展开态后内联展开状态保留。

### D6 构建接入用 `vite-plugin-vuetify`

`unplugin-vue-components` 的 `VuetifyResolver` 引入的是预编译 CSS，SASS 变量定制失效；`vite-plugin-vuetify` 走 SASS 编译，支持 `styles.configFile` 与 `autoImport`。用它的 `autoImport` 取代 `unplugin-vue-components` 里的 naive resolver，`unplugin-icons` 与 `Components` 继续保留用于项目自有组件。

替代方案：全量 `import 'vuetify/styles'`。否决原因——体积与 SASS 定制都不可接受。

### D7 UnoCSS 升级与层序契约

`presetWind3` → `presetWind4`，theme key 迁移：

| 现配置                                           | wind4                                                            |
| ------------------------------------------------ | ---------------------------------------------------------------- |
| `theme.boxShadow.header/sider/tab`               | `theme.shadow.*`                                                 |
| `theme.fontSize['icon-*']`                       | `theme.text['icon-*']`                                           |
| `shortcuts['card-wrapper'] = 'rd-8px shadow-sm'` | `rd-*` 仍可用；`shadow-sm` 值随 Tailwind v4 档位变化，需目视核对 |
| `presetWind3({ dark: 'class' })`                 | `presetWind4({ dark: 'class' })`                                 |

层序契约（写进 `uno.config.ts` 注释与文档）：

```
Vuetify: @layer vuetify-core ... vuetify-final     (受层序约束)
UnoCSS: 不分层                                     (天然胜出)
结论:   同名类冲突时 Uno 版生效; 需要 Vuetify 版时不要用 Uno 的类名
```

**基础重置：不用 wind4 的 reset（组 4 修订）**

原计划是删掉手写 `reset.css`、改用 `presetWind4` 的 `preflights.reset`。实测证明这是错的：

- wind4 的 reset **默认开启**，且产出 `*, ::after, ::before, ::backdrop, ::file-selector-button { padding: 0 }`；
- 该规则**未分层**，而 Vuetify 的 `.v-main { padding-left: var(--v-layout-left) }` 在 `@layer vuetify-components` 里；未分层样式无条件压过分层样式（与选择器权重无关），于是 `--v-layout-left: 220px` 明明写在 `.v-main` 的行内样式上，padding 却始终是 0——内容被侧边栏盖住。

因此 `uno.config.ts` 里显式写了 `preflights: { reset: false }`，基础重置由 `src/styles/css/reset.css` 承担。该文件只做 box-sizing / border / 排版继承，**故意不含全局 `padding: 0`**，并在文件头注明原因。项目特有的全局规则（`html/body/#app` 高度、`overflow-x`、`base-text-color`）仍在 `global.css`。

结论修正了 D7 原先"wind4 reset 正好补 Vuetify 删掉 reset 的空缺"的假设：Vuetify 4 的布局依赖分层样式，任何未分层的全局清零都会把它打穿。

**补丁（组 6 追加）**：自建 reset 本身也必须放进 `@layer base { ... }`。否则其中 `* { border-width: 0 }` 会打掉输入框描边——实测 outline 输入框完全没有边线，卡片也没有边框。放进 base 层后，组件样式（`vuetify-components`）正常覆盖它，而 Uno 工具类（不分层）仍然最强。

### D8 图标方案（已修订：改用 MDI）

**原决策（已废弃）**：继续用 `unplugin-icons` + `unocss presetIcons` + `@iconify/json` 离线集合 + 本地 SVG 图标（`SvgIcon`），Vuetify 组件里的图标通过插槽传组件实例或 `defaults.VIcon`，不引入 `@mdi/font`。

**现决策（2026-12-13 按要求调整）**：移除 iconify 体系（`@iconify/vue`、`@iconify/json`、`unplugin-icons`、`presetIcons`、离线 API provider），统一改用 `@mdi/font` 的 MDI 图标：

- Vuetify 走官方 `vuetify/iconsets/mdi`（`defaultSet: 'mdi'` + 官方 aliases），不再自建 iconset；
- `SvgIcon` 的 `icon` 改为 MDI 类名（`mdi-home`），渲染为 `<i class="mdi mdi-home">`，尺寸由 CSS 继承（`@mdi/font` 的 `.mdi::before` 已声明 `font-size: inherit`）；
- `localIcon` 仍走 `vite-plugin-svg-icons` 的 sprite，保留插画/异常页的本地 SVG；
- 代价：MDI 字体 CSS/字体资源体积大于 iconify 按需打包（woff2 ≈ 394KB），收益是图标语义统一、无需运行时 iconify 数据。

任务 2.6 的验证口径随之变为：MDI 字体加载成功后菜单/按钮/表单图标正常显示。

### D9 `themeRadius` 保留为数值像素

组件库的圆角属性接受数值（`Boolean | Number | String`），数字会转成内联 `border-radius: <n>px`，因此 0-16 的任意整数都能如实生效，不需要降级为档位。

下发方式：在 App 根包一层 defaults provider，把 `{ global: { rounded: themeRadius } }` 提供给整棵子树，数值变化时响应式更新。替代方案是在每个组件上手写 `:rounded`，否决原因是要改几十处且容易漏。

需要实测的点：个别输入类组件的边框缺口（notch）与内部圆角变量是否跟随外层 `rounded`；若不跟随，在该组件的 defaults 里单独补 `rounded`。

### D10 表单控件统一：紧凑密度 + 描边变体

所有表单类控件统一 `density="compact"`，与 `rounded` 由同一个 defaults provider 下发。理由：管理页面需要在有限高度内展示更多字段；但只收紧表单，不全局压所有组件，避免导航与卡片被压扁。

在此基础上，**凡支持变体属性的输入控件一律 `variant="outlined"`**：`VTextField` / `VTextarea` / `VNumberInput` / `VSelect` / `VAutocomplete` / `VCombobox` / `VFileInput`。选择类控件（`VSwitch` / `VCheckbox` / `VRadioGroup`）没有变体属性，只应用密度。

理由：描边让输入区有可见边界，与项目现有"卡片 + 分隔线"的观感一致；MD3 本身也同时提供 filled 与 outlined 两种文本字段风格，因此这不构成对 MD3 的偏离。

需要注意：outlined 与 compact 叠加时的高度、以及 label 缺口（notch）是否跟随 D9 的数值圆角，实现时目视核对；缺口不跟随则单独调 `VField` 相关 defaults，不改 CSS。

### D11 类型收窄作为第一个改动点

先改 `UnionKey.ThemeLayoutMode` 与 `UnionKey.ThemeScrollMode`，让 `vue-tsc` 把 4 套 preset JSON、`headerPropsConfig`、`themeLayoutModeRecord`、两份语言包等地全部指出来，再按报错逐处处理。这比人工 grep 更可靠，且天然形成一个"无遗漏"的验收点。

## Risks / Trade-offs

| 风险                                                                                 | 缓解                                                                                             |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ | ---------------------------------------------- |
| `rail` 下内联嵌套 `VListGroup` 不可用（实测：子项被压到 47px、文字裁切、层级不可辨） | spike 已验证替代方案（见 D5）：rail 态一级项改用 `VMenu` 浮层 + 子树平铺缩进，点击三级可正确选中 |
| `vite-plugin-vuetify` 的 SASS 入口与现有 `additionalData: global.scss` 冲突          | 阶段 0 只加插件不加样式改动，先验证编译通过；必要时把 `global.scss` 的注入改为显式 `@use`        |
| Vuetify 4 断点变化（md 960→840）导致移动端判定提前                                   | 统一到 `useDisplay()` 一处；如需要，用 `display.thresholds` 恢复旧值                             |
| `$vuetify` 语言包与 `App.I18n.Schema` 穷举类型冲突                                   | 放宽 `Schema` 为可索引，或给 `$vuetify` 单独的类型声明                                           |
| `VForm` 校验规则语义变化（naive 的 `pattern`/`asyncValidator` → rule 函数返回 `true  | string`）                                                                                        | 4 个登录屏逐个改写，rules 保持纯函数、便于单测 |
| MD3 默认间距较大，表单可见字段减少                                                   | 表单控件统一 `density="compact"`（见 D10，由 defaults 集中下发），其余间距交给 Uno               |
| 数值圆角落在内联样式上，普通 CSS 难以覆盖                                            | 一律通过 defaults 下发，不在样式表里改写组件圆角                                                 |
| 横向菜单无溢出处理，菜单多时溢出                                                     | 已知限制，记入 proposal；后续候选：收进"⋯"菜单或容器横向滚动                                     |
| 主题色用 hex 写入 Vuetify 主题，导致 `on-primary` 对比色只按默认算法生成             | 若对比不达标，改用显式 `on-*` 色并补一条可读性检查                                               |

## Migration Plan

分两条跑道，直到拐点前都可回滚：

```
阶段 0  基建（新增为主）: vuetify 依赖 + vite 插件 + theme 桥 + i18n adapter + wind4 升级
阶段 1  App 根并列      : <VApp> 包住 <NConfigProvider>…，服务层换引擎
        ^ 到此为止均可 revert，应用始终可运行
阶段 2  壳换手（拐点）  : VAppBar/VNavigationDrawer/VMain 接管，AdminLayout 退役
阶段 3  菜单递归组件 + 两种模式
阶段 4  页面级组件替换（登录 4 屏、首页 4 卡、搜索、面包屑、头像菜单、tab 右键）
阶段 5  主题抽屉按 MD3 重做（布局卡 6→2）
阶段 6  清账：naive 依赖/typing/preset/hooks/components.d.ts
```

**回滚策略**：阶段 0-1 每个提交独立可 revert；阶段 2 之后若需回滚，回滚的是整个壳提交（而不是逐文件），因为壳与菜单、滚动容器、`isMobile` 判定是一组耦合改动。

## Open Questions

- 是否引入本地 Roboto 字体文件（MD3 默认字体）。不引入则沿用系统字体栈，只是排版档位按 MD3 走。
- 暗色主题下 `sider.inverted` 的新语义（Vuetify 侧栏固定用 dark 主题，还是按设置反向）。这一项只影响主题抽屉的一个开关，不改变本设计。
- `rail` 的 `rail-width` 取 64（沿用现状）还是 80（贴近 MD3 规范），实现时目视决定。
