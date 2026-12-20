const { execFileSync } = require('node:child_process');
const { mkdirSync, mkdtempSync, rmSync, symlinkSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { productName, version } = require('../package.json');

const dist = join(__dirname, '../dist');
const appName = productName + '.app';
const app = join(dist, productName + '-darwin-' + process.arch, appName);
const release = join(dist, 'release');
const dmg = join(release, `Yuanyu-${version}-macOS-${process.arch}.dmg`);
const run = (tool, args) => execFileSync(tool, args, { stdio: 'inherit' });

run('codesign', ['--verify', '--deep', '--strict', app]);
const info = join(app, 'Contents/Info.plist');
const actual = execFileSync('plutil', ['-extract', 'CFBundleShortVersionString', 'raw', info], {
  encoding: 'utf8',
}).trim();
if (actual !== version) throw new Error(`应用版本 ${actual} 与安装包版本 ${version} 不一致`);

mkdirSync(release, { recursive: true });
const staging = mkdtempSync(join(tmpdir(), 'yuanyu-dmg-'));
try {
  run('ditto', [app, join(staging, appName)]);
  symlinkSync('/Applications', join(staging, 'Applications'));
  run('hdiutil', [
    'create', '-ov', '-fs', 'HFS+', '-format', 'UDZO',
    '-volname', productName + ' ' + version, '-srcfolder', staging, dmg,
  ]);
  run('hdiutil', ['verify', dmg]);
} finally {
  rmSync(staging, { recursive: true, force: true });
}
