#!/usr/bin/env node
/**
 * dsh-doc-boot: locate the installed DeepSeek Harness (DSH) app.asar, extract
 * the bundled dsh-doc skill for the *currently installed* version into a temp
 * cache, and print the path to its SKILL.md.
 *
 * Zero dependencies. Node >= 18. No install path is hard-coded.
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import crypto from 'node:crypto'
import { execFileSync } from 'node:child_process'

const IS_WIN = process.platform === 'win32'
const IS_MAC = process.platform === 'darwin'
const SKILL_ENTRY_RE = /(?:^|\/)skills\/dsh-doc\/SKILL\.md$/
const CLI_PKG_RE = /(?:^|\/)@deepseek-ai\/dsh\/package\.json$/

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------
const USAGE = `Usage: node dsh-doc-boot.mjs [command] [options]

Commands:
  get (default)              Locate DSH, extract bundled dsh-doc, print SKILL.md path
  locate                     Show the detected DSH app.asar and skill entry
  list <regex> [regex...]    List archive paths matching any regex
  read <archive-path>        Print one archived file to stdout
  extract <prefix> <outDir>  Extract a directory subtree from the archive

Options:
  --asar <path>              Explicit app.asar (or DSH install dir/exe) override
  --force                    Re-extract the cached dsh-doc skill
  --json                     Machine-readable output
  --verbose                  Show discovery details and other candidates
  -h, --help                 Show this help

Environment overrides: DSH_ASAR, DSH_INSTALL_ROOT, DSH_INSTALL_DIR
Explicit overrides (--asar / DSH_ASAR / DSH_INSTALL_ROOT / DSH_INSTALL_DIR) are
authoritative: if they do not resolve to a valid DSH archive, the script fails
instead of silently falling back to auto-detection.
`

const args = process.argv.slice(2)
let command = null
let asarOverride = process.env.DSH_ASAR || null
let jsonOut = false
let force = false
let verbose = false
const positional = []

for (let i = 0; i < args.length; i++) {
  const a = args[i]
  if (a === '-h' || a === '--help' || a === 'help') {
    process.stdout.write(USAGE)
    process.exit(0)
  } else if (a === '--json') {
    jsonOut = true
  } else if (a === '--force' || a === '--refresh') {
    force = true
  } else if (a === '--verbose' || a === '-v') {
    verbose = true
  } else if (a === '--asar') {
    const v = args[++i]
    if (!v) fail('--asar requires a path')
    asarOverride = v
  } else if (a.startsWith('--asar=')) {
    asarOverride = a.slice('--asar='.length)
  } else if (a.startsWith('-')) {
    fail(`unknown option: ${a}`)
  } else if (command === null) {
    command = a
  } else {
    positional.push(a)
  }
}
if (command === null) command = 'get'
if (!['get', 'locate', 'list', 'read', 'extract'].includes(command)) {
  fail(`unknown command: ${command}\n\n${USAGE}`)
}

function fail(message, code = 1) {
  process.stderr.write(`dsh-doc-boot: ${message}\n`)
  process.exit(code)
}

function log(message) {
  process.stderr.write(`dsh-doc-boot: ${message}\n`)
}

function uniq(list, keyOf = x => x) {
  const seen = new Set()
  const out = []
  for (const item of list) {
    const key = IS_WIN ? keyOf(item).toLowerCase() : keyOf(item)
    if (seen.has(key)) continue
    seen.add(key)
    out.push(item)
  }
  return out
}

// ---------------------------------------------------------------------------
// Minimal ASAR reader (header + on-demand file reads)
// ---------------------------------------------------------------------------
class AsarArchive {
  constructor(file) {
    this.file = path.resolve(file)
    this.fd = fs.openSync(this.file, 'r')
    try {
      const head = Buffer.alloc(16)
      if (fs.readSync(this.fd, head, 0, 16, 0) < 16) throw new Error('file too small to be an ASAR archive')
      const headerSize = head.readUInt32LE(4)
      const jsonSize = head.readUInt32LE(12)
      if (!headerSize || !jsonSize || jsonSize > 256 * 1024 * 1024) throw new Error('invalid ASAR header')
      const jsonBuf = Buffer.alloc(jsonSize)
      fs.readSync(this.fd, jsonBuf, 0, jsonSize, 16)
      const header = JSON.parse(jsonBuf.toString('utf8'))
      this.baseOffset = 8 + headerSize
      this.entries = new Map()
      const walk = (node, prefix) => {
        if (node && node.files) {
          for (const [name, child] of Object.entries(node.files)) {
            walk(child, prefix ? `${prefix}/${name}` : name)
          }
          return
        }
        this.entries.set(prefix, {
          size: node.size === undefined ? 0 : Number(node.size),
          offset: node.offset === undefined ? null : Number(node.offset),
          unpacked: node.unpacked === true,
          link: typeof node.link === 'string' ? node.link : null,
        })
      }
      walk(header, '')
    } catch (error) {
      this.close()
      throw error
    }
  }

  list(re) {
    const out = []
    for (const [name, entry] of this.entries) {
      if (entry.link !== null) continue
      if (!re || re.test(name)) out.push(name)
    }
    return out.sort()
  }

  has(name) {
    return this.entries.has(name)
  }

  read(name) {
    const entry = this.entries.get(name.replace(/\\/g, '/'))
    if (!entry) throw new Error(`not found in archive: ${name}`)
    if (entry.link !== null) throw new Error(`archive symlink not followed: ${name}`)
    if (entry.unpacked || entry.offset === null) {
      return fs.readFileSync(path.join(`${this.file}.unpacked`, ...name.split('/')))
    }
    const buf = Buffer.alloc(entry.size)
    if (entry.size > 0) {
      const read = fs.readSync(this.fd, buf, 0, entry.size, this.baseOffset + entry.offset)
      if (read !== entry.size) throw new Error(`short read for ${name}`)
    }
    return buf
  }

  readText(name) {
    return this.read(name).toString('utf8')
  }

  close() {
    if (this.fd !== undefined) {
      try { fs.closeSync(this.fd) } catch {}
      this.fd = undefined
    }
  }
}

// ---------------------------------------------------------------------------
// Installation discovery
// ---------------------------------------------------------------------------
function fileIfExists(p) {
  try {
    return fs.statSync(p).isFile() ? path.resolve(p) : null
  } catch {
    return null
  }
}

function walkUpAsar(startDir, depth = 12) {
  const out = []
  let dir = path.resolve(startDir)
  for (let i = 0; i < depth; i++) {
    for (const rel of ['resources/app.asar', 'app.asar']) {
      const hit = fileIfExists(path.join(dir, ...rel.split('/')))
      if (hit) out.push(hit)
    }
    const parent = path.dirname(dir)
    if (parent === dir) break
    dir = parent
  }
  return out
}

/** Turn any location hint (asar path, exe, cmd, install dir, registry string) into candidate asar files. */
function candidatesFromLocation(rawValue) {
  if (!rawValue) return []
  let raw = String(rawValue).trim()
  if (!raw) return []
  // Handle registry strings such as `"C:\...\app.exe" /quiet`,0
  raw = raw.replace(/,\s*-?\d+\s*$/, '')
  if (raw.startsWith('"')) {
    const end = raw.indexOf('"', 1)
    if (end > 0) raw = raw.slice(1, end)
  } else {
    raw = raw.replace(/"+$/, '')
    const lower = raw.toLowerCase()
    for (const ext of ['.exe', '.cmd', '.bat', '.lnk']) {
      const idx = lower.indexOf(ext)
      if (idx !== -1 && lower.indexOf('.asar') === -1) {
        raw = raw.slice(0, idx + ext.length)
        break
      }
    }
  }

  const out = []
  const asarIdx = raw.toLowerCase().indexOf('.asar')
  if (asarIdx !== -1) {
    const direct = fileIfExists(raw.slice(0, asarIdx + 5))
    if (direct) out.push(direct)
  }
  let dir = raw
  try {
    if (fs.statSync(dir).isFile()) dir = path.dirname(dir)
  } catch {
    // Not an existing path: could still be an install dir or argument-bearing string.
    const exeIdx = raw.toLowerCase().indexOf('.exe')
    if (exeIdx !== -1) dir = path.dirname(raw.slice(0, exeIdx + 4))
  }
  if (dir && path.isAbsolute(dir)) out.push(...walkUpAsar(dir))
  return uniq(out)
}

function runPowerShell(script, timeout = 15000) {
  try {
    return execFileSync('powershell.exe', [
      '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script,
    ], { encoding: 'utf8', timeout, windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] })
  } catch {
    return ''
  }
}

