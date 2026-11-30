const SETTINGS_PANEL_SELECTOR = '[data-shortcut-modal="settings"]'
const TRIGGER_SELECTOR = 'button[aria-haspopup="dialog"][aria-expanded]'
const SETTINGS_SLOT = 'sidebar.settings'
const RETRY_DELAYS_MS = [0, 60, 70, 80, 90] as const

function defaultSchedule(run: () => void, ms: number): void {
  try { window.setTimeout(run, ms) } catch { run() }
}

function findSectionRow(scope: { querySelectorAll(s: string): Iterable<Element> }, label: string): HTMLButtonElement | undefined {
  const want = label.trim()
  if (!want) return undefined
  return (Array.from(scope.querySelectorAll('button')) as HTMLButtonElement[])
    .find((btn) => (btn.textContent ?? '').trim() === want)
}

export function openLoomySettingsSection(options: {
  sectionId: string
  label: () => string
  get?: (name: string) => unknown
  onGiveUp?: () => void
}): boolean {
  if (options.get) {
    try {
      const slots = options.get('slots') as { entries?: (n: string) => Array<{ store?: any }> } | undefined
      const seat = slots?.entries?.(SETTINGS_SLOT)?.[0]?.store
      const inst = seat?.create?.()
      if (typeof inst?.actions?.openSection === 'function') {
        inst.actions.openSection(options.sectionId)
        return true
      }
      if (typeof inst?.actions?.open === 'function') {
        inst.actions.open()
      }
    } catch {}
  }

  const doc = typeof document !== 'undefined' ? document : undefined
  if (!doc) {
    options.onGiveUp?.()
    return false
  }

  try {
    if (doc.querySelector(SETTINGS_PANEL_SELECTOR) === null) {
      const collapsed = (Array.from(doc.querySelectorAll(TRIGGER_SELECTOR)) as HTMLElement[])
        .find((b) => b.getAttribute('aria-expanded') !== 'true')
      if (!collapsed) {
        options.onGiveUp?.()
        return false
      }
      collapsed.click()
    }
    let clicked = false
    let remaining = RETRY_DELAYS_MS.length
    for (const delay of RETRY_DELAYS_MS) {
      defaultSchedule(() => {
        if (clicked) return
        remaining -= 1
        try {
          const scope = doc.querySelector(SETTINGS_PANEL_SELECTOR) ?? doc
          const row = findSectionRow(scope, options.label())
          if (row) {
            clicked = true
            row.click()
            return
          }
        } catch {}
        if (remaining === 0) options.onGiveUp?.()
      }, delay)
    }
    return true
  } catch {
    return false
  }
}
