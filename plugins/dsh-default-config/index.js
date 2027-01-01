// @local/dsh-default-config — host side
//
// Settings backend for:
//
//   1. the headless profile's default model (CLI/background tasks). The model
//      is written to ~/.dsh/profiles/headless/cordis.patch.yml
//      (agent-default-model), so it does not change the user's global default
//      model in other profiles. Every `dsh --profile headless` one-shot job
//      uses it (including MemSearch's dsh-headless summarizer/maintenance).
//
//   2. optional direct (custom-llm) summarization for MemSearch only: a
//      lightweight direct API call made by memsearch's summarize.py. Settings
//      are written to ~/.memsearch/config.toml:
//        [plugins.dsh.summarize] provider/model/enabled
//        [llm.providers.memsearch] type/base_url/api_key/model
//      The API key is stored in the local config.toml (plain text).
//
// A DSH restart is required for the memsearch-dsh plugin to re-resolve its
// summarize backend after saving.

import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync, mkdirSync, statSync, unlinkSync } from 'node:fs'
import { homedir } from 'node:os'
import { delimiter, dirname, isAbsolute, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const name = 'dsh-default-config'
export const inject = ['webServer', 'agentDefaultModel', 'modelController']

const API_PATH = '/dsh-default-config/api'
const PROVIDER_NAME = 'memsearch'
const PLUGIN_DIR = dirname(fileURLToPath(import.meta.url))
const BUNDLED_SUMMARIZE_DEFAULT = join(PLUGIN_DIR, 'assets', 'memsearch-summarize.default.txt')
const SCRIPTS = `import sys, json
from memsearch.config import set_config_value
data = json.loads(sys.stdin.read())
for key, value in data.items():
    set_config_value(key, value)
print("ok")
`

function errMsg(error) {
  return error instanceof Error ? error.message : String(error)
}

function dshHome() {
  return process.env.DSH_HOME || join(homedir(), '.dsh')
}

function headlessPatchPath() {
  return join(dshHome(), 'profiles', 'headless', 'cordis.patch.yml')
}

function settingsYamlPath() {
  return join(dshHome(), 'settings.yaml')
}

/**
 * All installed copies of the MemSearch DSH plugin (@zilliz/memsearch-dsh)
 * across DSH home and profiles. Only when at least one exists does configuring
 * the MemSearch defaults make sense.
 */
function memsearchInstalledRoots() {
  const roots = []
  const push = root => {
    if (roots.includes(root)) return
    try {
      if (existsSync(join(root, 'package.json'))) roots.push(root)
    } catch { /* ignore */ }
  }
  if (process.env.DSH_PROFILE) push(join(dshHome(), 'profiles', process.env.DSH_PROFILE, 'node_modules', '@zilliz', 'memsearch-dsh'))
  push(join(dshHome(), 'node_modules', '@zilliz', 'memsearch-dsh'))
  for (const profile of ['desktop', 'web', 'headless']) {
    push(join(dshHome(), 'profiles', profile, 'node_modules', '@zilliz', 'memsearch-dsh'))
  }
  return roots
}

function memsearchInstalled() {
  return memsearchInstalledRoots().length > 0
}

/** Resolve an executable on PATH (Windows PATHEXT aware) or ~/.local/bin. */
function findExecutable(command) {
  const exts = process.platform === 'win32'
    ? (process.env.PATHEXT || '.COM;.EXE;.BAT;.CMD').split(';').filter(Boolean)
    : ['']
  const dirs = (process.env.PATH || '').split(delimiter).filter(Boolean)
  dirs.push(join(homedir(), '.local', 'bin'))
  for (const dir of dirs) {
    const clean = dir.replace(/^"|"$/g, '')
    for (const ext of [''].concat(exts)) {
      const candidate = join(clean, command + ext)
      try {
        if (existsSync(candidate)) return candidate
      } catch { /* try next */ }
    }
  }
  return null
}

/** Run uvx with stdin input and a hard timeout; never rejects. */
function runUvx(args, { input, timeoutMs = 60000 } = {}) {
  return new Promise(resolve => {
    const uvx = findExecutable('uvx')
    if (!uvx) {
      resolve({ code: -1, stdout: '', stderr: 'uvx not found on PATH' })
      return
    }
    const child = spawn(uvx, args, { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] })
    let stdout = ''
    let stderr = ''
    let settled = false
    const finish = result => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve(result)
    }
    const timer = setTimeout(() => {
      try { child.kill() } catch { /* ignore */ }
      finish({ code: -1, stdout, stderr: stderr || 'command timed out' })
    }, timeoutMs)
    child.stdout.setEncoding('utf8').on('data', chunk => { stdout += chunk })
    child.stderr.setEncoding('utf8').on('data', chunk => { stderr += chunk })
    child.on('error', error => finish({ code: -1, stdout, stderr: errMsg(error) }))
    child.on('close', code => finish({ code: code ?? -1, stdout, stderr }))
    try { child.stdin.end(input ?? undefined) } catch { /* ignore */ }
  })
}

