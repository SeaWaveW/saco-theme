import { defineConfig } from 'vite'
import dts from 'vite-plugin-dts'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import fs from 'node:fs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

function emptyDir(dir: string) {
    const abs = path.resolve(__dirname, dir)
    fs.rmSync(abs, { recursive: true, force: true })
    fs.mkdirSync(abs, { recursive: true })
}

export default defineConfig({
    plugins: [
        {
            name: 'saco-theme:empty-out-dirs',
            buildStart() {
                emptyDir('es')
                emptyDir('lib')
            },
        },
        dts({
            include: ['src'],
            outDir: 'es',
            entryRoot: 'src',
            // 不要 rollup 成 ObjectPlugin，否则 app.use 与 Plugin 联合类型不兼容
            rollupTypes: false,
            tsconfigPath: path.resolve(__dirname, 'tsconfig.json'),
        }),
    ],
    build: {
        lib: {
            entry: path.resolve(__dirname, 'src/index.ts'),
            name: 'SacoTheme',
            formats: ['es', 'cjs'],
        },
        rollupOptions: {
            external: ['vue'],
            output: [
                {
                    format: 'es',
                    dir: 'es',
                    entryFileNames: 'index.mjs',
                    exports: 'named',
                },
                {
                    format: 'cjs',
                    dir: 'lib',
                    entryFileNames: 'index.cjs',
                    exports: 'named',
                },
            ],
        },
        sourcemap: true,
        minify: true,
        emptyOutDir: false,
    },
})