function windowsLocationHints() {
  const hints = []
  const ps = `
$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Get-CimInstance Win32_Process -Filter "Name='DeepSeek Harness.exe'" | ForEach-Object {
  if ($_.ExecutablePath) { Write-Output ("PROC|" + $_.ExecutablePath) }
}
$keys = @(
  'HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*',
  'HKLM:\\Software\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*',
  'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*'
)
Get-ItemProperty $keys | Where-Object { $_.DisplayName -match 'DeepSeek.*Harness' } | ForEach-Object {
  if ($_.InstallLocation) { Write-Output ("REG|" + $_.InstallLocation) }
  if ($_.DisplayIcon) { Write-Output ("REG|" + $_.DisplayIcon) }
  if ($_.UninstallString) { Write-Output ("REG|" + $_.UninstallString) }
}
$sh = New-Object -ComObject WScript.Shell
$roots = @(
  (Join-Path $env:APPDATA 'Microsoft\\Windows\\Start Menu\\Programs'),
  (Join-Path $env:ProgramData 'Microsoft\\Windows\\Start Menu\\Programs'),
  [Environment]::GetFolderPath('Desktop'),
  [Environment]::GetFolderPath('CommonDesktopDirectory')
)
foreach ($r in $roots) {
  if (-not $r) { continue }
  Get-ChildItem -Recurse -Filter '*.lnk' -LiteralPath $r | Where-Object { $_.Name -match 'DeepSeek|Harness|DSH' } | ForEach-Object {
    try {
      $target = $sh.CreateShortcut($_.FullName).TargetPath
      if ($target) { Write-Output ("LNK|" + $target) }
    } catch {}
  }
}
`
  const output = runPowerShell(ps)
  for (const line of output.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed) continue
    const idx = trimmed.indexOf('|')
    if (idx === -1) continue
    const source = trimmed.slice(0, idx)
    const location = trimmed.slice(idx + 1)
    if (['PROC', 'REG', 'LNK'].includes(source) && location) hints.push({ source, location })
  }
  return hints
}

