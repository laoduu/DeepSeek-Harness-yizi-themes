# 兼容说明：dsh-yizi-themes 0.5.9 ↔ DeepSeek Harness 0.3.0-rc.4

> 结论：**实测通过**。0.5.9 已在桌面版 Harness `0.3.0-rc.4` 上实际安装、加载并确认关键槽位注册正常。
> 这是**运行态实测验证**，不是像 [0.2.2-rc.1](COMPAT-0.2.2-rc.1.md) 那样的逐项源码审计。

## 1. 验证环境

| 项目 | 值 |
|---|---|
| Harness | `0.3.0-rc.4`（由运行中的 `Runtime.getVersion` 读取） |
| 形态 / profile | Desktop / `desktop` |
| 插件版本 | `dsh-yizi-themes 0.5.9`（本地构建，链接到工作区） |
| 安装方式 | 插件管理器 `install_bundle`，先移除旧的 0.5.6 再安装 |

`engines.dsh` 为 `>=0.1.2-alpha.1`，按 SemVer 匹配可直接覆盖 `0.3.0-rc.4`，安装时没有触发版本不兼容提示。

## 2. 实测结果

| 检查项 | 结果 |
|---|---|
| 安装应用 | `application: applied`，无警告 |
| 插件行 | `include:yizi-themes`，`enabled: true`、`fiberPhase: active` |
| 独立设置页 | `settings.section` 中存在 `dsh-yizi-themes` 注册的 `yizi-themes`（order 30、active） |
| 导航图标 | `settings.section.icon` 中存在同 id 的注册（active） |
| 品牌槽位（默认留空） | `sidebar.brand.mark` / `sidebar.brand.name` 的占用者是宿主 `Nv`，即 0.5.9 的条件注册按预期让位给宿主/产品品牌 |
| 自检脚本 | `typecheck` 通过；`self-check` 26 项通过；`hot-reload-check` 两次 apply 无抛错 |

## 3. 未覆盖范围

- 未对 `0.3.0-rc.4` 的源码做 token / slot / 命令契约的逐项 diff 审计；因此本文件**不声明"零破坏性变更"**，只声明上述运行态验证通过。
- 未在 `web` profile 或其它 `0.3.x` 构建上实测。
- `0.5.9` 已打 tag `v0.5.9`，README 与 Agent 指引中的下载地址已更新为 `v0.5.9`；Release 资产需随 tag 推送后上传。

## 4. 使用建议

升级到 0.3.0-rc.4 后若界面未刷新，完全退出桌面应用再重新打开即可。自定义品牌留空时侧栏不再显示 "DEEPSEEK + HARNESS"，这是 0.5.9 的**预期行为**（让位给产品品牌/宿主回退）；需要固定品牌时，在「主题外观 → 自定义」中显式填写 Logo / 字样 / 徽章。
