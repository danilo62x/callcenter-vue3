<template>
  <div>
    <PageHeader :title="t('campaigns.title')" :subtitle="t('campaigns.subtitle')">
      <template #action>
        <button
          type="button"
          class="flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
          @click="createOpen = true"
        >
          <IconBase name="plus" :size="16" />
          {{ t('campaigns.newCampaign') }}
        </button>
      </template>
    </PageHeader>

    <div class="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <div v-for="c in cc.campaigns" :key="c.id" class="surface-card rounded-2xl border p-5">
        <div class="flex items-start justify-between gap-3">
          <div>
            <h3 class="text-base font-semibold text-heading">{{ c.name }}</h3>
            <p class="mt-0.5 text-xs text-muted">
              {{ queueName(cc.queues, c.queueId) }} · {{ c.callerId }} · {{ formatDate(c.startDate, lang) }}
            </p>
          </div>
          <Badge :color="STATUS_COLOR[c.status]" dot>{{ t(`campaignStatus.${c.status}`) }}</Badge>
        </div>

        <div class="mt-5">
          <div class="mb-1.5 flex items-center justify-between text-xs">
            <span class="text-muted">{{ t('campaigns.progress') }}</span>
            <span class="font-medium text-heading">
              {{ formatNumber(c.dialed, lang) }} / {{ formatNumber(c.total, lang) }} ({{ percent(campaignProgress(c).progress) }})
            </span>
          </div>
          <div class="h-2 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
            <div class="h-full rounded-full bg-brand-500" :style="{ width: `${campaignProgress(c).progress}%` }" />
          </div>
        </div>

        <div class="mt-4 flex items-center justify-between border-t border-themed pt-4">
          <div>
            <p class="text-xs text-muted">{{ t('campaigns.conversion') }}</p>
            <p class="text-lg font-bold text-success-600 dark:text-success-500">{{ percent(campaignProgress(c).conversion) }}</p>
          </div>
          <div class="flex gap-2">
            <button
              type="button"
              class="rounded-lg border border-themed px-3 py-2 text-xs font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
              @click="selected = c"
            >
              {{ t('common.details') }}
            </button>
            <button
              v-if="c.status === 'running'"
              type="button"
              class="flex items-center gap-1.5 rounded-lg border border-themed px-3 py-2 text-xs font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
              @click="onPause(c.id)"
            >
              <IconBase name="pause" :size="14" /> {{ t('campaigns.pause') }}
            </button>
            <button
              v-else-if="c.status !== 'completed'"
              type="button"
              class="flex items-center gap-1.5 rounded-lg bg-success-500 px-3 py-2 text-xs font-medium text-white transition hover:bg-success-600"
              @click="onStart(c.id)"
            >
              <IconBase name="play" :size="14" /> {{ t('campaigns.start') }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Create campaign modal -->
    <ModalBase v-model="createOpen" :title="t('campaigns.newCampaign')" size="md">
      <Form :validation-schema="schema" :initial-values="initialForm" class="space-y-4" @submit="onCreate">
        <FormField name="name" :label="t('campaigns.form.name')" placeholder="Black Friday 2026" />
        <div class="grid grid-cols-2 gap-4">
          <FormField name="total" type="number" :label="t('campaigns.form.total')" />
          <FormField name="callerId" :label="t('campaigns.form.callerId')" />
        </div>
        <div class="grid grid-cols-2 gap-4">
          <FormField name="queueId" as="select" :label="t('campaigns.form.queue')">
            <option v-for="q in cc.queues" :key="q.id" :value="q.id">{{ q.name }}</option>
          </FormField>
          <FormField name="startDate" type="date" :label="t('campaigns.form.startDate')" />
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button
            type="button"
            class="rounded-lg border border-themed px-4 py-2 text-sm text-body hover:bg-gray-50 dark:hover:bg-gray-800"
            @click="createOpen = false"
          >
            {{ t('common.cancel') }}
          </button>
          <button type="submit" class="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600">
            {{ t('common.create') }}
          </button>
        </div>
      </Form>
    </ModalBase>

    <!-- Campaign contacts modal -->
    <ModalBase
      :model-value="!!selected"
      :title="selected?.name"
      :subtitle="t('campaigns.contactsTitle')"
      size="lg"
      @update:model-value="(v) => { if (!v) selected = null }"
    >
      <div v-if="selected" class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead>
            <tr class="border-b border-themed text-muted">
              <th class="pb-2 pr-4 font-medium">{{ t('calls.columns.contact') }}</th>
              <th class="pb-2 pr-4 font-medium">{{ t('softphone.dialPlaceholder') }}</th>
              <th class="pb-2 pr-4 font-medium">{{ t('calls.columns.status') }}</th>
              <th class="pb-2 text-right font-medium">{{ t('campaigns.dialed') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in selectedContacts" :key="c.id" class="border-b border-themed last:border-0">
              <td class="py-2.5 pr-4 font-medium text-heading">{{ c.name }}</td>
              <td class="py-2.5 pr-4 text-muted">{{ c.number }}</td>
              <td class="py-2.5 pr-4"><Badge :color="OUTCOME_COLOR[c.outcome]" dot>{{ t(`outcome.${c.outcome}`) }}</Badge></td>
              <td class="py-2.5 text-right text-muted">{{ c.attempts }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </ModalBase>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { Form } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/yup'
import * as yup from 'yup'
import { useI18n } from 'vue-i18n'
import { usePageTitle } from '@/composables/usePageTitle'
import { useCcStore } from '@/stores/cc'
import { useUiStore } from '@/stores/ui'
import type { Campaign, CampaignStatus, ContactOutcome } from '@/data/types'
import { campaignProgress, queueName } from '@/data/query'
import { formatDate, formatNumber, percent } from '@/lib/format'
import PageHeader from '@/components/app/PageHeader.vue'
import ModalBase from '@/components/ui/ModalBase.vue'
import Badge from '@/components/ui/Badge.vue'
import IconBase from '@/components/ui/IconBase.vue'
import FormField from '@/components/ui/FormField.vue'

const STATUS_COLOR: Record<CampaignStatus, 'brand' | 'success' | 'warning' | 'gray'> = {
  running: 'success',
  paused: 'warning',
  scheduled: 'brand',
  completed: 'gray',
}

const OUTCOME_COLOR: Record<ContactOutcome, 'brand' | 'success' | 'warning' | 'error' | 'gray'> = {
  pending: 'gray',
  contacted: 'brand',
  converted: 'success',
  failed: 'error',
}

const { t, locale } = useI18n()
usePageTitle(() => t('campaigns.title'))
const lang = computed(() => locale.value)

const cc = useCcStore()
const ui = useUiStore()

const createOpen = ref(false)
const selected = ref<Campaign | null>(null)

const initialForm = computed(() => ({
  name: '',
  total: 500,
  callerId: '+55 11 4000-0000',
  queueId: cc.queues[0]?.id ?? 1,
  startDate: new Date().toISOString().slice(0, 10),
}))

const schema = computed(() =>
  toTypedSchema(
    yup.object({
      name: yup.string().required(t('campaigns.form.errors.name')),
      total: yup.number().min(1, t('campaigns.form.errors.total')).required(t('campaigns.form.errors.total')),
      callerId: yup.string().required(t('campaigns.form.errors.callerId')),
      queueId: yup.number().required(),
      startDate: yup.string().required(),
    })
  )
)

const selectedContacts = computed(() =>
  selected.value ? cc.contacts.filter((c) => c.campaignId === selected.value!.id) : []
)

function onStart(id: number) {
  cc.startCampaign(id)
  ui.notify(t('campaigns.started'), 'success')
}
function onPause(id: number) {
  cc.pauseCampaign(id)
  ui.notify(t('campaigns.paused'), 'warning')
}
function onCreate(values: Record<string, any>) {
  cc.addCampaign({
    name: values.name,
    status: 'scheduled',
    total: Number(values.total),
    queueId: Number(values.queueId),
    startDate: values.startDate,
    callerId: values.callerId,
  })
  ui.notify(t('campaigns.created'), 'success')
  createOpen.value = false
}
</script>
