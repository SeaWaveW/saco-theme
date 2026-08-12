# @saco/theme

Vue 3 主题插件：浅色 / 深色、跟随系统、Cookie 持久化、跨标签同步，并按主题加载色表 JSON。

对外**只导出** `createThemePlugin`。

## 安装

```bash
pnpm add @saco/theme
```

Peer：`vue` `^3.5.0`

## 使用（与业务项目一致）

### 1. 业务侧创建并导出

```ts
// config/theme.ts
import type { ThemeColors } from '@/theme/module/types'
import { createThemePlugin } from '@saco/theme'

export { themeColors } from '@/theme'
export const { themePlugin, useTheme } = createThemePlugin<ThemeColors>()
```

`ThemeColors`、`themeColors`（`import.meta.glob('./module/*.json')`）由业务自己维护；泛型绑上后 `useTheme().colors` 才有字段提示。

> `themePlugin` 与 `useTheme` 必须来自**同一次** `createThemePlugin()`。

### 2. 入口注册

```ts
// config/main.ts
import { themePlugin, themeColors } from './theme'

app.use(themePlugin, { themeColors })
```

### 3. 组件里用

```ts
import { useTheme } from '#/theme' // 即上面的 config/theme.ts

const { themeType, followSystemTheme, isDark, colors } = useTheme()

themeType.value = 'dark'
followSystemTheme.value = true
```

## `createThemePlugin<Colors>()`

返回：

| 字段 | 说明 |
|------|------|
| `themePlugin` | `app.use(themePlugin, options)` |
| `useTheme()` | 读取主题上下文 |

`useTheme()` 提供：`themeType`、`followSystemTheme`、`isDark`、`colors`。

### `app.use` 选项

`themeColors` **必传**。其余可选（有默认值）：

| 字段 | 默认 | 说明 |
|------|------|------|
| `themeColors` | — | `import.meta.glob('.../*.json')` |
| `cookieAttr` | `path=/; max-age=31536000; SameSite=Lax` | Cookie 属性 |
| `themeCookieName` | `theme-type` | 手动主题 Cookie |
| `systemCookieName` | `system-theme` | 跟随系统 Cookie |
| `themeTypeDefault` | `'light'` | 默认主题 |
| `systemDefault` | `false` | 默认是否跟随系统 |
| `themeAttrName` | `data-theme-type` | html 主题属性 |
| `systemAttrName` | `data-system-theme` | html 跟随系统属性 |

色表文件名需为 `light.json` / `dark.json`（路径以 `/{name}.json` 结尾）。CSS 可写：

```scss
:root[data-theme-type='dark'] { /* ... */ }
```

## 行为摘要

- 跟随系统：跟 `prefers-color-scheme`，**不**把系统结果写入主题 Cookie
- 手动主题：写 Cookie + html 属性
- 跨标签：`BroadcastChannel` 同步（跟随系统时忽略其它页的手动主题消息）

## 开发 / 发布

```bash
pnpm install
pnpm run build
npm publish --access public
```

## License

MIT