function findDshOnPath() {
  const hits = []
  if (IS_WIN) {
    try {
      const out = execFileSync('where.exe', ['dsh'], {
        encoding: 'utf8', timeout: 5000, windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'],
      })
      for (const line of out.split(/\r?\n/)) if (line.trim()) hits.push(line.trim())
    } catch {}
  } else {
    for (const name of ['dsh', 'dsh.cmd']) {
      try {
        const out = execFileSync('which', [name], {
          encoding: 'utf8', timeout: 5000, stdio: ['ignore', 'pipe', 'ignore'],
        })
        for (const line of out.split(/\r?\n/)) if (line.trim()) hits.push(line.trim())
      } catch {}
    }
  }
  const names = IS_WIN ? ['dsh.cmd', 'dsh.exe', 'dsh'] : ['dsh']
  for (const dir of (process.env.PATH || '').split(path.delimiter)) {
    if (!dir) continue
    for (const name of names) {
      const p = path.join(dir, name)
      if (fileIfExists(p)) hits.push(p)
    }
  }
  return uniq(hits)
}

function commonInstallCandidates() {
  const out = []
  const scanBase = base => {
    if (!base) return
    const direct = path.join(base, 'DeepSeek Harness')
    out.push(...candidatesFromLocation(direct))
    try {
      for (const ent of fs.readdirSync(base, { withFileTypes: true })) {
        if (!ent.isDirectory()) continue
        if (!/deepseek|harness|dsh/i.test(ent.name)) continue
        out.push(...candidatesFromLocation(path.join(base, ent.name)))
      }
    } catch {}
  }
  if (IS_WIN) {
    scanBase(path.join(process.env.LOCALAPPDATA || '', 'Programs'))
    scanBase(process.env.ProgramFiles)
    scanBase(process.env['ProgramFiles(x86)'])
  } else if (IS_MAC) {
    scanBase('/Applications')
  } else {
    for (const base of ['/opt', '/usr/local', path.join(os.homedir(), '.local', 'share')]) scanBase(base)
  }
  return uniq(out)
}

