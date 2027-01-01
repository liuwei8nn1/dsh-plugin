# dsh-doc-boot

一个零依赖的全局入口 Skill：本身不包含 DSH 文档，也不写死 DSH 安装路径。运行时自动定位本机当前安装的 DeepSeek Harness（DSH），从 `resources/app.asar` 中提取该版本内置的 `dsh-doc` skill 到临时缓存，并打印真实 `SKILL.md` 的路径，供 OpenCode、Codex 等非 DSH host 的 agent 按版本匹配的方式查阅 DSH 插件开发文档。

## 文件

- `SKILL.md`：入口 skill 说明（无机器相关路径）
- `dsh-doc-boot.mjs`：自动发现 + ASAR 读取/提取脚本（Node >= 18，零依赖）

## 安装到全局

把本目录复制到或链接到对应 agent 的全局 skills 目录即可，例如：

```powershell
# 共享 agent 目录
Copy-Item .\skills\dsh-doc-boot "$env:USERPROFILE\.agents\skills\" -Recurse

# OpenCode（目录链接，避免两份副本）
New-Item -ItemType Junction `
  -Path "$env:USERPROFILE\.config\opencode\skills\dsh-doc-boot" `
  -Target "$env:USERPROFILE\.agents\skills\dsh-doc-boot"
```

DSH 桌面版自身的 `standard` / `ptc` preset 已内置 `dsh-doc`，无需重复安装；该入口 skill 主要用于其他 agent harness。

## 用法

```sh
node "<skill-dir>/dsh-doc-boot.mjs"                 # 输出当前版本 dsh-doc/SKILL.md 路径
node "<skill-dir>/dsh-doc-boot.mjs" locate --json   # 查看定位到的 app.asar 与 skill 条目
node "<skill-dir>/dsh-doc-boot.mjs" list '<regex>'  # 列出 asar 内路径
node "<skill-dir>/dsh-doc-boot.mjs" read '<path>'    # 读取 asar 内单个文件
node "<skill-dir>/dsh-doc-boot.mjs" extract '<prefix>' '<outDir>'
```

发现顺序：`--asar` / `DSH_ASAR` / `DSH_INSTALL_ROOT` / `DSH_INSTALL_DIR`（显式覆盖，校验失败直接报错、不回退），`DSH_DESKTOP_INSTALLATION_DIRECTORY`，`PATH` 中的 `dsh`，运行中的 `DeepSeek Harness.exe`，Windows 卸载注册表、开始菜单/桌面快捷方式，以及常见安装目录。

提取缓存按 asar 路径、大小、修改时间计算键，位于系统临时目录 `dsh-doc-cache/<hash>/`；DSH 升级后自动失效，`--force` 可强制重新提取。
