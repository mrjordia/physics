import path from 'node:path';
import { defineConfig } from 'vite';

const sampleRoot = __dirname;
const repoRoot = path.resolve(sampleRoot, '..');
const srcDir = path.resolve(repoRoot, 'src');

export default defineConfig({
    root: sampleRoot,
    base: './',
    publicDir: false,
    assetsInclude: ['**/*.glb', '**/*.hdr'],
    optimizeDeps: {
        exclude: ['@fubojiao/addons'],
    },
    resolve: {
        alias: [
            { find: /^@fubojiao\/physics\/modules\/(.+)$/, replacement: path.join(srcDir, '$1') },
            { find: /^@fubojiao\/physics$/, replacement: path.join(srcDir, 'index.ts') },
        ],
    },
    build: {
        outDir: path.join(sampleRoot, 'dist'),
        emptyOutDir: true,
        sourcemap: true,
        target: 'es2022',
        chunkSizeWarningLimit: 1500,
    },
    server: {
        open: false,
    },
});
