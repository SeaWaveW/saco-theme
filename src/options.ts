import type { ThemeOptions } from './types'

/** 默认配置项（colors 可选） */
export const DEFAULT_OPTIONS: ThemeOptions = {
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
    /** 色表来源 */
    colors: null,
}
