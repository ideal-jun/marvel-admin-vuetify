# 样式层序与职责边界

本项目同时使用 Vuetify 4 与 UnoCSS（presetWind4），两者都会产出 utility 类。为了让「同名类谁生效」可预测，约定如下。

## 职责边界

| 归属    | 负责范围                                                                                                |
| ------- | ------------------------------------------------------------------------------------------------------- |
| Vuetify | 组件内部样式、`--v-theme-*` 主题变量、MD3 排版类、`VRow` / `VCol`、自带 reset（`vuetify-core.reset`）   |
| UnoCSS  | 业务层布局与间距、一次性样式、图标类 `i-*`、项目 shortcuts（`flex-center`、`absolute-lt` 等）、基础重置 |

## 层序契约（构建产物实测）

`vuetify/styles` 由 `src/plugins/vuetify.ts` 显式引入（官网要求；`vite-plugin-vuetify` 只有解析到这条 import 才会把它重定向到 SASS 并注入 `settings.scss`）。构建后的 `index.css` 里实际出现的层声明顺序：

```
@layer reset, base;                 ← UnoCSS / 我们的 reset.css
@layer base { ... }                 ← src/styles/css/reset.css
@layer vuetify-core { ... }         ← Vuetify 自带 reset
@layer vuetify-components { ... }   ← 组件样式
@layer vuetify-overrides { ... }
@layer vuetify-utilities { ... }    ← `d-flex` / `pa-*` 等工具类
@layer vuetify-final { ... }
（不分层）                          ← UnoCSS 工具类，优先级最高
```

结论：

- 冲突时**由 UnoCSS 版生效**，与引入顺序无关；
- 需要 Vuetify 版本的类时，不要写同名 Uno 类去「覆盖」，而是干脆不写那个类。

典型例子：`text-primary` 同时存在于 Vuetify 的 theme utilities 与本项目的 `themeVars.colors`，实际生效的是项目版本（`rgb(var(--primary-500-color))`）。

## 重置样式必须分层

`src/styles/css/reset.css` 整体包在 `@layer base { ... }` 里。原因：`* { border-width: 0 }` 这类归一化会打掉 Vuetify 的输入框描边、卡片边框（实测：outlined 输入框完全没有边线）。放进 `base` 之后组件样式能正常覆盖它；同时**不要**写 `* { padding: 0 }`，那会把 `.v-main` 的布局 padding 清零。

## presetWind4 的两处特殊约定

1. **必须关掉 reset**（`preflights.reset: false`）。wind4 的 reset 默认开启且未分层，含有 `*, ::after, ::before, ::backdrop, ::file-selector-button { padding: 0 }`，会压掉 Vuetify 分层布局样式；基础重置改由 `src/styles/css/reset.css` 承担。
2. `preflights.property`（默认开启）会输出 `@layer properties` 的 `@property` 注册，`preflights.theme` 默认 `on-demand`。两者保持默认即可；`theme` 关掉会让主题变量不可用。

## 字体

Vuetify 4 的组件字体取自 CSS 变量 `--v-font-body` / `--v-font-heading`，默认是 Roboto（本仓库没有安装 Roboto 字体包）。`src/styles/css/global.css` 把这两个变量指向与 reset / UnoCSS 一致的系统字体栈，避免组件文字与工具类文字不同族。

## 实践建议

- 组件外观优先改 `defaults`（密度、变体、圆角），不要在样式表里改组件内部选择器；
- `themeRadius` 会被组件转成内联 `border-radius`，普通 CSS 覆盖不了它，统一走 defaults；
- 颜色工具类只认 UnoCSS：`settings.scss` 里 `$color-pack: false` 已关掉 Vuetify 的 `.bg-*` / `.text-*` 色板（实测构建产物中 `.bg-red` 为 0 处）。
