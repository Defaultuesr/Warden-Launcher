// SPDX-FileCopyrightText: 2026 Warden Team
// SPDX-License-Identifier: GPL-3.0-only

use crate::resources::*;

pub fn manifest(
    plan: &ResourceExportPlan,
) -> ResourceResult<serde_json::Value> {
    super::modrinth::index(plan, false)
}
