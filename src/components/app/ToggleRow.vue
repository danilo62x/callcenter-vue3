<template>
  <div class="flex items-center justify-between gap-4">
    <div>
      <p class="text-sm font-medium text-heading">{{ label }}</p>
      <p class="text-xs text-muted">{{ desc }}</p>
    </div>
    <SwitchToggle :model-value="modelValue" @update:model-value="(v) => emit('update:modelValue', v)" />
  </div>
</template>

<script setup lang="ts">
import SwitchToggle from '@/components/ui/SwitchToggle.vue'

defineProps<{
  label: string
  desc: string
  modelValue: boolean
}>()

const emit = defineEmits<{ (e: 'update:modelValue', val: boolean): void }>()
</script>
