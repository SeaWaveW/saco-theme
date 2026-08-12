# @saco/theme

Vue 3 主题插件：浅色 / 深色切换、跟随系统、Cookie 持久化、跨标签页同步，并支持按主题加载色表 JSON。

## 安装

```bash
pnpm add @saco/theme
# 或
npm i @saco/theme
```

**Peer：** `vue` `^3.5.0`

## 快速开始

### 1. 准备色表

在业务项目中放置 `light.json` / `dark.json`（字段名自行定义），并用 Vite 收集：

```ts
// src/theme/index.ts
export const themeColors = import.meta.glob('./module/*.json')
```

```ts
// src/theme/module/types.ts
export type ThemeColors = {
  primaryColor: string
  // ...
}
```

### 2. 创建插件（绑定颜色类型）

```ts
// src/theme/setup.ts
import type { ThemeColors } from './module/types'
import { createThemePlugin } from '@saco/theme'

export const { themePlugin, useTheme } = createThemePlugin<ThemeColors>()
```

> 必须用**同一次** `createThemePlugin()` 返回的 `themePlugin` 与 `useTheme`，否则 inject 对不上。

### 3. 注册

```ts
import { createApp } from 'vue'
import { themePlugin } from './theme/setup'
import { themeColors } from './theme'

const app = createApp(App)
app.use(themePlugin, { themeColors })
app.mount('#app')
```

### 4. 在组件中使用

```ts
import { useTheme } from './theme/setup'

const { themeType, followSystemTheme, isDark, colors } = useTheme()

themeType.value = 'dark'          // 手动切深色（会写 cookie，除非正在跟随系统）
followSystemTheme.value = true    // 跟随系统 prefers-color-scheme
colors.value.primaryColor         // 当前主题色（有类型提示）
```

CSS 侧可配合 html 属性写选择器，例如：

```scss
:root[data-theme-type='dark'] {
  /* ... */
}
```

## API

### `createThemePlugin<Colors>()`

| 返回值 | 说明 |
|--------|------|
| `themePlugin` | Vue 插件，`app.use(themePlugin, options)` |
| `useTheme()` | 取主题上下文；未 `use` 插件时会抛错 |
| `themeKey` | `InjectionKey`，一般无需关心 |

`Colors` 默认为 `Record<string, string>`；传入业务 `ThemeColors` 后，`colors` 才有字段补全。

### `useTheme()` 返回值

| 字段 | 类型 | 说明 |
|------|------|------|
| `themeType` | `Ref<'light' \| 'dark'>` | 当前主题 |
| `followSystemTheme` | `Ref<boolean>` | 是否跟随系统 |
| `isDark` | `ComputedRef<boolean>` | 是否深色 |
| `colors` | `Ref<Colors>` | 当前色表（异步加载） |

### `app.use` 配置项

`themeColors` **必传**，其余可覆盖默认值：

| 字段 | 默认 | 说明 |
|------|------|------|
| `themeColors` | — | `import.meta.glob('.../*.json')` 结果 |
| `cookieAttr` | `path=/; max-age=31536000; SameSite=Lax` | Cookie 附加属性 |
| `themeCookieName` | `theme-type` | 手动主题 Cookie 名 |
| `systemCookieName` | `system-theme` | 是否跟随系统 Cookie 名 |
| `themeTypeDefault` | `'light'` | 无 Cookie 时的默认主题 |
| `systemDefault` | `false` | 无 Cookie 时是否跟随系统 |
| `themeAttrName` | `data-theme-type` | 写在 `documentElement` 上的主题属性 |
| `systemAttrName` | `data-system-theme` | 跟随系统标记属性 |

也可直接看导出常量 `DEFAULT_OPTIONS`。

## 行为说明

- **跟随系统时**：根据 `prefers-color-scheme` 切换 `themeType`，并监听系统变化；**不会**把系统推算结果写入 `theme-type` Cookie。
- **手动主题时**：变更会写入主题 Cookie，并设置 html 属性。
- **跨标签同步**：通过 `BroadcastChannel('saco-theme-channel')`；同一窗口内插件单例不会自己回打自己。
- **色表加载**：`isDark` 变化时按名称加载 `light.json` / `dark.json`（路径需以 `/{name}.json` 结尾）。

## 开发

```bash
pnpm install
pnpm run build        # 产出 es/ + lib/
pnpm run build:check  # 仅类型检查
pnpm run dev          # watch 构建
```

发布前会走 `prepublishOnly` 自动 build。本仓库使用 pnpm 11，需在 `pnpm-workspace.yaml` 中允许 `esbuild` 构建脚本（已配置）。

## License

MIT