function memsearchArgs(...rest) {
  return ['--from', 'memsearch[onnx]', 'memsearch', ...rest]
}

/** Read the raw global memsearch config (~/.memsearch/config.toml) as JSON. */
async function readMemsearchConfig() {
  const res = await runUvx(memsearchArgs('config', 'list', '--global', '--json-output'), { timeoutMs: 30000 })
  if (res.code !== 0) {
    throw new Error((res.stderr || res.stdout || 'memsearch config list failed').trim().slice(0, 400))
  }
  const text = res.stdout.trim()
  if (!text) return {}
  return JSON.parse(text)
}

/** Apply several dotted keys to ~/.memsearch/config.toml in one uvx call. */
async function writeMemsearchConfig(entries) {
  const res = await runUvx(['--from', 'memsearch[onnx]', 'python', '-c', SCRIPTS], {
    input: JSON.stringify(entries),
    timeoutMs: 60000,
  })
  if (res.code !== 0) {
    throw new Error((res.stderr || res.stdout || 'memsearch config write failed').trim().slice(0, 400))
  }
}

// ---------------------------------------------------------------------------
// MemSearch summarize prompt sync
//
// memsearch-dsh reads its own prompts/summarize.txt for both:
//   - dsh-headless summarization (always)
//   - custom-llm direct summarization (unless [prompts] summarize points to a
//     readable custom file, which takes priority)
//
// We allow editing that built-in file from the settings page, but upgrades or
// reinstalls wipe node_modules. The user's edited version is kept in the DSH
// plugin-data directory, a copy of the native default is bundled inside this
// plugin as the restore fallback, and MD5 hashes detect replaced files on load.
// ---------------------------------------------------------------------------

function md5Hex(text) {
  return createHash('md5').update(text, 'utf8').digest('hex')
}

function pluginDataDir() {
  return join(dshHome(), 'plugin-data', 'dsh-default-config')
}

function customPromptPath() {
  return join(pluginDataDir(), 'summarize.custom.txt')
}

function upstreamDefaultPromptPath() {
  return join(pluginDataDir(), 'summarize.upstream-default.txt')
}

function promptStatePath() {
  return join(pluginDataDir(), 'state.json')
}

function readTextFile(file) {
  try {
    if (!existsSync(file) || !statSync(file).isFile()) return null
    return readFileSync(file, 'utf8')
  } catch {
    return null
  }
}

function writeTextFile(file, text) {
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, text, 'utf8')
}

function readPromptState() {
  try {
    const parsed = JSON.parse(readFileSync(promptStatePath(), 'utf8'))
    const hashes = parsed && typeof parsed.appliedHashes === 'object' && parsed.appliedHashes ? parsed.appliedHashes : {}
    return { appliedHashes: { ...hashes } }
  } catch {
    return { appliedHashes: {} }
  }
}

function writePromptState(state) {
  writeTextFile(promptStatePath(), JSON.stringify(state, null, 2) + '\n')
}

function installedPromptPaths() {
  return memsearchInstalledRoots().map(root => join(root, 'prompts', 'summarize.txt'))
}

/**
 * Keep all installed memsearch-dsh summarize.txt files in sync with the user's
 * saved version. When a file differs from what we last applied, it is treated
 * as a fresh upstream default (plugin upgraded/reinstalled): snapshot it as
 * the latest native default, then re-apply the user's custom version if any.
 */
function syncBuiltinPrompt() {
  const promptPaths = installedPromptPaths()
  const custom = readTextFile(customPromptPath())
  const customHash = custom === null ? null : md5Hex(custom)
  const state = readPromptState()
  const hashes = state.appliedHashes
  let changed = false
  let upstreamDefault = null

  for (const promptPath of promptPaths) {
    const current = readTextFile(promptPath)
    const currentHash = current === null ? null : md5Hex(current)
    const expected = hashes[promptPath]

    if (current !== null && expected && currentHash === expected) continue

    // Content that is neither our custom version nor what we last applied is
    // a newly installed/upgraded upstream default: snapshot it before anything
    // overwrites it.
    if (current !== null && (customHash === null || currentHash !== customHash)) {
      if (upstreamDefault === null || current !== upstreamDefault) {
        const knownDefault = readTextFile(upstreamDefaultPromptPath())
        if (current !== knownDefault) writeTextFile(upstreamDefaultPromptPath(), current)
        upstreamDefault = current
      }
    }

    if (custom !== null) {
      writeTextFile(promptPath, custom)
      hashes[promptPath] = customHash
      changed = true
    } else if (current !== null) {
      hashes[promptPath] = currentHash
      changed = true
    } else {
      const bundled = readTextFile(BUNDLED_SUMMARIZE_DEFAULT)
      if (bundled !== null) {
        writeTextFile(promptPath, bundled)
        hashes[promptPath] = md5Hex(bundled)
        const knownDefault = readTextFile(upstreamDefaultPromptPath())
        if (knownDefault === null) writeTextFile(upstreamDefaultPromptPath(), bundled)
        changed = true
      }
    }
  }

  if (changed) writePromptState({ appliedHashes: hashes })
  return { promptPaths, custom, customHash }
}

