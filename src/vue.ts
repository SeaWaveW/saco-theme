import {
    shallowRef,
    triggerRef,
    computed,
    inject,
    type App,
    type InjectionKey,
    type ShallowRef,
    type WritableComputedRef,
    type ComputedRef,
} from 'vue'
import { createTheme } from './setup'
import type { CreateThemeOptions, ThemeContext, ThemeType, FollowSystemTheme } from './types'

/**
 * 与 `app.use` 兼容的插件形状。
 * app 参数用宽松类型，避免 link 时两份 vue 的 App 类型实例不兼容。
 */
export type VueThemePlugin = {
    (app: any): void
    install(app: any): void
}

/** Vue 侧可解构的响应式绑定（支持 themeType.value = 'dark'） */
export type VueTheme<Colors extends Record<string, string> = Record<string, string>> = {
    themeType: WritableComputedRef<ThemeType>
    followSystemTheme: WritableComputedRef<FollowSystemTheme>
    isDark: ComputedRef<boolean>
    colors: ComputedRef<Colors>
    /** 底层 Proxy 实例 */
    theme: ThemeContext<Colors>
}

/**
 * Vue 适配：`createVueTheme(options)` → `app.use(themePlugin)` + `useTheme()`
 *
 * @example
 * import { createVueTheme } from '@saco/theme/vue'
 * export const { themePlugin, useTheme } = createVueTheme<ThemeColors>({ colors })
 * app.use(themePlugin)
 *
 * const { themeType, followSystemTheme, isDark, colors } = useTheme()
 * themeType.value = 'dark'
 */
export function createVueTheme<Colors extends Record<string, string> = Record<string, string>>(
    options: CreateThemeOptions<Colors> = {},
): {
    themePlugin: VueThemePlugin
    useTheme: () => VueTheme<Colors>
} {
    const themeKey: InjectionKey<VueTheme<Colors>> = Symbol('saco-theme-vue')
    let bindings: VueTheme<Colors> | null = null
    let tick: ShallowRef<number> | null = null
    let unsubscribe: (() => void) | null = null

    const install = (app: App): void => {
        if (bindings) {
            throw new Error('[saco-theme/vue] themePlugin already installed')
        }
        const theme = createTheme<Colors>(options)
        tick = shallowRef(0)
        unsubscribe = theme.subscribe(() => {
            triggerRef(tick!)
        })

        const themeType = computed({
            get: () => {
                void tick!.value
                return theme.themeType
            },
            set: (value: ThemeType) => {
                theme.themeType = value
            },
        })
        const followSystemTheme = computed({
            get: () => {
                void tick!.value
                return theme.followSystemTheme
            },
            set: (value: FollowSystemTheme) => {
                theme.followSystemTheme = value
            },
        })
        const isDark = computed(() => {
            void tick!.value
            return theme.isDark
        })
        const colors = computed(() => {
            void tick!.value
            return theme.colors
        })

        bindings = { themeType, followSystemTheme, isDark, colors, theme }
        app.provide(themeKey, bindings)
        app.onUnmount(() => {
            unsubscribe?.()
            theme.destroy()
            bindings = null
            tick = null
            unsubscribe = null
        })
    }

    const themePlugin: VueThemePlugin = Object.assign(install, { install })

    const useTheme = () => {
        const injected = inject(themeKey)
        if (!injected) {
            throw new Error('[saco-theme/vue] context not found, did you app.use(themePlugin)?')
        }
        return injected
    }

    return { themePlugin, useTheme }
}
