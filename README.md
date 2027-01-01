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
| `@local/dsh-background-model` | [`plugins/dsh-background-model`](plugins/dsh-background-model/README.md) | CLI 后台任务（headless profile）默认模型设置；可选为 MemSearch 摘要指定直连 API |

## 本地开发与挂载

插件通过本地 `link:` + 目录 junction 挂载到 DSH profile，不经过 npm 发布：

1. 在 DSH profile（例如 `~/.dsh/profiles/desktop`）的 `package.json` 依赖中添加：
   ```json
   "@local/dsh-background-model": "link:D:/IT_ALAN/gitee/dsh-plugin/plugins/dsh-background-model"
   ```
   并把 `@local/dsh-background-model` 加入 `dsh.profile.bundles`。
2. 在 `~/.dsh/profiles/desktop/node_modules/@local/` 下建立指向 `plugins/dsh-background-model` 的 junction（或使用 pnpm link）。
3. 重启 DSH 使宿主侧与客户端改动生效。

不同电脑上的仓库路径可能不同，`link:` 路径与 junction 请按本机实际路径填写。
