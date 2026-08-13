import { DEFAULT_OPTIONS } from './options'
import { useThemeCookie, useDocumentAttr, useLoadColor } from './utils'
import type {
    ThemeType,
    FollowSystemTheme,
    ThemeOptions,
    CreateThemeOptions,
    ThemeContext,
    ThemeMessage,
} from './types'

type ThemeState<Colors extends Record<string, string>> = {
    themeType: ThemeType
    followSystemTheme: FollowSystemTheme
    colors: Colors
}

/**
 * 创建主题实例（无框架依赖）。
 * 通过 Proxy 拦截 themeType / followSystemTheme 赋值，同步 cookie、html、跨标签。
 * Vue / React 请用 `@saco/theme/vue`、`@saco/theme/react`。
 *
 * @example
 * import type { ThemeColors } from '@/theme/module/types'
 * export const theme = createTheme() // 或 createTheme<ThemeColors>({ colors: themeColors })
 */
export function createTheme<Colors extends Record<string, string> = Record<string, string>>(
    options: CreateThemeOptions<Colors> = {},
): ThemeContext<Colors> {
    const config = Object.assign({}, DEFAULT_OPTIONS, options) as ThemeOptions<Colors>
    const themeCookie = useThemeCookie(config)
    const documentAttr = useDocumentAttr(config)
    const loadColor = config.colors ? useLoadColor<Colors>(config.colors) : null

    const darkModeMediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const themeChannel =
        typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('saco-theme-channel') : null

    const followSystemTheme = themeCookie.getSystemCookie()
    const themeType: ThemeType = followSystemTheme
        ? darkModeMediaQuery.matches
            ? 'dark'
            : 'light'
        : themeCookie.getThemeCookie()

    documentAttr.setThemeAttr(themeType)
    documentAttr.setSystemAttr(followSystemTheme)

    const state: ThemeState<Colors> = {
        themeType,
        followSystemTheme,
        colors: {} as Colors,
    }

    const listeners = new Set<() => void>()
    const notify = () => {
        listeners.forEach((fn) => fn())
    }

    /** 系统 / 跨标签写入时跳过 cookie 与广播（可嵌套） */
    let silent = 0
    const runSilent = (fn: () => void) => {
        silent += 1
        try {
            fn()
        } finally {
            silent -= 1
        }
    }
    /** 初始化未完成前不广播 */
    let ready = false
    let colorToken = 0

    const refreshColors = async () => {
        if (!loadColor) return
        const token = ++colorToken
        const next = await loadColor(state.themeType === 'dark' ? 'dark' : 'light')
        if (token !== colorToken) return
        state.colors = next
        notify()
    }

    const onSystemChange = (e: MediaQueryListEvent) => {
        runSilent(() => {
            theme.themeType = e.matches ? 'dark' : 'light'
        })
    }

    const applyFollowSystem = (follow: FollowSystemTheme) => {
        darkModeMediaQuery.removeEventListener('change', onSystemChange)
        if (follow) {
            darkModeMediaQuery.addEventListener('change', onSystemChange)
            runSilent(() => {
                theme.themeType = darkModeMediaQuery.matches ? 'dark' : 'light'
            })
        } else {
            theme.themeType = themeCookie.getThemeCookie()
        }
        themeCookie.setSystemCookie(follow)
        documentAttr.setSystemAttr(follow)
        if (ready && silent === 0) {
            themeChannel?.postMessage({
                type: 'followSystemTheme',
                value: follow,
            } satisfies ThemeMessage)
        }
    }

    const theme = new Proxy(state, {
        get(target, key) {
            if (key === 'isDark') return target.themeType === 'dark'
            if (key === 'subscribe') {
                return (listener: () => void) => {
                    listeners.add(listener)
                    return () => {
                        listeners.delete(listener)
                    }
                }
            }
            if (key === 'destroy') return destroy
            return Reflect.get(target, key)
        },
        set(target, key, value) {
            if (key === 'themeType') {
                const next = value as ThemeType
                if (target.themeType === next) return true
                target.themeType = next
                documentAttr.setThemeAttr(next)
                if (!target.followSystemTheme) {
                    themeCookie.setThemeCookie(next)
                    if (ready && silent === 0) {
                        themeChannel?.postMessage({ type: 'theme', value: next } satisfies ThemeMessage)
                    }
                }
                notify()
                void refreshColors()
                return true
            }
            if (key === 'followSystemTheme') {
                const next = value as FollowSystemTheme
                if (target.followSystemTheme === next) return true
                target.followSystemTheme = next
                applyFollowSystem(next)
                notify()
                return true
            }
            if (key === 'colors') {
                target.colors = value as Colors
                notify()
                return true
            }
            return false
        },
    }) as ThemeContext<Colors>

    const onChannelMessage = (e: MessageEvent<ThemeMessage>) => {
        const { type, value } = e.data
        if (type === 'theme') {
            if (theme.followSystemTheme) return
            runSilent(() => {
                theme.themeType = value
            })
        } else if (type === 'followSystemTheme') {
            runSilent(() => {
                theme.followSystemTheme = value
            })
        }
    }

    const destroy = () => {
        darkModeMediaQuery.removeEventListener('change', onSystemChange)
        themeChannel?.removeEventListener('message', onChannelMessage)
        themeChannel?.close()
        listeners.clear()
    }

    if (followSystemTheme) {
        darkModeMediaQuery.addEventListener('change', onSystemChange)
    }
    themeChannel?.addEventListener('message', onChannelMessage)
    void refreshColors()
    ready = true

    return theme
}
