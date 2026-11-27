<template>
  <div>
    <PageHeader :title="t('calls.title')" :subtitle="t('calls.subtitle')" />

    <!-- Filter bar -->
    <div class="surface-card mb-5 flex flex-wrap items-center gap-3 rounded-xl border p-4">
      <span class="flex items-center gap-1.5 text-sm font-medium text-muted">
        <IconBase name="filter" :size="16" />
      </span>
      <select
        :class="selectClass"
        :value="cc.callFilters.direction"
        @change="cc.setCallFilters({ direction: ($event.target as HTMLSelectElement).value as any })"
      >
        <option value="">{{ t('calls.filters.direction') }}: {{ t('common.all') }}</option>
        <option value="inbound">{{ t('direction.inbound') }}</option>
        <option value="outbound">{{ t('direction.outbound') }}</option>
      </select>
      <select
        :class="selectClass"
        :value="cc.callFilters.status"
        @change="cc.setCallFilters({ status: ($event.target as HTMLSelectElement).value as any })"
      >
        <option value="">{{ t('calls.filters.status') }}: {{ t('common.all') }}</option>
        <option v-for="s in STATUSES" :key="s" :value="s">{{ t(`callStatus.${s}`) }}</option>
      </select>
      <select
        :class="selectClass"
        :value="cc.callFilters.queueId"
        @change="cc.setCallFilters({ queueId: ($event.target as HTMLSelectElement).value ? Number(($event.target as HTMLSelectElement).value) : '' })"
      >
        <option value="">{{ t('calls.filters.queue') }}: {{ t('common.all') }}</option>
        <option v-for="q in cc.queues" :key="q.id" :value="q.id">{{ q.name }}</option>
      </select>
      <select
        :class="selectClass"
        :value="cc.callFilters.period"
        @change="cc.setCallFilters({ period: ($event.target as HTMLSelectElement).value as any })"
      >
        <option value="">{{ t('calls.filters.period') }}: {{ t('common.all') }}</option>
        <option value="today">{{ t('common.today') }}</option>
        <option value="7d">{{ t('common.last7') }}</option>
        <option value="30d">{{ t('common.last30') }}</option>
      </select>
      <button
        type="button"
        class="ml-auto rounded-lg border border-themed px-3 py-2 text-sm text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
        @click="cc.resetCallFilters()"
      >
        {{ t('common.clear') }}
      </button>
    </div>

    <DataTable :columns="columns" :data="rows" :page-size="10" />

    <Drawer :open="!!selected" :title="t('calls.detailTitle')" width="max-w-lg" @close="selected = null">
      <div v-if="selected" class="space-y-6">
        <div class="flex items-center gap-3">
          <Avatar :name="selected.contactName || '#'" size="lg" />
          <div class="flex-1">
            <p class="text-lg font-semibold text-heading">{{ selected.contactName || t('calls.noContact') }}</p>
            <p class="text-sm text-muted">{{ selected.number }}</p>
          </div>
          <DirectionIcon :direction="selected.direction" :size="22" />
        </div>

        <div class="grid grid-cols-2 gap-3 text-sm">
          <div class="surface-card rounded-lg border p-3">
            <p class="text-xs text-muted">{{ t('calls.columns.status') }}</p>
            <div class="mt-1 font-medium text-heading"><StatusPill :status="selected.status" /></div>
          </div>
          <div class="surface-card rounded-lg border p-3">
            <p class="text-xs text-muted">{{ t('calls.columns.queue') }}</p>
            <div class="mt-1 font-medium text-heading">{{ queueName(cc.queues, selected.queueId) }}</div>
          </div>
          <div class="surface-card rounded-lg border p-3">
            <p class="text-xs text-muted">{{ t('calls.columns.agent') }}</p>
            <div class="mt-1 font-medium text-heading">{{ agentName(cc.agents, selected.agentId) }}</div>
          </div>
          <div class="surface-card rounded-lg border p-3">
            <p class="text-xs text-muted">{{ t('calls.columns.duration') }}</p>
            <div class="mt-1 font-medium text-heading"><span class="font-mono">{{ formatDuration(selected.duration) }}</span></div>
          </div>
          <div class="surface-card rounded-lg border p-3">
            <p class="text-xs text-muted">{{ t('calls.waitTime') }}</p>
            <div class="mt-1 font-medium text-heading"><span class="font-mono">{{ formatDuration(selected.waitTime) }}</span></div>
          </div>
          <div class="surface-card rounded-lg border p-3">
            <p class="text-xs text-muted">{{ t('calls.columns.time') }}</p>
            <div class="mt-1 font-medium text-heading">{{ formatTime(selected.startedAt, lang) }}</div>
          </div>
        </div>

        <div v-if="selected.hasRecording">
          <p class="mb-2 text-sm font-medium text-heading">{{ t('calls.recording') }}</p>
          <RecordingPlayer :duration="selected.duration" />
        </div>

        <div>
          <p class="mb-2 text-sm font-medium text-heading">{{ t('calls.transcript') }}</p>
          <pre class="surface-card whitespace-pre-wrap rounded-xl border p-4 text-xs leading-relaxed text-muted">{{ t('calls.transcriptMock') }}</pre>
        </div>

        <div>
          <p class="mb-3 text-sm font-medium text-heading">{{ t('disposition.label') }}</p>
          <div v-if="selected.disposition" class="mb-3">
            <Badge color="success" icon="check">{{ t(`disposition.${selected.disposition}`) }}</Badge>
          </div>
          <DispositionForm
            :key="selected.id"
            :initial-disposition="selected.disposition"
            :initial-notes="selected.notes"
            @submit="onDisposition"
          />
        </div>
      </div>
    </Drawer>
  </div>
