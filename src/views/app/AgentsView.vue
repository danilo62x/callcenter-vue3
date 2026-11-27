<template>
  <div>
    <PageHeader :title="t('agents.title')" :subtitle="t('agents.subtitle')" />

    <div class="grid grid-cols-2 gap-5 sm:grid-cols-4">
      <StatsCard :title="t('statuses.available')" :value="stats.available" icon="users" accent="success" />
      <StatsCard :title="t('statuses.on-call')" :value="stats.onCall" icon="phone" accent="brand" />
      <StatsCard :title="t('statuses.paused')" :value="stats.paused" icon="pause" accent="warning" />
      <StatsCard :title="t('statuses.offline')" :value="stats.offline" icon="phone-off" accent="error" />
    </div>

    <div class="mt-6">
      <DataTable :columns="columns" :data="cc.agents" :page-size="10" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { h, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { ColumnDef } from '@tanstack/vue-table'
import { usePageTitle } from '@/composables/usePageTitle'
import { useCcStore } from '@/stores/cc'
import { useUiStore } from '@/stores/ui'
import type { Agent, AgentStatus } from '@/data/types'
import { agentStats, queueName } from '@/data/query'
import { formatDurationShort } from '@/lib/format'
import PageHeader from '@/components/app/PageHeader.vue'
import StatsCard from '@/components/ui/StatsCard.vue'
import DataTable from '@/components/ui/DataTable.vue'
import Avatar from '@/components/ui/Avatar.vue'
import IconBase from '@/components/ui/IconBase.vue'
import StatusDot from '@/components/cc/StatusDot.vue'

const STATUSES: AgentStatus[] = ['available', 'on-call', 'paused', 'offline']

const { t } = useI18n()
usePageTitle(() => t('agents.title'))

const cc = useCcStore()
const ui = useUiStore()

const stats = computed(() => agentStats(cc.agents))

const columns = computed<ColumnDef<Agent, any>[]>(() => [
  {
    accessorKey: 'name',
    header: t('agents.columns.agent'),
    cell: ({ row }) =>
      h('div', { class: 'flex items-center gap-2.5' }, [
        h(Avatar, { src: row.original.avatar, name: row.original.name, size: 'sm' }),
        h('div', [
          h('p', { class: 'font-medium text-heading' }, row.original.name),
          h('p', { class: 'text-xs text-muted' }, row.original.email),
        ]),
      ]),
  },
  {
    accessorKey: 'extension',
    header: t('agents.columns.extension'),
    cell: ({ getValue }) =>
      h('span', { class: 'flex items-center gap-1 font-mono text-xs text-muted' }, [
        h(IconBase, { name: 'hash', size: 12 }),
        ' ' + (getValue() as string),
      ]),
  },
  {
    accessorKey: 'status',
    header: t('agents.columns.status'),
    cell: ({ getValue }) => {
      const s = getValue() as AgentStatus
      return h('span', { class: 'inline-flex items-center gap-2' }, [
        h(StatusDot, { status: s, size: 'sm' }),
        h('span', { class: 'text-sm' }, t(`statuses.${s}`)),
      ])
    },
  },
  {
    id: 'queue',
    header: t('agents.columns.queue'),
    accessorFn: (a) => queueName(cc.queues, a.queueId),
  },
  {
    accessorKey: 'callsToday',
    header: t('agents.columns.calls'),
  },
  {
    accessorKey: 'aht',
    header: t('agents.columns.aht'),
    cell: ({ getValue }) => (getValue() ? formatDurationShort(getValue() as number) : '—'),
  },
  {
    id: 'actions',
    header: t('agents.setStatus'),
    enableSorting: false,
    cell: ({ row }) =>
      h(
        'select',
        {
          value: row.original.status,
          class: 'h-9 rounded-lg border border-themed bg-transparent px-2 text-xs text-body focus-ring',
          onChange: (e: Event) => {
            const s = (e.target as HTMLSelectElement).value as AgentStatus
            cc.setAgentStatus(row.original.id, s)
            ui.notify(t('agents.statusChanged', { status: t(`statuses.${s}`) }), 'success')
          },
        },
        STATUSES.map((s) => h('option', { value: s }, t(`statuses.${s}`)))
      ),
  },
])
</script>
