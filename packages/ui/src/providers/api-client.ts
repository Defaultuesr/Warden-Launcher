// SPDX-FileCopyrightText: Rinth, Inc. and Modrinth contributors
// SPDX-FileCopyrightText: 2026 Warden Team
// SPDX-License-Identifier: GPL-3.0-only

import type { AbstractModrinthClient } from '@modrinth/api-client'

import { createContext } from './create-context'

export const [injectModrinthClient, provideModrinthClient] = createContext<AbstractModrinthClient>(
    'root',
    'modrinthClient',
)
