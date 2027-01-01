# 默认配置（dsh-background-model）

DSH 设置页插件，用来配置 **CLI 后台任务（headless profile）的默认模型**，并可选地为 MemSearch 摘要单独指定直连 API 模型。安装后在 **设置 → 默认配置** 中打开。

页面顶部先显示当前生效的两项配置状态，再用一个「配置对象」下拉框切换要编辑的部分（默认选中 CLI 后台任务；未检测到 MemSearch 插件时，MemSearch 选项置灰不可选，保存时宿主侧也会再次校验）。

## 配置对象说明

| 配置对象 | 作用范围 | 写入位置 |
| --- | --- | --- |
| CLI 后台默认模型 | headless profile 的默认模型：所有通过 `dsh --profile headless` 启动的一次性后台任务都会使用它（包括 MemSearch 的摘要与维护任务），不影响 desktop / web profile 的全局默认模型 | `~/.dsh/profiles/headless/cordis.patch.yml` 的 `agent-default-model`，并把 `plugins.dsh.summarize.enabled` 设为 `false` |
| 直连 API（MemSearch） | 仅对 MemSearch 摘要生效：用 API Key 直接调用模型接口生成摘要，不启动子代理，token 消耗更低 | `~/.memsearch/config.toml` 的 `[plugins.dsh.summarize]` 与 `[llm.providers.memsearch]`（`type = "openai"`，调用 `/chat/completions`） |

保存后需要重启 DSH，相关后台任务才会使用新模型。

## 直连 API 的两种填写方式

| 方式 | 说明 |
| --- | --- |
| 内置模型 | 从 DSH 已配置的 Provider 中选择，只列出 `openai-completions`（Chat Completions）协议的 Provider；Base URL 自动带入，Key 由 DSH 凭据库解析 |
| 手动填写 | 手动填写 OpenAI 兼容的 Base URL、API Key 和模型名，可调用 `/models` 拉取模型列表 |

### 内置模型选择

- 读取当前 profile 的 `cordis.patch.yml` 中 `llm-pi-ai.providers`，只保留 `api: openai-completions` 且带 `baseURL` 的 Provider；`openai-responses` 网关、Anthropic/Gemini 路由和 ACP 子代理不会列出。
- API Key 不会回传到设置页：保存时宿主侧通过 DSH 的 `ctx.credentials` 按 Provider 的 `apiKeyEnv` 解析，再写入 memsearch 配置（明文）。若 DSH 凭据中缺少该值，设置页会提示并禁用保存。
- 只有已保存直连配置的 Base URL、模型和 Key 与某个内置 Provider 完全一致时，重新打开设置页才回显为“内置模型”模式，否则按手动填写回显。

## 文件说明

| 文件 | 作用 |
| --- | --- |
| `index.js` | 宿主侧入口：读写 headless profile 默认模型与 memsearch 配置、解析内置 Provider、提供 `/dsh-background-model/api` 接口 |
| `client.js` | 客户端设置页（`settings.section`），样式使用 DSH 主题变量并随主题切换 |
| `cordis.patch.yml` | 把插件挂载到 DSH profile |
| `locale/*.json` | 设置页菜单标题与描述（`zh-CN` / `en`） |

## 安装到本机 DSH

在目标 profile（如 `~/.dsh/profiles/desktop`）中：

1. `package.json` 依赖添加：
   ```json
   "@local/dsh-background-model": "link:D:/IT_ALAN/gitee/dsh-plugin/plugins/dsh-background-model"
   ```
2. `dsh.profile.bundles` 加入 `@local/dsh-background-model`。
3. 在 `node_modules/@local/` 下建立指向插件目录的 junction（或执行 pnpm link）。
4. 重启 DSH。
