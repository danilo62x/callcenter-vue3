<template>
  <div class="surface-card flex items-center gap-3 rounded-xl border p-3">
    <Avatar :src="agent.avatar" :name="agent.name" size="md" />
    <div class="min-w-0 flex-1">
      <div class="flex items-center gap-2">
        <p class="truncate text-sm font-semibold text-heading">{{ agent.name }}</p>
        <StatusDot :status="agent.status" size="sm" />
      </div>
      <p class="text-xs text-muted">
        {{ t('statuses.' + agent.status) }}{{ queueName ? ` · ${queueName}` : '' }}
      </p>
    </div>
    <div class="hidden shrink-0 text-right sm:block">
      <span class="flex items-center justify-end gap-1 text-xs text-muted">
        <IconBase name="hash" :size="12" /> {{ agent.extension }}
      </span>
      <span class="text-xs text-muted">
        {{ agent.callsToday }} · {{ agent.aht ? formatDurationShort(agent.aht) : '—' }}
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { Agent } from '@/data/types'
import { formatDurationShort } from '@/lib/format'
import Avatar from '@/components/ui/Avatar.vue'
import IconBase from '@/components/ui/IconBase.vue'
import StatusDot from './StatusDot.vue'

defineProps<{
  agent: Agent
  queueName?: string
}>()

const { t } = useI18n()
</script>
