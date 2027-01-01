# 默认配置（dsh-default-config）

DSH 设置页插件，用来配置：

- **CLI 后台任务（headless profile）的默认模型**；
- **MemSearch 默认配置**：可选的直连 API 模型配置，以及摘要提示词。

安装后在 **设置 → 默认配置** 中打开。

页面顶部显示当前生效的两项状态，再用一个「配置对象」下拉框切换要编辑的部分（未检测到 MemSearch 插件时，MemSearch 选项置灰不可选，保存时宿主侧也会再次校验）。

## 配置对象

| 配置对象 | 内容 | 作用范围 | 写入位置 |
| --- | --- | --- | --- |
| CLI 后台默认模型（headless） | headless profile 默认模型 | 所有通过 `dsh --profile headless` 启动的一次性后台任务（包括 MemSearch 的摘要与维护任务），不影响 desktop / web profile | `~/.dsh/profiles/headless/cordis.patch.yml` 的 `agent-default-model` |
| MemSearch 默认配置 | 直连 API 配置 | 可选；启用后 MemSearch 摘要直接调用模型接口，不启动子代理。留空或停用时，MemSearch 摘要跟随 CLI 后台默认模型 | `~/.memsearch/config.toml` 的 `[plugins.dsh.summarize]` 与 `[llm.providers.memsearch]`（`type = "openai"`，调用 `/chat/completions`） |
| MemSearch 默认配置 | 摘要提示词 | 见下方「摘要提示词」说明 | memsearch-dsh 的 `prompts/summarize.txt` 或 `[prompts] summarize` 指向的文件 |

说明：保存 CLI 后台默认模型不会修改 MemSearch 直连的启用状态；两者职责独立。

## 直连 API 的两种填写方式

| 方式 | 说明 |
| --- | --- |
| 内置模型 | 从 DSH 已配置的 Provider 中选择，只列出 `openai-completions`（Chat Completions）协议的 Provider；Base URL 自动带入，Key 由 DSH 凭据库解析 |
| 手动填写 | 手动填写 OpenAI 兼容的 Base URL、API Key 和模型名，可调用 `/models` 拉取模型列表 |

- 直连 API 可以不配置；未配置或点击「停用直连」时，MemSearch 摘要走 CLI 后台默认模型（`dsh-headless`）。
- API Key 不会回传到设置页：保存时宿主侧通过 DSH 的 `ctx.credentials` 按 Provider 的 `apiKeyEnv` 解析，再写入 memsearch 配置（明文）。若 DSH 凭据中缺少该值，设置页会提示并禁用保存。
- 只有已保存直连配置的 Base URL、模型和 Key 与某个内置 Provider 完全一致时，重新打开设置页才回显为“内置模型”模式，否则按手动填写回显。

## 摘要提示词

摘要提示词分两份，界面会显示当前优先级与各自适用范围：

### 1. 内置摘要提示词

- 文件：已安装的 `@zilliz/memsearch-dsh/prompts/summarize.txt`（所有 profile 下的安装副本会同步写入）。
- 生效范围：
  - CLI 后台默认模型（headless）始终使用它；
  - MemSearch 直连在未配置 `[prompts] summarize`（或配置的文件不存在）时使用它。
- 插件会直接覆盖这个内置文件，因此做了升级保护：
  - 原生默认模板打包在插件目录 [`assets/memsearch-summarize.default.txt`](assets/memsearch-summarize.default.txt)，用于兜底「恢复默认」；
  - 用户修改版保存在 `~/.dsh/plugin-data/dsh-default-config/summarize.custom.txt`；
  - 最近一次检测到的原生默认保存在 `~/.dsh/plugin-data/dsh-default-config/summarize.upstream-default.txt`；
  - `state.json` 记录上次写入内容的 MD5。插件加载或打开设置页时对比 MD5，`memsearch-dsh` 升级/重装覆盖文件后会自动把用户版本写回，并先保存新版原生默认；
  - 点击「恢复 MemSearch 默认」会删除用户版本并写回最近的原生默认（没有则用插件内置模板）。

### 2. 直连专用提示词

- 来源：`~/.memsearch/config.toml` 的 `[prompts] summarize` 指向的文件路径（不会被插件清空或改写路径）。
- 仅 MemSearch 直连摘要在该文件存在时使用，优先级高于内置摘要提示词；配置后改内置提示词不会影响直连摘要。
- CLI 后台默认模型不使用该文件，始终使用内置摘要提示词。
- 设置页会加载该文件内容供编辑并写回原路径；若路径不存在则可以在此保存来创建文件；相对路径无法安全定位，只显示提示、不提供编辑。

## 文件说明

| 文件 | 作用 |
| --- | --- |
| `index.js` | 宿主侧入口：读写 headless profile 默认模型与 memsearch 配置、解析内置 Provider、同步摘要提示词、提供 `/dsh-default-config/api` 接口 |
| `client.js` | 客户端设置页（`settings.section`），样式使用 DSH 主题变量并随主题切换 |
| `assets/memsearch-summarize.default.txt` | 打包的 MemSearch 原生默认摘要提示词基线 |
| `cordis.patch.yml` | 把插件挂载到 DSH profile |
| `locale/*.json` | 设置页菜单标题与描述（`zh-CN` / `en`） |

## 安装到本机 DSH

在目标 profile（如 `~/.dsh/profiles/desktop`）中：

1. `package.json` 依赖添加：
   ```json
   "@local/dsh-default-config": "link:D:/IT_ALAN/gitee/dsh-plugin/plugins/dsh-default-config"
   ```
2. `dsh.profile.bundles` 加入 `@local/dsh-default-config`。
3. 在 `node_modules/@local/` 下建立指向插件目录的 junction（或执行 pnpm link）。
4. 重启 DSH。
