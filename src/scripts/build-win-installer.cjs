const { execFileSync } = require('node:child_process');
const { mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, relative, sep } = require('node:path');
const { productName, version } = require('../package.json');

const dist = join(__dirname, '../dist');
const app = join(dist, productName + '-win32-x64');
const exe = productName + '.exe';
statSync(join(app, exe));
statSync(join(app, 'resources/app.asar'));

// 卸载时按安装清单逐项删除，只在子目录为空时移除它，保留用户后来添加的文件。
const files = [];
const directories = [];
let bytes = 0;
for (const item of readdirSync(app, { recursive: true, withFileTypes: true })) {
  if (item.name === '.DS_Store') continue;
  const path = join(item.parentPath, item.name);
  const name = relative(app, path).split(sep).join('\\');
  if (/["$*?\r\n]/.test(name) || item.isSymbolicLink()) throw new Error('异常安装路径 ' + name);
  if (item.isDirectory()) {
    directories.push(`RMDir "$INSTDIR\\${name}"`);
  } else {
    bytes += statSync(path).size;
    if (name !== exe) files.push(`Delete "$INSTDIR\\${name}"`);
  }
}

mkdirSync(join(dist, 'release'), { recursive: true });
const temp = mkdtempSync(join(tmpdir(), 'yuanyu-nsis-'));
try {
  const manifest = join(temp, 'uninstall.nsh');
  writeFileSync(manifest, files.concat(directories.reverse()).join('\n') + '\n');
  execFileSync('makensis', [
    '-INPUTCHARSET', 'UTF8', '-V3', `-DAPP=${productName}`, `-DVERSION=${version}`,
    `-DSIZE_KB=${Math.ceil(bytes / 1024)}`, `-DMANIFEST=${manifest}`, 'windows-installer.nsi',
  ], { cwd: __dirname, stdio: 'inherit' });
} finally {
  rmSync(temp, { recursive: true, force: true });
}