function applyCustomBuiltinPrompt(text) {
  const customHash = md5Hex(text)
  writeTextFile(customPromptPath(), text)
  const promptPaths = installedPromptPaths()
  const hashes = {}
  for (const promptPath of promptPaths) {
    writeTextFile(promptPath, text)
    hashes[promptPath] = customHash
  }
  writePromptState({ appliedHashes: hashes })
}

function restoreBuiltinPromptDefault() {
  // Let sync capture any freshly upgraded upstream default first.
  syncBuiltinPrompt()
  const defaultText = readTextFile(upstreamDefaultPromptPath())
    ?? readTextFile(BUNDLED_SUMMARIZE_DEFAULT)
  if (defaultText === null) throw new Error('找不到 MemSearch 原生默认提示词备份，无法恢复默认。')
  try { unlinkSync(customPromptPath()) } catch { /* already absent */ }
  const defaultHash = md5Hex(defaultText)
  const promptPaths = installedPromptPaths()
  const hashes = {}
  for (const promptPath of promptPaths) {
    writeTextFile(promptPath, defaultText)
    hashes[promptPath] = defaultHash
  }
  writeTextFile(upstreamDefaultPromptPath(), defaultText)
  writePromptState({ appliedHashes: hashes })
  return defaultText
}

/** Inspect the `[prompts] summarize` file path configured in memsearch config. */
function inspectDirectPrompt(rawValue) {
  const raw = String(rawValue || '').trim()
  const out = {
    configured: Boolean(raw),
    rawPath: raw,
    path: '',
    relative: false,
    exists: false,
    content: '',
    error: null,
  }
  if (!raw) return out
  let expanded = raw
  if (expanded === '~') expanded = homedir()
  else if (/^~[\\/]/.test(expanded)) expanded = join(homedir(), expanded.slice(2))
  out.path = expanded
  if (!isAbsolute(expanded)) {
    out.relative = true
    return out
  }
  try {
    if (existsSync(expanded)) {
      if (statSync(expanded).isFile()) {
        out.exists = true
        out.content = readFileSync(expanded, 'utf8')
      } else {
        out.error = '路径不是文件'
      }
    }
  } catch (error) {
    out.error = errMsg(error)
  }
  return out
}

function buildPromptState(cfg) {
  const { promptPaths, custom } = syncBuiltinPrompt()
  const firstPromptPath = promptPaths[0] || ''
  const installedContent = firstPromptPath ? readTextFile(firstPromptPath) : null
  const bundledDefault = readTextFile(BUNDLED_SUMMARIZE_DEFAULT)
  const upstreamDefault = readTextFile(upstreamDefaultPromptPath())
  const directCustom = inspectDirectPrompt(cfg?.prompts?.summarize)
  const directUsesCustom = Boolean(directCustom.configured && !directCustom.relative && directCustom.exists)
  return {
    builtin: {
      installed: promptPaths.length > 0,
      path: firstPromptPath,
      content: installedContent ?? custom ?? upstreamDefault ?? bundledDefault ?? '',
      customized: custom !== null,
      hasUpstreamDefaultBackup: upstreamDefault !== null,
      bundledDefaultPath: BUNDLED_SUMMARIZE_DEFAULT,
    },
    directCustom,
    effective: {
      direct: directUsesCustom ? 'direct-custom' : 'builtin',
      cli: 'builtin',
    },
  }
}

// ---------------------------------------------------------------------------
// headless profile patch: agent-default-model
// ---------------------------------------------------------------------------

function yamlScalar(value) {
  return JSON.stringify(String(value))
}

