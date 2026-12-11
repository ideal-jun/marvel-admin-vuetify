# 样式层序与职责边界

本项目同时使用 Vuetify 4 与 UnoCSS（presetWind4），两者都会产出 utility 类。为了让「同名类谁生效」可预测，约定如下。

## 职责边界

| 归属    | 负责范围                                                                                            |
| ------- | --------------------------------------------------------------------------------------------------- |
| Vuetify | 全局 reset / 排版 / 字体、组件内部样式、`--v-theme-*` 主题变量、MD3 排版类、`VRow` / `VCol`、工具类 |
| UnoCSS  | 业务层布局与间距、一次性样式、图标类 `i-*`、项目 shortcuts（`flex-center`、`absolute-lt` 等）       |

项目**不自带 reset**：`src/plugins/vuetify.ts` 里的 `import 'vuetify/styles'` 提供全局 reset，`src/styles/css/global.css` 只聚合 nprogress 与过渡动画。

## 层序契约

唯一权威来源是 Vuetify 自己声明的层序：

```
@layer vuetify-core, base, vuetify-components, vuetify-overrides, vuetify-utilities, vuetify-final;
```

- `vuetify-core` 内含 `reset` 子层，提供全局归一化；
- `vuetify-components` / `vuetify-utilities` 是组件与工具类；
- **UnoCSS 的输出不分层**，所以同名类冲突时**由 UnoCSS 版生效**，与引入顺序无关。

典型例子：`text-primary` 同时存在于 Vuetify 的 theme utilities 与本项目的 `themeVars.colors`，实际生效的是项目版本（`rgb(var(--primary-500-color))`）。

## presetWind4 的两处特殊约定

1. **必须关掉 reset**（`preflights.reset: false`）。wind4 的 reset 默认开启且未分层，含有 `*, ::after, ::before, ::backdrop, ::file-selector-button { padding: 0 }`，会压掉 Vuetify 分层布局样式（实测 `.v-main` 的 padding 被清零、输入框描边消失）。
2. `preflights.property`（默认开启）会输出 `@layer properties` 的 `@property` 注册，`preflights.theme` 默认 `on-demand`。两者保持默认即可；`theme` 关掉会让主题变量不可用。

## 字体

Vuetify 4 的组件字体取自 CSS 变量 `--v-font-body` / `--v-font-heading`，默认值是 `'Roboto', sans-serif`。本仓库没有安装 Roboto 字体包，所以组件文字走 sans-serif 回退；若要统一成自定义字体栈，在 `src/styles/css/global.css` 里覆盖这两个变量即可（或在 `settings.scss` 里配置 `$body-font-family`）。

## 实践建议

- 组件外观优先改 `defaults`（密度、变体、圆角），不要在样式表里改组件内部选择器；
- `themeRadius` 会被组件转成内联 `border-radius`，普通 CSS 覆盖不了它，统一走 defaults；
- 颜色工具类只认 UnoCSS：`settings.scss` 里 `$color-pack: false` 已关掉 Vuetify 的 `.bg-*` / `.text-*` 色板（实测构建产物中 `.bg-red` 为 0 处）。
