const fs = require('fs');
const path = require('path');

const distDir = path.resolve(__dirname, '..', 'dist');
const relativeSpecifierPattern = /(\b(?:from|import)\s*(?:\(\s*)?)(['"])(\.{1,2}\/[^'"]+)(\2)/g;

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

function fixFile(filePath, extension) {
  const content = fs.readFileSync(filePath, 'utf8');
  const updated = content.replace(
    relativeSpecifierPattern,
    (match, prefix, quote, specifier) => {
      if (path.posix.extname(specifier)) return match;
      return `${prefix}${quote}${specifier}${extension}${quote}`;
    }
  );

  if (updated !== content) {
    fs.writeFileSync(filePath, updated, 'utf8');
  }
}

if (!fs.existsSync(distDir)) {
  console.error(`构建目录不存在: ${distDir}`);
  process.exit(1);
}

walk(distDir, (filePath) => {
  if (filePath.endsWith('.d.mts')) {
    fs.unlinkSync(filePath);
  } else if (filePath.endsWith('.mjs')) {
    fixFile(filePath, '.mjs');
  } else if (filePath.endsWith('.d.ts')) {
    fixFile(filePath, '.js');
  }
});
