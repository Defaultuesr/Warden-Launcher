// SPDX-FileCopyrightText: 2026 Warden Team
// SPDX-License-Identifier: GPL-3.0-only
//
// Rebrand a clean Axolotl Launcher source tree into Warden Launcher.
//
// Usage:
//   node branding/rebrand.mjs <source-dir> [--branding <branding-dir>]
//
// `<source-dir>` is a checkout of the upstream Axolotl source at the tag we
// are rebranding. The script mutates it in place:
//
//   1. Renames paths containing the Axolotl brand (files and directories).
//   2. Applies case-aware brand text replacements to every text file.
//   3. Overlays the curated Warden assets from `branding/overlay/` on top
//      (icons, Warden/sculk artwork, 3D models and the theme patches that a
//      mechanical replacement cannot express).
//
// Exceptions that must NOT be rewritten:
//   - `.gitmodules` (third-party submodule URLs such as blockbench).
//   - `axlmc.org` is intentionally left alone (it is not the brand token).

import { readdir, readFile, writeFile, rename, rm, mkdir, copyFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const DEFAULT_BRANDING = here

const args = process.argv.slice(2)
const sourceArg = args.find((a) => !a.startsWith('--'))
const brandingArgIdx = args.indexOf('--branding')
const BRANDING =
    brandingArgIdx >= 0 && args[brandingArgIdx + 1]
        ? path.resolve(args[brandingArgIdx + 1])
        : DEFAULT_BRANDING

if (!sourceArg) {
    console.error('Usage: node branding/rebrand.mjs <source-dir> [--branding <branding-dir>]')
    process.exit(2)
}
const SOURCE = path.resolve(sourceArg)
const OVERLAY = path.join(BRANDING, 'overlay')

// Directory names that are build output / dependency caches and must never be
// walked. These are only skipped at the repository root or at well-known
// output locations -- a source directory literally named `build` (e.g.
// `packages/assets/build/`) is legitimate source and must still be rebranded.
const ROOT_SKIP_DIRS = new Set(['.git', 'node_modules', 'target', 'branding'])
const ANYwhere_SKIP_DIRS = new Set(['node_modules', '.turbo', '.sqlx', '.gradle', 'dist'])

function shouldSkipDir(name, relDir, fullRel) {
    // Always skip git metadata (rewriting .git would corrupt the repository).
    if (name === '.git') return true
    if (ANYwhere_SKIP_DIRS.has(name)) return true
    // Third-party submodules are external code at the exact upstream revision;
    // rebranding them would make `git diff HEAD` dirty in prepare-build-resources.
    if (fullRel === 'third-party' || fullRel === 'third-party/blockbench') return true
    if (fullRel === 'apps/app/vendor' || fullRel === 'apps/app/vendor/cubiomes') return true
    // Root-level output dirs only.
    if ((name === 'build' || name === 'dist' || name === 'target') && !relDir) return true
    return false
}

// Text files whose bytes must be left untouched even though they may contain
// a brand token. These are third-party/reference identifiers, not our brand.
const TEXT_EXCEPTIONS = new Set(['.gitmodules'])

// Ordered, case-aware replacements. Order matters: replace longer/more
// specific tokens first. `axl` standalone shorthand is handled only through
// explicit overlay for the 3D scene, so it is intentionally not a global rule.
const REPLACEMENTS = [
    ['Axolotl', 'Warden'],
    ['axolotl', 'warden'],
    ['AXOLOTL', 'WARDEN'],
    ['美西螈', '监守者'],
]

// Path-level replacements (same token set). `Axolotl.icon` etc. also match.
const PATH_REPLACEMENTS = [
    ['Axolotl', 'Warden'],
    ['axolotl', 'warden'],
    ['AXOLOTL', 'WARDEN'],
]

function rebrandPath(rel) {
    let out = rel
    for (const [from, to] of PATH_REPLACEMENTS) out = out.split(from).join(to)
    return out
}

function isBinaryBuffer(buf) {
    // A file is binary if it contains a NUL byte in its first block.
    const sample = buf.length > 4096 ? buf.subarray(0, 4096) : buf
    return sample.includes(0)
}

async function* walk(dir, relDir = '') {
    const entries = await readdir(dir, { withFileTypes: true })
    for (const entry of entries) {
        const rel = relDir ? `${relDir}/${entry.name}` : entry.name
        if (shouldSkipDir(entry.name, relDir, rel)) continue
        const full = path.join(dir, entry.name)
        if (entry.isDirectory()) yield* walk(full, rel)
        else if (entry.isFile()) yield full
    }
}

async function* walkLegacyDirs(dir, relDir = '') {
    // Collect directories (for empty-dir cleanup) using the same skip rules.
    for (const entry of await readdir(dir, { withFileTypes: true })) {
        const rel = relDir ? `${relDir}/${entry.name}` : entry.name
        if (shouldSkipDir(entry.name, relDir, rel)) continue
        const full = path.join(dir, entry.name)
        if (entry.isDirectory()) {
            yield* walkLegacyDirs(full, rel)
            yield full
        }
    }
}

let renamedPaths = 0
let replacedTextFiles = 0
let overlayFiles = 0

// --- Step 1: path renames (deepest first so directories are handled once) ---
async function renamePaths(root) {
    const all = []
    for await (const file of walk(root)) all.push(path.relative(root, file).split(path.sep).join('/'))
    // Files first (deeper paths), then directories implicitly handled by file moves.
    all.sort((a, b) => b.split('/').length - a.split('/').length)

    for (const rel of all) {
        const target = rebrandPath(rel)
        if (target === rel) continue
        const src = path.join(root, rel)
        const dst = path.join(root, target)
        // Skip files that an overlay will place at the target path anyway.
        await mkdir(path.dirname(dst), { recursive: true })
        try {
            await rename(src, dst)
            renamedPaths++
        } catch (err) {
            // If the destination already exists (rare), fall back to overwrite.
            if (err.code === 'EEXIST') {
                await rm(dst, { force: true })
                await rename(src, dst)
                renamedPaths++
            } else {
                throw err
            }
        }
    }
    // Remove now-empty legacy directories.
    const dirs = []
    for await (const dir of walkLegacyDirs(root)) dirs.push(dir)
    for (const dir of dirs.sort((a, b) => b.length - a.length)) {
        try {
            if ((await readdir(dir)).length === 0) await rm(dir, { recursive: true, force: true })
        } catch {
            /* ignore races */
        }
    }
}

// --- Step 2: text replacements ---
async function replaceText(root) {
    for await (const file of walk(root)) {
        const rel = path.relative(root, file).split(path.sep).join('/')
        if (TEXT_EXCEPTIONS.has(path.basename(file))) continue
        const buf = await readFile(file)
        if (isBinaryBuffer(buf)) continue
        let text
        try {
            text = buf.toString('utf8')
        } catch {
            continue
        }
        // Verify round-trip to avoid corrupting non-UTF8 content.
        if (Buffer.from(text, 'utf8').compare(buf) !== 0) continue
        let out = text
        for (const [from, to] of REPLACEMENTS) out = out.split(from).join(to)
        if (out !== text) {
            await writeFile(file, out)
            replacedTextFiles++
        }
    }
}

// --- Step 2b: remove known legacy-brand leftovers whose names are not covered
// by the generic token replacement (abbreviations like `axl`). Overlay assets
// that replace these are copied in step 3, so deleting them here is safe.
const LEGACY_FILES_TO_REMOVE = [
    'apps/app-frontend/public/models/axl_label.glb',
    'apps/app/icons/Warden.icon/Assets/AXL(fixed).svg',
    'apps/app/icons/Axolotl.icon/Assets/AXL(fixed).svg',
]

async function removeLegacyFiles() {
    for (const rel of LEGACY_FILES_TO_REMOVE) {
        await rm(path.join(SOURCE, rel), { force: true })
    }
}

// --- Step 3: overlay curated assets ---
async function applyOverlay() {
    const list = []
    async function collect(dir, base) {
        for (const entry of await readdir(dir, { withFileTypes: true })) {
            const full = path.join(dir, entry.name)
            const rel = base ? `${base}/${entry.name}` : entry.name
            if (entry.isDirectory()) await collect(full, rel)
            else list.push([full, rel])
        }
    }
    await collect(OVERLAY, '')
    for (const [src, rel] of list) {
        const dst = path.join(SOURCE, rel)
        await mkdir(path.dirname(dst), { recursive: true })
        await copyFile(src, dst)
        overlayFiles++
    }
}

await renamePaths(SOURCE)
await replaceText(SOURCE)
await removeLegacyFiles()
await applyOverlay()

console.log(
    `Rebrand complete: renamed ${renamedPaths} paths, rewrote ${replacedTextFiles} text files, ` +
        `overlaid ${overlayFiles} curated files.`,
)
