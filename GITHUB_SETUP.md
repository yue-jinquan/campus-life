# 推到 GitHub 并重新上线

这份代码现在是一个完整的仓库根目录，可以直接 `git init` 推上去，也可以在 GitHub 网页里拖拽上传。

## 一、新建仓库

1. 打开 https://github.com/new
2. Repository name 填 `campus-life`
3. **建议选 Private**（`data/` 里有你的真实课表、教室、待办和社团）
4. 不要勾 Add a README / .gitignore / license（本地已经有了）
5. Create repository

## 二、用命令行推送（推荐）

在**这个文件夹内**打开 PowerShell：

```powershell
git init
git add .
git commit -m "Campus Life 3.1"
git branch -M main
git remote add origin https://github.com/<你的用户名>/campus-life.git
git push -u origin main
```

第一次 push 会弹出浏览器让你登录 GitHub（Personal Access Token 或网页授权都可以），不需要把密码或令牌发给任何人。

以后每次改完：

```powershell
git add .
git commit -m "改了什么"
git push
```

## 三、不装 Git 的替代方案

1. 打开 https://github.com/<你的用户名>/campus-life/upload/main
2. 把 `src`、`scripts`、`assets`、`public`、`legacy`、`data`、`docs`、`dist`、`platform` 九个文件夹分别拖进上传区
3. 再把 `package.json`、`package-lock.json`、`README.md`、`CLOUDFLARE_DEPLOY.md`、`GITHUB_SETUP.md`、`CHECKSUMS.sha256`、`.gitignore` 拖进去
4. 提交信息写 `Campus Life 3.1`
5. Commit changes

> 网页上传对单文件 25MB 以内没有限制，本项目最大文件是 `dist/index.html`（约 442KB），没有任何问题。
> 注意 `.gitignore` 是隐藏文件，Windows 资源管理器里要先打开「显示隐藏的项目」才看得到。

## 四、接上 Cloudflare Pages

1. Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git
2. 选中刚建的 `campus-life` 仓库
3. 构建设置：
   - Framework preset：**None**
   - Build command：`npm run build`
   - Build output directory：`dist`
   - Root directory：`/`
4. Save and Deploy，一两分钟后拿到 `https://<项目名>.pages.dev`
5. 手机 Chrome 打开这个地址，等页面和 Service Worker 加载完，用「添加到主屏幕 / 安装应用」

以后 push 到 `main` 就会自动重新部署。

## 五、上线后要确认的三件事

1. **数据迁移**：新域名是新的存储空间。旧站点的数据不会自动过来，需要在新站点「我的 → 数据 → 恢复备份」导入你最新的备份文件。`data/full-backup.json` 是 2026-12-03 的旧快照（18 周、含旧社团），如果旧站点还有更新的数据，先在旧站点导出一次再导入。
2. **PWA 更新**：已安装的旧版本要**完全退出再打开两次**——第一次换新缓存（`campus-life-shell-v3.1.0`），第二次开始才是秒开。
3. **在线验证**：打开 `#/food` 看底部导航第二个 Tab「吃啥」是否出现，走一遍引导，确认能出三张卡。

## 六、仓库里哪些文件是必须的

| 必须有 | 说明 |
|---|---|
| `src/` | 唯一源码 |
| `scripts/` | 构建、自检、本地服务 |
| `assets/`、`public/manifest.json`、`legacy/sw.js` | 构建时会复制进 `dist` |
| `package.json` | `npm run build` 的入口（零依赖，不需要 install） |

| 可有可无 | 说明 |
|---|---|
| `dist/` | 构建产物。留在仓库里可以直接静态托管；删了也能由 `npm run build` 重新生成 |
| `data/` | 旧快照备份，只在迁移时有用。介意隐私可以不上传 |
| `docs/`、`platform/` | 文档与豆包时期存档，不影响运行 |
| `CHECKSUMS.sha256` | 校验清单 |

最小可运行集合是前四行；其余删掉也不影响构建和部署。
