import React from 'react'
import type { Context } from '@deepseek-ai/cordis'
import { LoomyCard, apiFetch, writeCachedSnapshot } from './LoomyCard.tsx'
import { ComposerCreditsGate } from './ComposerCredits.tsx'
import { PluginIcon } from './PluginIcon.tsx'
import { openLoomySettingsSection } from './settings-jump.ts'
import type { LoomySnapshot } from '../types.ts'

export const name = 'dsh-connect-loomy'
export const inject = ['slots', 'locale']

const SETTINGS_SECTION_ID = 'dsh-connect-loomy'
const PANEL_ID = SETTINGS_SECTION_ID
const NS = 'settings.loomy'

const zh: Record<string, string> = {
  'nav.panel': 'Loomy',
  'nav.back': '返回会话',
  'title': '接入使用 Loomy 积分与模型（dsh-connect-loomy）',
}
const en: Record<string, string> = {
  'nav.panel': 'Loomy',
  'nav.back': 'Back to conversation',
  'title': 'Loomy · iFlytek Aggregation (dsh-connect-loomy)',
}

export function apply(ctx: Context): void {
  try {
    const anyCtx = ctx as any
    const softGet = (serviceName: string): unknown => {
      try { return anyCtx?.get?.(serviceName) } catch { return undefined }
    }

    const locale = softGet('locale') ?? anyCtx?.locale
    if (locale && typeof (locale as any).register === 'function') {
      try {
        ctx.effect(() => (locale as any).register(NS, { zh, en }))
      } catch {
        try { (locale as any).register({ [NS]: { zh, en } }) } catch {}
      }
    }
    const t = typeof (locale as any)?.bind === 'function'
      ? (locale as any).bind(NS)
      : (key: string) => zh[key] ?? key

    const slots = (softGet('slots') ?? anyCtx?.slots) as any
    if (typeof slots?.inject !== 'function' || typeof slots?.register !== 'function') {
      console.warn('[dsh-connect-loomy] settings slot API unavailable; HTTP routes remain active')
      return
    }

    const disposers: Array<() => void> = []
    let panelDisposers: Array<() => void> = []
    let sidebarEnabled = false
    let iconMono = false
    let settingsScope: { getSnapshot(): unknown; subscribe?: (fn: () => void) => () => void } | undefined

    const openSettingsSection = (): boolean =>
      openLoomySettingsSection({
        sectionId: SETTINGS_SECTION_ID,
        label: () => t('nav.panel'),
        get: softGet,
        onGiveUp: () => {
          const nav = softGet('pluginNavigation') as { openBundle?: (id: string) => void } | undefined
          try { nav?.openBundle?.(SETTINGS_SECTION_ID) } catch {}
        },
      })

    const backToConversation = (): void => {
      try {
        const layout = softGet('layout') as { selectPanel?: (id: string | null) => void } | undefined
        layout?.selectPanel?.(null)
      } catch {}
    }

    const syncSidebarRow = (): void => {
      for (const d of panelDisposers) { try { d() } catch {} }
      panelDisposers = []
      if (!sidebarEnabled) return
      try {
        const d = slots.inject('sidebar.panellist', () =>
          slots.register(
            { name: 'sidebar.panellist', id: PANEL_ID, order: 5, label: () => t('nav.panel') },
            (iconProps: any) => (
              <PluginIcon
                size={typeof iconProps?.size === 'number' ? iconProps.size : 16}
                mono={iconMono}
                style={{ opacity: iconProps?.active === false ? 0.78 : 1 }}
              />
            ),
          ),
        )
        if (typeof d === 'function') panelDisposers.push(d)
      } catch {}
    }

    const rebindSlots = (): void => {
      for (const d of disposers) { try { d() } catch {} }
      disposers.length = 0

      const dSec = slots.inject('settings.section', () => {
        const inner: Array<() => void> = []
        inner.push(slots.register(
          {
            name: 'settings.section',
            id: SETTINGS_SECTION_ID,
            order: 35,
            locale: NS,
            label: () => t('nav.panel'),
            inject: () => ({
              surface: 'settings',
              onSidebarPanelChanged: (v: boolean) => {
                sidebarEnabled = v
                syncSidebarRow()
              },
            }),
          },
          LoomyCard,
        ))
        try {
          const dIcon = slots.inject('settings.section.icon', () =>
            slots.register(
              { name: 'settings.section.icon', id: SETTINGS_SECTION_ID, locale: NS },
              (iconProps: any) => (
                <PluginIcon
                  size={typeof iconProps?.size === 'number' ? iconProps.size : 16}
                  mono={iconMono}
                  style={{ opacity: iconProps?.active === false ? 0.78 : 1 }}
                />
              ),
            ),
          )
          if (typeof dIcon === 'function') inner.push(dIcon)
        } catch {}
        return () => { for (const d of inner) try { d() } catch {} }
      })
      if (typeof dSec === 'function') disposers.push(dSec)

      try {
        const dMain = slots.inject('main', () =>
          slots.register(
            {
              name: 'main',
              key: PANEL_ID,
              locale: NS,
              inject: () => ({
                surface: 'main',
                backToConversation,
                onSidebarPanelChanged: (v: boolean) => {
                  sidebarEnabled = v
                  syncSidebarRow()
                },
              }),
            },
            LoomyCard,
          ),
        )
        if (typeof dMain === 'function') disposers.push(dMain)
      } catch {}

      try {
        const dComp = slots.inject('conversation.input.right', () =>
          slots.register(
            {
              name: 'conversation.input.right',
              id: 'dsh-connect-loomy-composer-credits',
              order: 6,
              locale: NS,
              inject: () => ({
                position: 'composer',
                ...(settingsScope ? { settingsScope } : {}),
                onOpenSettings: openSettingsSection,
              }),
            },
            ComposerCreditsGate,
          ),
        )
        if (typeof dComp === 'function') disposers.push(dComp)
      } catch {}

      try {
        const dDock = slots.inject('conversation.composer.dock', () =>
          slots.register(
            {
              name: 'conversation.composer.dock',
              id: 'dsh-connect-loomy-dock-credits',
              order: 13,
              locale: NS,
              inject: () => ({
                position: 'dock',
                ...(settingsScope ? { settingsScope } : {}),
                onOpenSettings: openSettingsSection,
              }),
            },
            ComposerCreditsGate,
          ),
        )
        if (typeof dDock === 'function') disposers.push(dDock)
      } catch {}
    }

    const forms = softGet('configForms') as {
      get(ns: string): typeof settingsScope
      whileServed?(candidates: string[], cb: (served: ReadonlySet<string>) => () => void): () => void
    } | undefined

    if (forms && typeof forms.whileServed === 'function') {
      ctx.effect(() => forms.whileServed(['dsh-connect-loomy', 'loomy'], (served) => {
        const ns = served.has('dsh-connect-loomy') ? 'dsh-connect-loomy' : served.has('loomy') ? 'loomy' : undefined
        settingsScope = ns ? forms.get(ns) : undefined
        rebindSlots()
        return () => {
          for (const d of disposers) try { d() } catch {}
          disposers.length = 0
          for (const d of panelDisposers) try { d() } catch {}
          panelDisposers = []
        }
      }))
    }

    rebindSlots()

    ctx.effect(() => () => {
      for (const d of disposers) try { d() } catch {}
      disposers.length = 0
      for (const d of panelDisposers) try { d() } catch {}
      panelDisposers = []
    })

    void (async () => {
      try {
        const snap = await apiFetch<LoomySnapshot>('/snapshot?fast=1')
        writeCachedSnapshot(snap)
        iconMono = snap.capabilities?.iconStyle === 'mono'
        if (snap.capabilities?.sidebarPanelEnabled) {
          sidebarEnabled = true
          syncSidebarRow()
        }
        if (!snap.credits) {
          const detailSnap = await apiFetch<LoomySnapshot>('/snapshot?detail=1')
          writeCachedSnapshot(detailSnap)
        }
      } catch {}
    })()
    console.info('[dsh-connect-loomy] client slots registered')
  } catch (error) {
    console.error('[dsh-connect-loomy] client apply failed', error)
  }
}
