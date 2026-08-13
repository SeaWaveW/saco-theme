import {
    createContext,
    createElement,
    useContext,
    useEffect,
    useRef,
    useSyncExternalStore,
    useCallback,
    type ReactNode,
} from 'react'
import { createTheme } from './setup'
import type { CreateThemeOptions, ThemeContext, ThemeType, FollowSystemTheme } from './types'

type ThemeStore<Colors extends Record<string, string>> = {
    theme: ThemeContext<Colors>
    subscribe: (onStoreChange: () => void) => () => void
    getVersion: () => number
}

/** React 侧可解构的状态 + setter（解构后仍可更新） */
export type ReactTheme<Colors extends Record<string, string> = Record<string, string>> = {
    themeType: ThemeType
    setThemeType: (value: ThemeType) => void
    followSystemTheme: FollowSystemTheme
    setFollowSystemTheme: (value: FollowSystemTheme) => void
    isDark: boolean
    colors: Colors
    /** 底层 Proxy 实例 */
    theme: ThemeContext<Colors>
}

/**
 * React 适配：`createReactTheme(options)` → `<ThemeProvider>` + `useTheme()`
 *
 * @example
 * import { createReactTheme } from '@saco/theme/react'
 * export const { ThemeProvider, useTheme } = createReactTheme<ThemeColors>({ colors })
 *
 * const { themeType, setThemeType, isDark, colors } = useTheme()
 * setThemeType('dark')
 */
export function createReactTheme<Colors extends Record<string, string> = Record<string, string>>(
    options: CreateThemeOptions<Colors> = {},
): {
    ThemeProvider: (props: { children?: ReactNode }) => ReactNode
    useTheme: () => ReactTheme<Colors>
} {
    const ThemeCtx = createContext<ThemeStore<Colors> | null>(null)

    const ThemeProvider = (props: { children?: ReactNode }) => {
        const storeRef = useRef<ThemeStore<Colors> | null>(null)
        if (!storeRef.current) {
            const theme = createTheme<Colors>(options)
            let version = 0
            theme.subscribe(() => {
                version += 1
            })
            storeRef.current = {
                theme,
                subscribe: (onStoreChange: () => void) => theme.subscribe(onStoreChange),
                getVersion: () => version,
            }
        }
        const store = storeRef.current

        useEffect(() => () => {
            store.theme.destroy()
            storeRef.current = null
        }, [store])

        return createElement(ThemeCtx.Provider, { value: store }, props.children)
    }

    const useTheme = (): ReactTheme<Colors> => {
        const store = useContext(ThemeCtx)
        if (!store) {
            throw new Error('[saco-theme/react] context not found, wrap with <ThemeProvider>?')
        }
        useSyncExternalStore(store.subscribe, store.getVersion, store.getVersion)
        const { theme } = store

        const setThemeType = useCallback((value: ThemeType) => {
            theme.themeType = value
        }, [theme])
        const setFollowSystemTheme = useCallback((value: FollowSystemTheme) => {
            theme.followSystemTheme = value
        }, [theme])

        return {
            themeType: theme.themeType,
            setThemeType,
            followSystemTheme: theme.followSystemTheme,
            setFollowSystemTheme,
            isDark: theme.isDark,
            colors: theme.colors,
            theme,
        }
    }

    return { ThemeProvider, useTheme }
}
