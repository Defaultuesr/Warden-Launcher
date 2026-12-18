// SPDX-FileCopyrightText: 2026 Warden Team
// SPDX-License-Identifier: GPL-3.0-only

#ifndef WARDEN_ANCIENT_CITY_LAYOUT_H
#define WARDEN_ANCIENT_CITY_LAYOUT_H

#include <stdint.h>
#include <stddef.h>

char *warden_seed_map_ancient_city_layout(
    uint64_t seed,
    int32_t mc,
    int32_t x,
    int32_t z,
    const char *layout_json,
    size_t layout_len
);

#endif
