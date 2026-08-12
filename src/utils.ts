import type { PluginOptions, ThemeType, FollowSystemTheme } from './types'

/** 主题 cookie */
export const useThemeCookie = (options: PluginOptions) => {
    return {
        /** 获取主题 cookie */
        getThemeCookie: () => {
            const row = document.cookie
                .split('; ')
                .find((item) => item.startsWith(`${options.themeCookieName}=`))
            if (!row) {
                return options.themeTypeDefault
            }
            return decodeURIComponent(row.slice(options.themeCookieName.length + 1)) as ThemeType
        },
        /** 设置主题 cookie */
        setThemeCookie: (theme: ThemeType) => {
            document.cookie = `${options.themeCookieName}=${encodeURIComponent(theme)}; ${options.cookieAttr}`
        },
        /** 获取跟随系统主题 cookie */
        getSystemCookie: () => {
            const row = document.cookie
                .split('; ')
                .find((item) => item.startsWith(`${options.systemCookieName}=`))
            if (!row) {
                return options.systemDefault
            }
            const value = decodeURIComponent(row.slice(options.systemCookieName.length + 1))
            return (value === 'true') as FollowSystemTheme
        },
        /** 设置跟随系统主题 cookie */
        setSystemCookie: (system: FollowSystemTheme) => {
            document.cookie = `${options.systemCookieName}=${encodeURIComponent(system)}; ${options.cookieAttr}`
        },
    }
}

/** 文档 html 属性 */
export const useDocumentAttr = (options: PluginOptions) => {
    return {
        /** 设置主题类型 */
        setThemeAttr: (theme: ThemeType) => {
            document.documentElement.setAttribute(options.themeAttrName, theme)
        },
        /** 设置系统跟随 */
        setSystemAttr: (system: FollowSystemTheme) => {
            document.documentElement.setAttribute(options.systemAttrName, system.toString())
        },
    }
}

/** 按名称加载主题色 JSON（light / dark） */
export const useLoadColor = <Colors extends Record<string, string>>(
    themeColors: Record<string, () => Promise<unknown>>,
) => {
    return async (name: string) => {
        const entry = Object.entries(themeColors).find(([path]) => path.endsWith(`/${name}.json`))
        if (!entry) {
            throw new Error(`[saco-theme] color not found: ${name}.json`)
        }
        const mod = (await entry[1]()) as { default: Colors }
        return mod.default
    }
}
