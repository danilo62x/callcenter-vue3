<template>
  <span :class="className">{{ formatDuration(seconds) }}</span>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { formatDuration } from '@/lib/format'

const props = withDefaults(
  defineProps<{
    /** unix ms the call connected */
    since: number
    /** pause the ticking (e.g. on hold) */
    paused?: boolean
    className?: string
  }>(),
  { paused: false }
)

const now = ref(Date.now())
let id: ReturnType<typeof setInterval> | undefined

function start() {
  stop()
  if (props.paused) return
  id = setInterval(() => (now.value = Date.now()), 1000)
}

function stop() {
  if (id) clearInterval(id)
  id = undefined
}

const seconds = computed(() => Math.max(0, Math.round((now.value - props.since) / 1000)))

watch(() => props.paused, start)
onMounted(start)
onUnmounted(stop)
</script>
