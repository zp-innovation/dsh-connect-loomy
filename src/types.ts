export interface LoomyAccount {
  id: string
  label: string
  session: string
  phone?: string
  maskedPhone?: string
  userid?: string
  source?: 'desktop' | 'sms' | 'manual'
  active?: boolean
  disabled?: boolean
  dailyQuota?: number
  dailyCycleDate?: string
  createdAt?: number
  lastCheckinDate?: string
  lastError?: string
}

export interface LoomyCredits {
  permanent?: number
  daily?: number
  total?: number
}

export interface LoomyUsageWindow {
  used: number
  amount?: number
  limit?: number
  resetsAt?: number
  aside?: boolean
}

export interface LoomyUsageResult {
  error?: string
  signIn?: string
  balance?: number
  unit?: string
  credits?: Array<{ name: string; remain: number; unit?: string; expireAt?: number }>
  windows?: LoomyUsageWindow[]
  _windows?: LoomyUsageWindow[]
  _quota?: { known: boolean; value?: number; cycleDate?: string }
}

export interface LoomyModelProbeResult {
  modelId: string
  outcome: 'ok' | 'out-of-credit' | 'rate-limited' | 'model-busy' | 'rejected' | 'error'
  atMs: number
  latencyMs?: number
  ttftMs?: number
  tps?: number
  outputTokens?: number
  message?: string
}

export interface LoomyExpiringBatch {
  name: string
  remain: number
  expireAt: number
}

export interface LoomyCapabilities {
  showComposerCredits: boolean
  composerDockPosition: 'composer' | 'dock'
  pollIntervalSec: number
  sidebarPanelEnabled: boolean
  iconStyle: 'color' | 'mono'
  autoCheckin: boolean
  autoClaimTasks: boolean
  poolFailoverEnabled: boolean
  prioritizeExpiring: boolean
  poolOrderIds: string[]
  imageModelIds: string[]
  defaultEfforts: Record<string, string>
  contextOverrides: Record<string, number>
}

export interface LoomyDesktopCandidate {
  key: string
  source: string
  phone?: string
  maskedPhone?: string
  userid?: string
  readable: boolean
  alreadyAdded?: boolean
  error?: string
}

export interface LoomyPublicModel {
  id: string
  name: string
  rate?: number
  free?: boolean
  contextWindow: number
  maxTokens: number
  vision: boolean
  toolCall: boolean
  reasoning: boolean
  efforts: string[]
  defaultEffort?: string
}

export interface LoomyOnboardingSnapshot {
  earned: number
  total: number
  pending: Array<{ key: string; title: string; points: number }>
}

export interface LoomySnapshot {
  plugin: 'dsh-connect-loomy'
  version: string
  providerId: string
  origin: string
  enabled: boolean
  status: 'signed-in' | 'signed-out' | 'error'
  accounts: Array<LoomyAccount & {
    current: boolean
    health?: 'ok' | 'cooling' | 'out-of-credit' | 'rejected' | 'disabled'
    cooldownUntilMs?: number
    excludedReason?: string
    consecutiveFailures?: number
    lastSuccessAtMs?: number
    credits?: {
      total: number
      daily: number
      permanent: number
      dailyQuota?: number
      dailyResetAt?: string
      expiringSoon?: number
      nearestExpiryMs?: number
      batches?: LoomyExpiringBatch[]
      error?: string
    }
    creditsError?: string
  }>
  activeAccountId: string
  activeAccountName?: string
  credits?: {
    total: number
    daily: number
    permanent: number
    dailyQuota?: number
    dailyResetAt?: string
    fetchedAtMs: number
  }
  creditsError?: string
  checkin?: {
    todayCheckedIn: boolean
    cycleDate: string
    onboarding?: LoomyOnboardingSnapshot
    inviteCodes?: Array<{ code: string; usedCount: number; maxUses: number; status: string }>
    activated?: boolean
  }
  desktopCandidates: LoomyDesktopCandidate[]
  models: LoomyPublicModel[]
  visibleModelIds: string[]
  capabilities: LoomyCapabilities
  probes: Record<string, LoomyModelProbeResult>
  catalogSource: 'remote' | 'fallback'
  catalogRefreshedAtMs?: number
  recentFailures: string[]
  poolLogs?: Array<{ atMs: number; level: 'info' | 'warn' | 'error'; message: string; accountId?: string; modelId?: string }>
  logs: string[]
}

export interface LoomyConfigShape {
  accounts?: LoomyAccount[]
  activeAccountId?: string
  enabled?: boolean
  showCreditsInMainUi?: boolean
  composerDockPosition?: 'composer' | 'dock'
  pollIntervalSec?: number
  sidebarPanelEnabled?: boolean
  iconStyle?: 'color' | 'mono'
  autoCheckin?: boolean
  autoClaimTasks?: boolean
  poolFailoverEnabled?: boolean
  prioritizeExpiring?: boolean
  poolOrderIds?: string[]
  trustedHosts?: string[]
  lastCatalog?: any[]
  enabledModelIds?: string[]
  modelOrder?: string[]
  imageModelIds?: string[]
  defaultEfforts?: Record<string, string>
  contextOverrides?: Record<string, number>
}
