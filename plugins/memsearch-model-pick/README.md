# MemSearch 摘要模型设置（memsearch-model-pick）

DSH 设置页插件，用来配置 MemSearch 插件每回合写摘要时使用的模型。安装后在 **设置 → MemSearch 摘要模型** 中打开。

## 功能

| 方式 | 说明 |
| --- | --- |
| 直连 API · 内置模型 | 从 DSH 已配置的 Provider 中选择，只列出 `openai-completions`（Chat Completions）协议的 Provider；Base URL 自动带入，Key 由 DSH 凭据库解析 |
| 直连 API · 手动填写 | 手动填写 OpenAI 兼容的 Base URL、API Key 和模型名，可调用 `/models` 拉取模型列表 |
| DSH 子代理 | 启动 DSH headless 子代理写摘要，复用 DSH 的模型列表和凭据，无需填 Key，但每次会带上完整的子代理系统提示和工具定义 |

### 内置模型选择

- 读取当前 profile 的 `cordis.patch.yml` 中 `llm-pi-ai.providers`，只保留 `api: openai-completions` 且带 `baseURL` 的 Provider；`openai-responses` 网关、Anthropic/Gemini 路由和 ACP 子代理不会列出。
- API Key 不会回传到设置页：保存时宿主侧通过 DSH 的 `ctx.credentials` 按 Provider 的 `apiKeyEnv` 解析，再写入 memsearch 配置（明文）。若 DSH 凭据中缺少该值，设置页会提示并禁用保存。
- 只有已保存直连配置的 Base URL、模型和 Key 与某个内置 Provider 完全一致时，重新打开设置页才回显为“内置模型”模式，否则按手动填写回显。

## 写入位置

| 配置 | 位置 |
| --- | --- |
| 直连 API（两种方式共用） | `~/.memsearch/config.toml` 中的 `[plugins.dsh.summarize]` 与 `[llm.providers.memsearch]`（`type = "openai"`，调用 `/chat/completions`） |
| DSH 子代理 | `~/.dsh/profiles/headless/cordis.patch.yml` 中的 `agent-default-model`，并把 `plugins.dsh.summarize.enabled` 设为 `false` |

保存后需要重启 DSH，MemSearch 才会重新读取摘要配置。

## 文件说明

| 文件 | 作用 |
| --- | --- |
| `index.js` | 宿主侧入口：读取/写入 memsearch 配置、解析内置 Provider、提供 `/memsearch-model-pick/api` 接口 |
| `client.js` | 客户端设置页（`settings.section`），样式使用 DSH 主题变量并随主题切换 |
| `cordis.patch.yml` | 把插件挂载到 DSH profile |
| `locale/*.json` | 设置页菜单标题与描述（`zh-CN` / `en`） |

## 安装到本机 DSH

在目标 profile（如 `~/.dsh/profiles/desktop`）中：

1. `package.json` 依赖添加：
   ```json
   "@local/memsearch-model-pick": "link:D:/IT_ALAN/gitee/dsh-plugin/plugins/memsearch-model-pick"
   ```
2. `dsh.profile.bundles` 加入 `@local/memsearch-model-pick`。
3. 在 `node_modules/@local/` 下建立指向插件目录的 junction（或执行 pnpm link）。
4. 重启 DSH。
