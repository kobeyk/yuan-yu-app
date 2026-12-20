// 启动前只检查本地数据和图片。与浏览器共用同一份篇目，不下载或改写文件。
const assert = require('node:assert/strict');
const { statSync } = require('node:fs');
const { join } = require('node:path');

const works = require('../data/works.js');
const titles =
  '滕王阁序 洛神赋 出师表 岳阳楼记 醉翁亭记 赤壁赋 兰亭集序 桃花源记 离骚 过秦论 陈情表 爱莲说 师说 阿房宫赋 小石潭记 项脊轩志 谏太宗十思疏 六国论 登泰山记 病梅馆记 与妻书 沁园春·雪 逍遥游 陋室铭'.split(
    ' ',
  );
const han = /\p{Script=Han}/u;
// 每个非轻声音节应当只有一个声调标记。
const syllable = /^(?:[a-zü]*[āáǎàōóǒòēéěèīíǐìūúǔùǖǘǚǜ][a-zü]*|le)$/u;

function checkPicture(picture, grids, label) {
  assert.ok(Array.isArray(picture) && picture.length === 5, label + ' 缺少配图');
  const [file, index, cols, rows, caption] = picture;
  assert.match(file, /^[\w-]+$/, label + ' 图集名');
  assert.ok(
    [cols, rows].every((n) => Number.isSafeInteger(n) && n > 0),
    label + ' 图集行列',
  );
  // 同一文件只能有一种裁切方式，图集之间可以使用不同的布局或留空格。
  if (!grids.has(file)) grids.set(file, [cols, rows]);
  assert.deepEqual([cols, rows], grids.get(file), label + ' 图集行列不一致 ' + file);
  assert.ok(Number.isInteger(index) && index >= 0 && index < cols * rows, label + ' 画格越界');
  assert.match(caption, han, label + ' 画面提示');
}

function checkLine(line, grids, label) {
  const { text, pinyin, translation, note, picture } = line;
  assert.match(text, han, label + ' 原文');
  assert.match(translation, han, label + ' 译意');
  assert.match(note, han, label + ' 赏析');
  const chars = [...text].filter((ch) => han.test(ch));
  const sounds = pinyin.trim().split(/\s+/);
  assert.equal(sounds.length, chars.length, label + ' 拼音与汉字数不符');
  sounds.forEach((sound, i) => assert.match(sound, syllable, label + ' 字音 ' + chars[i]));
  checkPicture(picture, grids, label);
  assert.ok(!['snow', 'pavilion', 'vistas'].includes(picture[0]), label + ' 误用封面');
  return chars.length;
}

function validate(entries) {
  let units = 0;
  let glyphs = 0;
  const covers = new Map([
    ['snow', [1, 1]],
    ['pavilion', [1, 1]],
    ['vistas', [5, 4]],
  ]);
  const grids = new Map();
  const used = new Set();
  assert.equal(entries.length, titles.length, '篇目总数');
  entries.forEach((work, index) => {
    const title = titles[index];
    assert.equal(work.id, index + 1, title);
    assert.equal(work.title, title);
    for (const key of ['author', 'era', 'genre', 'time', 'place', 'scene', 'focus']) {
      assert.ok(work[key]?.trim(), title + ' ' + key);
    }
    assert.ok(work.lines.length && work.sources.length, title);
    assert.equal(work.cues[0][0], 0, title + ' 首段');
    work.cues.forEach(([start, label], i) => {
      assert.ok(Number.isInteger(start) && work.lines[start] && label.trim(), title + ' 段落');
      if (i) assert.ok(start > work.cues[i - 1][0], title + ' 段落次序');
    });
    work.sources.forEach((s) => assert.ok(s.title.trim() && /^https?:\/\//.test(s.url), title + ' 出处'));

    checkPicture(work.cover, covers.has(work.cover?.[0]) ? covers : grids, title + ' 题图');
    if (work.appendix) assert.ok(work.appendix.length && work.appendixTitle?.trim(), title + ' 附文');
    const lines = work.lines.concat(work.appendix ?? []);
    lines.forEach((line, i) => {
      glyphs += checkLine(line, grids, title + ' 第' + (i + 1) + '句');
      const [sheet, cell] = line.picture;
      const key = sheet + '/' + cell;
      assert.ok(!used.has(key), title + ' 重复使用画格 ' + key);
      used.add(key);
    });
    units += lines.length;
  });

  const scenes = new Set(grids.keys());
  for (const file of [...covers.keys(), ...scenes]) {
    const folder = scenes.has(file) ? 'scenes' : '';
    const path = join(__dirname, '../assets', folder, file + '.png');
    const stat = statSync(path);
    assert.ok(stat.isFile() && stat.size > 0, path);
  }
  return { units, glyphs, scenes };
}

if (require.main === module) {
  const { units, glyphs, scenes } = validate(works);
  console.log(
    `通过 · ${works.length} 篇 · ${units} 个图文单元（含附文） · ${glyphs} 个汉字与音节 · ${scenes.size} 套逐句图集`,
  );
}
module.exports = { works, validate };