const EXPLICIT_SOURCES = new Set(['--asar/DSH_ASAR', 'DSH_INSTALL_ROOT', 'DSH_INSTALL_DIR'])

function discoverCandidates() {
  const found = []
  const add = (asar, source) => {
    if (!asar) return
    const key = IS_WIN ? asar.toLowerCase() : asar
    if (found.some(x => (IS_WIN ? x.asar.toLowerCase() : x.asar) === key)) return
    found.push({ asar, source })
  }

  // Explicit overrides are authoritative: never silently fall back to auto-detection.
  if (asarOverride) {
    const candidates = candidatesFromLocation(asarOverride)
    if (candidates.length === 0) fail(`no app.asar found from --asar/DSH_ASAR: ${asarOverride}`)
    for (const c of candidates) add(c, '--asar/DSH_ASAR')
    return found
  }
  let explicitEnvSet = false
  const explicitEnvValues = []
  for (const env of ['DSH_INSTALL_ROOT', 'DSH_INSTALL_DIR']) {
    const value = process.env[env]
    if (!value) continue
    explicitEnvSet = true
    explicitEnvValues.push(`${env}=${value}`)
    for (const c of candidatesFromLocation(value)) add(c, env)
  }
  if (explicitEnvSet) {
    if (found.length === 0) {
      fail(`no app.asar found from explicit install root override (no fallback to auto-detection): ${explicitEnvValues.join(', ')}`)
    }
    return found
  }
  for (const hint of [process.env.DSH_DESKTOP_INSTALLATION_DIRECTORY]) {
    if (hint) for (const c of candidatesFromLocation(hint)) add(c, 'DSH_DESKTOP_INSTALLATION_DIRECTORY')
  }
  for (const p of findDshOnPath()) {
    for (const c of candidatesFromLocation(p)) add(c, 'PATH')
  }
  if (IS_WIN) {
    for (const hint of windowsLocationHints()) {
      const source = hint.source === 'PROC' ? 'process' : hint.source === 'REG' ? 'registry' : 'shortcut'
      for (const c of candidatesFromLocation(hint.location)) add(c, source)
    }
  }
  for (const c of commonInstallCandidates()) add(c, 'common-dir')
  return found
}

function openDshArchive(asarPath) {
  let archive
  try {
    archive = new AsarArchive(asarPath)
  } catch (error) {
    return { archive: null, error: `not a readable ASAR archive: ${error.message}` }
  }
  try {
    let cliName = null
    for (const p of archive.list(CLI_PKG_RE)) {
      try { cliName = JSON.parse(archive.readText(p)).name ?? null } catch {}
      break
    }
    if (cliName !== '@deepseek-ai/dsh') {
      return { archive, error: 'missing @deepseek-ai/dsh package marker' }
    }
    const entries = archive.list(SKILL_ENTRY_RE)
    const preferred = entries.find(p => p.includes('@deepseek-ai/dsh-agent-preset/skills/dsh-doc/SKILL.md'))
    const skillEntry = preferred || entries[0]
    if (!skillEntry) return { archive, error: 'no skills/dsh-doc/SKILL.md found' }
    return { archive, skillEntry }
  } catch (error) {
    return { archive, error: `validation failed: ${error.message}` }
  }
}