/** Locate the `- id: agent-default-model` block in a patch YAML. */
function findAgentDefaultBlock(lines) {
  for (let i = 0; i < lines.length; i += 1) {
    if (/^-\s+id:\s*["']?agent-default-model["']?\s*$/.test(lines[i].trimEnd())) {
      let end = lines.length
      for (let j = i + 1; j < lines.length; j += 1) {
        if (/^-\s/.test(lines[j])) { end = j; break }
      }
      return { start: i, end }
    }
  }
  return null
}

function readHeadlessModel() {
  const file = headlessPatchPath()
  try {
    const lines = readFileSync(file, 'utf8').split(/\r?\n/)
    const block = findAgentDefaultBlock(lines)
    if (!block) return null
    let provider = ''
    let model = ''
    for (let i = block.start; i < block.end; i += 1) {
      const m = /^(\s+)(provider|model):\s*(.*?)\s*$/.exec(lines[i])
      if (!m) continue
      let value = m[3].replace(/\s+#.*$/, '').trim()
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1)
      }
      if (m[2] === 'provider') provider = value
      else model = value
    }
    return { provider, model }
  } catch {
    return null
  }
}

function writeHeadlessModel(provider, model) {
  const file = headlessPatchPath()
  let text = ''
  try { text = readFileSync(file, 'utf8') } catch { /* create new */ }
  const eol = text.includes('\r\n') ? '\r\n' : '\n'
  const lines = text ? text.split(/\r?\n/) : []
  const block = findAgentDefaultBlock(lines)
  const providerLine = `    provider: ${yamlScalar(provider)}`
  const modelLine = `    model: ${yamlScalar(model)}`
  if (block) {
    let sawProvider = false
    let sawModel = false
    for (let i = block.start; i < block.end; i += 1) {
      const m = /^(\s+)(provider|model):/.exec(lines[i])
      if (!m) continue
      if (m[2] === 'provider') { lines[i] = `${m[1]}provider: ${yamlScalar(provider)}`; sawProvider = true }
      else { lines[i] = `${m[1]}model: ${yamlScalar(model)}`; sawModel = true }
    }
    if (!sawProvider || !sawModel) {
      // insert missing keys right after the `config:` line inside the block
      let insertAt = block.start + 1
      for (let i = block.start + 1; i < block.end; i += 1) {
        if (/^\s+config:\s*$/.test(lines[i])) { insertAt = i + 1; break }
      }
      const extra = []
      if (!sawProvider) extra.push(providerLine)
      if (!sawModel) extra.push(modelLine)
      lines.splice(insertAt, 0, ...extra)
    }
  } else {
    if (lines.length && lines[lines.length - 1] !== '') lines.push('')
    lines.push('- id: agent-default-model', '  config:', providerLine, modelLine, '')
  }
  if (!existsSync(dirname(file))) mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, lines.join(eol), 'utf8')
}

function settingsYamlOverridesAgentDefault() {
  try {
    const text = readFileSync(settingsYamlPath(), 'utf8')
    return /^agent-default-model\s*:/m.test(text)
  } catch {
    return false
  }
}

// ---------------------------------------------------------------------------
// DSH built-in (llm-pi-ai) providers — only openai-completions can be used by
// memsearch's direct backend, which calls POST {baseURL}/chat/completions.
// Keys are never sent to the browser: the host resolves the provider's
// apiKeyEnv through DSH's credential seam only when saving.
// ---------------------------------------------------------------------------

function leadingSpaces(line) {
  const m = /^(\s*)/.exec(line)
  return m ? m[1].length : 0
}

