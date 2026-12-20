const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, readdirSync } = require('node:fs');
const { join } = require('node:path');
const { works, validate } = require('./prepare-data.cjs');

// 只计汉字，允许调整句读与分段。附文单独计数，不用它补足正文字数。
const texts = [
  ['滕王阁序', 717, '豫章故郡', '落霞与孤鹜齐飞', '各倾陆海云尔'],
  [
    '洛神赋',
    913,
    '黄初三年余朝京师还济洛川',
    '遂作斯赋其辞曰',
    '余从京域',
    '凌波微步罗袜生尘',
    '怅盘桓而不能去',
  ],
  ['出师表', 624, '先帝创业未半', '臣本布衣躬耕于南阳', '临表涕零不知所言'],
  ['岳阳楼记', 368, '庆历四年春', '先天下之忧而忧', '时六年九月十五日'],
  ['醉翁亭记', 403, '环滁皆山也', '醉翁之意不在酒', '庐陵欧阳修也'],
  ['赤壁赋', 537, '壬戌之秋', '客亦知夫水与月乎', '不知东方之既白'],
  ['兰亭集序', 324, '永和九年', '一死生为虚诞', '亦将有感于斯文'],
  ['桃花源记', 320, '晋太元中', '黄发垂髫', '后遂无问津者'],
  [
    '离骚',
    2488,
    '帝高阳之苗裔兮朕皇考曰伯庸',
    '长太息以掩涕兮',
    '女嬃之婵媛兮',
    '路漫漫其修远兮吾将上下而求索',
    '命灵氛为余占之',
    '巫咸将夕降兮',
    '忽临睨夫旧乡',
    '乱曰已矣哉',
    '既莫足与为美政兮吾将从彭咸之所居',
  ],
  [
    '过秦论',
    2336,
    '秦孝公据崤函之固',
    '仁义不施而攻守之势异也',
    '秦灭周祀',
    '是二世之过也',
    '秦兼诸侯山东三十余郡',
    '故旷日长久而社稷安矣',
  ],
  ['陈情表', 476, '臣密言', '乌鸟私情', '谨拜表以闻'],
  ['爱莲说', 119, '水陆草木之花', '出淤泥而不染', '宜乎众矣'],
  ['师说', 456, '古之学者必有师', '闻道有先后', '作师说以贻之'],
  ['阿房宫赋', 513, '六王毕四海一', '长桥卧波', '亦使后人而复哀后人也'],
  ['小石潭记', 193, '从小丘西行百二十步', '皆若空游无所依', '曰恕己曰奉壹'],
  ['项脊轩志', 631, '项脊轩旧南阁子也', '余既为此志', '庭有枇杷树', '今已亭亭如盖矣'],
  ['谏太宗十思疏', 467, '臣闻求木之长者', '见可欲', '何必劳神苦思', '无为之大道哉'],
  ['六国论', 542, '六国破灭', '犹抱薪救火', '是又在六国下矣'],
  ['登泰山记', 448, '泰山之阳', '苍山负雪', '桐城姚鼐记'],
  ['病梅馆记', 276, '江宁之龙蟠', '予购三百盆', '穷予生之光阴以疗梅也哉'],
  ['与妻书', 1073, '意映卿卿如晤', '窗外疏梅筛月影', '巾短情长', '意洞手书', '当尽吾意为幸'],
  ['沁园春·雪', 114, '北国风光', '江山如此多娇', '还看今朝'],
  [
    '逍遥游',
    1470,
    '北冥有鱼',
    '圣人无名',
    '尧让天下于许由',
    '宋人资章甫',
    '魏王贻我大瓠之种',
    '不龟手之药',
    '吾有大树人谓之樗',
    '安所困苦哉',
  ],
  ['陋室铭', 81, '山不在高', '谈笑有鸿儒', '何陋之有'],
  ['附诗 · 滕王阁诗', 56, '滕王高阁临江渚', '物换星移几度秋', '槛外长江空自流'],
];

test('篇目和作者依照目录排列', () => {
  const names =
    '王勃 曹植 诸葛亮 范仲淹 欧阳修 苏轼 王羲之 陶渊明 屈原 贾谊 李密 周敦颐 韩愈 杜牧 柳宗元 归有光 魏征 苏洵 姚鼐 龚自珍 林觉民 毛泽东 庄周 刘禹锡'.split(
      ' ',
    );
  assert.deepEqual(
    works.map((w) => w.author),
    names,
  );
  assert.deepEqual(
    works.map((w) => w.title),
    texts.slice(0, names.length).map((t) => t[0]),
  );
});
const sections = new Map(works.map((w) => [w.title, w.lines]));
for (const work of works) {
  if (work.appendix) sections.set(work.appendixTitle, work.appendix);
}

for (const [title, size, ...parts] of texts) {
  test(title + ' · 本版字数及篇首、关键段落、篇末', () => {
    const lines = sections.get(title);
    assert.ok(lines, '缺少' + title);
    const text = lines
      .map((l) => l.text)
      .join('')
      .replace(/[^\p{Script=Han}]/gu, '');
    assert.equal([...text].length, size);
    assert.match(text, new RegExp('^' + parts.join('.*') + '$', 'u'));
  });
}

