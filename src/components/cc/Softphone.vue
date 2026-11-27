<template>
  <!-- Active call view -->
  <div v-if="activeCall && activeCall.status !== 'ended'" class="surface-card rounded-2xl border p-6 text-center">
    <span class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-50 text-brand-500 dark:bg-brand-500/15">
      <IconBase name="phone-call" :size="28" />
    </span>
    <p class="mt-4 text-lg font-semibold text-heading">{{ activeCall.contactName || activeCall.number }}</p>
    <p class="text-sm text-muted">{{ activeCall.contactName ? activeCall.number : '' }}</p>

    <div class="mt-3 flex items-center justify-center gap-2">
      <span class="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-sm font-medium text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
        <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-500" />
        {{ activeCall.onHold ? t('softphone.onHold') : t('softphone.onCall') }}
      </span>
      <CallTimer :since="activeCall.connectedAt" :paused="activeCall.onHold" class-name="font-mono text-sm text-heading" />
    </div>

    <div class="mt-6 grid grid-cols-3 gap-3">
      <button
        type="button"
        :class="controlClass(activeCall.muted)"
        @click="cc.toggleMute()"
      >
        <IconBase :name="activeCall.muted ? 'mic-off' : 'mic'" :size="20" />
        {{ activeCall.muted ? t('softphone.unmute') : t('softphone.mute') }}
      </button>
      <button
        type="button"
        :class="controlClass(activeCall.onHold)"
        @click="cc.toggleHold()"
      >
        <IconBase name="pause" :size="20" />
        {{ activeCall.onHold ? t('softphone.resume') : t('softphone.hold') }}
      </button>
      <button
        type="button"
        :class="controlClass(false)"
        @click="ui.notify(t('softphone.transfer'), 'info')"
      >
        <IconBase name="transfer" :size="20" />
        {{ t('softphone.transfer') }}
      </button>
    </div>

    <button
      type="button"
      class="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-error-500 text-sm font-semibold text-white transition hover:bg-error-600"
      @click="onEnd"
    >
      <IconBase name="phone-off" :size="18" />
      {{ t('softphone.end') }}
    </button>
  </div>

  <!-- Ended view (brief wrap-up prompt) -->
  <div v-else-if="activeCall?.status === 'ended'" class="surface-card rounded-2xl border p-6 text-center">
    <span class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gray-100 text-gray-500 dark:bg-gray-800">
      <IconBase name="phone-off" :size="28" />
    </span>
    <p class="mt-4 text-lg font-semibold text-heading">{{ t('softphone.ended') }}</p>
    <p class="text-sm text-muted">{{ activeCall.contactName || activeCall.number }}</p>
    <button
      type="button"
      class="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand-500 text-sm font-semibold text-white transition hover:bg-brand-600"
      @click="onClear"
    >
      <IconBase name="dialpad" :size="18" />
      {{ t('softphone.dialPlaceholder') }}
    </button>
  </div>

  <!-- Idle dial pad -->
  <div v-else class="surface-card rounded-2xl border p-6">
    <div class="flex items-center rounded-xl border border-themed bg-gray-50 px-4 py-3 dark:bg-gray-900">
      <input
        :value="dialed"
        :placeholder="t('softphone.dialPlaceholder')"
        class="w-full bg-transparent text-center text-2xl font-semibold tracking-widest text-heading outline-none placeholder:text-base placeholder:font-normal placeholder:tracking-normal placeholder:text-muted"
        @input="onInput(($event.target as HTMLInputElement).value)"
        @keydown.enter="placeCall"
      />
      <button
        v-if="dialed"
        type="button"
        class="ml-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
        aria-label="backspace"
        @click="backspace"
      >
        <IconBase name="backspace" :size="20" />
      </button>
    </div>

    <div class="mt-5 grid grid-cols-3 gap-3">
      <button
        v-for="k in KEYS"
        :key="k"
        type="button"
        class="flex h-14 items-center justify-center rounded-xl border border-themed text-xl font-semibold text-heading transition hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-500/10"
        @click="press(k)"
      >
        {{ k }}
      </button>
    </div>

    <button
      type="button"
      :disabled="!dialed"
      class="mt-5 flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-success-500 py-3 text-sm font-semibold text-white transition hover:bg-success-600 disabled:cursor-not-allowed disabled:opacity-40"
      @click="placeCall"
    >
      <IconBase name="phone" :size="18" />
      {{ t('softphone.call') }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useCcStore } from '@/stores/cc'
import { useUiStore } from '@/stores/ui'
import IconBase from '@/components/ui/IconBase.vue'
import CallTimer from './CallTimer.vue'

/**
 * Fake softphone: a dial pad plus active-call controls (mute / hold / transfer
 * / end). All call state lives in the `cc` store; nothing actually places a SIP
 * call — the controls toggle store flags and the timer ticks live.
 */
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#']

const { t } = useI18n()
const cc = useCcStore()
const ui = useUiStore()

const dialed = ref('')

const activeCall = computed(() => cc.activeCall)

function controlClass(active: boolean) {
  return [
    'flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-xs font-medium transition',
    active
      ? 'border-brand-300 bg-brand-50 text-brand-600 dark:border-brand-500/40 dark:bg-brand-500/15 dark:text-brand-400'
      : 'border-themed text-body hover:bg-gray-50 dark:hover:bg-white/5',
  ]
}

function press(k: string) {
  dialed.value = (dialed.value + k).slice(0, 20)
}
function backspace() {
  dialed.value = dialed.value.slice(0, -1)
}
function onInput(val: string) {
  dialed.value = val.replace(/[^0-9*#+]/g, '').slice(0, 20)
}
function placeCall() {
  if (!dialed.value) return
  cc.startCall(dialed.value, { direction: 'outbound' })
  ui.notify(t('softphone.callStarted'), 'success')
}
function onEnd() {
  cc.endCall()
  ui.notify(t('softphone.ended'), 'warning')
}
function onClear() {
  cc.clearActiveCall()
  dialed.value = ''
}
</script>
