// SPDX-FileCopyrightText: 2026 Warden Team
// SPDX-License-Identifier: GPL-3.0-only

import fs from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'

import {
    app,
    files,
    output,
    requireFile,
    requireProfile,
    root,
    run,
    sha256,
    version,
} from './desktop-build-utils.mjs'
import {
    verifyWindowsBinaryArchitecture,
    verifyWindowsBundleArchitecture,
    windowsPackageArchitecture,
} from './windows-package-architecture.mjs'

const { values } = parseArgs({
    options: {
        profile: { type: 'string', default: 'release' },
        output: { type: 'string', default: path.join(root, 'target/release-assets/windows') },
    },
})
if (process.platform !== 'win32') throw new Error('Windows packaging requires Windows')
const profile = values.profile
requireProfile(profile)
const source = path.join(root, 'target', profile)
const binary = requireFile(path.join(source, 'Warden Launcher.exe'))
const host = output('rustc', ['-vV']).match(/^host: (.+)$/m)?.[1]
const architecture = windowsPackageArchitecture(host)
const initialHash = sha256(binary)
process.env.WARDEN_INSTALLER_UI_PATH = requireFile(path.join(source, 'warden-installer-ui.exe'))
for (const file of [
    binary,
    process.env.WARDEN_INSTALLER_UI_PATH,
    requireFile(path.join(app, 'resources/seed-map/warden-cubiomes.dll')),
]) {
    verifyWindowsBinaryArchitecture(fs.readFileSync(file), architecture, file)
}
const destination = path.resolve(values.output)
fs.mkdirSync(destination, { recursive: true })
const target =
    profile === 'release' ? path.join(root, 'target') : path.join(root, 'target/ci-bundle')
process.env.CARGO_TARGET_DIR = target
const bundleTarget = architecture === 'arm64' ? host : undefined
const releaseDirectory = path.join(target, ...(bundleTarget ? [bundleTarget] : []), 'release')
fs.mkdirSync(releaseDirectory, { recursive: true })
if (profile !== 'release' || bundleTarget)
    fs.copyFileSync(binary, path.join(releaseDirectory, 'Warden Launcher.exe'))
const bundleDirectory = path.join(releaseDirectory, 'bundle/nsis')

