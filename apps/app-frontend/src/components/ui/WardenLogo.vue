<!-- SPDX-FileCopyrightText: 2026 Warden Team -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->

<template>
    <div
        aria-label="Warden"
        class="flex h-full items-center gap-2 font-extrabold text-[var(--color-text-primary)]"
    >
        <img aria-hidden="true" class="aspect-square h-full object-contain" :src="wardenVisual" />
        <span v-if="!iconOnly" class="hidden text-sm tracking-wide xl:inline">Warden</span>
    </div>
</template>

<script setup lang="ts">
import wardenVisual from '@modrinth/assets/branding/warden.png'

defineProps<{
    iconOnly?: boolean
}>()
</script>