function unquoteYamlScalar(raw) {
  let value = String(raw || '').trim().replace(/\s+#.*$/, '')
  if (value.length >= 2 && ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'")))) {
    value = value.slice(1, -1)
  }
  return value
}

function findPatchBlock(lines, id) {
  const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const re = new RegExp(`^-\\s+id:\\s*["']?${escaped}["']?\\s*$`)
  for (let i = 0; i < lines.length; i += 1) {
    if (!re.test(lines[i].trimEnd())) continue
    let end = lines.length
    for (let j = i + 1; j < lines.length; j += 1) {
      if (/^-\s/.test(lines[j])) { end = j; break }
    }
    return { start: i, end }
  }
  return null
}

/** Parse `llm-pi-ai.config.providers` from the desktop profile patch (indentation based). */
function parseLlmProviders(lines, block) {
  const providers = []
  let providersLine = -1
  for (let i = block.start + 1; i < block.end; i += 1) {
    if (/^\s+providers:\s*$/.test(lines[i])) { providersLine = i; break }
  }
  if (providersLine < 0) return providers
  const providersIndent = leadingSpaces(lines[providersLine])
  let providerIndent = -1
  let keyIndent = -1
  let inModels = false
  let modelListIndent = -1
  let cur = null
  let curModel = null

  const flushModel = () => {
    if (cur && curModel) {
      if (curModel.id) cur.models.push(curModel)
      curModel = null
    }
  }
  const startModel = (rest) => {
    flushModel()
    curModel = { id: '', name: '' }
    const fm = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(rest)
    if (fm && (fm[1] === 'id' || fm[1] === 'name')) {
      if (fm[1] === 'id') curModel.id = unquoteYamlScalar(fm[2])
      else curModel.name = unquoteYamlScalar(fm[2])
    } else if (rest) {
      const v = unquoteYamlScalar(rest)
      curModel.id = v
      curModel.name = v
    }
  }
  const readModelField = (trimmed) => {
    if (!curModel) return
    const fm = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(trimmed)
    if (!fm) return
    if (fm[1] === 'id') curModel.id = unquoteYamlScalar(fm[2])
    else if (fm[1] === 'name') curModel.name = unquoteYamlScalar(fm[2])
  }

  for (let i = providersLine + 1; i < block.end; i += 1) {
    const raw = lines[i]
    if (!raw.trim() || /^\s*#/.test(raw)) continue
    const indent = leadingSpaces(raw)
    if (indent <= providersIndent) break
    if (providerIndent < 0) providerIndent = indent
    const trimmed = raw.trim()

    if (indent === providerIndent) {
      flushModel()
      inModels = false
      keyIndent = -1
      modelListIndent = -1
      const m = /^([^:#]+):\s*$/.exec(trimmed)
      if (m) {
        cur = { id: unquoteYamlScalar(m[1]), api: '', baseURL: '', displayName: '', apiKeyEnv: '', models: [] }
        providers.push(cur)
      } else {
        cur = null
      }
      continue
    }
    if (!cur) continue
    if (keyIndent < 0) keyIndent = indent

    if (indent === keyIndent) {
      // YAML allows the list dash at the same indent as its `models:` key.
      if (trimmed.startsWith('-') && inModels) {
        if (modelListIndent < 0) modelListIndent = indent
        startModel(trimmed.replace(/^-\s*/, ''))
        continue
      }
      flushModel()
      inModels = false
      modelListIndent = -1
      const fm = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(trimmed)
      if (!fm) continue
      const key = fm[1]
      const value = fm[2].trim()
      if (key === 'models') { inModels = true; continue }
      if (key === 'apiKeyEnv') cur.apiKeyEnv = unquoteYamlScalar(value)
      else if (key === 'baseURL') cur.baseURL = unquoteYamlScalar(value)
      else if (key === 'displayName') cur.displayName = unquoteYamlScalar(value)
      else if (key === 'api') cur.api = unquoteYamlScalar(value)
      continue
    }
    if (!inModels || indent <= keyIndent) continue
    if (modelListIndent < 0) modelListIndent = indent
    if (indent === modelListIndent && trimmed.startsWith('-')) startModel(trimmed.replace(/^-\s*/, ''))
    else if (indent > modelListIndent) readModelField(trimmed)
  }
  flushModel()
  return providers.map(p => ({
    id: p.id,
    api: p.api,
    baseURL: p.baseURL,
    displayName: p.displayName || p.id,
    apiKeyEnv: p.apiKeyEnv,
    models: p.models.map(m => ({ id: m.id, name: m.name || m.id })),
  }))
}

function profilePatchCandidates() {
  const names = []
  if (process.env.DSH_PROFILE) names.push(process.env.DSH_PROFILE)
  for (const n of ['desktop', 'web']) if (!names.includes(n)) names.push(n)
  return names.map(n => join(dshHome(), 'profiles', n, 'cordis.patch.yml'))
}

function readLlmProviders() {
  for (const file of profilePatchCandidates()) {
    let text
    try { text = readFileSync(file, 'utf8') } catch { continue }
    const lines = text.split(/\r?\n/)
    const block = findPatchBlock(lines, 'llm-pi-ai')
    if (!block) continue
    const providers = parseLlmProviders(lines, block)
    if (providers.length) return providers
  }
  return []
}

function getCredentialsService(ctx) {
  try {
    if (typeof ctx.get === 'function') {
      const svc = ctx.get('credentials')
      if (svc) return svc
    }
    return ctx.credentials || null
  } catch {
    return null
  }
}

async function listChatBuiltinProviders(ctx) {
  const providers = readLlmProviders().filter(p => p.api === 'openai-completions' && p.baseURL)
  const creds = getCredentialsService(ctx)
  const out = []
  for (const p of providers) {
    let keyConfigured = false
    if (p.apiKeyEnv && creds && typeof creds.describe === 'function') {
      try {
        const info = await creds.describe(p.apiKeyEnv)
        keyConfigured = Boolean(info && info.configured)
      } catch { /* treat as not configured */ }
    }
    out.push({
      id: p.id,
      name: p.displayName,
      baseUrl: p.baseURL,
      apiKeyEnv: p.apiKeyEnv,
      keyConfigured,
      models: p.models,
    })
  }
  return out
}

async function resolveProviderKey(ctx, provider) {
  const label = provider.displayName || provider.id
  if (!provider.apiKeyEnv) {
    throw new Error(`Provider「${label}」未配置 apiKeyEnv，无法从 DSH 凭据中读取 Key；请改用手动填写。`)
  }
  const creds = getCredentialsService(ctx)
  if (!creds || typeof creds.resolve !== 'function') {
    throw new Error('DSH 凭据服务不可用，无法读取内置 Provider 的 Key；请改用手动填写。')
  }
  let hit = null
  try { hit = await creds.resolve(provider.apiKeyEnv) } catch (error) {
    throw new Error(`读取 DSH 凭据 ${provider.apiKeyEnv} 失败：${errMsg(error)}`)
  }
  const value = hit && hit.value ? String(hit.value).trim() : ''
  if (!value) {
    throw new Error(`DSH 凭据中没有 ${provider.apiKeyEnv} 的值，请先在模型设置中配置该 Provider 的 Key，或改用手动填写。`)
  }
  return value
}

// ---------------------------------------------------------------------------
// Model list fetch (OpenAI-compatible /models)
// ---------------------------------------------------------------------------

function normalizeBaseUrl(value) {
  const base = String(value || '').trim().replace(/\/+$/, '')
  if (!/^https?:\/\//i.test(base)) throw new Error('Base URL 需以 http:// 或 https:// 开头')
  return base
}

async function fetchModelList({ baseUrl, apiKey }) {
  const base = normalizeBaseUrl(baseUrl)
  const headers = { accept: 'application/json' }
  const key = String(apiKey || '').trim()
  if (key) headers.authorization = `Bearer ${key}`
  let res
  try {
    res = await fetch(`${base}/models`, { headers, signal: AbortSignal.timeout(20000) })
  } catch (error) {
    throw new Error(`请求 ${base}/models 失败：${errMsg(error)}`)
  }
  const text = await res.text()
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}：${text.slice(0, 240)}`)
  }
  let json
  try { json = JSON.parse(text) } catch { throw new Error(`接口返回的不是 JSON：${text.slice(0, 120)}`) }
  const raw = Array.isArray(json) ? json
    : Array.isArray(json?.data) ? json.data
    : Array.isArray(json?.models) ? json.models
    : []
  const ids = []
  for (const item of raw) {
    let id = typeof item === 'string' ? item : (item?.id || item?.name || item?.model || '')
    if (!id) continue
    id = String(id).replace(/^models\//, '')
    if (!ids.includes(id)) ids.push(id)
  }
  ids.sort((a, b) => a.localeCompare(b))
  return ids
}

// ---------------------------------------------------------------------------
// HTTP handler
// ---------------------------------------------------------------------------

function sendJson(res, status, payload) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(payload))
}

function readBody(req) {
  return new Promise(resolve => {
    const chunks = []
    req.on('data', chunk => chunks.push(chunk))
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', () => resolve(''))
  })
}

export function apply(ctx, config = {}) {
  const webServer = ctx.webServer
  const agentDefaultModel = ctx.agentDefaultModel
  const modelController = ctx.modelController

  async function buildState() {
    const msInstalled = memsearchInstalled()
    let cfg = {}
    let configError = null
    if (msInstalled) {
      try { cfg = await readMemsearchConfig() } catch (error) { configError = errMsg(error) }
    }
    let prompt = null
    try { prompt = buildPromptState(cfg) } catch (error) { configError = configError || errMsg(error) }

    const summarize = cfg?.plugins?.dsh?.summarize || {}
    const provider = cfg?.llm?.providers?.[PROVIDER_NAME] || {}

    let catalog = { default: null, groups: [] }
    try {
      const cat = await modelController.catalog()
      catalog = {
        default: cat.default || null,
        groups: (cat.groups || []).map(g => ({
          id: g.id,
          name: g.name,
          models: (g.models || []).map(m => ({ id: m.id, name: m.name })),
        })),
      }
    } catch { /* catalog is optional for the direct tab */ }

    let selection = null
    try { selection = agentDefaultModel.currentSelection?.() || null } catch { /* ignore */ }

    let builtinProviders = []
    if (msInstalled) {
      try { builtinProviders = await listChatBuiltinProviders(ctx) } catch { builtinProviders = [] }
    }

    const headlessPatch = readHeadlessModel()
    const directActive = Boolean(summarize.provider) && summarize.enabled !== false
    const directModel = summarize.model || provider.model || ''

    // 回显“内置模型”模式：只有 Base URL、模型、Key 都与某个内置 Chat Provider
    // 完全一致时才认为当前直连配置是从内置模型保存的（避免把手填配置误认成内置）。
    let matchedBuiltin = null
    if (summarize.provider === PROVIDER_NAME) {
      const savedBase = String(provider.base_url || '').trim().replace(/\/+$/, '')
      const savedKey = String(provider.api_key || '').trim()
      if (savedBase && savedKey) {
        for (const bp of builtinProviders) {
          if (String(bp.baseUrl || '').trim().replace(/\/+$/, '') !== savedBase) continue
          if (!(bp.models || []).some(m => m.id === directModel)) continue
          let builtinKey = ''
          try {
            builtinKey = await resolveProviderKey(ctx, { id: bp.id, displayName: bp.name, apiKeyEnv: bp.apiKeyEnv })
          } catch { builtinKey = '' }
          if (builtinKey && builtinKey === savedKey) {
            matchedBuiltin = { id: bp.id, model: directModel }
            break
          }
        }
      }
    }

    return {
      ok: true,
      configError,
      providerName: PROVIDER_NAME,
      configPath: join(homedir(), '.memsearch', 'config.toml'),
      memsearch: { installed: msInstalled },
      prompt,
      headlessPatchPath: headlessPatchPath(),
      activeMode: directActive ? 'direct' : 'headless',
      direct: {
        provider: summarize.provider || '',
        model: directModel,
        enabled: summarize.enabled !== false,
        active: directActive,
        baseUrl: provider.base_url || '',
        apiKey: provider.api_key || '',
        type: provider.type || 'openai',
        matchedBuiltin,
      },
      headless: {
        provider: headlessPatch?.provider || '',
        model: headlessPatch?.model || '',
        selection,
        settingsYamlOverride: settingsYamlOverridesAgentDefault(),
      },
      builtin: {
        providers: builtinProviders,
      },
      catalog,
    }
  }

  async function saveDirect(params) {
    if (!memsearchInstalled()) {
      throw new Error('未检测到 MemSearch 插件（@zilliz/memsearch-dsh），请先安装后再配置直连摘要。')
    }
    let baseUrl
    let model
    let apiKey
    let note
    const builtinId = String(params.builtinProvider || '').trim()
    if (builtinId) {
      const provider = readLlmProviders().find(p => p.id === builtinId)
      if (!provider) throw new Error(`未在 DSH 配置中找到内置 Provider：${builtinId}`)
      if (provider.api !== 'openai-completions') {
        throw new Error(`Provider「${provider.displayName || provider.id}」使用 ${provider.api || '未知'} 协议，直连仅支持 openai-completions`)
      }
      baseUrl = normalizeBaseUrl(provider.baseURL)
      model = String(params.model || '').trim()
      if (!model) throw new Error('请选择模型')
      if (provider.models.length && !provider.models.some(m => m.id === model)) {
        throw new Error(`模型 ${model} 不在 Provider「${provider.displayName || provider.id}」的模型列表中`)
      }
      apiKey = await resolveProviderKey(ctx, provider)
      note = `已保存直连配置：内置 ${provider.displayName || provider.id} · ${model}（Key 取自 DSH 凭据 ${provider.apiKeyEnv}）。`
    } else {
      baseUrl = normalizeBaseUrl(params.baseUrl)
      model = String(params.model || '').trim()
      if (!model) throw new Error('请填写或选择模型')
      apiKey = String(params.apiKey || '').trim()
      note = '已保存直连 API 配置。'
    }
    const entries = {
      'plugins.dsh.summarize.enabled': 'true',
      'plugins.dsh.summarize.provider': PROVIDER_NAME,
      'plugins.dsh.summarize.model': model,
      [`llm.providers.${PROVIDER_NAME}.type`]: 'openai',
      [`llm.providers.${PROVIDER_NAME}.base_url`]: baseUrl,
      [`llm.providers.${PROVIDER_NAME}.model`]: model,
      [`llm.providers.${PROVIDER_NAME}.api_key`]: apiKey,
    }
    await writeMemsearchConfig(entries)
    return { ok: true, note }
  }

  async function saveHeadless(params) {
    const prov = String(params.provider || '').trim()
    const model = String(params.model || '').trim()
    if (!prov || !model) throw new Error('请选择 Provider 和 Model')
    writeHeadlessModel(prov, model)
    // Do not touch MemSearch's direct summarization switch here: CLI background
    // default model and MemSearch defaults are independent responsibilities.
    return {
      ok: true,
      note: '已保存 CLI 后台默认模型（headless profile）。',
    }
  }

  async function disableDirect() {
    if (!memsearchInstalled()) {
      throw new Error('未检测到 MemSearch 插件（@zilliz/memsearch-dsh），无法停用直连摘要。')
    }
    await writeMemsearchConfig({ 'plugins.dsh.summarize.enabled': 'false' })
    return {
      ok: true,
      note: '已停用直连摘要，MemSearch 摘要将跟随 CLI 后台默认模型（headless）。',
    }
  }

  async function saveBuiltinPrompt(params) {
    if (!memsearchInstalled()) {
      throw new Error('未检测到 MemSearch 插件（@zilliz/memsearch-dsh），无法保存内置摘要提示词。')
    }
    const text = String(params.text ?? '')
    if (!text.trim()) throw new Error('提示词不能为空')
    // Capture any freshly installed upstream default before overwriting.
    syncBuiltinPrompt()
    applyCustomBuiltinPrompt(text)
    return {
      ok: true,
      note: '已保存内置摘要提示词：CLI 后台摘要和未配置专用提示词的直连摘要都会使用它。',
    }
  }

  async function restoreBuiltinPrompt() {
    if (!memsearchInstalled()) {
      throw new Error('未检测到 MemSearch 插件（@zilliz/memsearch-dsh），无法恢复内置摘要提示词。')
    }
    restoreBuiltinPromptDefault()
    return {
      ok: true,
      note: '已恢复为 MemSearch 原生默认摘要提示词。',
    }
  }

  async function saveDirectPrompt(params) {
    if (!memsearchInstalled()) {
      throw new Error('未检测到 MemSearch 插件（@zilliz/memsearch-dsh），无法保存直连专用提示词。')
    }
    const text = String(params.text ?? '')
    if (!text.trim()) throw new Error('提示词不能为空')
    let cfg
    try { cfg = await readMemsearchConfig() } catch (error) {
      throw new Error(`读取 memsearch 配置失败：${errMsg(error)}`)
    }
    const info = inspectDirectPrompt(cfg?.prompts?.summarize)
    if (!info.configured) {
      throw new Error('未配置直连专用提示词路径（[prompts] summarize），请先在 ~/.memsearch/config.toml 中配置文件路径。')
    }
    if (info.relative) {
      throw new Error('直连专用提示词使用相对路径，设置页无法安全定位该文件；请改为绝对路径后再保存。')
    }
    writeTextFile(info.path, text)
    return {
      ok: true,
      note: '已保存直连专用提示词，仅对 MemSearch 直连摘要生效。',
    }
  }

  async function handler(req, res) {
    if (req.method !== 'POST') {
      sendJson(res, 405, { ok: false, message: 'POST only' })
      return
    }
    let body = {}
    try {
      const raw = await readBody(req)
      if (raw) body = JSON.parse(raw)
    } catch {
      sendJson(res, 400, { ok: false, message: 'invalid JSON body' })
      return
    }
    const method = body.method || ''
    const params = body.params || {}
    try {
      let result
      switch (method) {
        case 'state':
          result = await buildState()
          break
        case 'catalog': {
          const cat = await modelController.catalog()
          result = {
            ok: true,
            default: cat.default || null,
            groups: (cat.groups || []).map(g => ({
              id: g.id,
              name: g.name,
              models: (g.models || []).map(m => ({ id: m.id, name: m.name })),
            })),
          }
          break
        }
        case 'current': {
          let selection = null
          try { selection = agentDefaultModel.currentSelection?.() || null } catch { /* ignore */ }
          result = { ok: true, selection }
          break
        }
        case 'fetchModels': {
          const models = await fetchModelList({ baseUrl: params.baseUrl, apiKey: params.apiKey })
          result = { ok: true, models }
          break
        }
        case 'saveDirect':
          result = await saveDirect(params)
          break
        case 'saveHeadless':
          result = await saveHeadless(params)
          break
        case 'disableDirect':
          result = await disableDirect()
          break
        case 'saveBuiltinPrompt':
          result = await saveBuiltinPrompt(params)
          break
        case 'restoreBuiltinPrompt':
          result = await restoreBuiltinPrompt()
          break
        case 'saveDirectPrompt':
          result = await saveDirectPrompt(params)
          break
        default:
          sendJson(res, 400, { ok: false, message: `unknown method: ${method}` })
          return
      }
      sendJson(res, 200, result)
    } catch (error) {
      sendJson(res, 500, { ok: false, message: errMsg(error) })
    }
  }

  if (!webServer || typeof webServer.register !== 'function') {
    ctx.logger?.warn?.('[dsh-default-config] webServer is unavailable; settings API not mounted')
    return
  }
  // Restore a saved built-in prompt immediately after a memsearch-dsh upgrade
  // or reinstall replaced its prompts/summarize.txt, even if the settings page
  // is never opened in this DSH run.
  try { syncBuiltinPrompt() } catch (error) {
    ctx.logger?.warn?.(`[dsh-default-config] prompt sync failed: ${errMsg(error)}`)
  }
  const register = () => webServer.register({ kind: 'prefix', path: API_PATH, handler })
  if (typeof ctx.effect === 'function') {
    ctx.effect(register, 'dsh-default-config: api routes')
  } else {
    register()
  }
}
