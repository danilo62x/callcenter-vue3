<template>
  <div>
    <PageHeader :title="t('dashboard.title')" :subtitle="t('dashboard.welcome', { name: user?.name ?? '' })" />

    <div class="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
      <StatsCard :title="t('dashboard.kpis.callsToday')" :value="m.callsToday" icon="phone" accent="brand" trend="up" trend-value="8%" />
      <StatsCard :title="t('dashboard.kpis.waiting')" :value="m.waiting" icon="clock" accent="warning" />
      <StatsCard :title="t('dashboard.kpis.aht')" :value="formatDurationShort(m.aht)" icon="headset" accent="info" />
      <StatsCard :title="t('dashboard.kpis.serviceLevel')" :value="percent(m.serviceLevel)" icon="check-circle" accent="success" trend="up" trend-value="3%" />
    </div>

    <div class="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-3">
      <div class="surface-card rounded-2xl border p-5 xl:col-span-2">
        <h3 class="text-base font-semibold text-heading">{{ t('dashboard.byHourTitle') }}</h3>
        <p class="text-sm text-muted">{{ t('dashboard.byHourSubtitle') }}</p>
        <div class="mt-4">
          <ApexChart type="area" :height="300" :series="byHourSeries" :options="byHourOptions" />
        </div>
      </div>

      <div class="surface-card rounded-2xl border p-5">
        <h3 class="text-base font-semibold text-heading">{{ t('dashboard.directionTitle') }}</h3>
        <div class="mt-4">
          <ApexChart type="donut" :height="300" :series="dirSeries" :options="dirOptions" />
        </div>
      </div>
    </div>

    <div class="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-3">
      <div class="surface-card rounded-2xl border p-5">
        <h3 class="text-base font-semibold text-heading">{{ t('dashboard.queueTitle') }}</h3>
        <div class="mt-4">
          <ApexChart type="donut" :height="300" :series="queueSeries" :options="queueOptions" />
        </div>
      </div>

      <div class="xl:col-span-2">
        <div class="mb-3 flex items-center justify-between">
          <h3 class="text-base font-semibold text-heading">{{ t('dashboard.liveQueues') }}</h3>
          <RouterLink to="/app/filas" class="text-sm font-medium text-brand-600 hover:text-brand-700">{{ t('common.viewAll') }}</RouterLink>
        </div>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <QueueCard v-for="s in qStats.slice(0, 4)" :key="s.queue.id" :queue="s.queue" />
        </div>
      </div>
    </div>

    <div class="mt-5">
      <div class="mb-3 flex items-center justify-between">
        <h3 class="text-base font-semibold text-heading">{{ t('dashboard.liveAgents') }}</h3>
        <RouterLink to="/app/agentes" class="text-sm font-medium text-brand-600 hover:text-brand-700">{{ t('common.viewAll') }}</RouterLink>
      </div>
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <AgentCard v-for="a in liveAgents" :key="a.id" :agent="a" :queue-name="queueName(cc.queues, a.queueId)" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { ApexOptions } from 'apexcharts'
import { usePageTitle } from '@/composables/usePageTitle'
import { useAuthStore } from '@/stores/auth'
import { useCcStore } from '@/stores/cc'
import { computeMetrics, callsByHour, byDirection, queueStats, queueName } from '@/data/query'
import { formatDurationShort, percent } from '@/lib/format'
import PageHeader from '@/components/app/PageHeader.vue'
import StatsCard from '@/components/ui/StatsCard.vue'
import ApexChart from '@/components/ui/ApexChart.vue'
import QueueCard from '@/components/cc/QueueCard.vue'
import AgentCard from '@/components/cc/AgentCard.vue'

const { t } = useI18n()
usePageTitle(() => t('dashboard.title'))

const auth = useAuthStore()
const cc = useCcStore()
const user = computed(() => auth.user)

const m = computed(() => computeMetrics(cc.calls, cc.queues, cc.agents))
const hours = callsByHour()
const dir = computed(() => byDirection(cc.calls))
const qStats = computed(() => queueStats(cc.queues, cc.calls))

const liveAgents = computed(() => {
  const order: Record<string, number> = { 'on-call': 0, available: 1, paused: 2, offline: 3 }
  return [...cc.agents].sort((a, b) => order[a.status] - order[b.status]).slice(0, 6)
})

const byHourSeries = computed(() => [
  { name: t('direction.inbound'), data: hours.map((h) => h.inbound) },
  { name: t('direction.outbound'), data: hours.map((h) => h.outbound) },
])

const byHourOptions = computed<ApexOptions>(() => ({
  chart: { stacked: false },
  xaxis: { categories: hours.map((h) => h.hour) },
  fill: { type: 'gradient', gradient: { opacityFrom: 0.4, opacityTo: 0.05 } },
  legend: { show: true, position: 'top' },
  colors: ['#12b76a', '#465fff'],
}))

const dirSeries = computed(() => [dir.value.inbound, dir.value.outbound])
const dirOptions = computed<ApexOptions>(() => ({
  labels: [t('direction.inbound'), t('direction.outbound')],
  legend: { position: 'bottom' },
  colors: ['#12b76a', '#465fff'],
  plotOptions: { pie: { donut: { size: '68%' } } },
}))

const queueSeries = computed(() => cc.queues.map((q) => cc.calls.filter((c) => c.queueId === q.id).length))
const queueOptions = computed<ApexOptions>(() => ({
  labels: cc.queues.map((q) => q.name),
  legend: { position: 'bottom' },
  colors: cc.queues.map((q) => q.color),
  plotOptions: { pie: { donut: { size: '68%' } } },
}))
</script>