function locateDshArchive() {
  const candidates = discoverCandidates()
  if (candidates.length === 0) {
    fail('DSH installation not found.\n'
      + 'Tried: DSH_ASAR / DSH_INSTALL_ROOT / DSH_INSTALL_DIR, dsh on PATH, running DeepSeek Harness.exe, '
      + 'Windows registry, Start Menu/Desktop shortcuts, and common install directories.\n'
      + 'Pass --asar "<path to resources/app.asar>" (or set DSH_ASAR) to specify it manually.')
  }
  const tried = []
  for (const candidate of candidates) {
    const result = openDshArchive(candidate.asar)
    if (result.archive && result.skillEntry) {
      return { ...result, asar: candidate.asar, source: candidate.source, tried, candidates }
    }
    if (result.archive) result.archive.close()
    tried.push({ asar: candidate.asar, source: candidate.source, reason: result.error || 'not a DSH archive' })
  }
  const explicit = candidates.some(c => EXPLICIT_SOURCES.has(c.source))
  fail((explicit
      ? 'explicit DSH override did not resolve to a valid DSH archive (no fallback to auto-detection):\n'
      : 'found app.asar candidate(s), but none is a valid DSH archive:\n')
    + tried.map(t => `  - [${t.source}] ${t.asar}: ${t.reason}`).join('\n')
    + (explicit ? '\nCheck --asar / DSH_ASAR / DSH_INSTALL_ROOT / DSH_INSTALL_DIR, or unset them.' : ''))
}

