# 源语书斋

源语书斋是一款支持 **macOS 和 Windows** 的 Electron 桌面应用，收录 24 篇经典诗文，方便离线阅读、看图理解和逐句背诵。

打开就是王勃的《滕王阁序》。从顶部的插画卡片选篇，点一句原文，就能对照画面、译意和赏析。文字、字音和图片均在本地。

## 下载安装

[源语书斋 1.0.0](https://github.com/kobeyk/yuan-yu-app/releases/tag/1.0.0) 提供两个安装包，安装后无需 Node.js。

| 设备 | 下载与安装 |
| --- | --- |
| Windows x64 | [下载 Windows 安装程序](https://github.com/kobeyk/yuan-yu-app/releases/download/1.0.0/Yuanyu-1.0.0-Windows-x64-Setup.exe)，双击后按中文向导安装。 |
| Apple 芯片 Mac，macOS 13 及以上 | [下载 macOS 磁盘映像](https://github.com/kobeyk/yuan-yu-app/releases/download/1.0.0/Yuanyu-1.0.0-macOS-arm64.dmg)，打开后将「源语书斋」拖到 Applications 文件夹。 |

Windows 安装包未签名。Mac 应用采用本地签名，未经 Apple 公证。系统可能提示无法验证开发者。可下载 [SHA-256 校验文件](https://github.com/kobeyk/yuan-yu-app/releases/download/1.0.0/SHA256SUMS.txt)核对安装包。

![滕王阁序阅读页](doc/02-原型图/01-逐篇阅读/01-滕王阁序.png)

## 使用

- 点卡片两边的箭头翻看篇目，或打开[全部篇目](doc/02-原型图/04-篇目卡片/01-全部篇目.png)查看 24 张卡片。在卡片间用方向键移动，按回车打开，按 Esc 关闭篇目窗口。
- 点篇名题图下的[段落菜单](doc/02-原型图/03-阅读设置/04-段落导航.png)跳转，也可以用“上一节”“下一节”顺着读。向下滚动时，菜单会留在正文卡片顶部。《离骚》分为 31 节，末尾保留“乱曰”。《过秦论》在这里区分上、中、下篇。《滕王阁序》末尾另列附诗。
- [句下译意](doc/02-原型图/03-阅读设置/05-句下译意.png)默认开启。每句原文下方都有一行小字译意，长译文自动换行。点原文或小字都能看对应的插画和赏析。关掉“句下译意”，图解里的译意仍保留。
- 拼音和句下译意可以分别开关。方向键可前后切句，长文滚动到当前句之外时，图解会跟随正文。
- 点图放大，选“隐藏原文”，凭画面回想这一句。切换画面后仍保持隐藏。选“显示原文”核对，按 Esc 回到原处。
- “专注阅读”收起顶部卡片、图解和句下译意，仍可通过“全部篇目”切篇。专注时可临时打开小字，退出后恢复原设置。字号、拼音和普通阅读的句下译意偏好保存在本机，各篇选句只保留至窗口关闭。

## 从源码运行（macOS 和 Windows）

从源码运行需要 Node.js 22.12 或更高版本。在 macOS 终端或 Windows PowerShell 中进入仓库根目录，首次运行时执行以下命令。

```sh
cd src
npm ci
npm start
```

如果 Windows PowerShell 提示禁止运行 `npm.ps1`，可将命令中的 `npm` 换成 `npm.cmd`。

以后在 `src` 目录运行 `npm start` 即可。运行 `npm test` 可核对篇目顺序、原文完整性、拼音和本地插图。只想预览阅读界面时，也可以双击 [src/index.html](src/index.html) 在浏览器中打开。

## 打包桌面应用

安装依赖后，在 `src` 目录执行对应平台的命令。首次打包需要联网下载打包工具和运行时，再次打包会覆盖同平台、同架构的输出目录。

### macOS

```sh
npm run installer:mac
```

在 Mac 上运行，脚本会生成当前架构的应用、执行本地签名，并在 `src/dist/release` 下创建和校验 DMG。只需应用目录时可运行 `npm run package:mac`。详见[图标与打包说明](doc/04-视觉设计/应用图标.md)。

### Windows（x64）

```powershell
npm run installer:win
```

构建安装包需要 NSIS 3，请先确认终端能运行 `makensis`。脚本将生成的安装程序放在 `src/dist/release` 中。只需应用目录时可运行 `npm run package:win`，然后打开 `src/dist/源语书斋-win32-x64` 文件夹，双击 `源语书斋.exe`。复制应用目录时请保留其中的资源和运行库。

## 项目文件

- [文档目录](doc/README.md) · [全部原型图](doc/02-原型图/README.md) · [开发待办](doc/01-待办/开发待办.md)
- [24 篇内容清单](doc/01-待办/篇目清单.md) · [文本与背景来源](doc/03-内容设计/篇目来源.md) · [看图记文](doc/03-内容设计/看图记文.md)
- [桌面入口](src/main.cjs) · [阅读交互](src/app.js) · [篇目数据](src/data/works.js) · [图像与字体](doc/04-视觉设计/插画与字体.md)
