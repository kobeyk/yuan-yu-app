const { app, BrowserWindow, Menu, nativeTheme, screen, session } = require('electron');
const { existsSync } = require('node:fs');
const path = require('node:path');

const isMac = process.platform === 'darwin';
const title = app.name;
const icon = path.join(__dirname, 'assets', process.platform === 'win32' ? 'icon.ico' : 'icon.png');

// 更名后沿用已有的阅读偏好，优先尊重新版和自定义数据目录。
if (!app.commandLine.hasSwitch('user-data-dir')) {
  const previous = path.join(app.getPath('appData'), '元语书斋');
  const hasStorage = (dir) => existsSync(path.join(dir, 'Local Storage'));
  if (!hasStorage(app.getPath('sessionData')) && hasStorage(previous)) {
    app.setPath('sessionData', previous);
  }
}

function installMenu() {
  const menus = [
    {
      label: '编辑',
      submenu: [
        { role: 'undo', label: '撤销' },
        { role: 'redo', label: '重做' },
        { type: 'separator' },
        { role: 'cut', label: '剪切' },
        { role: 'copy', label: '复制' },
        { role: 'paste', label: '粘贴' },
        { role: 'selectAll', label: '全选' },
      ],
    },
    {
      label: '视图',
      submenu: [
        { role: 'resetZoom', label: '实际大小' },
        { role: 'zoomIn', label: '放大' },
        { role: 'zoomOut', label: '缩小' },
        { type: 'separator' },
        { role: 'togglefullscreen', label: '切换全屏' },
      ],
    },
    {
      label: '窗口',
      role: 'windowMenu',
      submenu: [
        { role: 'minimize', label: '最小化' },
        ...(isMac ? [{ role: 'zoom', label: '缩放' }] : []),
        { role: 'close', label: '关闭窗口' },
        { type: 'separator' },
        isMac ? { role: 'front', label: '全部前置' } : { role: 'quit', label: '退出' },
      ],
    },
  ];
  if (isMac) {
    menus.unshift({
      label: title,
      submenu: [
        { role: 'about', label: `关于${title}` },
        { type: 'separator' },
        { role: 'services', label: '服务' },
        { type: 'separator' },
        { role: 'hide', label: `隐藏${title}` },
        { role: 'hideOthers', label: '隐藏其他' },
        { role: 'unhide', label: '全部显示' },
        { type: 'separator' },
        { role: 'quit', label: `退出${title}` },
      ],
    });
  }
  Menu.setApplicationMenu(Menu.buildFromTemplate(menus));
}

function createWindow() {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  const win = new BrowserWindow({
    title,
    icon,
    width: Math.min(width, 1440),
    height: Math.min(height, 960),
    minWidth: 980,
    minHeight: 700,
    show: false,
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#211c19' : '#f3ebdf',
    ...(isMac && { titleBarStyle: 'hiddenInset', trafficLightPosition: { x: 20, y: 22 } }),
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // 内容与导航均在单页内完成，拒绝页面发起的跨文档跳转和新窗口。
  win.webContents.on('will-frame-navigate', (event) => event.preventDefault());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.once('ready-to-show', () => win.show());
  win.loadFile(path.join(__dirname, 'index.html'));
}

app.whenReady().then(() => {
  if (isMac) app.dock.setIcon(icon);
  session.defaultSession.setPermissionCheckHandler(() => false);
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, respond) => respond(false));
  installMenu();
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (!isMac) app.quit();
});
