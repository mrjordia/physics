const fs = require('fs');
const path = require('path');

const distDir = path.resolve(__dirname, '..', 'dist');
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
