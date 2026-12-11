# 样式层序与职责边界

本项目同时使用 Vuetify 4 与 UnoCSS，两者都会产出 utility 类。为了让"同名类谁生效"可预测，约定如下。

## 职责边界

| 归属    | 负责范围                                                                                      |
| ------- | --------------------------------------------------------------------------------------------- |
| Vuetify | 组件内部样式、`--v-theme-*` 主题变量、MD3 排版类、`VRow` / `VCol`                             |
| UnoCSS  | 业务层布局与间距、一次性样式、图标类 `i-*`、项目 shortcuts（`flex-center`、`absolute-lt` 等） |

## 层序契约

- Vuetify 的全部样式都在 `@layer vuetify-core, vuetify-components, vuetify-overrides, vuetify-utilities, vuetify-final` 中，受层序约束；
- UnoCSS 的输出不分层，未分层的样式优先于任何分层样式；
- 因此**同名类冲突时由 UnoCSS 版生效**，与引入顺序无关。

典型例子：`text-primary` 同时存在于 Vuetify 的 theme utilities 与本项目的 `themeVars.colors`，实际生效的是项目版本（`rgb(var(--primary-500-color))`）。

## 重置样式必须分层

`src/styles/css/reset.css` 整体包在 `@layer base { ... }` 里。原因：`* { border-width: 0 }` 这类归一化会打掉 Vuetify 的输入框描边、卡片边框（实测：outlined 输入框完全没有边线）。

Vuetify 声明的层序是 `vuetify-core, base, vuetify-components, vuetify-overrides, vuetify-utilities, vuetify-final`，把重置放进 `base`，组件样式就能正常覆盖它；同时**不要**写 `* { padding: 0 }`，那会把 `.v-main` 的布局 padding 清零。

## 实践建议

- 需要 Vuetify 版本的类时，不要写同名 Uno 类去"覆盖"，而是干脆不写那个类；
- 组件外观优先改 `defaults`（密度、变体、圆角），不要在样式表里改组件内部选择器；
- `themeRadius` 会被组件转成内联 `border-radius`，普通 CSS 覆盖不了它，统一走 defaults。
