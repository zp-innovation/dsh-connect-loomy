export interface LoomyAccount {
  id: string
  label: string
  session: string
  phone?: string
  userid?: string
  active?: boolean
  disabled?: boolean
  dailyQuota?: number
  dailyCycleDate?: string
  createdAt?: number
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

export interface LoomyConfigShape {
  accounts?: LoomyAccount[]
  activeAccountId?: string
  enabled?: boolean
  showCreditsInMainUi?: boolean
  autoCheckin?: boolean
  trustedHosts?: string[]
  lastCatalog?: any[]
  enabledModelIds?: string[]
}
