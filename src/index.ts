import { definePlugin } from '@shiqianjiang/ceru-plugin-sdk'
import {
  DEFAULT_PREFERENCES,
  convertText,
  transformLyric,
  type TraditionalPreferences,
  type TraditionalVariant,
} from './converter.js'

const STORAGE_KEY = 'preferences'
const PERMISSION_KEY = 'lyrics'
const PREVIEW_SAMPLE = '头发凌乱的夜晚，回忆像白云一样飘过，心里装着未来的梦'
const VALID_VARIANTS = new Set<TraditionalVariant>(['tw', 'hk', 't'])

function normalizePreferences(raw: unknown): TraditionalPreferences {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_PREFERENCES }
  const input = raw as Partial<TraditionalPreferences>
  return {
    enabled: typeof input.enabled === 'boolean' ? input.enabled : DEFAULT_PREFERENCES.enabled,
    variant:
      typeof input.variant === 'string' && VALID_VARIANTS.has(input.variant as TraditionalVariant)
        ? (input.variant as TraditionalVariant)
        : DEFAULT_PREFERENCES.variant,
    convertTranslation:
      typeof input.convertTranslation === 'boolean'
        ? input.convertTranslation
        : DEFAULT_PREFERENCES.convertTranslation,
    showInPlayerBar:
      typeof input.showInPlayerBar === 'boolean'
        ? input.showInPlayerBar
        : DEFAULT_PREFERENCES.showInPlayerBar,
  }
}

export default definePlugin(async (ctx) => {
  let prefs = normalizePreferences(await ctx.storage.get(STORAGE_KEY).catch(() => null))
  let permissionGranted = false
  let supportsPlacement = false
  let disposeHook: (() => void) | null = null

  const refreshPermission = async () => {
    try {
      const res = await ctx.permissions.query({ key: PERMISSION_KEY })
      permissionGranted = res.status === 'granted'
    } catch {
      permissionGranted = false
    }
    return permissionGranted
  }

  const ensurePermission = async () => {
    if (await refreshPermission()) return true
    try {
      const res = await ctx.permissions.request({ key: PERMISSION_KEY })
      permissionGranted = res.status === 'granted'
    } catch {
      permissionGranted = false
    }
    return permissionGranted
  }

  const buildViewState = () => ({
    ...prefs,
    permissionGranted,
    supportsPlacement,
    effectiveEnabled: prefs.enabled && permissionGranted,
    previewSource: PREVIEW_SAMPLE,
    previewText: prefs.enabled ? convertText(PREVIEW_SAMPLE, prefs.variant) : PREVIEW_SAMPLE,
  })

  const syncViews = async () => {
    const state = buildViewState()
    await Promise.all([
      ctx.ui.views.setState('player-toggle', state).catch(() => {}),
      ctx.ui.views.setState('settings-panel', state).catch(() => {}),
    ])
  }

  const registerHook = () => {
    if (disposeHook) return
    disposeHook = ctx.hooks.on('lyrics.transform', async (_op, next) => {
      const value = await next()
      if (!value || !prefs.enabled) return value
      return transformLyric(value, prefs)
    })
  }

  const unregisterHook = () => {
    if (!disposeHook) return
    disposeHook()
    disposeHook = null
  }

  const applyHookState = async (invalidateIfActive = false) => {
    if (!prefs.enabled) {
      unregisterHook()
      return
    }
    if (disposeHook) {
      if (invalidateIfActive) {
        if (typeof ctx.hooks.invalidate === 'function') {
          try {
            await ctx.hooks.invalidate('lyrics.transform')
            return
          } catch {
            // Fall back to re-registering when running on an older Host runtime (< 3.1.1)
          }
        }
        unregisterHook()
      } else {
        return
      }
    }
    registerHook()
  }

  const saveAndApply = async (nextPrefs: TraditionalPreferences, invalidate = false) => {
    prefs = nextPrefs
    await ctx.storage.set(STORAGE_KEY, prefs).catch(() => {})
    await applyHookState(invalidate)
    await syncViews()
    return buildViewState()
  }

  ctx.lifecycle.onPermissionChange(async () => {
    await refreshPermission()
    await applyHookState(permissionGranted && prefs.enabled)
    await syncViews()
  })

  ctx.actions.register('getState', async (input) => {
    if (
      input &&
      typeof input === 'object' &&
      (input as { supportsPlacement?: unknown }).supportsPlacement === true
    ) {
      supportsPlacement = true
    }
    await refreshPermission()
    await syncViews()
    return buildViewState()
  })

  ctx.actions.register('requestPermission', async () => {
    const granted = await ensurePermission()
    if (granted && prefs.enabled) {
      await applyHookState(true)
    }
    await syncViews()
    return buildViewState()
  })

  ctx.actions.register('toggle', async () => {
    const currentlyEffective = prefs.enabled && (await refreshPermission())
    if (!currentlyEffective) {
      const granted = await ensurePermission()
      if (!granted) {
        await syncViews()
        return buildViewState()
      }
      return saveAndApply({ ...prefs, enabled: true }, true)
    }
    return saveAndApply({ ...prefs, enabled: false })
  })

  ctx.actions.register('updateSettings', async (input) => {
    const patch = (input && typeof input === 'object' ? input : {}) as Partial<TraditionalPreferences>
    const nextPrefs = normalizePreferences({ ...prefs, ...patch })
    if (nextPrefs.enabled && !(await refreshPermission())) {
      const granted = await ensurePermission()
      if (!granted) {
        await syncViews()
        return buildViewState()
      }
    }
    const optionsChanged =
      nextPrefs.variant !== prefs.variant ||
      nextPrefs.convertTranslation !== prefs.convertTranslation
    return saveAndApply(nextPrefs, optionsChanged)
  })

  await refreshPermission()
  await applyHookState(false)
  await syncViews()
})
