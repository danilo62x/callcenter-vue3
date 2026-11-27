<template>
  <div>
    <PageHeader :title="t('queues.title')" :subtitle="t('queues.subtitle')" />

    <div class="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
      <StatsCard :title="t('queues.waiting')" :value="totalWaiting" icon="clock" accent="warning" />
      <StatsCard :title="t('queues.serviceLevel')" :value="percent(avgSla)" icon="check-circle" accent="success" />
      <StatsCard :title="t('statuses.available')" :value="stats.available" icon="users" accent="brand" />
      <StatsCard :title="t('statuses.on-call')" :value="stats.onCall" icon="phone" accent="info" />
    </div>

    <div class="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      <QueueCard v-for="q in cc.queues" :key="q.id" :queue="q" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePageTitle } from '@/composables/usePageTitle'
import { useCcStore } from '@/stores/cc'
import { agentStats } from '@/data/query'
import { percent } from '@/lib/format'
import PageHeader from '@/components/app/PageHeader.vue'
import StatsCard from '@/components/ui/StatsCard.vue'
import QueueCard from '@/components/cc/QueueCard.vue'

const { t } = useI18n()
usePageTitle(() => t('queues.title'))
const cc = useCcStore()

const totalWaiting = computed(() => cc.queues.reduce((s, q) => s + q.waiting, 0))
const avgSla = computed(() =>
  cc.queues.length ? Math.round(cc.queues.reduce((s, q) => s + q.serviceLevel, 0) / cc.queues.length) : 0
)
const stats = computed(() => agentStats(cc.agents))
</script>
