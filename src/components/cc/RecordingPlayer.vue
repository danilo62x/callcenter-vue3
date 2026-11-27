<template>
  <div class="surface-card rounded-xl border p-4">
    <div class="flex items-center gap-3">
      <button
        type="button"
        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-500 text-white transition hover:bg-brand-600"
        :aria-label="t('calls.playRecording')"
        @click="toggle"
      >
        <IconBase :name="playing ? 'pause' : 'play'" :size="18" />
      </button>

      <div
        class="relative flex h-10 flex-1 items-center gap-[2px] overflow-hidden"
        role="slider"
        :aria-valuenow="Math.round(progress)"
        @click="seek"
      >
        <span
          v-for="(h, i) in BARS"
          :key="i"
          class="w-full rounded-full"
          :class="(i / BARS.length) * 100 <= progress ? 'bg-brand-500' : 'bg-gray-200 dark:bg-gray-700'"
          :style="{ height: `${h}%` }"
        />
      </div>

      <span class="shrink-0 font-mono text-xs text-muted">
        {{ formatDuration(pos) }} / {{ formatDuration(duration) }}
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onUnmounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { formatDuration } from '@/lib/format'
import IconBase from '@/components/ui/IconBase.vue'

const props = defineProps<{
  /** total recording length in seconds (mock) */
  duration: number
}>()

const { t } = useI18n()

// Deterministic faux waveform bars.
const BARS = Array.from({ length: 48 }, (_, i) => 25 + Math.round(Math.abs(Math.sin(i * 1.7) * 70)))

const playing = ref(false)
const pos = ref(0)
let id: ReturnType<typeof setInterval> | undefined

const progress = computed(() => (props.duration ? (pos.value / props.duration) * 100 : 0))

function stop() {
  if (id) clearInterval(id)
  id = undefined
}

watch(playing, (val) => {
  stop()
  if (!val) return
  id = setInterval(() => {
    if (pos.value >= props.duration) {
      playing.value = false
      pos.value = props.duration
      return
    }
    pos.value += 1
  }, 250)
})

function toggle() {
  if (pos.value >= props.duration) pos.value = 0
  playing.value = !playing.value
}

function seek(e: MouseEvent) {
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
  const ratio = (e.clientX - rect.left) / rect.width
  pos.value = Math.round(ratio * props.duration)
}

onUnmounted(stop)
</script>
