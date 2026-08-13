/** 主题类型: light(浅色) | dark(深色) */
export type ThemeType = 'light' | 'dark'
/** 跟随系统主题: true(跟随系统主题) | false(不跟随系统主题) */
export type FollowSystemTheme = boolean

/**
 * 单个主题色来源：
 * - 直接对象 `{ primaryColor: '...' }`
 * - 懒加载 `() => import('./light.json')` / `() => ({ default: {...} })` / `() => ({...})`
 */
export type ColorSource<Colors extends Record<string, string> = Record<string, string>> =
    | Colors
    | (() => Colors | Promise<Colors | { default: Colors }>)

/**
 * 配置项 `colors` 的形态（与业务色表类型 ThemeColors 无关）：
 * 1. 具名对象：`{ light: {...}, dark: {...} }`
 * 2. 具名懒加载：`{ light: () => import('./light.json'), dark: () => import('./dark.json') }`
 * 3. Vite/Webpack glob 映射：`import.meta.glob('./module/*.json')` / require.context 转成的 path→loader
 */
export type ColorsConfig<Colors extends Record<string, string> = Record<string, string>> =
    | {
        light: ColorSource<Colors>
        dark: ColorSource<Colors>
    }
    | Record<string, () => Promise<unknown> | unknown>

/** 完整配置项 */
export type ThemeOptions<Colors extends Record<string, string> = Record<string, string>> = {
    /** cookie 配置 */
    cookieAttr: string
    /** 主题类型 cookie 名称 */
    themeCookieName: string
    /** 跟随系统主题 cookie 名称 */
    systemCookieName: string
    /** 主题类型默认值 */
    themeTypeDefault: ThemeType
    /** 跟随系统主题默认值 */
    systemDefault: FollowSystemTheme
    /** 主题类型 html 属性名称 */
    themeAttrName: string
    /** 跟随系统主题 html 属性名称 */
    systemAttrName: string
    /**
     * 色表来源（具名对象 / 懒加载 / glob）。
     * 可选：仅用 html data 属性驱动 CSS 变量时可不传。
     */
    colors?: ColorsConfig<Colors> | null
}

/** 创建入参（均可选；不传 colors 时只切换主题类型，不加载 JS 色表） */
export type CreateThemeOptions<Colors extends Record<string, string> = Record<string, string>> =
    Partial<ThemeOptions<Colors>>

/** 主题上下文（Colors 由业务 createTheme<Colors> 传入） */
export type ThemeContext<Colors extends Record<string, string> = Record<string, string>> = {
    themeType: ThemeType
    followSystemTheme: FollowSystemTheme
    readonly isDark: boolean
    colors: Colors
    /** 状态变化订阅，返回取消函数 */
    subscribe: (listener: () => void) => () => void
    /** 移除系统 / 跨标签监听 */
    destroy: () => void
}

/** 跨标签同步消息 */
export type ThemeMessage =
    | { type: 'theme'; value: ThemeType }
    | { type: 'followSystemTheme'; value: FollowSystemTheme }