// ---------------------------------------------------------------------------
// Skill extraction cache
// ---------------------------------------------------------------------------
function extractSkill(archive, skillEntry) {
  const skillDirPrefix = skillEntry.slice(0, -'/SKILL.md'.length)
  const skillName = skillDirPrefix.slice(skillDirPrefix.lastIndexOf('/') + 1)
  const stat = fs.statSync(archive.file)
  const key = crypto.createHash('sha256')
    .update(`${archive.file}|${stat.size}|${stat.mtimeMs}`)
    .digest('hex').slice(0, 12)
  const cacheRoot = path.join(os.tmpdir(), 'dsh-doc-cache')
  const cacheDir = path.join(cacheRoot, key)
  const skillDir = path.join(cacheDir, skillName)
  const skillMd = path.join(skillDir, 'SKILL.md')

  const files = archive.list(new RegExp(`^${escapeRegExp(skillDirPrefix)}/`))
  if (files.length === 0) fail(`no files found under ${skillDirPrefix}`)

  // Extract into a staging directory first so a failed --force never destroys a good cache.
  let extracted = false
  if (force || !fs.existsSync(skillMd)) {
    const tmpRoot = `${cacheDir}.tmp-${process.pid}-${Date.now()}`
    let backupRoot = null
    try {
      for (const file of files) {
        const rel = file.slice(skillDirPrefix.length + 1).split('/')
        const dest = path.join(tmpRoot, skillName, ...rel)
        fs.mkdirSync(path.dirname(dest), { recursive: true })
        fs.writeFileSync(dest, archive.read(file))
      }
      fs.mkdirSync(cacheRoot, { recursive: true })
      if (fs.existsSync(cacheDir)) {
        backupRoot = `${cacheDir}.old-${process.pid}-${Date.now()}`
        fs.renameSync(cacheDir, backupRoot)
      }
      try {
        fs.renameSync(tmpRoot, cacheDir)
      } catch (error) {
        if (backupRoot) fs.renameSync(backupRoot, cacheDir)
        throw error
      }
      if (backupRoot) fs.rmSync(backupRoot, { recursive: true, force: true })
      extracted = true
    } catch (error) {
      try { fs.rmSync(tmpRoot, { recursive: true, force: true }) } catch {}
      if (!fs.existsSync(skillMd)) fail(`failed to extract dsh-doc skill: ${error.message}`)
    }
  }
  return { skillMd, skillDir, cacheDir, cacheKey: key, fileCount: files.length, extracted }
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// ---------------------------------------------------------------------------
// Commands
// ---------------------------------------------------------------------------
if (command === 'locate') {
  const hit = locateDshArchive()
  try {
    if (jsonOut) {
      console.log(JSON.stringify({
        asar: hit.asar,
        source: hit.source,
        skillEntry: hit.skillEntry,
        candidates: hit.candidates,
        rejected: hit.tried,
      }, null, 2))
    } else {
      console.log(`asar:   ${hit.asar}`)
      console.log(`source: ${hit.source}`)
      console.log(`skill:  ${hit.skillEntry}`)
      if (verbose) {
        for (const c of hit.candidates) console.log(`candidate: [${c.source}] ${c.asar}`)
        for (const r of hit.tried) console.log(`rejected:  [${r.source}] ${r.asar} (${r.reason})`)
      }
    }
  } finally {
    hit.archive.close()
  }
} else if (command === 'list') {
  if (positional.length === 0) fail('usage: list <regex> [regex...]')
  let patterns
  try {
    patterns = positional.map(p => new RegExp(p, 'i'))
  } catch (error) {
    fail(`invalid regex: ${error.message}`)
  }
  const hit = locateDshArchive()
  try {
    const matches = hit.archive.list().filter(p => patterns.some(re => re.test(p)))
    if (jsonOut) console.log(JSON.stringify({ asar: hit.asar, count: matches.length, files: matches }, null, 2))
    else console.log(matches.join('\n'))
  } finally {
    hit.archive.close()
  }
} else if (command === 'read') {
  if (positional.length !== 1) fail('usage: read <archive-path>')
  const hit = locateDshArchive()
  try {
    const archivePath = positional[0].replace(/\\/g, '/').replace(/^\/+/, '')
    process.stdout.write(hit.archive.read(archivePath))
  } finally {
    hit.archive.close()
  }
} else if (command === 'extract') {
  if (positional.length !== 2) fail('usage: extract <prefix> <outDir>')
  const prefix = positional[0].replace(/\\/g, '/').replace(/^\/+|\/+$/g, '')
  const outDir = path.resolve(positional[1])
  const hit = locateDshArchive()
  try {
    const files = hit.archive.list(new RegExp(`^${escapeRegExp(prefix)}(?:/|$)`))
    if (files.length === 0) fail(`no files under prefix: ${prefix}`)
    let count = 0
    for (const file of files) {
      const rel = file.slice(prefix.length).replace(/^\/+/, '')
      if (!rel) continue
      const dest = path.resolve(outDir, ...rel.split('/'))
      if (dest !== outDir && !dest.startsWith(outDir + path.sep)) fail(`unsafe archive path: ${file}`)
      fs.mkdirSync(path.dirname(dest), { recursive: true })
      fs.writeFileSync(dest, hit.archive.read(file))
      count++
    }
    if (jsonOut) console.log(JSON.stringify({ asar: hit.asar, prefix, outDir, files: count }, null, 2))
    else console.log(`extracted ${count} files to ${outDir}`)
  } finally {
    hit.archive.close()
  }
} else {
  // default: get
  const hit = locateDshArchive()
  try {
    const skill = extractSkill(hit.archive, hit.skillEntry)
    if (jsonOut) {
      console.log(JSON.stringify({
        skillMd: skill.skillMd,
        skillDir: skill.skillDir,
        cacheDir: skill.cacheDir,
        asar: hit.asar,
        source: hit.source,
        skillEntry: hit.skillEntry,
        files: skill.fileCount,
        extracted: skill.extracted,
      }, null, 2))
    } else {
      if (verbose) log(`located DSH archive via ${hit.source}: ${hit.asar}`)
      log(`${skill.extracted ? 'extracted' : 'using cached'} ${skill.fileCount} files -> ${skill.skillDir}`)
      console.log(skill.skillMd)
    }
  } finally {
    hit.archive.close()
  }
}
