# DSH 插件仓库

存放自研 DeepSeek Harness（DSH）插件的 monorepo：每个插件一个独立子目录，互不依赖，也不发布到 npm。

## 目录约定

```text
dsh-plugin/
├─ plugins/
│  └─ <plugin-name>/        # 一个插件一个目录，目录名使用插件短名
│     ├─ package.json       # 插件包信息与 DSH 入口声明
│     ├─ index.js           # 宿主侧入口（设置 API、文件写入等）
│     ├─ client.js          # 客户端入口（设置页 UI，如需要）
│     ├─ cordis.patch.yml   # DSH profile 挂载补丁（如需要）
│     ├─ locale/            # 设置页菜单与说明文案（如需要）
│     ├─ icon.svg           # 插件图标（如需要）
│     └─ README.md          # 插件说明、安装与配置
├─ skills/
│  └─ <skill-name>/        # 跨 agent 复用的入口 skill
│     ├─ SKILL.md
│     ├─ *.mjs             # 如需脚本
│     └─ README.md
├─ .gitignore
└─ README.md
```

新增插件时：

1. 在 `plugins/` 下新建 `<plugin-name>/` 目录，放入该插件的全部源码和一份 `README.md`。
2. 在下方“插件列表”中补充一行。
3. 不要把 `node_modules`、日志、临时产物提交进仓库。

## 插件列表

| 插件 | 目录 | 说明 |
| --- | --- | --- |
| `@local/dsh-default-config` | [`plugins/dsh-default-config`](plugins/dsh-default-config/README.md) | 默认配置：CLI 后台任务（headless profile）默认模型，以及 MemSearch 默认配置（可选直连 API、摘要提示词） |

## Skills

| Skill | 目录 | 说明 |
| --- | --- | --- |
| `dsh-doc-boot` | [`skills/dsh-doc-boot`](skills/dsh-doc-boot/README.md) | 跨 agent 的 DSH 文档入口 skill：自动定位当前安装的 DSH，提取其内置 `dsh-doc` 文档，供 OpenCode 等其他 agent 开发 DSH 插件时使用 |
| `memory-capture` | [`skills/memory-capture`](skills/memory-capture/SKILL.md) | 跨 agent 的对话记忆采集 skill：通过零依赖 Node 脚本把要点追加到项目 MemSearch 记忆并重建索引，适用于没有自动采集插件的 Trae / 豆包 |

## 本地开发与挂载

插件通过本地 `link:` + 目录 junction 挂载到 DSH profile，不经过 npm 发布：

1. 在 DSH profile（例如 `~/.dsh/profiles/desktop`）的 `package.json` 依赖中添加：
   ```json
   "@local/dsh-default-config": "link:D:/IT_ALAN/gitee/dsh-plugin/plugins/dsh-default-config"
   ```
   并把 `@local/dsh-default-config` 加入 `dsh.profile.bundles`。
2. 在 `~/.dsh/profiles/desktop/node_modules/@local/` 下建立指向 `plugins/dsh-default-config` 的 junction（或使用 pnpm link）。
3. 重启 DSH 使宿主侧与客户端改动生效。

不同电脑上的仓库路径可能不同，`link:` 路径与 junction 请按本机实际路径填写。
