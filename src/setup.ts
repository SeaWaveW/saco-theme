import {
    ref,
    computed,
    watch,
    inject,
    type App,
    type Plugin,
    type InjectionKey,
    type Ref,
} from 'vue'
import { DEFAULT_OPTIONS } from './options'
import { useThemeCookie, useDocumentAttr, useLoadColor } from './utils'
import type {
    ThemeType,
    FollowSystemTheme,
    PluginOptions,
    ThemePluginOptions,
    ThemeContext,
    ThemeMessage,
} from './types'

/** 暗色媒体查询（模块单例） */
let darkModeMediaQuery: MediaQueryList | undefined

/** 跨标签同步频道（模块单例；同窗多实例不会回打自身） */
const themeChannel =
    typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('saco-theme-channel') : null

/**
 * 创建主题插件。
 * 业务传入 Colors 泛型后，`useTheme().colors` 才有字段提示。
 *
 * @example
 * import type { ThemeColors } from '@/theme/module/types'
 * export const { themePlugin, useTheme } = createThemePlugin<ThemeColors>()
 * app.use(themePlugin, { themeColors })
 */
export function createThemePlugin<Colors extends Record<string, string> = Record<string, string>>(): {
    /** 元组泛型对齐 `app.use` 的 `Plugin<Options extends unknown[]>` 重载 */
    themePlugin: Plugin<[ThemePluginOptions]>
    useTheme: () => ThemeContext<Colors>
} {
    const themeKey: InjectionKey<ThemeContext<Colors>> = Symbol('saco-theme')

    const install = (_app: App, options: ThemePluginOptions): void => {
            if (!options?.themeColors) {
                throw new Error('[saco-theme] options.themeColors is required')
            }

            const config = Object.assign({}, DEFAULT_OPTIONS, options) as PluginOptions
            const themeCookie = useThemeCookie(config)
            const documentAttr = useDocumentAttr(config)
            const loadColor = useLoadColor<Colors>(config.themeColors)

            if (!darkModeMediaQuery) {
                darkModeMediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
            }

            const followSystemTheme = themeCookie.getSystemCookie()
            const themeType: ThemeType = followSystemTheme
                ? darkModeMediaQuery.matches
                    ? 'dark'
                    : 'light'
                : themeCookie.getThemeCookie()

            documentAttr.setThemeAttr(themeType)
            documentAttr.setSystemAttr(followSystemTheme)

            const themeTypeRef = ref<ThemeType>(themeType)
            const followSystemThemeRef = ref<FollowSystemTheme>(followSystemTheme)
            const isDark = computed(() => themeTypeRef.value === 'dark')
            // 泛型 Colors 下 ref() 会 Unwrap，显式钉成 Ref<Colors>
            const colors = ref({} as Colors) as Ref<Colors>

            const themeContext: ThemeContext<Colors> = {
                themeType: themeTypeRef,
                followSystemTheme: followSystemThemeRef,
                isDark,
                colors,
            }
            _app.provide(themeKey, themeContext)

            /** 系统回调改 themeType 时跳过手动 cookie 写入 */
            let systemFlag = false

            const onSystemChange = (e: MediaQueryListEvent) => {
                systemFlag = true
                themeTypeRef.value = e.matches ? 'dark' : 'light'
                systemFlag = false
            }

            watch(
                () => themeTypeRef.value,
                (newVal) => {
                    // 跟随系统时也要改 html，否则 CSS 变量不切换；仅跳过 cookie / 广播
                    documentAttr.setThemeAttr(newVal)
                    if (systemFlag || followSystemThemeRef.value) return
                    themeCookie.setThemeCookie(newVal)
                    themeChannel?.postMessage({ type: 'theme', value: newVal } satisfies ThemeMessage)
                },
            )

            watch(
                () => followSystemThemeRef.value,
                (newVal) => {
                    darkModeMediaQuery!.removeEventListener('change', onSystemChange)
                    if (newVal) {
                        darkModeMediaQuery!.addEventListener('change', onSystemChange)
                        systemFlag = true
                        themeTypeRef.value = darkModeMediaQuery!.matches ? 'dark' : 'light'
                        systemFlag = false
                    } else {
                        themeTypeRef.value = themeCookie.getThemeCookie()
                    }
                    themeCookie.setSystemCookie(newVal)
                    documentAttr.setSystemAttr(newVal)
                    themeChannel?.postMessage({
                        type: 'followSystemTheme',
                        value: newVal,
                    } satisfies ThemeMessage)
                },
                { immediate: true },
            )

            watch(
                () => isDark.value,
                async (newVal) => {
                    colors.value = await loadColor(newVal ? 'dark' : 'light')
                },
                { immediate: true },
            )

            const onChannelMessage = (e: MessageEvent<ThemeMessage>) => {
                const { type, value } = e.data
                if (type === 'theme') {
                    // 本页跟随系统时忽略其它标签的手动主题，避免被带跑
                    if (followSystemThemeRef.value) return
                    themeTypeRef.value = value
                } else if (type === 'followSystemTheme') {
                    followSystemThemeRef.value = value
                }
            }
            themeChannel?.addEventListener('message', onChannelMessage)
            _app.onUnmount(() => {
                darkModeMediaQuery?.removeEventListener('change', onSystemChange)
                themeChannel?.removeEventListener('message', onChannelMessage)
            })
    }

    // FunctionPlugin：可调用 + 带 install，满足 Plugin = FunctionPlugin | ObjectPlugin
    const themePlugin = Object.assign(install, { install }) as Plugin<[ThemePluginOptions]>

    const useTheme = () => {
        const theme = inject(themeKey)
        if (!theme) {
            throw new Error('[saco-theme] context not found, did you app.use(themePlugin)?')
        }
        return theme
    }

    return { themePlugin, useTheme }
}
