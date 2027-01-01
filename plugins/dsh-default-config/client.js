window.__ModuleLoader__.load({
  id: "@local/dsh-default-config",
  factory: function (require) {
    "use strict";
    var module = { exports: {} };
    var exports = module.exports;
    var React = require("react");

    var ID = "@local/dsh-default-config";
    var API = "/dsh-default-config/api";

    var DICTS = {
      zh: {
        nav: "默认配置",
        title: "默认配置",
        subtitle: "选择要配置的默认模型：DSH CLI 后台任务（headless profile），或 MemSearch 的模型与提示词默认配置。",
        targetLabel: "配置对象",
        targetCli: "CLI 后台任务默认模型（headless）",
        targetMs: "MemSearch 默认配置",
        targetMsUnavailable: "（未安装 MemSearch）",
        msNotInstalledHint: "未检测到 MemSearch 插件（@zilliz/memsearch-dsh），安装后才能配置 MemSearch 的直连 API 与摘要提示词；目前可先配置 CLI 后台任务默认模型。",
        currentLabel: "当前配置：",
        statusCli: "CLI 后台默认模型：",
        statusMs: "MemSearch 摘要：",
        msFollowsCli: "跟随 CLI 后台默认模型",
        modeDirect: "直连 API（MemSearch）",
        modeHeadless: "CLI 后台默认模型",
        directSectionTitle: "直连 API 配置",
        directDesc: "可选。填写后 MemSearch 摘要直接调用模型接口生成，不启动子代理，token 消耗更低；不填写或停用直连时，摘要会跟随 CLI 后台默认模型（headless）。",
        directEnabledNote: "直连已启用：MemSearch 摘要把模型请求发往下方配置的接口，不再走 CLI 后台默认模型。",
        directInactiveNote: "直连未启用：MemSearch 摘要跟随 CLI 后台默认模型（headless）。如需直连，请填写下方配置并保存。",
        disableDirect: "停用直连，跟随 CLI 后台默认",
        promptSectionTitle: "摘要提示词",
        promptSectionDesc: "修改会直接写入 memsearch-dsh 的提示词文件；插件升级或重装覆盖后，会在加载时自动恢复你的版本。只写提示规则即可，对话记录（Transcript）会自动追加在后面；{{AGENT_NAME}} 会替换为当前 Agent 名称。",
        promptFile: "文件：{path}",
        builtinPromptTitle: "内置摘要提示词",
        builtinPromptScope: "作用范围：CLI 后台默认模型（headless）始终使用；MemSearch 直连在未配置专用提示词（或专用文件不存在）时使用。",
        builtinPromptStatusDefault: "当前：MemSearch 原生默认（已备份，可随时恢复）",
        builtinPromptStatusCustom: "当前：已自定义（插件升级后会自动写回此版本）",
        saveBuiltinPrompt: "保存内置提示词",
        restoreBuiltinDefault: "恢复 MemSearch 默认",
        promptEmpty: "提示词不能为空。",
        directPromptTitle: "直连专用提示词（优先级更高）",
        directPromptNotConfigured: "未配置直连专用提示词（~/.memsearch/config.toml 的 [prompts] summarize）。MemSearch 直连会回退使用上面的内置摘要提示词。",
        directPromptScope: "作用范围：仅 MemSearch 直连摘要生效，优先级高于内置摘要提示词；配置后直连摘要不再使用内置提示词。CLI 后台默认模型不使用此文件，始终使用内置摘要提示词。",
        directPromptMissing: "配置的提示词文件不存在，直连当前会回退使用内置摘要提示词；可在此填写内容并保存，会在该路径创建文件。",
        directPromptRelative: "配置的是相对路径，设置页无法安全定位该文件（实际按项目目录解析），因此不在这里编辑；请改成绝对路径后再试。",
        directPromptError: "读取直连专用提示词失败：{error}",
        saveDirectPrompt: "保存直连专用提示词",
        effectivePrefix: "当前生效：",
        effectiveDirect: "MemSearch 直连 → {source}",
        effectiveCli: "CLI 后台默认模型 → 内置摘要提示词",
        sourceDirectCustom: "直连专用提示词",
        sourceBuiltin: "内置摘要提示词",
        builtinSource: "内置模型",
        builtinManual: "手动填写（自定义 Base URL / Key）",
        builtinOnlyChat: "只列出 DSH 中 openai-completions（Chat Completions）协议的 Provider；使用 Responses 协议的网关和 ACP 子代理不会出现在这里。",
        builtinKeyPlaceholder: "使用 DSH 凭据：{ref}",
        builtinKeyNoRef: "该 Provider 未配置 apiKeyEnv",
        builtinKeyHint: "Key 不在此处显示，保存时由 DSH 凭据库解析并写入本机 ~/.memsearch/config.toml（明文）。",
        builtinKeyMissing: "DSH 凭据中没有 {ref} 的值，请先在模型设置中配置该 Provider 的 Key，或改用手动填写。",
        builtinNoModels: "该 Provider 没有配置模型",
        headlessDesc: "把所选模型写入 headless profile 的 agent-default-model：所有通过 dsh --profile headless 启动的一次性后台任务都会使用它（包括 MemSearch 的摘要与维护任务），复用 DSH 的模型列表和凭据、无需填 Key；缺点是每次都会带上整套子代理系统提示和工具定义，token 消耗明显更高。",
        baseUrl: "Base URL",
        baseUrlPh: "https://api.example.com/v1（OpenAI 兼容）",
        apiKey: "API Key",
        apiKeyPh: "sk-...",
        apiKeyHint: "Key 会明文保存在本机 ~/.memsearch/config.toml 中。",
        model: "模型",
        modelPh: "输入模型名，或点右侧拉取",
        fetchModels: "拉取模型",
        fetching: "正在拉取模型…",
        saveDirect: "保存并启用直连",
        saveHeadless: "保存为 CLI 后台默认模型",
        saving: "保存中…",
        saved: "已保存。重启 DSH 后生效。",
        restartHint: "保存后需要重启 DSH，相关后台任务才会使用新模型。",
        needBaseUrl: "请先填写 Base URL。",
        needModel: "请填写或选择模型。",
        fetched: "已拉取 {n} 个模型，可在模型输入框中选择。",
        noModels: "接口没有返回可用模型，请手动填写模型名。",
        fetchFail: "拉取模型失败",
        loadFail: "加载配置失败",
        provider: "Provider",
        providerPh: "选择 Provider",
        modelPh2: "选择 Model",
        noCatalog: "没有可用的 DSH 模型，请先在 Models 页添加。",
        settingsYamlWarn: "注意：~/.dsh/settings.yaml 中已有 agent-default-model，它的优先级高于此处保存的配置。",
        directActive: "MemSearch 直连（custom-llm）",
        headlessActive: "CLI 后台默认模型（headless）",
        retry: "重试"
      },
      en: {
        nav: "Default configuration",
        title: "Default configuration",
        subtitle: "Choose what to configure: the default model for DSH CLI background tasks (headless profile), or MemSearch model and prompt defaults.",
        targetLabel: "Configure",
        targetCli: "CLI background task default model (headless)",
        targetMs: "MemSearch defaults",
        targetMsUnavailable: " (MemSearch not installed)",
        msNotInstalledHint: "MemSearch plugin (@zilliz/memsearch-dsh) was not detected. Install it to configure MemSearch direct API and summary prompt; you can still configure the CLI background default model.",
        currentLabel: "Current: ",
        statusCli: "CLI background model: ",
        statusMs: "MemSearch summary: ",
        msFollowsCli: "follows CLI background model",
        modeDirect: "Direct API (MemSearch)",
        modeHeadless: "CLI background model",
        directSectionTitle: "Direct API configuration",
        directDesc: "Optional. When configured, MemSearch summarizes via the model API directly without booting a sub-agent, using far fewer tokens. Leave it empty or disabled and summaries follow the CLI background default model (headless).",
        directEnabledNote: "Direct API is enabled: MemSearch summaries use the endpoint below instead of the CLI background default model.",
        directInactiveNote: "Direct API is not enabled: MemSearch summaries follow the CLI background default model (headless). Fill in the configuration below and save to use direct API.",
        disableDirect: "Disable direct API, follow CLI background model",
        promptSectionTitle: "Summarization prompt",
        promptSectionDesc: "Edits are written directly to memsearch-dsh's prompt file; if a plugin upgrade or reinstall overwrites it, your version is restored automatically on load. Keep only instructions here — the Transcript is appended automatically, and {{AGENT_NAME}} is replaced with the current agent name.",
        promptFile: "File: {path}",
        builtinPromptTitle: "Built-in summarization prompt",
        builtinPromptScope: "Applies to: CLI background default model (headless) always; MemSearch direct API when no dedicated prompt is configured (or its file does not exist).",
        builtinPromptStatusDefault: "Current: MemSearch native default (backed up, can restore anytime)",
        builtinPromptStatusCustom: "Current: customized (restored automatically after plugin upgrades)",
        saveBuiltinPrompt: "Save built-in prompt",
        restoreBuiltinDefault: "Restore MemSearch default",
        promptEmpty: "The prompt cannot be empty.",
        directPromptTitle: "Direct-only prompt (higher priority)",
        directPromptNotConfigured: "No direct-only prompt is configured ([prompts] summarize in ~/.memsearch/config.toml). MemSearch direct API falls back to the built-in summarization prompt above.",
        directPromptScope: "Applies to: MemSearch direct API only, with higher priority than the built-in prompt; once configured, direct API no longer uses the built-in prompt. The CLI background default model never uses this file and always uses the built-in prompt.",
        directPromptMissing: "The configured prompt file does not exist, so direct API currently falls back to the built-in prompt. You can enter content here and save to create the file at that path.",
        directPromptRelative: "The configured path is relative, so the settings page cannot safely locate it (it resolves against the project directory). Edit the path to an absolute one to edit it here.",
        directPromptError: "Failed to read the direct-only prompt: {error}",
        saveDirectPrompt: "Save direct-only prompt",
        effectivePrefix: "Currently effective: ",
        effectiveDirect: "MemSearch direct → {source}",
        effectiveCli: "CLI background default model → built-in prompt",
        sourceDirectCustom: "direct-only prompt",
        sourceBuiltin: "built-in prompt",
        builtinSource: "DSH model",
        builtinManual: "Manual entry (custom Base URL / Key)",
        builtinOnlyChat: "Only DSH providers using the openai-completions (Chat Completions) protocol are listed; Responses-protocol gateways and ACP sub-agents are not shown here.",
        builtinKeyPlaceholder: "Uses DSH credential: {ref}",
        builtinKeyNoRef: "This provider has no apiKeyEnv configured",
        builtinKeyHint: "The key is not shown here. On save, DSH's credential store resolves it and writes it to ~/.memsearch/config.toml in plain text.",
        builtinKeyMissing: "DSH has no value for {ref}. Configure the provider key in Models settings first, or use manual entry.",
        builtinNoModels: "This provider has no models configured",
        headlessDesc: "Writes the selected model to the headless profile's agent-default-model: every one-shot `dsh --profile headless` background job uses it (including MemSearch summarization and maintenance). It reuses DSH models and credentials without a key, but sends the full sub-agent system prompt and tool definitions every time, so token usage is much higher.",
        baseUrl: "Base URL",
        baseUrlPh: "https://api.example.com/v1 (OpenAI-compatible)",
        apiKey: "API Key",
        apiKeyPh: "sk-...",
        apiKeyHint: "The key is stored in plain text in ~/.memsearch/config.toml on this machine.",
        model: "Model",
        modelPh: "Type a model name, or fetch models",
        fetchModels: "Fetch models",
        fetching: "Fetching models…",
        saveDirect: "Save & use direct API",
        saveHeadless: "Save as CLI background model",
        saving: "Saving…",
        saved: "Saved. Restart DSH to apply.",
        restartHint: "Restart DSH after saving so background tasks pick up the new model.",
        needBaseUrl: "Please enter a Base URL first.",
        needModel: "Please enter or pick a model.",
        fetched: "Fetched {n} models; pick one in the model field.",
        noModels: "The endpoint returned no models; type a model name manually.",
        fetchFail: "Failed to fetch models",
        loadFail: "Failed to load configuration",
        provider: "Provider",
        providerPh: "Select provider",
        modelPh2: "Select model",
        noCatalog: "No DSH models available. Add one on the Models page first.",
        settingsYamlWarn: "Note: ~/.dsh/settings.yaml already sets agent-default-model, which takes priority over the value saved here.",
        directActive: "MemSearch direct (custom-llm)",
        headlessActive: "CLI background model (headless)",
        retry: "Retry"
      }
    };

    // Stylesheet injected once by the client plugin. Uses DSH theme tokens (--dsw-alias-*)
    // so light/dark themes work without hard-coded palette. Native <select>/<datalist>
    // popups are also themed via color-scheme + explicit <option> colors.
    var STYLES = [
      ".msp-root {",
      "  --msp-text: var(--dsw-alias-label-primary, inherit);",
      "  --msp-text-2: var(--dsw-alias-label-secondary, #9a9a9a);",
      "  --msp-text-3: var(--dsw-alias-label-tertiary, #7a7a7a);",
      "  --msp-border: var(--dsw-alias-border-l3, rgba(128, 128, 128, 0.28));",
      "  --msp-border-strong: var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.42));",
      "  --msp-card: var(--dsw-alias-bg-layer-1, transparent);",
      "  --msp-field: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.08));",
      "  --msp-overlay: var(--dsw-alias-bg-overlay, var(--dsw-alias-bg-layer-2, #2b2b2e));",
      "  --msp-accent: var(--dsw-alias-brand-primary, var(--dsw-alias-state-business-primary, #4d6bfe));",
      "  --msp-ok: var(--dsw-alias-state-success-primary, #2da44e);",
      "  --msp-warn: var(--dsw-alias-state-warn-primary, #d29922);",
      "  --msp-danger: var(--dsw-alias-state-error-primary, #d1242f);",
      "  color: var(--msp-text);",
      "  font-size: 13px;",
      "  line-height: 1.5;",
      "  max-width: 760px;",
      "  display: flex;",
      "  flex-direction: column;",
      "  gap: 12px;",
      "  padding-bottom: 24px;",
      "  box-sizing: border-box;",
      "}",
      ".msp-root *, .msp-root *::before, .msp-root *::after { box-sizing: border-box; }",
      ".msp-title { font-size: 16px; font-weight: 600; margin: 0; color: var(--msp-text); }",
      ".msp-sub { margin: 0; font-size: 12px; line-height: 18px; color: var(--msp-text-2); }",
      ".msp-card {",
      "  display: flex;",
      "  flex-direction: column;",
      "  align-items: flex-start;",
      "  gap: 4px;",
      "  padding: 10px 12px;",
      "  border-radius: 10px;",
      "  border: 1px solid var(--dsw-alias-settings-card-stroke, var(--msp-border));",
      "  background: var(--dsw-alias-settings-card-fill, var(--msp-card));",
      "  font-size: 13px;",
      "}",
      ".msp-status-line { display: flex; align-items: baseline; flex-wrap: wrap; gap: 4px; min-width: 0; }",
      ".msp-card-label { color: var(--msp-text-2); }",
      ".msp-card strong { color: var(--msp-text); font-weight: 600; word-break: break-all; }",
      ".msp-tabs { display: flex; gap: 8px; }",
      ".msp-tab {",
      "  appearance: none;",
      "  flex: 1 1 0;",
      "  height: 34px;",
      "  padding: 0 12px;",
      "  border-radius: 8px;",
      "  border: 1px solid var(--msp-border);",
      "  background: transparent;",
      "  color: var(--msp-text-2);",
      "  cursor: pointer;",
      "  font: inherit;",
      "  font-size: 13px;",
      "  transition: background 0.12s ease, border-color 0.12s ease, color 0.12s ease;",
      "}",
      ".msp-tab:hover:not(.is-active) { background: var(--dsw-alias-interactive-bg-hover, var(--msp-field)); color: var(--msp-text); }",
      ".msp-tab:focus-visible { outline: 2px solid var(--dsw-focus-ring-color, var(--msp-accent)); outline-offset: 1px; }",
      ".msp-tab.is-active {",
      "  border-color: var(--msp-accent);",
      "  background: color-mix(in srgb, var(--msp-accent) 16%, transparent);",
      "  color: var(--msp-text);",
      "  font-weight: 600;",
      "}",
      ".msp-form { display: flex; flex-direction: column; gap: 10px; }",
      ".msp-section { display: flex; flex-direction: column; gap: 10px; }",
      ".msp-section + .msp-section { padding-top: 16px; border-top: 1px solid var(--msp-border); }",
      ".msp-section-title { margin: 0; font-size: 14px; font-weight: 600; color: var(--msp-text); }",
      ".msp-prompt-block {",
      "  display: flex;",
      "  flex-direction: column;",
      "  gap: 8px;",
      "  padding: 12px;",
      "  border: 1px solid var(--msp-border);",
      "  border-radius: 10px;",
      "  background: var(--dsw-alias-settings-card-fill, var(--msp-card));",
      "}",
      ".msp-prompt-title { font-size: 13px; font-weight: 600; color: var(--msp-text); }",
      ".msp-path { margin: 0; font-size: 12px; line-height: 18px; color: var(--msp-text-3); word-break: break-all; }",
      ".msp-textarea {",
      "  width: 100%;",
      "  min-height: 220px;",
      "  padding: 10px 12px;",
      "  border-radius: 8px;",
      "  border: 1px solid var(--msp-border);",
      "  background: var(--msp-field);",
      "  color: var(--msp-text);",
      "  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;",
      "  font-size: 12px;",
      "  line-height: 1.55;",
      "  resize: vertical;",
      "  outline: none;",
      "  box-sizing: border-box;",
      "}",
      ".msp-textarea:hover:not(:disabled) { border-color: var(--msp-border-strong); }",
      ".msp-textarea:focus-visible {",
      "  border-color: var(--msp-accent);",
      "  box-shadow: 0 0 0 2px color-mix(in srgb, var(--msp-accent) 25%, transparent);",
      "}",
      ".msp-textarea:disabled { opacity: 0.75; cursor: default; }",
      "html[data-ds-dark-theme] .msp-textarea { color-scheme: dark; }",
      ".msp-effective {",
      "  display: flex;",
      "  flex-direction: column;",
      "  gap: 2px;",
      "  padding: 8px 10px;",
      "  border-radius: 8px;",
      "  background: var(--msp-field);",
      "  font-size: 12px;",
      "  line-height: 18px;",
      "  color: var(--msp-text-2);",
      "}",
      ".msp-row { display: flex; align-items: center; gap: 10px; min-width: 0; }",
      ".msp-label { flex: none; min-width: 78px; font-size: 13px; color: var(--msp-text-2); }",
      ".msp-input, .msp-select {",
      "  flex: 1 1 auto;",
      "  min-width: 0;",
      "  width: 100%;",
      "  height: 34px;",
      "  padding: 0 10px;",
      "  border-radius: 8px;",
      "  border: 1px solid var(--msp-border);",
      "  background: var(--msp-field);",
      "  color: var(--msp-text);",
      "  font: inherit;",
      "  font-size: 13px;",
      "  outline: none;",
      "  transition: border-color 0.12s ease, box-shadow 0.12s ease;",
      "}",
      ".msp-input::placeholder { color: var(--msp-text-3); opacity: 0.85; }",
      ".msp-input[readonly], .msp-input:disabled, .msp-select:disabled { opacity: 0.75; cursor: default; }",
      ".msp-input:hover:not([readonly]):not(:disabled), .msp-select:hover:not(:disabled) { border-color: var(--msp-border-strong); }",
      ".msp-input:focus-visible, .msp-select:focus-visible {",
      "  border-color: var(--msp-accent);",
      "  box-shadow: 0 0 0 2px color-mix(in srgb, var(--msp-accent) 25%, transparent);",
      "}",
      "html[data-ds-dark-theme] .msp-input, html[data-ds-dark-theme] .msp-select { color-scheme: dark; }",
      ".msp-select option { background-color: var(--msp-overlay); color: var(--msp-text); }",
      "html[data-ds-dark-theme] .msp-select option { background-color: #2b2b2e; color: #ececec; }",
      "html:not([data-ds-dark-theme]) .msp-select option { background-color: #ffffff; color: #1f2328; }",
      ".msp-btn {",
      "  appearance: none;",
      "  flex: none;",
      "  height: 34px;",
      "  padding: 0 12px;",
      "  border-radius: 8px;",
      "  border: 1px solid var(--msp-border);",
      "  background: var(--msp-card);",
      "  color: var(--msp-text);",
      "  cursor: pointer;",
      "  font: inherit;",
      "  font-size: 13px;",
      "  white-space: nowrap;",
      "  transition: background 0.12s ease, border-color 0.12s ease;",
      "}",
      ".msp-btn:hover:not(:disabled) {",
      "  background: var(--dsw-alias-interactive-bg-hover, var(--msp-field));",
      "  border-color: var(--msp-border-strong);",
      "}",
      ".msp-btn:focus-visible { outline: 2px solid var(--dsw-focus-ring-color, var(--msp-accent)); outline-offset: 1px; }",
      ".msp-btn:disabled { opacity: 0.5; cursor: not-allowed; }",
      ".msp-btn-primary {",
      "  appearance: none;",
      "  height: 34px;",
      "  padding: 0 16px;",
      "  border-radius: 8px;",
      "  border: 1px solid transparent;",
      "  background: var(--dsw-alias-button-primary-fill, var(--msp-accent));",
      "  color: var(--dsw-alias-label-primary-foreground, #fff);",
      "  cursor: pointer;",
      "  font: inherit;",
      "  font-size: 13px;",
      "  font-weight: 500;",
      "  transition: background 0.12s ease;",
      "}",
      ".msp-btn-primary:hover:not(:disabled) { background: var(--dsw-alias-button-primary-hover, var(--msp-accent)); }",
      ".msp-btn-primary:focus-visible { outline: 2px solid var(--dsw-focus-ring-color, var(--msp-accent)); outline-offset: 1px; }",
      ".msp-btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }",
      ".msp-actions { display: flex; align-items: center; gap: 10px; margin-top: 2px; }",
      ".msp-msg { padding: 8px 10px; border-radius: 8px; font-size: 12px; line-height: 18px; word-break: break-word; color: var(--msp-text); }",
      ".msp-msg.is-ok {",
      "  background: color-mix(in srgb, var(--msp-ok) 14%, transparent);",
      "  border: 1px solid color-mix(in srgb, var(--msp-ok) 38%, transparent);",
      "}",
      ".msp-msg.is-err {",
      "  background: color-mix(in srgb, var(--msp-danger) 12%, transparent);",
      "  border: 1px solid color-mix(in srgb, var(--msp-danger) 42%, transparent);",
      "}",
      ".msp-warn { margin: 0; font-size: 12px; line-height: 18px; color: var(--msp-warn); }",
      ".msp-loading { font-size: 12px; color: var(--msp-text-2); }"
    ].join("\n");

    function activeLang(ctx) {
      try {
        var snap = ctx && ctx.locale && typeof ctx.locale.getSnapshot === "function" ? ctx.locale.getSnapshot() : null;
        var raw = snap && (snap.active || snap.locale || snap.lang);
        if (!raw && ctx && ctx.locale && typeof ctx.locale.getLocale === "function") raw = ctx.locale.getLocale();
        if (typeof raw === "string" && raw.toLowerCase().indexOf("en") === 0) return "en";
      } catch (e) { /* ignore */ }
      return "zh";
    }

    function createTranslate(ctx) {
      var bound = null;
      try {
        if (ctx && ctx.locale && typeof ctx.locale.bind === "function") bound = ctx.locale.bind(ID);
      } catch (e) { bound = null; }
      return function t(key, vars) {
        if (bound) {
          try {
            var v = bound(key);
            if (typeof v === "string" && v && v !== key) return applyVars(v, vars);
          } catch (e) { /* fall through */ }
        }
        var d = DICTS[activeLang(ctx)] || DICTS.zh;
        var text = d[key] !== undefined ? d[key] : (DICTS.zh[key] !== undefined ? DICTS.zh[key] : key);
        return applyVars(text, vars);
      };
    }

    function applyVars(text, vars) {
      if (!vars || typeof text !== "string") return text;
      var out = text;
      for (var k in vars) {
        if (Object.prototype.hasOwnProperty.call(vars, k)) out = out.split("{" + k + "}").join(String(vars[k]));
      }
      return out;
    }

    async function apiCall(method, params) {
      var res;
      try {
        res = await window.fetch(API, {
          method: "POST",
          headers: { "content-type": "application/json", accept: "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ method: method, params: params || {} })
        });
      } catch (e) {
        throw new Error("网络请求失败：" + (e && e.message ? e.message : String(e)));
      }
      var data = await res.json().catch(function () { return {}; });
      if (!res.ok || data.ok === false) throw new Error(data.message || ("HTTP " + res.status));
      return data;
    }

    function makeComponent(ctx) {
      var t = createTranslate(ctx);

      return function MemsearchModelPickSettings() {
        var _data = React.useState(null);
        var data = _data[0], setData = _data[1];
        var _mode = React.useState("headless");
        var mode = _mode[0], setMode = _mode[1];
        var _direct = React.useState({ baseUrl: "", apiKey: "", model: "" });
        var direct = _direct[0], setDirect = _direct[1];
        var _builtinId = React.useState("");
        var builtinId = _builtinId[0], setBuiltinId = _builtinId[1];
        var _builtinModel = React.useState("");
        var builtinModel = _builtinModel[0], setBuiltinModel = _builtinModel[1];
        var _headless = React.useState({ provider: "", model: "" });
        var headless = _headless[0], setHeadless = _headless[1];
        var _models = React.useState([]);
        var models = _models[0], setModels = _models[1];
        var _busy = React.useState("");
        var busy = _busy[0], setBusy = _busy[1];
        var _msg = React.useState(null);
        var msg = _msg[0], setMsg = _msg[1];
        var _builtinPrompt = React.useState("");
        var builtinPrompt = _builtinPrompt[0], setBuiltinPrompt = _builtinPrompt[1];
        var _directPrompt = React.useState("");
        var directPrompt = _directPrompt[0], setDirectPrompt = _directPrompt[1];

        function load() {
          apiCall("state").then(function (st) {
            setData(st);
            var msAvailable = Boolean(st.memsearch && st.memsearch.installed);
            setMode(st.activeMode === "direct" && msAvailable ? "direct" : "headless");
            var pr = st.prompt || {};
            setBuiltinPrompt((pr.builtin && pr.builtin.content) || "");
            setDirectPrompt((pr.directCustom && pr.directCustom.content) || "");
            setDirect({
              baseUrl: st.direct.baseUrl || "",
              apiKey: st.direct.apiKey || "",
              model: st.direct.model || ""
            });
            // 如果当前保存的直连配置与某个内置 Chat 协议 Provider 的地址、模型、Key 完全一致，
            // 由宿主侧判定并在回显时切回“内置模型”模式。
            var mb = st.direct && st.direct.matchedBuiltin;
            setBuiltinId(mb && mb.id ? mb.id : "");
            setBuiltinModel(mb && mb.id ? (mb.model || "") : "");
            var hp = st.headless.provider || "";
            var hm = st.headless.model || "";
            if (!hp) {
              var groups = (st.catalog && st.catalog.groups) || [];
              var def = st.catalog && st.catalog.default;
              if (def && def.provider) { hp = def.provider; hm = hm || def.model || ""; }
              if (!hp && groups.length) {
                hp = groups[0].id;
                hm = hm || (groups[0].models && groups[0].models.length ? groups[0].models[0].id : "");
              }
            }
            setHeadless({ provider: hp, model: hm });
          }).catch(function (e) {
            setMsg({ kind: "err", text: t("loadFail") + "：" + (e.message || e) });
          });
        }

        React.useEffect(function () { load(); }, []);

        function doFetchModels() {
          if (!direct.baseUrl.trim()) { setMsg({ kind: "err", text: t("needBaseUrl") }); return; }
          setBusy("fetch");
          setMsg(null);
          apiCall("fetchModels", { baseUrl: direct.baseUrl.trim(), apiKey: direct.apiKey }).then(function (r) {
            var list = r.models || [];
            setModels(list);
            if (list.length) setMsg({ kind: "ok", text: t("fetched", { n: list.length }) });
            else setMsg({ kind: "err", text: t("noModels") });
          }).catch(function (e) {
            setMsg({ kind: "err", text: t("fetchFail") + "：" + (e.message || e) });
          }).finally(function () { setBusy(""); });
        }

        function doSelectBuiltin(pid) {
          setBuiltinId(pid);
          setMsg(null);
          if (!pid) { setBuiltinModel(""); return; }
          var list = (data && data.builtin && data.builtin.providers) || [];
          var bp = null;
          for (var k = 0; k < list.length; k += 1) if (list[k].id === pid) { bp = list[k]; break; }
          var ms = (bp && bp.models) || [];
          var keep = "";
          for (var j = 0; j < ms.length; j += 1) if (ms[j].id === direct.model) { keep = direct.model; break; }
          setBuiltinModel(keep || (ms[0] ? ms[0].id : ""));
        }

        function findBuiltin(list, pid) {
          for (var k = 0; k < list.length; k += 1) if (list[k].id === pid) return list[k];
          return null;
        }

        function savedText(r) {
          return (r && r.note ? r.note : t("saved")) + " " + t("restartHint");
        }

        function savedPromptText(r) {
          return (r && r.note ? r.note : t("saved"));
        }

        function doDisableDirect() {
          setBusy("disableDirect");
          setMsg(null);
          apiCall("disableDirect").then(function (r) {
            setMsg({ kind: "ok", text: savedText(r) });
            load();
          }).catch(function (e) {
            setMsg({ kind: "err", text: "保存失败：" + (e.message || e) });
          }).finally(function () { setBusy(""); });
        }

        function doSaveBuiltinPrompt() {
          if (!builtinPrompt.trim()) { setMsg({ kind: "err", text: t("promptEmpty") }); return; }
          setBusy("saveBuiltinPrompt");
          setMsg(null);
          apiCall("saveBuiltinPrompt", { text: builtinPrompt }).then(function (r) {
            setMsg({ kind: "ok", text: savedPromptText(r) });
            load();
          }).catch(function (e) {
            setMsg({ kind: "err", text: "保存失败：" + (e.message || e) });
          }).finally(function () { setBusy(""); });
        }

        function doRestoreBuiltinPrompt() {
          setBusy("restoreBuiltinPrompt");
          setMsg(null);
          apiCall("restoreBuiltinPrompt").then(function (r) {
            setMsg({ kind: "ok", text: savedPromptText(r) });
            load();
          }).catch(function (e) {
            setMsg({ kind: "err", text: "恢复失败：" + (e.message || e) });
          }).finally(function () { setBusy(""); });
        }

        function doSaveDirectPrompt() {
          if (!directPrompt.trim()) { setMsg({ kind: "err", text: t("promptEmpty") }); return; }
          setBusy("saveDirectPrompt");
          setMsg(null);
          apiCall("saveDirectPrompt", { text: directPrompt }).then(function (r) {
            setMsg({ kind: "ok", text: savedPromptText(r) });
            load();
          }).catch(function (e) {
            setMsg({ kind: "err", text: "保存失败：" + (e.message || e) });
          }).finally(function () { setBusy(""); });
        }

        function doSaveDirect() {
          if (builtinId) {
            var bpList = (data && data.builtin && data.builtin.providers) || [];
            var bp = findBuiltin(bpList, builtinId);
            if (!bp) { setMsg({ kind: "err", text: "未找到内置 Provider：" + builtinId }); return; }
            if (!bp.apiKeyEnv) { setMsg({ kind: "err", text: t("builtinKeyNoRef") }); return; }
            if (!bp.keyConfigured) { setMsg({ kind: "err", text: t("builtinKeyMissing", { ref: bp.apiKeyEnv }) }); return; }
            if (!builtinModel) { setMsg({ kind: "err", text: t("needModel") }); return; }
            setBusy("saveDirect");
            setMsg(null);
            apiCall("saveDirect", { builtinProvider: builtinId, model: builtinModel }).then(function (r) {
              setMsg({ kind: "ok", text: savedText(r) });
              load();
            }).catch(function (e) {
              setMsg({ kind: "err", text: "保存失败：" + (e.message || e) });
            }).finally(function () { setBusy(""); });
            return;
          }
          if (!direct.baseUrl.trim()) { setMsg({ kind: "err", text: t("needBaseUrl") }); return; }
          if (!direct.model.trim()) { setMsg({ kind: "err", text: t("needModel") }); return; }
          setBusy("saveDirect");
          setMsg(null);
          apiCall("saveDirect", { baseUrl: direct.baseUrl.trim(), apiKey: direct.apiKey.trim(), model: direct.model.trim() }).then(function (r) {
            setMsg({ kind: "ok", text: savedText(r) });
            load();
          }).catch(function (e) {
            setMsg({ kind: "err", text: "保存失败：" + (e.message || e) });
          }).finally(function () { setBusy(""); });
        }

        function doSaveHeadless() {
          if (!headless.provider || !headless.model) { setMsg({ kind: "err", text: t("needModel") }); return; }
          setBusy("saveHeadless");
          setMsg(null);
          apiCall("saveHeadless", { provider: headless.provider, model: headless.model }).then(function (r) {
            setMsg({ kind: "ok", text: savedText(r) });
            load();
          }).catch(function (e) {
            setMsg({ kind: "err", text: "保存失败：" + (e.message || e) });
          }).finally(function () { setBusy(""); });
        }

        var msgEl = msg
          ? React.createElement("div", { className: "msp-msg " + (msg.kind === "ok" ? "is-ok" : "is-err") }, msg.text)
          : null;

        if (!data) {
          return React.createElement("div", { className: "msp-root" },
            React.createElement("h2", { className: "msp-title" }, t("title")),
            msgEl,
            !msg ? React.createElement("div", { className: "msp-loading" }, t("subtitle")) : null
          );
        }

        var statusCliText = (data.headless.provider || "—") + " / " + (data.headless.model || "—");
        var statusMsText = data.activeMode === "direct"
          ? t("directActive") + " · " + (data.direct.model || "—")
          : t("msFollowsCli");

        var groups = (data.catalog && data.catalog.groups) || [];
        var headlessGroup = null;
        for (var i = 0; i < groups.length; i += 1) {
          if (groups[i].id === headless.provider) { headlessGroup = groups[i]; break; }
        }
        var headlessModels = (headlessGroup && headlessGroup.models) || [];

        var builtins = (data.builtin && data.builtin.providers) || [];
        var selectedBuiltin = builtinId ? findBuiltin(builtins, builtinId) : null;
        var builtinMode = Boolean(selectedBuiltin);
        var builtinKeyBad = Boolean(builtinMode && (!selectedBuiltin.apiKeyEnv || !selectedBuiltin.keyConfigured));

        var builtinRow = builtins.length === 0 ? null : React.createElement(React.Fragment, null,
          React.createElement("div", { className: "msp-row" },
            React.createElement("label", { className: "msp-label" }, t("builtinSource")),
            React.createElement("select", {
              className: "msp-select",
              value: builtinMode ? builtinId : "",
              onChange: function (e) { doSelectBuiltin(e.target.value); }
            },
              React.createElement("option", { value: "" }, t("builtinManual")),
              builtins.map(function (g) { return React.createElement("option", { key: g.id, value: g.id }, g.name || g.id); })
            )
          ),
          React.createElement("p", { className: "msp-sub" }, t("builtinOnlyChat"))
        );

        var baseUrlRow = React.createElement("div", { className: "msp-row" },
          React.createElement("label", { className: "msp-label" }, t("baseUrl")),
          builtinMode
            ? React.createElement("input", {
              className: "msp-input",
              value: selectedBuiltin.baseUrl || "",
              readOnly: true,
              title: selectedBuiltin.baseUrl || ""
            })
            : React.createElement("input", {
              className: "msp-input",
              value: direct.baseUrl,
              placeholder: t("baseUrlPh"),
              spellCheck: false,
              autoComplete: "off",
              onChange: function (e) { var v = e.target.value; setDirect(function (d) { return { baseUrl: v, apiKey: d.apiKey, model: d.model }; }); }
            })
        );

        var apiKeyRow;
        var apiKeyHintEl;
        if (builtinMode) {
          var keyPlaceholder = selectedBuiltin.apiKeyEnv
            ? t("builtinKeyPlaceholder", { ref: selectedBuiltin.apiKeyEnv })
            : t("builtinKeyNoRef");
          apiKeyRow = React.createElement("div", { className: "msp-row" },
            React.createElement("label", { className: "msp-label" }, t("apiKey")),
            React.createElement("input", {
              className: "msp-input",
              type: "password",
              value: "",
              placeholder: keyPlaceholder,
              disabled: true,
              readOnly: true
            })
          );
          var keyHintText = !selectedBuiltin.apiKeyEnv
            ? t("builtinKeyNoRef")
            : (selectedBuiltin.keyConfigured ? t("builtinKeyHint") : t("builtinKeyMissing", { ref: selectedBuiltin.apiKeyEnv }));
          apiKeyHintEl = React.createElement("p", { className: builtinKeyBad ? "msp-warn" : "msp-sub" }, keyHintText);
        } else {
          apiKeyRow = React.createElement("div", { className: "msp-row" },
            React.createElement("label", { className: "msp-label" }, t("apiKey")),
            React.createElement("input", {
              className: "msp-input",
              type: "password",
              value: direct.apiKey,
              placeholder: t("apiKeyPh"),
              spellCheck: false,
              autoComplete: "off",
              onChange: function (e) { var v = e.target.value; setDirect(function (d) { return { baseUrl: d.baseUrl, apiKey: v, model: d.model }; }); }
            })
          );
          apiKeyHintEl = React.createElement("p", { className: "msp-sub" }, t("apiKeyHint"));
        }

        var modelRow;
        if (builtinMode) {
          var bModels = selectedBuiltin.models || [];
          var hasBuiltinModel = bModels.some(function (m) { return m.id === builtinModel; });
          modelRow = React.createElement("div", { className: "msp-row" },
            React.createElement("label", { className: "msp-label" }, t("model")),
            React.createElement("select", {
              className: "msp-select",
              value: hasBuiltinModel ? builtinModel : "",
              disabled: bModels.length === 0,
              onChange: function (e) { setBuiltinModel(e.target.value); setMsg(null); }
            },
              bModels.length === 0
                ? React.createElement("option", { value: "" }, t("builtinNoModels"))
                : bModels.map(function (m) { return React.createElement("option", { key: m.id, value: m.id }, m.name || m.id); })
            )
          );
        } else {
          modelRow = React.createElement("div", { className: "msp-row" },
            React.createElement("label", { className: "msp-label" }, t("model")),
            React.createElement("input", {
              className: "msp-input",
              list: "msp-model-list",
              value: direct.model,
              placeholder: t("modelPh"),
              spellCheck: false,
              autoComplete: "off",
              onChange: function (e) { var v = e.target.value; setDirect(function (d) { return { baseUrl: d.baseUrl, apiKey: d.apiKey, model: v }; }); }
            }),
            React.createElement("button", {
              type: "button",
              className: "msp-btn",
              disabled: busy === "fetch",
              onClick: doFetchModels
            }, busy === "fetch" ? t("fetching") : t("fetchModels")),
            React.createElement("datalist", { id: "msp-model-list" },
              models.map(function (m) { return React.createElement("option", { key: m, value: m }); })
            )
          );
        }

        var saveDisabled = !!busy || (builtinMode ? (builtinKeyBad || !builtinModel) : (!direct.baseUrl.trim() || !direct.model.trim()));

        var directActions = [
          React.createElement("button", {
            key: "save",
            type: "button",
            className: "msp-btn-primary",
            disabled: saveDisabled,
            onClick: doSaveDirect
          }, busy === "saveDirect" ? t("saving") : t("saveDirect"))
        ];
        if (data.direct && data.direct.active) {
          directActions.push(React.createElement("button", {
            key: "disable",
            type: "button",
            className: "msp-btn",
            disabled: !!busy,
            onClick: doDisableDirect
          }, busy === "disableDirect" ? t("saving") : t("disableDirect")));
        }

        var directSection = React.createElement("div", { className: "msp-section" },
          React.createElement("h3", { className: "msp-section-title" }, t("directSectionTitle")),
          React.createElement("p", { className: "msp-sub" }, data.direct && data.direct.active ? t("directEnabledNote") : t("directInactiveNote")),
          React.createElement("p", { className: "msp-sub" }, t("directDesc")),
          builtinRow,
          baseUrlRow,
          apiKeyRow,
          apiKeyHintEl,
          modelRow,
          React.createElement("div", { className: "msp-actions" }, directActions)
        );

        var promptInfo = data.prompt || {};
        var builtinInfo = promptInfo.builtin || {};
        var directCustomInfo = promptInfo.directCustom || {};

        var builtinPromptBlock = React.createElement("div", { className: "msp-prompt-block" },
          React.createElement("span", { className: "msp-prompt-title" }, t("builtinPromptTitle")),
          React.createElement("p", { className: "msp-sub" }, t("builtinPromptScope")),
          builtinInfo.path
            ? React.createElement("p", { className: "msp-path" }, t("promptFile", { path: builtinInfo.path }))
            : null,
          React.createElement("p", { className: builtinInfo.customized ? "msp-warn" : "msp-sub" },
            builtinInfo.customized ? t("builtinPromptStatusCustom") : t("builtinPromptStatusDefault")),
          React.createElement("textarea", {
            className: "msp-textarea",
            rows: 12,
            spellCheck: false,
            value: builtinPrompt,
            onChange: function (e) { setBuiltinPrompt(e.target.value); setMsg(null); }
          }),
          React.createElement("div", { className: "msp-actions" },
            React.createElement("button", {
              type: "button",
              className: "msp-btn-primary",
              disabled: !!busy || !builtinPrompt.trim(),
              onClick: doSaveBuiltinPrompt
            }, busy === "saveBuiltinPrompt" ? t("saving") : t("saveBuiltinPrompt")),
            React.createElement("button", {
              type: "button",
              className: "msp-btn",
              disabled: !!busy,
              onClick: doRestoreBuiltinPrompt
            }, busy === "restoreBuiltinPrompt" ? t("saving") : t("restoreBuiltinDefault"))
          )
        );

        var directPromptBlock;
        if (!directCustomInfo.configured) {
          directPromptBlock = React.createElement("div", { className: "msp-prompt-block" },
            React.createElement("span", { className: "msp-prompt-title" }, t("directPromptTitle")),
            React.createElement("p", { className: "msp-sub" }, t("directPromptNotConfigured"))
          );
        } else {
          var directPromptEditable = !directCustomInfo.relative;
          var directPromptNote = null;
          if (directCustomInfo.relative) {
            directPromptNote = React.createElement("p", { className: "msp-warn" }, t("directPromptRelative"));
          } else if (directCustomInfo.error) {
            directPromptNote = React.createElement("p", { className: "msp-warn" }, t("directPromptError", { error: directCustomInfo.error }));
          } else if (!directCustomInfo.exists) {
            directPromptNote = React.createElement("p", { className: "msp-warn" }, t("directPromptMissing"));
          }
          directPromptBlock = React.createElement("div", { className: "msp-prompt-block" },
            React.createElement("span", { className: "msp-prompt-title" }, t("directPromptTitle")),
            React.createElement("p", { className: "msp-sub" }, t("directPromptScope")),
            React.createElement("p", { className: "msp-path" }, t("promptFile", { path: directCustomInfo.path || directCustomInfo.rawPath || "" })),
            directPromptNote,
            React.createElement("textarea", {
              className: "msp-textarea",
              rows: 12,
              spellCheck: false,
              disabled: !directPromptEditable,
              value: directPrompt,
              onChange: function (e) { setDirectPrompt(e.target.value); setMsg(null); }
            }),
            directPromptEditable
              ? React.createElement("div", { className: "msp-actions" },
                React.createElement("button", {
                  type: "button",
                  className: "msp-btn-primary",
                  disabled: !!busy || !directPrompt.trim(),
                  onClick: doSaveDirectPrompt
                }, busy === "saveDirectPrompt" ? t("saving") : t("saveDirectPrompt"))
              )
              : null
          );
        }

        var effectiveDirectSource = promptInfo.effective && promptInfo.effective.direct === "direct-custom"
          ? t("sourceDirectCustom")
          : t("sourceBuiltin");
        var effectiveBox = React.createElement("div", { className: "msp-effective" },
          React.createElement("span", null, t("effectivePrefix") + t("effectiveDirect", { source: effectiveDirectSource })),
          React.createElement("span", null, t("effectiveCli"))
        );

        var promptSection = React.createElement("div", { className: "msp-section" },
          React.createElement("h3", { className: "msp-section-title" }, t("promptSectionTitle")),
          React.createElement("p", { className: "msp-sub" }, t("promptSectionDesc")),
          effectiveBox,
          builtinPromptBlock,
          directPromptBlock
        );

        var directPanel = React.createElement("div", { className: "msp-form" },
          directSection,
          promptSection
        );

        var headlessPanel = React.createElement("div", { className: "msp-form" },
          React.createElement("p", { className: "msp-sub" }, t("headlessDesc")),
          groups.length === 0
            ? React.createElement("p", { className: "msp-sub" }, t("noCatalog"))
            : React.createElement(React.Fragment, null,
              React.createElement("div", { className: "msp-row" },
                React.createElement("label", { className: "msp-label" }, t("provider")),
                React.createElement("select", {
                  className: "msp-select",
                  value: headless.provider,
                  onChange: function (e) {
                    var pid = e.target.value;
                    var grp = null;
                    for (var k = 0; k < groups.length; k += 1) if (groups[k].id === pid) { grp = groups[k]; break; }
                    var first = grp && grp.models && grp.models.length ? grp.models[0].id : "";
                    setHeadless({ provider: pid, model: first });
                  }
                },
                  React.createElement("option", { value: "" }, t("providerPh")),
                  groups.map(function (g) { return React.createElement("option", { key: g.id, value: g.id }, g.name || g.id); })
                )
              ),
              React.createElement("div", { className: "msp-row" },
                React.createElement("label", { className: "msp-label" }, t("model")),
                React.createElement("select", {
                  className: "msp-select",
                  value: headless.model,
                  onChange: function (e) { var v = e.target.value; setHeadless(function (s) { return { provider: s.provider, model: v }; }); }
                },
                  React.createElement("option", { value: "" }, t("modelPh2")),
                  headlessModels.map(function (m) { return React.createElement("option", { key: m.id, value: m.id }, m.name || m.id); })
                )
              )
            ),
          data.headless.settingsYamlOverride
            ? React.createElement("p", { className: "msp-warn" }, t("settingsYamlWarn"))
            : null,
          groups.length === 0 ? null : React.createElement("div", { className: "msp-actions" },
            React.createElement("button", {
              type: "button",
              className: "msp-btn-primary",
              disabled: !!busy || !headless.provider || !headless.model,
              onClick: doSaveHeadless
            }, busy === "saveHeadless" ? t("saving") : t("saveHeadless"))
          )
        );

        var msInstalled = Boolean(data.memsearch && data.memsearch.installed);
        var targetRow = React.createElement("div", { className: "msp-row" },
          React.createElement("label", { className: "msp-label" }, t("targetLabel")),
          React.createElement("select", {
            className: "msp-select",
            value: mode,
            onChange: function (e) {
              var v = e.target.value;
              if (v === "direct" && !msInstalled) return;
              setMode(v);
              setMsg(null);
            }
          },
            React.createElement("option", { value: "headless" }, t("targetCli")),
            React.createElement("option", { value: "direct", disabled: !msInstalled }, t("targetMs") + (msInstalled ? "" : t("targetMsUnavailable")))
          )
        );

        return React.createElement("div", { className: "msp-root" },
          React.createElement("h2", { className: "msp-title" }, t("title")),
          React.createElement("p", { className: "msp-sub" }, t("subtitle")),
          React.createElement("div", { className: "msp-card" },
            React.createElement("div", { className: "msp-status-line" },
              React.createElement("span", { className: "msp-card-label" }, t("statusCli")),
              React.createElement("strong", null, statusCliText)
            ),
            React.createElement("div", { className: "msp-status-line" },
              React.createElement("span", { className: "msp-card-label" }, t("statusMs")),
              React.createElement("strong", null, statusMsText)
            )
          ),
          data.configError ? React.createElement("div", { className: "msp-msg is-err" }, "memsearch 配置读取失败：" + data.configError) : null,
          targetRow,
          !msInstalled ? React.createElement("p", { className: "msp-sub" }, t("msNotInstalledHint")) : null,
          msgEl,
          mode === "direct" && msInstalled ? directPanel : headlessPanel,
          React.createElement("p", { className: "msp-sub" }, t("restartHint"))
        );
      };
    }

    return {
      apply: function apply(ctx) {
        var t = createTranslate(ctx);
        try {
          if (ctx && typeof ctx.effect === "function" && typeof document !== "undefined") {
            ctx.effect(function () {
              var style = document.createElement("style");
              style.setAttribute("data-dsh-default-config", "");
              style.textContent = STYLES;
              document.head.appendChild(style);
              return function () { try { style.remove(); } catch (e) { /* ignore */ } };
            }, "dsh-default-config: styles");
          }
        } catch (e) { /* ignore */ }
        try {
          if (ctx && typeof ctx.effect === "function" && ctx.locale && typeof ctx.locale.register === "function") {
            ctx.effect(function () {
              var dispose = ctx.locale.register(ID, DICTS);
              return function () { try { if (typeof dispose === "function") dispose(); } catch (e) { /* ignore */ } };
            }, "dsh-default-config: dictionaries");
          }
        } catch (e) { /* ignore */ }
        var Component = makeComponent(ctx);
        ctx.slots.inject("settings.section", function () {
          return ctx.slots.register({
            name: "settings.section",
            id: "dsh-default-config",
            order: 60,
            label: function () { return t("nav"); },
            locale: ID
          }, Component);
        });
      },
      inject: ["slots", "locale"]
    };
  }
});
