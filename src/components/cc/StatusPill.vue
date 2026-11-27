<template>
  <Badge :color="COLOR[status]" dot>{{ t(`callStatus.${status}`) }}</Badge>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { CallStatus } from '@/data/types'
import Badge from '@/components/ui/Badge.vue'

type Color = 'brand' | 'success' | 'warning' | 'error' | 'gray'

defineProps<{ status: CallStatus }>()

const { t } = useI18n()

const COLOR: Record<CallStatus, Color> = {
  ringing: 'warning',
  'in-progress': 'brand',
  completed: 'success',
  abandoned: 'error',
  missed: 'gray',
}
</script>
