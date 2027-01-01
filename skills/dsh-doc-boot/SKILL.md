---
name: dsh-doc-boot
description: Use when the built-in DSH `dsh-doc` skill is unavailable, when working in another agent harness (OpenCode, Codex, CLI, etc.) on DeepSeek Harness (DSH) plugin, bundle, preset, tool, skill, or MCP development, or when a task needs version-matched facts about the installed DSH version and its APIs. Automatically locates the DSH installation and loads the dsh-doc documentation skill bundled with it.
---

# DSH documentation bootstrap

This skill carries no DSH documentation itself and hard-codes no install path. Its script locates the DSH installation on this machine, extracts the bundled `dsh-doc` skill from the installed version's `app.asar` into a temp cache, and prints the real `SKILL.md` path. Loading it grants no permission to modify DSH or its profile.

## Steps

1. Run the bootstrap script from this skill's directory with a shell that has `node`. `<skill-dir>` below means the directory containing this `SKILL.md`:

   ```sh
   node "<skill-dir>/dsh-doc-boot.mjs"
   ```

   It auto-detects the DSH installation in this order: `--asar` / `DSH_ASAR` / `DSH_INSTALL_ROOT` / `DSH_INSTALL_DIR` (authoritative explicit overrides, no silent fallback), `DSH_DESKTOP_INSTALLATION_DIRECTORY`, `dsh` on `PATH`, the running `DeepSeek Harness.exe` process, the Windows uninstall registry entry, Start Menu/Desktop shortcuts, and common install directories. It then reads `resources/app.asar` directly (no need to unpack the whole app).
   Stdout is the absolute path to the current version's `SKILL.md` (under the OS temp directory, e.g. `%TEMP%\dsh-doc-cache\<hash>\dsh-doc\SKILL.md`).

2. Read that `SKILL.md` file and follow its instructions. Resolve its relative paths against its own containing directory, read the `references/*.md` files it names on demand, and copy any `templates/` into the workspace before using them.

3. If auto-detection fails, pass the archive explicitly: `node "<skill-dir>/dsh-doc-boot.mjs" --asar "<path-to-app.asar>"` (or set `DSH_ASAR`). Run `node "<skill-dir>/dsh-doc-boot.mjs" --help` for other commands (`locate`, `list <regex>`, `read <path>`, `extract <prefix> <outDir>`).

## When the host is not DSH (OpenCode, Codex, etc.)

The extracted `SKILL.md` assumes a DSH host. In other harnesses, substitute this script for the DSH-specific steps:

- `references/locate-docs.md` relies on `cordis_inspect`, a Host file-read tool that opens `app.asar`, `ELECTRON_RUN_AS_NODE=1`, and `DSH_PROFILE` / `DSH_INSTALL_DIR` / `DSH_NODE_EXECUTABLE`. None of those are needed here.
- Use `node "<skill-dir>/dsh-doc-boot.mjs" locate --json` to inspect the detected archive; its `skillEntry` gives the asar-internal anchor for the installed DSH root.
- Use `list <regex>`, `read <archive-path>`, and `extract <prefix> <outDir>` to inspect `app.asar` contents such as `dsh/docs/` and `@deepseek-ai/*` package sources, instead of unpacking the app or launching Electron as Node.
- All relative paths in the extracted documentation resolve against the printed `SKILL.md`'s directory.

Do not answer DSH-specific questions from memory when this skill applies; use the extracted, version-matched documentation.
