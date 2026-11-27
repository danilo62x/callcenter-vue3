<template>
  <span
    class="inline-flex items-center gap-1.5"
    :class="inbound ? 'text-success-600 dark:text-success-500' : 'text-brand-600 dark:text-brand-400'"
  >
    <IconBase :name="inbound ? 'phone-incoming' : 'phone-outgoing'" :size="size" />
    <span v-if="withLabel" class="text-sm">{{ t(`direction.${direction}`) }}</span>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { CallDirection } from '@/data/types'
import IconBase from '@/components/ui/IconBase.vue'

const props = withDefaults(
  defineProps<{
    direction: CallDirection
    withLabel?: boolean
    size?: number
  }>(),
  { withLabel: false, size: 16 }
)

const { t } = useI18n()
const inbound = computed(() => props.direction === 'inbound')
</script>
