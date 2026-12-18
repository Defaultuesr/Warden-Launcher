// SPDX-FileCopyrightText: Rinth, Inc. and Modrinth contributors
// SPDX-FileCopyrightText: 2026 Warden Team
// SPDX-License-Identifier: LGPL-3.0-only

import config from '@modrinth/tooling-config/eslint/nuxt.mjs'

export default config.append([
    {
        ignores: ['dist/'],
    },
])
