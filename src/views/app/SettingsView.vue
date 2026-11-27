<template>
  <div>
    <PageHeader :title="t('settings.title')" :subtitle="t('settings.subtitle')" />
    <div class="surface-card rounded-2xl border p-5 md:p-6">
      <Tabs v-model="tab" :tabs="tabItems">
        <!-- Profile -->
        <template #tab-0>
          <div class="max-w-xl space-y-5">
            <div class="flex items-center gap-4">
              <Avatar :name="name || '?'" size="xl" />
              <div>
                <p class="text-base font-semibold text-heading">{{ name }}</p>
                <p class="text-sm text-muted">{{ user?.role }}</p>
              </div>
            </div>
            <div>
              <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('settings.profile.name') }}</label>
              <input v-model="name" :class="field" />
            </div>
            <div>
              <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('settings.profile.email') }}</label>
              <input v-model="email" :class="field" />
            </div>
            <div>
              <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('settings.profile.extension') }}</label>
              <input v-model="extension" :class="field" />
            </div>
            <button type="button" class="rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-600" @click="saveProfile">
              {{ t('common.save') }}
            </button>
          </div>
        </template>

        <!-- Telephony -->
        <template #tab-1>
          <div class="max-w-xl space-y-5">
            <div>
              <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('settings.telephony.sipServer') }}</label>
              <input value="sip.nimbuscall.com" :class="field" />
            </div>
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('settings.telephony.extension') }}</label>
                <input v-model="extension" :class="field" />
              </div>
              <div>
                <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('settings.telephony.codec') }}</label>
                <select value="opus" :class="field">
                  <option value="opus">Opus</option>
                  <option value="g711">G.711</option>
                  <option value="g729">G.729</option>
                </select>
              </div>
            </div>
            <ToggleRow :label="t('settings.telephony.autoAnswer')" :desc="t('settings.telephony.autoAnswerDesc')" v-model="autoAnswer" />
            <ToggleRow :label="t('settings.telephony.recording')" :desc="t('settings.telephony.recordingDesc')" v-model="recording" />
            <button type="button" class="rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-600" @click="save">
              {{ t('common.save') }}
            </button>
          </div>
        </template>

        <!-- Queues -->
        <template #tab-2>
          <div class="max-w-xl space-y-3">
            <p class="text-sm text-muted">{{ t('settings.queues.desc') }}</p>
            <div v-for="q in cc.queues" :key="q.id" class="surface-card flex items-center justify-between rounded-xl border p-4">
              <div class="flex items-center gap-3">
                <span class="flex h-9 w-9 items-center justify-center rounded-lg text-white" :style="{ backgroundColor: q.color }">
                  <IconBase name="headset" :size="16" />
                </span>
                <div>
                  <p class="text-sm font-medium text-heading">{{ q.name }}</p>
                  <p class="text-xs text-muted">{{ q.agents }} {{ t('queues.agents').toLowerCase() }}</p>
                </div>
              </div>
              <SwitchToggle :model-value="myQueues.includes(q.id)" @update:model-value="() => toggleQueue(q.id)" />
            </div>
          </div>
        </template>

        <!-- Notifications -->
        <template #tab-3>
          <div class="max-w-xl space-y-5">
            <ToggleRow :label="t('settings.notifications.queueAlerts')" :desc="t('settings.notifications.queueAlertsDesc')" v-model="queueAlerts" />
            <ToggleRow :label="t('settings.notifications.slaAlerts')" :desc="t('settings.notifications.slaAlertsDesc')" v-model="slaAlerts" />
            <ToggleRow :label="t('settings.notifications.campaignAlerts')" :desc="t('settings.notifications.campaignAlertsDesc')" v-model="campaignAlerts" />
            <button type="button" class="rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-600" @click="save">
              {{ t('common.save') }}
            </button>
          </div>
        </template>
      </Tabs>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePageTitle } from '@/composables/usePageTitle'
import { useAuthStore } from '@/stores/auth'
import { useCcStore } from '@/stores/cc'
import { useUiStore } from '@/stores/ui'
import PageHeader from '@/components/app/PageHeader.vue'
import Tabs, { type TabItem } from '@/components/ui/Tabs.vue'
import SwitchToggle from '@/components/ui/SwitchToggle.vue'
import Avatar from '@/components/ui/Avatar.vue'
import IconBase from '@/components/ui/IconBase.vue'
import ToggleRow from '@/components/app/ToggleRow.vue'

const { t } = useI18n()
usePageTitle(() => t('settings.title'))

const auth = useAuthStore()
const cc = useCcStore()
const ui = useUiStore()
const user = computed(() => auth.user)

const tab = ref(0)
const name = ref(user.value?.name ?? '')
const email = ref(user.value?.email ?? '')
const extension = ref(user.value?.extension ?? '')

const autoAnswer = ref(true)
const recording = ref(true)
const queueAlerts = ref(true)
const slaAlerts = ref(true)
const campaignAlerts = ref(false)
const myQueues = ref<number[]>(cc.queues.slice(0, 2).map((q) => q.id))

const field = 'h-11 w-full rounded-lg border border-themed bg-transparent px-3.5 text-sm text-body focus-ring'

const tabItems = computed<TabItem[]>(() => [
  { label: t('settings.tabs.profile'), icon: 'user' },
  { label: t('settings.tabs.telephony'), icon: 'headset' },
  { label: t('settings.tabs.queues'), icon: 'layers' },
  { label: t('settings.tabs.notifications'), icon: 'bell' },
])

function save() {
  ui.notifySuccess(t('settings.saved'))
}

function saveProfile() {
  auth.updateProfile({ name: name.value, email: email.value, extension: extension.value })
  save()
}

function toggleQueue(id: number) {
  myQueues.value = myQueues.value.includes(id)
    ? myQueues.value.filter((x) => x !== id)
    : [...myQueues.value, id]
}
</script>
