import { defineConfig } from 'vite'
import monkey, { type MonkeyUserScript } from 'vite-plugin-monkey'
import svgr from 'vite-plugin-svgr'
import pkg from './package.json' with { type: 'json' }

// https://vite.dev/config/
export default defineConfig({
    plugins: [
        svgr(),
        monkey({
            entry: pkg.main,
            build: {
                fileName: pkg.out,
            },
            userscript: {
                version: pkg.version,
                description: pkg.description,
                author: pkg.author,
                license: pkg.license,
                ...(pkg.userscript as MonkeyUserScript),
            },
        }),
    ],
    resolve: { tsconfigPaths: true },
    base: './',
    build: {
        emptyOutDir: false,
        target: 'es2022',
        outDir: '../../dist',
    },
})
