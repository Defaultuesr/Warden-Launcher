// SPDX-FileCopyrightText: 2026 Warden Team
// SPDX-License-Identifier: GPL-3.0-only

import { type Component, defineAsyncComponent } from 'vue'

export type AboutMemberExperience = {
    component: Component
    longPressDuration: number
}

const memberExperiences: Record<string, AboutMemberExperience> = {
    'warden-merge': {
        component: defineAsyncComponent(() => import('../AboutMergeGame.vue')),
        longPressDuration: 800,
    },
    'warden-run': {
        component: defineAsyncComponent(() => import('../AboutWardenRun.vue')),
        longPressDuration: 800,
    },
}

export function getAboutMemberExperience(experience: unknown): AboutMemberExperience | undefined {
    return typeof experience === 'string' ? memberExperiences[experience] : undefined
}
