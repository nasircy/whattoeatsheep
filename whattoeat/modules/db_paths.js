const fs = require('fs');
const path = require('path');

function hasContent(filePath) {
  try {
    return fs.existsSync(filePath) && fs.statSync(filePath).size > 0;
  } catch (_) {
    return false;
  }
}

function resolveDbPath(fileName) {
  const candidates = [
    path.join(process.cwd(), 'data', 'database', fileName),
    path.join(process.cwd(), 'data', fileName),
    path.resolve(__dirname, '..', 'data', 'database', fileName),
    path.resolve(__dirname, '..', 'data', fileName),
    path.join(process.cwd(), 'CF-Whattoeat Old Ver.', 'apps', 'whattoeat', 'data', fileName)
  ];

  const existingWithContent = candidates.find(hasContent);
  if (existingWithContent) return existingWithContent;

  const existingAny = candidates.find((p) => fs.existsSync(p));
  if (existingAny) return existingAny;

  return candidates[0];
}

module.exports = {
  resolveDbPath
};
