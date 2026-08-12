import type { Ref, ComputedRef } from 'vue'

/** 主题类型: light(浅色) | dark(深色) */
export type ThemeType = 'light' | 'dark'
/** 跟随系统主题: true(跟随系统主题) | false(不跟随系统主题) */
export type FollowSystemTheme = boolean

/** 插件配置项 */
export type PluginOptions = {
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
    /** 主题颜色列表: import.meta.glob('./path/*.json') */
    themeColors: Record<string, () => Promise<unknown>>
}

/** install 入参：其余可覆盖默认，themeColors 必传 */
export type ThemePluginOptions = Partial<Omit<PluginOptions, 'themeColors'>> & {
    themeColors: PluginOptions['themeColors']
}

/** 主题上下文（Colors 由业务 createThemePlugin<Colors> 传入） */
export type ThemeContext<Colors extends Record<string, string> = Record<string, string>> = {
    themeType: Ref<ThemeType>
    followSystemTheme: Ref<FollowSystemTheme>
    isDark: ComputedRef<boolean>
    colors: Ref<Colors>
}

/** 跨标签同步消息 */
export type ThemeMessage =
    | { type: 'theme'; value: ThemeType }
    | { type: 'followSystemTheme'; value: FollowSystemTheme }