</template>

<script setup lang="ts">
import { h, ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { ColumnDef } from '@tanstack/vue-table'
import { usePageTitle } from '@/composables/usePageTitle'
import { useCcStore } from '@/stores/cc'
import type { Call, CallDirection, CallStatus, Disposition } from '@/data/types'
import { filterCalls, agentName, queueName } from '@/data/query'
import { formatDuration, formatTime } from '@/lib/format'
import PageHeader from '@/components/app/PageHeader.vue'
import DataTable from '@/components/ui/DataTable.vue'
import Drawer from '@/components/ui/Drawer.vue'
import Badge from '@/components/ui/Badge.vue'
import Avatar from '@/components/ui/Avatar.vue'
import IconBase from '@/components/ui/IconBase.vue'
import DirectionIcon from '@/components/cc/DirectionIcon.vue'
import StatusPill from '@/components/cc/StatusPill.vue'
import RecordingPlayer from '@/components/cc/RecordingPlayer.vue'
import DispositionForm from '@/components/cc/DispositionForm.vue'

const STATUSES: CallStatus[] = ['ringing', 'in-progress', 'completed', 'abandoned', 'missed']

const { t, locale } = useI18n()
usePageTitle(() => t('calls.title'))
const lang = computed(() => locale.value)

const cc = useCcStore()
const selected = ref<Call | null>(null)

const selectClass = 'h-10 rounded-lg border border-themed bg-transparent px-3 text-sm text-body focus-ring'

const rows = computed(() => filterCalls(cc.calls, cc.callFilters))

const columns = computed<ColumnDef<Call, any>[]>(() => [
  {
    accessorKey: 'contactName',
    header: t('calls.columns.contact'),
    cell: ({ row }) => {
      const c = row.original
      return h('div', { class: 'flex items-center gap-2.5' }, [
        h(Avatar, { name: c.contactName || '#', size: 'sm' }),
        h('div', [
          h('p', { class: 'font-medium text-heading' }, c.contactName || t('calls.noContact')),
          h('p', { class: 'text-xs text-muted' }, c.number),
        ]),
      ])
    },
  },
  {
    accessorKey: 'direction',
    header: t('calls.columns.direction'),
    cell: ({ getValue }) => h(DirectionIcon, { direction: getValue() as CallDirection, withLabel: true }),
  },
  {
    id: 'agent',
    header: t('calls.columns.agent'),
    accessorFn: (c) => agentName(cc.agents, c.agentId),
  },
  {
    id: 'queue',
    header: t('calls.columns.queue'),
    accessorFn: (c) => queueName(cc.queues, c.queueId),
  },
  {
    accessorKey: 'status',
    header: t('calls.columns.status'),
    cell: ({ getValue }) => h(StatusPill, { status: getValue() as CallStatus }),
  },
  {
    accessorKey: 'duration',
    header: t('calls.columns.duration'),
    cell: ({ getValue }) => h('span', { class: 'font-mono text-xs' }, formatDuration(getValue() as number)),
  },
  {
    accessorKey: 'startedAt',
    header: t('calls.columns.time'),
    cell: ({ getValue }) => formatTime(getValue() as string, lang.value),
  },
  {
    id: 'actions',
    header: '',
    enableSorting: false,
    cell: ({ row }) =>
      h(
        'button',
        {
          type: 'button',
          class: 'text-brand-600 hover:text-brand-700',
          'aria-label': t('common.details'),
          onClick: () => (selected.value = row.original),
        },
        [h(IconBase, { name: 'chevron-right', size: 18 })]
      ),
  },
])

function onDisposition(d: Disposition, n: string) {
  if (!selected.value) return
  cc.setCallDisposition(selected.value.id, d, n)
  selected.value = { ...selected.value, disposition: d, notes: n }
}
</script>