test('按汉字位置核对多音字、通假字和附文读音', () => {
  const readings = {
    孟陬: 'mèng zōu',
    肇锡: 'zhào cì',
    又重之: 'yòu chóng zhī',
    汩余: 'yù yú',
    朝搴阰: 'zhāo qiān pí',
    之数化: 'zhī shuò huà',
    蕙纕: 'huì xiāng',
    方圜: 'fāng yuán',
    重华: 'chóng huá',
    县圃: 'xuán pǔ',
    咎繇: 'gāo yáo',
    说操筑: 'yuè cāo zhù',
    载云旗之委蛇: 'zài yún qí zhī wēi yí',
    成吉思汗: 'chéng jí sī hán',
    数风流: 'shǔ fēng liú',
    今朝: 'jīn zhāo',
    举酒属客: 'jǔ jiǔ zhǔ kè',
    冯虚御风: 'píng xū yù fēng',
    不龟手: 'bù jūn shǒu',
    陟罚臧否: 'zhì fá zāng pǐ',
    以遗陛下: 'yǐ wèi bì xià',
    行阵: 'háng zhèn',
    率赂秦: 'shuài lù qín',
    暴霜露: 'pù shuāng lù',
    燕赵之君: 'yān zhào zhī jūn',
    子颍: 'zǐ yǐng',
    鬻梅: 'yù méi',
    相和也: 'xiāng hè yě',
    肖我: 'xiào wǒ',
    旁汝: 'bàng rǔ',
    因河为池: 'yīn hé wéi chí',
    使为积威: 'shǐ wéi jī wēi',
    浩浩汤汤: 'hào hào shāng shāng',
    便要还家: 'biàn yāo huán jiā',
    调素琴: 'tiáo sù qín',
    宓妃: 'fú fēi',
    朝京师: 'cháo jīng shī',
    槛外: 'jiàn wài',
  };
  const lines = [...sections.values()]
    .flat()
    .map((l) => ({ text: l.text.replace(/[^\p{Script=Han}]/gu, ''), pinyin: l.pinyin }));
  for (const [word, expected] of Object.entries(readings)) {
    const matches = lines.filter((l) => l.text.includes(word));
    assert.ok(matches.length, word);
    for (const { text, pinyin } of matches) {
      const start = (text.slice(0, text.indexOf(word)).match(/\p{Script=Han}/gu) ?? []).length;
      const sounds = pinyin.trim().split(/\s+/);
      assert.equal(sounds.slice(start, start + [...word].length).join(' '), expected, text);
    }
  }
});

test('各篇逐句配图和题图均可离线读取，图集没有截断', () => {
  const { scenes } = validate(works);
  const pictures = [...sections.values()].flat().map((l) => l.picture);
  const keys = (pictures) => new Set(pictures.map(([file, cell]) => file + '/' + cell));
  assert.equal(keys(works.map((w) => w.cover)).size, works.length);
  assert.equal(keys(pictures).size, pictures.length, '按语意分的每一组都有独立图格');
  const files = readdirSync(join(__dirname, '../assets/scenes')).filter((f) => f.endsWith('.png'));
  assert.deepEqual(files.sort(), [...scenes].map((f) => f + '.png').sort(), '所有图集都应被引用');
  for (const file of ['pavilion', 'vistas', 'snow', ...scenes]) {
    const folder = scenes.has(file) ? 'scenes' : '';
    const png = readFileSync(join(__dirname, '../assets', folder, file + '.png'));
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', file);
    assert.equal(png.subarray(-8).toString('hex'), '49454e44ae426082', file);
  }
});

test('拒绝漏音、画格越界、附文漏图', () => {
  const copy = structuredClone(works);
  const line = copy[0].lines[0];
  line.pinyin = 'yù zhāng';
  assert.throws(() => validate(copy), /拼音与汉字数不符/);
  line.pinyin = works[0].lines[0].pinyin;
  line.picture[1] = line.picture[2] * line.picture[3];
  assert.throws(() => validate(copy), /画格越界/);
  line.picture = works[0].lines[1].picture;
  assert.throws(() => validate(copy), /重复使用画格/);
  line.picture = works[0].lines[0].picture;
  delete copy[0].appendix.at(-1).picture;
  assert.throws(() => validate(copy), /滕王阁序.*缺少配图/);
});

test('离骚 · 逐联配图且每一联均含兮，尾声可跳转', () => {
  const work = works.find((w) => w.title === '离骚');
  assert.equal(work.lines.length, 187);
  const flat = work.lines.map((l) => l.text).join('');
  assert.equal(flat.split('兮').length - 1, 187);
  for (const l of work.lines) assert.ok(l.text.includes('兮'), l.text);
  assert.equal(work.lines[work.cues.at(-1)[0]].text.startsWith('乱曰'), true);
  assert.ok(!work.lines.some((l) => l.picture.slice(0, 2).join('/') === work.cover.slice(0, 2).join('/')));
});

test('应用图标 · 程序坞、浏览器与桌面图标文件齐备', () => {
  const icon = (name) => readFileSync(join(__dirname, '../assets', name));
  for (const [file, size] of [
    ['icon.png', 1024],
    ['icon-tab.png', 64],
  ]) {
    const bytes = icon(file);
    assert.equal(bytes.subarray(1, 4).toString(), 'PNG');
    assert.equal(bytes.readUInt32BE(16), size);
    assert.equal(bytes.readUInt32BE(20), size);
  }
  const mac = icon('icon.icns');
  assert.equal(mac.subarray(0, 4).toString(), 'icns');
  assert.equal(mac.readUInt32BE(4), mac.length);
  const win = icon('icon.ico');
  assert.equal(win.readUInt16LE(2), 1);
  assert.ok(win.readUInt16LE(4) > 0);
});
