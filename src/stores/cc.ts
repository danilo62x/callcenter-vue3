import { defineStore } from 'pinia'
import { ref } from 'vue'
import { AGENTS, CALLS, CAMPAIGNS, CAMPAIGN_CONTACTS, QUEUES } from '@/data/mock'
import type {
  Agent,
  AgentStatus,
  Call,
  CallDirection,
  CallStatus,
  Campaign,
  CampaignContact,
  Disposition,
  Queue,
} from '@/data/types'
import type { CallFilters } from '@/data/query'

/** Live softphone call state (the agent's current/last interaction). */
export interface ActiveCall {
  id: number
  number: string
  contactName: string
  direction: CallDirection
  queueId: number
  /** unix ms the call was connected (drives the live timer) */
  connectedAt: number
  status: 'dialing' | 'active' | 'ended'
  muted: boolean
  onHold: boolean
}

const DEFAULT_FILTERS: CallFilters = { query: '', direction: '', status: '', queueId: '', period: '' }

let seq = 6000
const nextId = () => ++seq

const STATUS_FLOW: Record<CallStatus, CallStatus> = {
  ringing: 'in-progress',
  'in-progress': 'completed',
  completed: 'completed',
  abandoned: 'abandoned',
  missed: 'missed',
}

export const useCcStore = defineStore(
  'cc-cc',
  () => {
    const agents = ref<Agent[]>([...AGENTS])
    const queues = ref<Queue[]>([...QUEUES])
    const calls = ref<Call[]>([...CALLS])
    const campaigns = ref<Campaign[]>([...CAMPAIGNS])
    const contacts = ref<CampaignContact[]>([...CAMPAIGN_CONTACTS])

    // Persisted UI state for the calls table + the in-progress call.
    const callFilters = ref<CallFilters>({ ...DEFAULT_FILTERS })
    const activeCall = ref<ActiveCall | null>(null)

    // ---- Agents ----------------------------------------------------------
    function setAgentStatus(id: number, status: AgentStatus) {
      agents.value = agents.value.map((a) => (a.id === id ? { ...a, status } : a))
    }

    // ---- Calls -----------------------------------------------------------
    function addCall(c: Omit<Call, 'id'>): Call {
      const id = nextId()
      const call: Call = { ...c, id }
      calls.value = [call, ...calls.value]
      return call
    }

    function setCallDisposition(id: number, disposition: Disposition, notes?: string) {
      calls.value = calls.value.map((c) =>
        c.id === id ? { ...c, disposition, notes: notes ?? c.notes } : c
      )
    }

    /** Advance a call through its lifecycle (ringing -> in-progress -> completed). */
    function advanceCallStatus(id: number) {
      calls.value = calls.value.map((c) => (c.id === id ? { ...c, status: STATUS_FLOW[c.status] } : c))
    }

    // ---- Softphone -------------------------------------------------------
    function startCall(
      number: string,
      opts?: Partial<Pick<ActiveCall, 'contactName' | 'direction' | 'queueId'>>
    ) {
      activeCall.value = {
        id: nextId(),
        number,
        contactName: opts?.contactName ?? '',
        direction: opts?.direction ?? 'outbound',
        queueId: opts?.queueId ?? queues.value[0]?.id ?? 1,
        connectedAt: Date.now(),
        status: 'active',
        muted: false,
        onHold: false,
      }
    }

    function toggleMute() {
      if (!activeCall.value) return
      activeCall.value = { ...activeCall.value, muted: !activeCall.value.muted }
    }

    function toggleHold() {
      if (!activeCall.value) return
      activeCall.value = { ...activeCall.value, onHold: !activeCall.value.onHold }
    }

    function endCall(disposition?: Disposition, notes?: string) {
      const ac = activeCall.value
      if (!ac) return
      const duration = Math.round((Date.now() - ac.connectedAt) / 1000)
      const call: Call = {
        id: ac.id,
        number: ac.number,
        contactName: ac.contactName,
        direction: ac.direction,
        agentId: 2,
        queueId: ac.queueId,
        status: 'completed',
        duration,
        startedAt: new Date(ac.connectedAt).toISOString(),
        waitTime: 0,
        hasRecording: true,
        disposition: disposition ?? '',
        notes: notes ?? '',
      }
      calls.value = [call, ...calls.value]
      activeCall.value = { ...ac, status: 'ended' }
    }

    function clearActiveCall() {
      activeCall.value = null
    }

    // ---- Campaigns -------------------------------------------------------
    function startCampaign(id: number) {
      campaigns.value = campaigns.value.map((c) => (c.id === id ? { ...c, status: 'running' } : c))
    }

    function pauseCampaign(id: number) {
      campaigns.value = campaigns.value.map((c) => (c.id === id ? { ...c, status: 'paused' } : c))
    }

    function addCampaign(c: Omit<Campaign, 'id' | 'dialed' | 'conversions'>): Campaign {
      const id = nextId()
      const campaign: Campaign = { ...c, id, dialed: 0, conversions: 0 }
      campaigns.value = [campaign, ...campaigns.value]
      return campaign
    }

    // ---- Filters ---------------------------------------------------------
    function setCallFilters(patch: Partial<CallFilters>) {
      callFilters.value = { ...callFilters.value, ...patch }
    }

    function resetCallFilters() {
      callFilters.value = { ...DEFAULT_FILTERS }
    }

    function reset() {
      agents.value = [...AGENTS]
      queues.value = [...QUEUES]
      calls.value = [...CALLS]
      campaigns.value = [...CAMPAIGNS]
      contacts.value = [...CAMPAIGN_CONTACTS]
      callFilters.value = { ...DEFAULT_FILTERS }
      activeCall.value = null
    }

    return {
      agents,
      queues,
      calls,
      campaigns,
      contacts,
      callFilters,
      activeCall,
      setAgentStatus,
      addCall,
      setCallDisposition,
      advanceCallStatus,
      startCall,
      toggleMute,
      toggleHold,
      endCall,
      clearActiveCall,
      startCampaign,
      pauseCampaign,
      addCampaign,
      setCallFilters,
      resetCallFilters,
      reset,
    }
  },
  {
    persist: {
      // Persist the active call + filters (per SPEC); domain lists rehydrate from mock.
      key: 'cc-cc',
      pick: ['activeCall', 'callFilters'],
    },
  }
)
