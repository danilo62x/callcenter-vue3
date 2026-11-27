<template>
  <div>
    <PageHeader :title="t('softphone.title')" :subtitle="t('softphone.subtitle')" />

    <div class="grid grid-cols-1 gap-5 xl:grid-cols-[380px_1fr]">
      <!-- Left: softphone + my status -->
      <div class="space-y-5">
        <Softphone />

        <div class="surface-card rounded-2xl border p-5">
          <div class="flex items-center gap-3">
            <Avatar :src="me.avatar" :name="me.name" size="md" />
            <div class="flex-1">
              <p class="text-sm font-semibold text-heading">{{ me.name }}</p>
              <p class="flex items-center gap-1.5 text-xs text-muted">
                <IconBase name="hash" :size="12" /> {{ me.extension }}
              </p>
            </div>
            <StatusDot :status="me.status" />
          </div>
          <p class="mt-4 mb-2 text-xs font-medium uppercase tracking-wide text-muted">{{ t('softphone.myStatus') }}</p>
          <div class="flex gap-2">
            <button
              v-for="s in STATUS_OPTIONS"
              :key="s"
              type="button"
              class="flex-1 rounded-lg border px-2 py-2 text-xs font-medium transition"
              :class="
                me.status === s
                  ? 'border-brand-300 bg-brand-50 text-brand-600 dark:border-brand-500/40 dark:bg-brand-500/15 dark:text-brand-400'
                  : 'border-themed text-body hover:bg-gray-50 dark:hover:bg-white/5'
              "
              @click="cc.setAgentStatus(me.id, s)"
            >
              {{ t(`statuses.${s}`) }}
            </button>
          </div>
        </div>
      </div>

      <!-- Right: contact data, notes/disposition, next in queue -->
      <div class="space-y-5">
        <div class="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div class="surface-card rounded-2xl border p-5">
            <h3 class="text-base font-semibold text-heading">{{ t('softphone.contactData') }}</h3>
            <div v-if="activeCall" class="mt-4 flex items-center gap-3">
              <Avatar :name="activeCall.contactName || '#'" size="lg" />
              <div>
                <p class="text-base font-semibold text-heading">
                  {{ activeCall.contactName || t('softphone.unknownContact') }}
                </p>
                <p class="text-sm text-muted">{{ activeCall.number }}</p>
              </div>
            </div>
            <p v-else class="mt-4 text-sm text-muted">{{ t('softphone.idle') }}</p>

            <div class="mt-5">
              <p class="mb-2 text-xs font-medium uppercase tracking-wide text-muted">{{ t('softphone.history') }}</p>
              <p v-if="history.length === 0" class="text-sm text-muted">{{ t('softphone.noHistory') }}</p>
              <div v-else class="-mx-2">
                <CallRow v-for="c in history" :key="c.id" :call="c" :lang="lang" compact />
              </div>
            </div>
          </div>

          <div class="surface-card rounded-2xl border p-5">
            <h3 class="mb-4 text-base font-semibold text-heading">{{ t('disposition.label') }}</h3>
            <DispositionForm
              :key="activeCall?.id ?? 'idle'"
              :initial-disposition="''"
              :initial-notes="''"
              :disabled="!activeCall"
              @submit="handleDisposition"
            />
          </div>
        </div>

        <div class="surface-card rounded-2xl border p-5">
          <h3 class="text-base font-semibold text-heading">{{ t('softphone.nextInQueue') }}</h3>
          <p v-if="nextInQueue.length === 0" class="mt-4 text-sm text-muted">{{ t('softphone.queueEmpty') }}</p>
          <ul v-else class="mt-4 divide-y divide-themed">
            <li v-for="c in nextInQueue" :key="c.id" class="flex items-center gap-3 py-3">
              <span class="flex h-9 w-9 items-center justify-center rounded-full bg-warning-50 text-warning-600 dark:bg-warning-500/15">
                <IconBase name="phone-incoming" :size="16" />
              </span>
              <div class="min-w-0 flex-1">
                <p class="truncate text-sm font-medium text-heading">{{ c.contactName || c.number }}</p>
                <p class="text-xs text-muted">
                  {{ queueOf(c.queueId)?.name }} · {{ t('softphone.waitingSince') }} {{ formatDurationShort(c.waitTime) }}
                </p>
              </div>
              <button
                type="button"
                class="flex h-9 items-center gap-1.5 rounded-lg bg-success-500 px-3 text-xs font-medium text-white transition hover:bg-success-600"
                @click="cc.startCall(c.number, { contactName: c.contactName, direction: 'inbound', queueId: c.queueId })"
              >
                <IconBase name="phone" :size="14" />
                {{ t('softphone.answer') }}
              </button>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePageTitle } from '@/composables/usePageTitle'
import { useCcStore } from '@/stores/cc'
import { useUiStore } from '@/stores/ui'
import { CURRENT_AGENT_ID } from '@/data/mock'
import type { AgentStatus, Disposition } from '@/data/types'
import { formatDurationShort } from '@/lib/format'
import PageHeader from '@/components/app/PageHeader.vue'
import Softphone from '@/components/cc/Softphone.vue'
import DispositionForm from '@/components/cc/DispositionForm.vue'
import CallRow from '@/components/cc/CallRow.vue'
import StatusDot from '@/components/cc/StatusDot.vue'
import Avatar from '@/components/ui/Avatar.vue'
import IconBase from '@/components/ui/IconBase.vue'

const STATUS_OPTIONS: AgentStatus[] = ['available', 'paused', 'offline']

const { t, locale } = useI18n()
usePageTitle(() => t('softphone.title'))
const lang = computed(() => locale.value)

const cc = useCcStore()
const ui = useUiStore()

const activeCall = computed(() => cc.activeCall)
const me = computed(() => cc.agents.find((a) => a.id === CURRENT_AGENT_ID) ?? cc.agents[0])

const history = computed(() => {
  const num = activeCall.value?.number
  return num ? cc.calls.filter((c) => c.number === num && c.id !== activeCall.value?.id).slice(0, 4) : []
})

const nextInQueue = computed(() =>
  cc.calls.filter((c) => c.status === 'ringing' && c.direction === 'inbound').slice(0, 5)
)

function queueOf(id: number) {
  return cc.queues.find((q) => q.id === id)
}

function handleDisposition(disposition: Disposition, notes: string) {
  if (activeCall.value) cc.setCallDisposition(activeCall.value.id, disposition, notes)
  ui.notify(t('softphone.dispositionSaved'), 'success')
}
</script>