for (const variant of ['modern', 'native']) {
    if (fs.existsSync(bundleDirectory)) {
        for (const file of fs.readdirSync(bundleDirectory)) {
            if (/(-setup\.exe|\.sig|\.nsis\.zip)$/.test(file))
                fs.unlinkSync(path.join(bundleDirectory, file))
        }
    }
    const args = [
        'tauri',
        'bundle',
        '--ci',
        '--bundles',
        'nsis',
        '--config',
        'tauri-release.conf.json',
        '--config',
        `tauri-${variant}.conf.json`,
    ]
    if (bundleTarget) args.push('--target', bundleTarget)
    if (variant === 'modern' && profile === 'release')
        args.push('--config', 'tauri-updater.conf.json')
    if (profile === 'ci') args.push('--no-sign')
    run('pnpm', args, { cwd: app })
    const installers = fs.readdirSync(bundleDirectory).filter((file) => file.endsWith('-setup.exe'))
    if (installers.length !== 1) throw new Error(`Expected one ${variant} installer`)
    verifyWindowsBundleArchitecture(installers[0], architecture)
    const installer = path.join(bundleDirectory, installers[0])
    const name = `Warden_Launcher_${version()}_${architecture}_${variant === 'modern' ? 'modern' : 'nsis'}-setup.exe`
    fs.copyFileSync(installer, path.join(destination, name))
    if (variant === 'native' && fs.existsSync(`${installer}.sig`)) {
        fs.copyFileSync(`${installer}.sig`, path.join(destination, `${name}.sig`))
    }
    if (profile === 'release' && variant === 'modern') {
        requireFile(`${installer}.sig`)
        fs.copyFileSync(`${installer}.sig`, path.join(destination, `${name}.sig`))
        const archives = fs
            .readdirSync(bundleDirectory)
            .filter((file) => file.endsWith('-setup.nsis.zip'))
        if (archives.length !== 1) throw new Error('Missing modern updater archive')
        verifyWindowsBundleArchitecture(archives[0], architecture)
        for (const suffix of ['', '.sig']) {
            const file = requireFile(path.join(bundleDirectory, `${archives[0]}${suffix}`))
            fs.copyFileSync(file, path.join(destination, path.basename(file)))
        }
    }
}
if (sha256(binary) !== initialHash) throw new Error('Packaging changed the compiled application')
const portable = path.join(
    fs.mkdtempSync(path.join(root, 'target', `portable-${profile}-`)),
    'Warden',
)
fs.mkdirSync(path.join(portable, '.Warden'), { recursive: true })
fs.copyFileSync(binary, path.join(portable, 'Warden Launcher.exe'))
fs.copyFileSync(process.env.WARDEN_INSTALLER_UI_PATH, path.join(portable, 'warden-updater.exe'))
requireFile(path.join(app, 'resources/seed-map/warden-cubiomes.dll'))
fs.cpSync(path.join(app, 'resources/seed-map'), path.join(portable, 'resources/seed-map'), {
    recursive: true,
})
fs.cpSync(
    path.join(app, 'resources/blockbench-skin'),
    path.join(portable, 'resources/blockbench-skin'),
    {
        recursive: true,
    },
)
// Older portable updaters only stage files under the two resource trees.
// Keep the notice inside an accepted tree so those builds can install this update.
const notices = path.join(portable, 'resources/seed-map/licenses')
fs.mkdirSync(notices, { recursive: true })
fs.copyFileSync(
    path.join(root, 'third-party/licenses/Hongshi-2.1-MIT.txt'),
    path.join(notices, 'Hongshi-2.1-MIT.txt'),
)
run(
    'powershell.exe',
    [
        '-NoProfile',
        '-NonInteractive',
        '-Command',
        `$ErrorActionPreference = 'Stop'
        Compress-Archive -LiteralPath $env:WARDEN_PORTABLE_SOURCE -DestinationPath $env:WARDEN_PORTABLE_ZIP -Force
        Add-Type -AssemblyName System.IO.Compression.FileSystem
        $archive = [IO.Compression.ZipFile]::OpenRead($env:WARDEN_PORTABLE_ZIP)
        try {
            # Compress-Archive emits backslash separators on newer Windows
            # runners, while older ones used forward slashes. Normalize both so
            # the allow-list is separator-agnostic.
            foreach ($entry in $archive.Entries) {
                $name = $entry.FullName.Replace([char]92, [char]47)
                if ($name -cnotmatch '^Warden/(?:[.]Warden/|Warden Launcher[.]exe|warden-updater[.]exe|resources/(?:blockbench-skin/.*|seed-map/.*)?)?$') {
                    throw "Unsupported legacy portable update path: $($entry.FullName)"
                }
            }
            $hasNotice = $archive.Entries | Where-Object { $_.FullName.Replace([char]92, [char]47) -eq 'Warden/resources/seed-map/licenses/Hongshi-2.1-MIT.txt' }
            if (!$hasNotice) {
                throw 'Missing portable license notice'
            }
        } finally { $archive.Dispose() }`,
    ],
    {
        env: {
            ...process.env,
            WARDEN_PORTABLE_SOURCE: portable,
            WARDEN_PORTABLE_ZIP: path.join(
                destination,
                `Warden_Launcher_${version()}_${architecture}_portable.zip`,
            ),
        },
    },
)
if (profile === 'release') {
    const archive = path.join(
        destination,
        `Warden_Launcher_${version()}_${architecture}_portable.zip`,
    )
    run('pnpm', ['tauri', 'signer', 'sign', archive], { cwd: app })
    requireFile(`${archive}.sig`)
}
for (const file of files(destination).filter((file) => path.dirname(file) === destination))
    console.log(file)
