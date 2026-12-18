// SPDX-FileCopyrightText: Rinth, Inc. and Modrinth contributors
// SPDX-FileCopyrightText: 2026 Warden Team
// SPDX-License-Identifier: GPL-3.0-only

const trimTrailingSlash = (url: string) => url.replace(/\/$/, '')

export const WardenBrandConfig = Object.freeze({
    productName: 'Warden Launcher',
    shortProductName: 'Warden',
    website: 'https://www.axlmc.org/',
    repositoryUrl: 'https://github.com/Mystic-Stars/Warden',
    supportUrl: 'https://github.com/Mystic-Stars/Warden/issues',
    discordInviteUrl: 'https://discord.gg/jKRY6tgcgy',
    qqGroupNumber: '830619067',
    qqChannelUrl: 'https://pd.qq.com/s/9nfp5rlz0',
    sponsorUrl: 'https://afdian.com/a/Mystic-Stars',
    bundleIdentifier: 'red.ghs.warden',
    deepLinkScheme: 'warden',
    userAgent: (version: string, os: string) => `Warden-Launcher/${version} (${os})`,
})

const siteUrl = trimTrailingSlash(import.meta.env.MODRINTH_URL || 'https://modrinth.com')
const officialLabrinthBaseUrl = trimTrailingSlash(
    import.meta.env.MODRINTH_API_BASE_URL || 'https://api.modrinth.com',
)

// The Modrinth API always uses the official source; Modrinth download mirror
// routing is handled by the Rust download layer.
export function getOfficialLabrinthBaseUrl() {
    return officialLabrinthBaseUrl
}

export function getLabrinthBaseUrl() {
    return officialLabrinthBaseUrl
}

export const config = {
    siteUrl,
    labrinthBaseUrl: getLabrinthBaseUrl,
}
