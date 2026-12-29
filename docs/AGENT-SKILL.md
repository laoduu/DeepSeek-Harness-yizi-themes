# Skill: Install / Update / Restart the dsh-yizi-themes plugin

> 用途：当用户让你（agent）帮他在 DeepSeek Harness 里安装、更新或重启 `dsh-yizi-themes`
> 主题插件时，按本文档执行。文档同时可作为人类用户的对照清单。
>
> 适用场景：用户说"帮我装一下主题插件 / 更新插件 / 主题没生效帮我看看 / 重新打包安装"。

---

## 0. 最重要：先诊断"用户用的到底是哪个 Harness"

DeepSeek Harness 有两种形态，**一台电脑上可以同时存在、同时运行**，各自的插件互不相通：

| 形态 | 是什么 | 用什么 profile | 怎么跑起来 |
|---|---|---|---|
| **桌面版（Desktop App）** | Electron 桌面应用（自带 dsh 运行时） | `$DSH_HOME/profiles/desktop` | 双击应用启动 |
| **Web 版（仓库启动）** | 源码仓库里 `pnpm dsh web` 起的网页服务 | `$DSH_HOME/profiles/web` | 终端里 `pnpm dsh web`，浏览器访问 `http://127.0.0.1:3080` |

**安装前必须确认用户实际使用的是哪一个**（装错 profile = 界面没变化，白忙一场）。按以下顺序诊断：

**① 看进程**（哪个在跑）：
- Windows：`Get-Process | Where-Object { $_.ProcessName -match 'DSH Desktop' }` → 有结果 = 桌面版在跑；
- 通用：`ps aux | grep -i "dsh desktop"`；
- Web 版在跑的特征：端口 `3080` 在监听（`Get-NetTCPConnection -LocalPort 3080` / `ss -ltnp | grep 3080`），且对应进程是 `node`。

**② 看 `dsh` 命令属于谁**：
- `Get-Command dsh`（Windows）`/ which dsh`——若 Source 里含 `DSH Desktop` / `AppData\Roaming\DSH Desktop`，说明 PATH 上的 `dsh` 是**桌面版自带**的 CLI；若指向源码仓库或 pnpm，则是 Web 版。
- `dsh --version` 可看版本号（桌面版自带 CLI 会回如 `0.2.0-rc.2`）。

**③ 看已装过的痕迹**（用户可能已经装过一边）：
- `$DSH_HOME/profiles/<desktop|web>/node_modules/dsh-yizi-themes` 是否存在；
- `$DSH_HOME/profiles/<desktop|web>/package.json` 的 `dependencies` 里是否有 `dsh-yizi-themes`——**已装的那边通常就是用户正在用的那边**。

**④ 分不清就问用户**：直接问"你是在浏览器打开 127.0.0.1:3080 用，还是用桌面的 Harness 应用？"——比猜可靠。

> 注意：`$DSH_HOME` 默认是 `~/.dsh`（Windows 为 `C:\Users\<用户>\.dsh`）；桌面版与 Web 版**共用同一个 `$DSH_HOME/settings.yaml`**（核心设置如明暗偏好两边通），但 **profile 各自独立**（插件、bundle 层互不相通）；而 0.5.0 的自定义品牌与风格主题存在**各自浏览器**的 `localStorage` 里，桌面版与 Web 版互不同步。

---

## 1. 确定目标 profile

- 用户用**桌面版** → 目标 profile = `desktop`；
- 用户用**浏览器里的 Web 版** → 目标 profile = `web`。

确认对应目录存在：`$DSH_HOME/profiles/<desktop|web>`（含 `package.json` / `pnpm-workspace.yaml`）。不存在说明该形态还没初始化过，先让用户把对应版本跑起来一次（首次运行会自动初始化 profile）。

---

## 2. 获取插件

**默认方式：从 npm 安装（支持在线升级）**

包已发布到 npmjs：`dsh-yizi-themes`。当前版本 **0.5.10**，直接让 CLI 安装到目标 profile：

```bash
dsh plugin --profile <desktop|web> add dsh-yizi-themes@0.5.10
```

通过 npm 安装后，profile 里保存的是注册表 spec（`dsh-yizi-themes@0.5.10`），DSH 插件页会显示「检查更新/更新」入口，可以直接在线升级到以后发布的新版本。发布新版：递增 `package.json` 版本号并提交，打 tag `v<version>` 推送——GitHub Actions 的 `publish.yml` 会用 npm Trusted Publishing（OIDC）自动发布，无需任何 npm token。

