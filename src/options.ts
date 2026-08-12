import type { PluginOptions, ThemeType, FollowSystemTheme } from './types'

/** 默认配置项（themeColors 需业务在 app.use 时传入） */
export const DEFAULT_OPTIONS: Omit<PluginOptions, 'themeColors'> & {
    themeColors: PluginOptions['themeColors'] | null
} = {
    /** cookie 配置 */
    cookieAttr: 'path=/; max-age=31536000; SameSite=Lax',
    /** 主题类型 cookie 名称 */
    themeCookieName: 'theme-type',
    /** 跟随系统主题 cookie 名称 */
    systemCookieName: 'system-theme',
    /** 主题类型默认值 */
    themeTypeDefault: 'light',
    /** 跟随系统主题默认值 */
    systemDefault: false,
    /** 主题类型 html 属性名称 */
    themeAttrName: 'data-theme-type',
    /** 跟随系统主题 html 属性名称 */
    systemAttrName: 'data-system-theme',
    /** 主题颜色列表 */
    themeColors: null,
}
