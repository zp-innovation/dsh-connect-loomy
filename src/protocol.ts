import { fetchBalances, fetchDailyLedger, fetchModels, sendSmsCode, loginBySmsCode, claimDailyQuota, fetchOnboarding, claimAllTasks, fetchInviteCodes, fetchActivation, bindInviteCode } from './api.mjs'
import { readUsage, publicUsage, quotaToRemember, exhausted, clearUsageCache } from './usage.mjs'
import { noteAuthFailure, noteSignedIn, clearSuspicion } from './signin.mjs'
import { readDesktopSession } from './desktop.mjs'
import { chatFetch } from './chat.mjs'
import { staticModels, liveModels } from './models.mjs'
import { _pure } from './pure.mjs'
import { closeTransport } from './transport.mjs'

export {
  fetchBalances, fetchDailyLedger, fetchModels, sendSmsCode, loginBySmsCode,
  claimDailyQuota, fetchOnboarding, claimAllTasks, fetchInviteCodes, fetchActivation,
  bindInviteCode, readUsage, publicUsage, quotaToRemember, exhausted, clearUsageCache,
  noteAuthFailure, noteSignedIn, clearSuspicion, readDesktopSession, chatFetch,
  staticModels, liveModels, _pure, closeTransport,
}

export function credentialOf(session: string): any {
  return _pure.credentialOf({ access: session })
}
