<template>
  <button
    type="button"
    class="flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left transition hover:bg-gray-50 dark:hover:bg-white/5"
    @click="emit('click')"
  >
    <Avatar :name="call.contactName || '#'" size="sm" />
    <div class="min-w-0 flex-1">
      <div class="flex items-center gap-2">
        <DirectionIcon :direction="call.direction" :size="14" />
        <p class="truncate text-sm font-medium text-heading">{{ display }}</p>
      </div>
      <p class="truncate text-xs text-muted">
        {{ call.contactName ? call.number : formatTime(call.startedAt, lang) }}
      </p>
    </div>
    <div class="shrink-0 text-right">
      <span v-if="compact" class="text-xs font-medium text-muted">{{ formatDuration(call.duration) }}</span>
      <StatusPill v-else :status="call.status" />
    </div>
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { Call } from '@/data/types'
import { formatDuration, formatTime } from '@/lib/format'
import Avatar from '@/components/ui/Avatar.vue'
import DirectionIcon from './DirectionIcon.vue'
import StatusPill from './StatusPill.vue'

const props = withDefaults(
  defineProps<{
    call: Call
    lang?: string
    /** compact variant for sidebars / panels */
    compact?: boolean
  }>(),
  { lang: 'pt-BR', compact: false }
)

const emit = defineEmits<{ (e: 'click'): void }>()

const display = computed(() => props.call.contactName || props.call.number)
</script>
