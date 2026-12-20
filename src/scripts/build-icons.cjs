// 只在修改 icon.svg 后手动运行。依赖 macOS 的 iconutil 和 librsvg 中的 rsvg-convert。
const { execFileSync } = require('node:child_process');
const { mkdirSync, mkdtempSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');

const assets = join(__dirname, '../assets');
const temp = mkdtempSync(join(tmpdir(), 'yuanyu-icons-'));
const iconset = join(temp, 'Yuanyu.iconset');
const small = join(temp, 'small.css');
const tab = join(temp, 'tab.css');

function render(size, style) {
  const options = style ? ['--stylesheet', style] : [];
  return execFileSync('rsvg-convert', ['-w', String(size), ...options, join(assets, 'icon.svg')]);
}

// ICO 的目录指向各尺寸的 PNG，宽高字节为 0 时表示 256 像素。
function windowsIcon(sizes) {
  const directory = Buffer.alloc(6 + 16 * sizes.length);
  directory.writeUInt16LE(1, 2);
  directory.writeUInt16LE(sizes.length, 4);
  let offset = directory.length;
  const frames = sizes.map((size, i) => {
    const image = render(size, size <= 32 ? tab : undefined);
    const entry = 6 + i * 16;
    directory[entry] = directory[entry + 1] = size % 256;
    directory.writeUInt16LE(1, entry + 4);
    directory.writeUInt16LE(32, entry + 6);
    directory.writeUInt32LE(image.length, entry + 8);
    directory.writeUInt32LE(offset, entry + 12);
    offset += image.length;
    return image;
  });
  return Buffer.concat([directory, ...frames]);
}

try {
  // 小尺寸去除细边框，加粗并放大字形。标签页还需减去桌面图标的外留白。
  const simple = `
    #border, #shadow-letter, #drop { display: none; }
    #letter { transform: translate(508px,503px) rotate(-2deg) scale(.759,-.759) translate(-500px,-354px); }
    #glyph { stroke-width: 32; }
  `;
  writeFileSync(small, simple);
  writeFileSync(tab, simple + '#seal { transform: translate(-106px,-106px) scale(1.207); }');

  mkdirSync(iconset);
  for (const size of [16, 32, 128, 256, 512]) {
    for (const scale of [1, 2]) {
      const name = 'icon_' + size + 'x' + size + (scale === 2 ? '@2x' : '') + '.png';
      const pixels = size * scale;
      const image = render(pixels, pixels <= 32 ? small : undefined);
      writeFileSync(join(iconset, name), image);
      if (pixels === 1024) writeFileSync(join(assets, 'icon.png'), image);
    }
  }
  execFileSync('iconutil', ['-c', 'icns', '-o', join(assets, 'icon.icns'), iconset]);
  writeFileSync(join(assets, 'icon-tab.png'), render(64, tab));
  writeFileSync(join(assets, 'icon.ico'), windowsIcon([16, 24, 32, 48, 64, 128, 256]));
} finally {
  rmSync(temp, { force: true, recursive: true });
}
