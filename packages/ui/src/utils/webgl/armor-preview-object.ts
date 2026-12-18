// SPDX-FileCopyrightText: 2026 Warden Team
// SPDX-License-Identifier: GPL-3.0-only

import type * as THREE from 'three'

export const ARMOR_PREVIEW_MARKER = 'armorPreviewOwned'

export function isArmorPreviewMesh(mesh: THREE.Mesh): boolean {
    return Boolean(mesh.userData[ARMOR_PREVIEW_MARKER])
}