**备选：下载 GitHub Release 的 tgz（离线/无法访问 npm 时）**

当前版本 **v0.5.10** 的准确下载地址：

```bash
curl -L -o dsh-yizi-themes-0.5.10.tgz https://github.com/laoduu/DeepSeek-Harness-yizi-themes/releases/download/v0.5.10/dsh-yizi-themes-0.5.10.tgz
```

> ⚠️ **别凭记忆写版本号**：给用户的下载地址必须是 `v0.5.10`（本文件与 Release 同步）。如果用户要求更新版本，先去 npm / Releases 页面确认最新版本或 tag，再按第 73 行的固定 URL 格式拼出地址。

> **版本匹配**：0.5.x 面向 `dsh-client-store` / `configForms` 一代（Harness ≥ `v0.1.2-alpha.1`，含 `0.2.0-rc.2` / `0.2.1-rc.2` / `0.2.2-rc.1` / `0.3.0-rc.4` 桌面版）。**0.5.9 已在桌面版 `0.3.0-rc.4` 上实测安装与加载**（插件行激活、设置分区/图标注册、品牌槽位留空回落均正常），详见 [兼容说明](COMPAT-0.3.0-rc.4.md)。若用户的 Harness 更老（客户端运行时仍为 `@deepseek-ai/dsh-client-runtime`，例如 rc.5 / rc.8），请改用 **0.3.x**。若用户报 `dsh-client-runtime missed the module table`，说明 Harness 是新版而插件是旧版，装最新版（≥ 0.4.0）即可。
新版本请在 [Releases 页面](https://github.com/laoduu/DeepSeek-Harness-yizi-themes/releases) 获取，URL 格式固定为：
`https://github.com/laoduu/DeepSeek-Harness-yizi-themes/releases/download/v<version>/dsh-yizi-themes-<version>.tgz`

**源码构建（仅限插件开发者/要改插件代码时）**：克隆插件仓库 + 需要有 Harness 仓库（`prepare.mjs` 从 Harness 的 node_modules 解析 tsdown），`node prepare.mjs && npm pack`。**普通用户不需要这一步，也默认没有源码目录**——不要假设用户电脑里有插件源码或 Harness 源码。

---

## 3. 安装到目标 profile

用 `dsh` CLI（PATH 上的 `dsh` 即可，它按 profile 名操作同一个 `$DSH_HOME`）。优先从 npm 安装：

```bash
dsh plugin --profile <desktop|web> add dsh-yizi-themes@<version>
```

离线/使用发布包时：

```bash
dsh plugin --profile <desktop|web> add /path/to/dsh-yizi-themes-<version>.tgz
```

CLI 会：往该 profile 加依赖 → pnpm 安装 → 把声明了 `dsh.bundle` 的插件自动加入 bundle 层 → 启动时其 `cordis.patch.yml` 把插件行插入组合。

> 铁律：
> - **绝不修改 Harness 源码**来装插件（它现在是一个标准 Cordis 插件）。
> - **绝不用 `pnpm add file://...` 直接装**——必须走 `dsh plugin` CLI，否则 bundle 层与补丁合成不会被维护。
> - 桌面版与 Web 版是两个独立 profile，**给 desktop 装不会出现在 web 里**，反之亦然。

---

## 4. 更新已有安装

- **从 npm 安装的**：DSH 插件页可在线检查并升级到新版本（`update: 'registry'`）；也可用 CLI 直接安装新版本：

  ```bash
  dsh plugin --profile <desktop|web> add dsh-yizi-themes@<newer-version>
  ```

- **从 tgz 安装的**：**同版本 tgz 内容变了再 `add` 是无效的** —— pnpm 报 `Already up to date`，`node_modules` 里还是旧代码。

  - 版本号变了（如 0.2.3 → 0.2.4）：直接 `add` 即可；
  - 版本号没变：必须**先 remove 再 add**：

  ```bash
  dsh plugin --profile <desktop|web> remove dsh-yizi-themes
  dsh plugin --profile <desktop|web> add  /path/to/dsh-yizi-themes-<version>.tgz
  ```

---

## 5. 重启生效（两种形态不同）

插件的 host 半区与 bundle 补丁在启动时加载，**必须完全重启**：

- **桌面版**：让用户完全退出桌面应用（所有进程）再重新打开。Agent 若正运行在该桌面应用里，**由用户手动退出并重启**，否则会把自己掐断。
- **Web 版**：在运行 `dsh web` / `pnpm dsh web` 的终端按 **Ctrl+C** 停掉，再重新执行启动命令；浏览器强刷 `Ctrl+Shift+R`。Agent 若正由这个 Web 实例托管，同样**必须由用户手动停/启**。

---

## 6. 验证是否生效

| 检查点 | 期望 |
|---|---|
| 右上角主题按钮 | 出现**调色板图标**按钮 + 明暗切换按钮（会话头部右侧） |
| 新会话（无对话） | 右上角出现**浮动**的主题/明暗按钮（容器 `#dsw-yizi-floating-controls`） |
| 侧边栏品牌 | 0.5.9 起品牌字样/徽章默认留空，**不再占用槽位**，显示宿主/产品品牌；显式填写 Logo/字样/徽章后才出现插件产物（`[data-yizi-logo]` / `[data-yizi-brand-name]`） |
| 设置 → 主题外观 | 出现"自定义"板块（Logo SVG / 品牌字样 / 徽章字样 / 新会话标题 / 品牌映射），以及主题卡片网格 |
| 独立设置页（0.5.8+） | 设置弹窗左侧导航里出现**与「通用」平级**的「主题外观」条目（英文界面为 Appearance），带调色盘图标；点开是插件自己的整页，不再是通用设置里的一个条目 |
| 多语言（0.5.8+） | 切到 日本語 / Español / Français / Deutsch / Русский / Português(BR) 任一语言，**主题卡片上的主题名和介绍也跟着变**（此前只有界面文案变、主题卡片仍是中文） |
| 主题工作室（0.5.6+） | 设置 → **主题外观** → 自定义主题：填名称 + 选主题色 + 卡片实时预览，点"添加主题"后**立刻**出现在上方主题网格；已存主题带「应用 / 编辑 / 删除」，删除同样即时生效 |
| `/theme` 命令（0.5.6+） | 会话输入框敲 `/theme` 出现主题选择弹层；`/theme list` 列出全部主题；`/theme doctor` 输出安装自检（命中模块、插槽、令牌覆盖率） |
| 对比度检查（0.5.7+） | 设置 → **主题外观** → 自定义主题，编辑区下方出现四行 WCAG 对比度（品牌/文字 × 亮/暗底），带 AAA / AA / 仅大字号 / 不达标；已存主题带最差项徽标 |
| 配置备份（0.5.7+） | 设置 → **主题外观** → **配置备份**：点「导出 JSON」应下载 `dsh-yizi-themes-<日期>.json`；点「导入 JSON」选同一文件应提示"已导入 N 个自定义主题"，且主题列表不出现重复项 |
| `/theme` 操作行（0.5.7+） | `/theme` 弹层底部出现「随机换一个主题 / 导入配置 / 导出配置」三行 |
| 持久化 | 浏览器 `localStorage`：`dsh-yizi-themes:brand`（自定义品牌）、`dsh-yizi-themes:themeId`（风格主题）、`dsh-yizi-themes:customThemes`（主题工作室的自定义主题） |
| 切换主题 | `body.theme-<id>` 生效，左上角品牌色随主题/明暗变化 |
| 品牌尺寸 | 设置 → 主题外观 → 自定义 → **品牌尺寸**滑块（0.5.4+，75%–200%）；拖动即时缩放左上角 Logo/字样/徽章且不被侧边栏裁切（数据在 localStorage `dsh-yizi-themes:brand` 的 `scale` 字段） |
| 控制台 | **零报错**（尤其不应有 `client-modules: require(...) missed the module table` 或 React error #130） |

确认装到目标 profile 的**新代码**（注意检查目标 profile，不是别的 profile）：

```bash
# 新代码应命中 @deepseek-ai/dsh-client-store，且不应再出现已删除的运行时/设置服务
cd "$DSH_HOME/profiles/<desktop|web>/node_modules/dsh-yizi-themes"
grep -c "dsh-client-store" dist/client.js        # 期望 ≥1
grep -c "dsh-client-runtime" dist/client.js      # 期望 0
grep -c "settingsScope" dist/client.js           # 期望 0
```

---

## 7. 常见问题排查

| 现象 | 处理 |
|---|---|
| **装完后桌面版/网页端起不来（黑屏、无界面）** | 先看启动日志（桌面版：`%APPDATA%\@deepseek-ai\dsh-desktop\logs\crash-*-web-boot.log`）。若出现 `client-modules: require("<pkg>") missed the module table` + `web boot: 1 entry did not activate`，说明装的是**旧版插件**（≤0.4.0 依赖已删除的 `@deepseek-ai/dsh-client-runtime`）。**引导是全有或全无**，所以一个插件就能拖垮整个应用。处理：`dsh plugin --profile desktop remove dsh-yizi-themes`（纯命令行，不需要界面）→ 完全重启应用 → 改装当前发布版 0.5.10 |
| **装完能启动，但整个界面样式错乱 / 控件变形 / 主题点不动** | 0.5.6 已修同类问题（暗色配色推导里未声明的变量会让整张样式表不发射）。若仍出现：先确认版本 ≥ 0.5.6；仍不行就看浏览器 F12 → Application → Local Storage 里的 `dsh-yizi-themes:bootlog`（最近 60 条启动轨迹，含 `ok:` / `FAIL:` 阶段），把 `FAIL:` 行发回来即可定位 |
| 装完界面没变化 | ① 装错 profile 了？确认用户用的是 desktop 还是 web；② 版本号没变要 remove → add；③ 是否完全重启 |
| 主题切换没反应 | 看浏览器 F12 → Console 是否报 `runtime.setThemeId is not a function`（极旧构建）；升级到 0.5.0（插件自带风格主题实现，干净 Harness 开箱即用） |
| 控制台报 React error #130 且明暗按钮图形消失 | icon 集改名（`IconDarkOutline16` → `IconDarkOutlineRegular`）。0.5.0 已改为跨世代动态解析（`src/client/primitives-compat.ts`）；旧版请升级 |
| 控制台报 `single slot "sidebar.brand.mark" already has a registration at priority 0` | 与官方品牌插件（`dsh-client-ui-brand-official`）争抢 single 槽位；报错里的 "registered by X" 指**已存在的**占用者。0.5.0 以 `priority: -100` 注册（single 槽位渲染最低优先级者）；旧版请升级 |
| 设置能输入但刷新后丢失 | 0.5.0 起数据写在浏览器 `localStorage`（`dsh-yizi-themes:brand`）；若为空，看 Console 是否有 `localStorage` 写入异常（隐私模式/被策略禁用） |
| 侧边栏折叠后展开空白 | 老版本 bug，升级到 0.2.2+ |
| `dsh plugin` 报 pnpm 失败 | 按提示查看对应 profile 的 pnpm-workspace.yaml / allowBuilds 提示 |
| 桌面版装不上/装错 | 确认用的 `--profile desktop`；PATH 上的 `dsh` 可能属于桌面版（见第 0 节），它也能管理同一 DSH_HOME 下的其它 profile |
| **Harness 0.3.0-rc.4 兼容性** | 0.5.9 已实测安装与加载：插件行激活、设置分区/图标注册、品牌槽位留空回落正常；属于**实测验证**，非逐项源码审计。见 [兼容说明](COMPAT-0.3.0-rc.4.md) |

---

## 8. 卸载

```bash
dsh plugin --profile <desktop|web> remove dsh-yizi-themes
```

重启对应形态后，插件行从组合中移除。0.5.0 起的自定义品牌/风格主题与主题工作室的自定义主题都存在浏览器 `localStorage` 里（`dsh-yizi-themes:brand` / `dsh-yizi-themes:themeId` / `dsh-yizi-themes:customThemes`），卸载后仍保留（无副作用，可在浏览器里手工清除）。

---

## 9. 路径速查

| 路径 | 说明 |
|---|---|
| `$DSH_HOME`（默认 `~/.dsh`） | 用户数据根目录；桌面版与 Web 版共用 |
| `$DSH_HOME/profiles/<desktop\|web>` | 对应形态的 profile（依赖 + `dsh.profile.bundles` + `cordis.patch.yml`），互不相通 |
| `$DSH_HOME/settings.yaml` | 用户设置文档（核心设置如明暗偏好，两边共享；0.5.0 的品牌/风格主题在浏览器 localStorage，不在此） |
| 浏览器 localStorage | `dsh-yizi-themes:brand`（自定义品牌）、`dsh-yizi-themes:themeId`（风格主题）、`dsh-yizi-themes:customThemes`（主题工作室自定义主题）、`dsh-yizi-themes:bootlog`（最近 60 条启动轨迹，排查用），每个浏览器各自独立 |
| `$DSH_HOME/profiles/node_modules` | 内置包回退目录（host 半区外部依赖由此解析） |
| `AppData\Roaming\DSH Desktop\host-commands\desktop\bin\dsh.cmd` | 桌面版自带的 `dsh` CLI（若 `Get-Command dsh` 指向它） |
