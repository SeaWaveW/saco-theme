import type {
    ThemeOptions,
    ThemeType,
    FollowSystemTheme,
    ColorsConfig,
    ColorSource,
} from './types'

/** 主题 cookie */
export const useThemeCookie = (options: ThemeOptions<Record<string, string>>) => {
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
export const useDocumentAttr = (options: ThemeOptions<Record<string, string>>) => {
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

/** 是否为 Vite/Webpack 的 path→loader 映射（键含路径分隔或 .json） */
const isGlobMap = (colors: ColorsConfig): boolean => {
    return Object.keys(colors).some((key) => key.includes('/') || key.includes('\\') || key.endsWith('.json'))
}

/** 解析单个色表来源为纯对象 */
const resolveColorSource = async <Colors extends Record<string, string>>(
    source: ColorSource<Colors>,
): Promise<Colors> => {
    if (typeof source !== 'function') {
        return source
    }
    const result = await source()
    if (result && typeof result === 'object' && 'default' in result) {
        return (result as { default: Colors }).default
    }
    return result as Colors
}

/** 从 glob 映射中按 light/dark 名称查找并加载 */
const loadFromGlob = async <Colors extends Record<string, string>>(
    colors: Record<string, () => Promise<unknown> | unknown>,
    name: string,
): Promise<Colors> => {
    const entry = Object.entries(colors).find(([path]) => {
        const normalized = path.replace(/\\/g, '/')
        return (
            normalized.endsWith(`/${name}.json`) ||
            normalized.endsWith(`/${name}`) ||
            normalized === `${name}.json` ||
            normalized === name
        )
    })
    if (!entry) {
        throw new Error(`[saco-theme] color not found: ${name}`)
    }
    const loaded = await entry[1]()
    if (loaded && typeof loaded === 'object' && 'default' in loaded) {
        return (loaded as { default: Colors }).default
    }
    return loaded as Colors
}

/**
 * 按名称加载主题色（light / dark）
 * 支持具名对象、具名懒加载、Vite/Webpack glob
 */
export const useLoadColor = <Colors extends Record<string, string>>(
    colors: ColorsConfig,
) => {
    return async (name: ThemeType) => {
        if (isGlobMap(colors)) {
            return loadFromGlob<Colors>(colors as Record<string, () => Promise<unknown> | unknown>, name)
        }
        const named = colors as { light: ColorSource<Colors>; dark: ColorSource<Colors> }
        const source = named[name]
        if (source == null) {
            throw new Error(`[saco-theme] colors.${name} is required`)
        }
        return resolveColorSource<Colors>(source)
    }
}
