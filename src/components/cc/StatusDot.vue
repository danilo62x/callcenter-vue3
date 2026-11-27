<template>
  <span class="relative inline-flex" :class="dim">
    <span
      v-if="live"
      class="absolute inline-flex h-full w-full animate-ping rounded-full opacity-75"
      :class="COLOR[status]"
    />
    <span class="relative inline-flex rounded-full" :class="[dim, COLOR[status]]" />
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { AgentStatus } from '@/data/types'

const props = withDefaults(
  defineProps<{
    status: AgentStatus
    size?: 'sm' | 'md'
    /** pulse for the live "on-call" state */
    pulse?: boolean
  }>(),
  { size: 'md', pulse: true }
)

const COLOR: Record<AgentStatus, string> = {
  available: 'bg-success-500',
  'on-call': 'bg-brand-500',
  paused: 'bg-warning-500',
  offline: 'bg-gray-400',
}

const dim = computed(() => (props.size === 'sm' ? 'h-2 w-2' : 'h-2.5 w-2.5'))
const live = computed(() => props.pulse && props.status === 'on-call')
</script>
