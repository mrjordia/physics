const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const srcDir = path.join(rootDir, 'src');
const distDir = path.join(rootDir, 'dist');
const modulesDistDir = path.join(distDir, 'modules');
const relativeSpecifierPattern = /(\b(?:from|import|require)\s*(?:\(\s*)?)(['"])(\.{1,2}\/[^'"]+)(\2)/g;

function walk(dir, visit) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(fullPath, visit);
    } else if (entry.isFile()) {
      visit(fullPath);
    }
  }
}

function resolveSpecifier(filePath, specifier, extension) {
  if (path.posix.extname(specifier)) return specifier;

  const target = path.resolve(path.dirname(filePath), specifier);
  const isDirectory = fs.existsSync(target) && fs.statSync(target).isDirectory();
  const base = isDirectory ? `${specifier.replace(/\/$/, '')}/index` : specifier;
  return `${base}${extension}`;
}

function fixFile(filePath, extension) {
  const content = fs.readFileSync(filePath, 'utf8');
  const updated = content.replace(
    relativeSpecifierPattern,
    (match, prefix, quote, specifier) => {
      const resolved = resolveSpecifier(filePath, specifier, extension);
      return resolved === specifier ? match : `${prefix}${quote}${resolved}${quote}`;
    }
  );

  if (updated !== content) {
    fs.writeFileSync(filePath, updated, 'utf8');
  }
}

function createEsmDeclaration(filePath) {
  const content = fs.readFileSync(filePath, 'utf8')
    .replace(
      /(\b(?:from|import|require)\s*(?:\(\s*)?)(['"])(\.{1,2}\/[^'"]+)\.js(\2)/g,
      (match, prefix, quote, specifier, endQuote) => `${prefix}${quote}${specifier}.mjs${endQuote}`
    )
    .replace(/^\/\/# sourceMappingURL=.*$/gm, '');
  fs.writeFileSync(filePath.replace(/\.d\.ts$/, '.d.mts'), content, 'utf8');
}

function collectIndexDirs(dir) {
  const dirs = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    if (['node_modules', '__tests__', 'test'].includes(entry.name)) continue;

    const fullPath = path.join(dir, entry.name);
    if (fs.existsSync(path.join(fullPath, 'index.ts')) || fs.existsSync(path.join(fullPath, 'index.tsx'))) {
      dirs.push(path.relative(srcDir, fullPath).replace(/\\/g, '/'));
    }
    dirs.push(...collectIndexDirs(fullPath));
  }
  return dirs;
}

function relativeAliasTarget(relDir, extension) {
  let target = path.posix.relative(path.posix.dirname(relDir), `${relDir}/index${extension}`);
  if (!target.startsWith('.')) target = `./${target}`;
  return target;
}

function writeDirectoryAliases(indexDirs) {
  for (const relDir of indexDirs) {
    const aliasBase = path.join(modulesDistDir, ...relDir.split('/'));
    const esmTarget = relativeAliasTarget(relDir, '.mjs');
    const cjsTarget = relativeAliasTarget(relDir, '.js');
    const files = {
      '.mjs': `export * from ${JSON.stringify(esmTarget)};\n`,
      '.js': `module.exports = require(${JSON.stringify(cjsTarget)});\n`,
      '.d.mts': `export * from ${JSON.stringify(esmTarget)};\n`,
      '.d.ts': `export * from ${JSON.stringify(cjsTarget)};\n`
    };

    for (const [extension, content] of Object.entries(files)) {
      const aliasPath = `${aliasBase}${extension}`;
      if (fs.existsSync(aliasPath)) {
        throw new Error(`目录别名与已有文件冲突: ${aliasPath}`);
      }
      fs.mkdirSync(path.dirname(aliasPath), { recursive: true });
      fs.writeFileSync(aliasPath, content, 'utf8');
    }
  }
}

if (!fs.existsSync(distDir)) {
  console.error(`构建目录不存在: ${distDir}`);
  process.exit(1);
}

walk(distDir, (filePath) => {
  if (filePath.endsWith('.mjs')) {
    fixFile(filePath, '.mjs');
  } else if (filePath.endsWith('.d.ts')) {
    fixFile(filePath, '.js');
    createEsmDeclaration(filePath);
  } else if (filePath.endsWith('.js')) {
    fixFile(filePath, '.js');
  }
});

const indexDirs = collectIndexDirs(srcDir);
writeDirectoryAliases(indexDirs);
console.log(`生成目录别名 ${indexDirs.length} 个`);
