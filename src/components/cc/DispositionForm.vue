<template>
  <Form
    :validation-schema="schema"
    :initial-values="{ disposition: initialDisposition, notes: initialNotes }"
    class="space-y-4"
    @submit="onSubmit"
  >
    <FormField name="disposition" as="select" :label="t('disposition.label')">
      <option value="">{{ t('disposition.placeholder') }}</option>
      <option v-for="o in OPTIONS" :key="o" :value="o">{{ t(`disposition.${o}`) }}</option>
    </FormField>

    <FormField
      name="notes"
      as="textarea"
      :rows="4"
      :label="t('softphone.notes')"
      :placeholder="t('softphone.notesPlaceholder')"
    />

    <button
      type="submit"
      :disabled="disabled"
      class="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-brand-500 text-sm font-medium text-white transition hover:bg-brand-600 focus-ring disabled:cursor-not-allowed disabled:opacity-50"
    >
      <IconBase name="check" :size="16" />
      {{ t('softphone.saveDisposition') }}
    </button>
  </Form>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Form } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/yup'
import * as yup from 'yup'
import { useI18n } from 'vue-i18n'
import type { Disposition } from '@/data/types'
import FormField from '@/components/ui/FormField.vue'
import IconBase from '@/components/ui/IconBase.vue'

const props = withDefaults(
  defineProps<{
    initialDisposition?: Disposition
    initialNotes?: string
    disabled?: boolean
  }>(),
  { initialDisposition: '', initialNotes: '', disabled: false }
)

const emit = defineEmits<{ (e: 'submit', disposition: Disposition, notes: string): void }>()

const { t } = useI18n()

const OPTIONS: Exclude<Disposition, ''>[] = [
  'sale',
  'callback',
  'resolved',
  'not-interested',
  'no-answer',
  'voicemail',
]

const schema = computed(() =>
  toTypedSchema(
    yup.object({
      disposition: yup.string().required(t('disposition.placeholder')),
      notes: yup.string(),
    })
  )
)

function onSubmit(values: Record<string, any>) {
  emit('submit', values.disposition as Disposition, values.notes ?? '')
}
</script>
