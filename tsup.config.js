const { defineConfig } = require('tsup');
const fs = require('fs');
const path = require('path');

function getRelativeSourceFiles(dir, rootDir) {
  const files = [];

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.resolve(dir, entry.name);
    if (entry.isDirectory() && !['node_modules', '__tests__', 'test'].includes(entry.name)) {
      files.push(...getRelativeSourceFiles(fullPath, rootDir));
    } else if (entry.isFile() && /\.tsx?$/.test(entry.name) && !entry.name.endsWith('.d.ts')) {
      files.push(path.relative(rootDir, fullPath).replace(/\\/g, '/'));
    }
  }

  return files;
}

const rootDir = process.cwd();
const srcDir = path.resolve(rootDir, 'src');
const allSourceFiles = getRelativeSourceFiles(srcDir, rootDir);
const modulesDistDir = path.resolve(rootDir, 'dist/modules');
const bundleDistDir = path.resolve(rootDir, 'dist/bundle');
const fullBundleEntry = 'src/index.ts';

module.exports = defineConfig([
  {
    entry: allSourceFiles,
    format: ['cjs', 'esm'],
    dts: false,
    splitting: false,
    preserveModules: true,
    preserveModulesRoot: srcDir,
    outDir: modulesDistDir,
    clean: true,
    sourcemap: true,
    bundle: false,
    outExtension({ format }) {
      return { js: format === 'cjs' ? '.js' : '.mjs' };
    },
    esbuildOptions(options) {
      options.absWorkingDir = rootDir;
      options.resolveExtensions = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs'];
      options.mainFields = ['module', 'main'];
      options.sourcesContent = false;
      return options;
    }
  },
  {
    entry: { physics: fullBundleEntry },
    format: ['cjs', 'esm'],
    dts: true,
    splitting: false,
    bundle: true,
    outDir: bundleDistDir,
    sourcemap: true,
    entryNames: '[name]',
    outExtension({ format }) {
      return { js: format === 'cjs' ? '.cjs' : '.mjs' };
    },
    esbuildOptions(options) {
      options.absWorkingDir = rootDir;
      options.resolveExtensions = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs'];
      options.sourcesContent = false;
      return options;
    }
  },
  {
    entry: { physics: fullBundleEntry },
    format: ['iife'],
    globalName: 'Physics',
    dts: false,
    splitting: false,
    bundle: true,
    minify: true,
    outDir: bundleDistDir,
    sourcemap: true,
    entryNames: '[name]',
    outExtension() {
      return { js: '.global.js' };
    },
    esbuildOptions(options) {
      options.absWorkingDir = rootDir;
      options.resolveExtensions = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs'];
      options.sourcesContent = false;
      return options;
    }
  }
]);