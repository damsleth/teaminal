import { describe, expect, test } from 'bun:test'
import {
  cycleQuietHoursPreset,
  cycleSetting,
  firstSelectable,
  menuItemWindow,
  nextSelectable,
  pageSelectable,
  QUIET_HOURS_PRESETS,
  renderQuietHoursValue,
  renderSettingValue,
  resolveMenuPath,
  ROOT_MENU,
  type MenuItem,
  updateSetting,
} from './menu'
import { createAppStore } from '../state/store'
import { setKittyKeyboardEnabled } from './kittyKeyboard'

const enabled = (id: string, label = id): MenuItem => ({
  id,
  label,
  action: { kind: 'noop' },
})
const disabled = (id: string, label = id): MenuItem => ({
  id,
  label,
  action: { kind: 'noop' },
  disabled: true,
})

describe('resolveMenuPath', () => {
  test('returns root for empty path', () => {
    expect(resolveMenuPath(ROOT_MENU, [])).toEqual(ROOT_MENU)
  })

  test('descends into a submenu', () => {
    const settings = ROOT_MENU.find((i) => i.id === 'settings')
    expect(resolveMenuPath(ROOT_MENU, ['settings'])).toEqual(
      settings!.children!.filter((c) => !c.hidden?.()),
    )
  })

  test('returns null for an unknown id', () => {
    expect(resolveMenuPath(ROOT_MENU, ['does-not-exist'])).toBeNull()
  })

  test('returns null when descending into a leaf', () => {
    expect(resolveMenuPath(ROOT_MENU, ['quit'])).toBeNull()
  })
})

describe('firstSelectable', () => {
  test('returns first index when first item is enabled', () => {
    expect(firstSelectable([enabled('a'), enabled('b')])).toBe(0)
  })

  test('skips disabled prefix', () => {
    expect(firstSelectable([disabled('a'), disabled('b'), enabled('c')])).toBe(2)
  })

  test('returns -1 when all disabled', () => {
    expect(firstSelectable([disabled('a'), disabled('b')])).toBe(-1)
  })

  test('returns -1 for empty list', () => {
    expect(firstSelectable([])).toBe(-1)
  })
})

describe('nextSelectable', () => {
  test('moves forward to next enabled item', () => {
    const items = [enabled('a'), enabled('b'), enabled('c')]
    expect(nextSelectable(items, 0, 1)).toBe(1)
  })

  test('wraps from last to first', () => {
    const items = [enabled('a'), enabled('b'), enabled('c')]
    expect(nextSelectable(items, 2, 1)).toBe(0)
  })

  test('skips disabled items walking forward', () => {
    const items = [enabled('a'), disabled('b'), enabled('c')]
    expect(nextSelectable(items, 0, 1)).toBe(2)
  })

  test('skips disabled items walking backward', () => {
    const items = [enabled('a'), disabled('b'), enabled('c')]
    expect(nextSelectable(items, 2, -1)).toBe(0)
  })

  test('returns -1 when all items are disabled', () => {
    expect(nextSelectable([disabled('a'), disabled('b')], 0, 1)).toBe(-1)
  })
})

describe('cycleSetting', () => {
  test('cycles theme through auto / dark / light', () => {
    expect(cycleSetting('theme', 'auto')).toBe('dark')
    expect(cycleSetting('theme', 'dark')).toBe('light')
    expect(cycleSetting('theme', 'light')).toBe('auto')
  })

  test('cycles status bar position bottom → top → hidden → bottom', () => {
    expect(cycleSetting('statusBarPosition', 'bottom')).toBe('top')
    expect(cycleSetting('statusBarPosition', 'top')).toBe('hidden')
    expect(cycleSetting('statusBarPosition', 'hidden')).toBe('bottom')
  })

  test('cycles timestamps on -> transient -> off', () => {
    expect(cycleSetting('showTimestampsInPane', 'on')).toBe('transient')
    expect(cycleSetting('showTimestampsInPane', 'transient')).toBe('off')
    expect(cycleSetting('showTimestampsInPane', 'off')).toBe('on')
  })

  test('dir -1 steps backwards', () => {
    expect(cycleSetting('statusBarPosition', 'bottom', -1)).toBe('hidden')
    expect(cycleSetting('showTimestampsInPane', 'on', -1)).toBe('off')
    expect(cycleSetting('chatListPreviewLines', 0, -1)).toBe(3)
    expect(cycleSetting('messageFocusIndicatorChar', '>', -1)).toBe('-')
    expect(cycleSetting('showPresenceInList', true, -1)).toBe(false)
    expect(cycleQuietHoursPreset(QUIET_HOURS_PRESETS[0]!, -1)).toEqual(
      QUIET_HOURS_PRESETS[QUIET_HOURS_PRESETS.length - 1]!,
    )
  })

  test('settings groups are labeled by non-selectable headings', () => {
    const items = ROOT_MENU.find((i) => i.id === 'settings')!.children!
    const headings = items.filter((i) => i.id.startsWith('heading:'))
    expect(headings.map((h) => h.label)).toContain('── Chat list')
    expect(headings.every((h) => h.disabled)).toBe(true)
    expect(firstSelectable(items)).toBe(items.findIndex((i) => i.id === 'theme'))
  })

  test('negates booleans', () => {
    expect(cycleSetting('showPresenceInList', true)).toBe(false)
    expect(cycleSetting('showPresenceInList', false)).toBe(true)
    expect(cycleSetting('centerDateMarkers', false)).toBe(true)
    expect(cycleSetting('messageFocusIndicatorEnabled', true)).toBe(false)
    expect(cycleSetting('realtimeEnabled', false)).toBe(true)
    expect(cycleSetting('chatListGroupByType', false)).toBe(true)
  })

  test('flips chat list sort and header user format', () => {
    expect(cycleSetting('chatListSort', 'recent')).toBe('alphabetical')
    expect(cycleSetting('chatListSort', 'alphabetical')).toBe('recent')
    expect(cycleSetting('headerUserFormat', 'full')).toBe('tenant')
    expect(cycleSetting('headerUserFormat', 'tenant')).toBe('full')
  })

  test('cycles focused-message marker chars through presets', () => {
    expect(cycleSetting('messageFocusIndicatorChar', '>')).toBe('|')
    expect(cycleSetting('messageFocusIndicatorChar', '|')).toBe('*')
    expect(cycleSetting('messageFocusIndicatorChar', '*')).toBe('-')
    expect(cycleSetting('messageFocusIndicatorChar', '-')).toBe('>')
    expect(cycleSetting('messageFocusIndicatorChar', '!')).toBe('>')
  })

  test('cycles reaction display mode through presets', () => {
    expect(cycleSetting('showReactions', 'current')).toBe('all')
    expect(cycleSetting('showReactions', 'all')).toBe('off')
    expect(cycleSetting('showReactions', 'off')).toBe('current')
  })

  test('flips inline images between auto and off', () => {
    expect(cycleSetting('inlineImages', 'auto')).toBe('off')
    expect(cycleSetting('inlineImages', 'off')).toBe('auto')
  })
})

describe('renderSettingValue', () => {
  test('renders enum values verbatim', () => {
    expect(renderSettingValue('theme', 'dark')).toBe('dark')
    expect(renderSettingValue('chatListSort', 'alphabetical')).toBe('alphabetical')
    expect(renderSettingValue('showReactions', 'current')).toBe('current')
  })

  test('renders header user format descriptively', () => {
    expect(renderSettingValue('headerUserFormat', 'full')).toBe('name + tenant')
    expect(renderSettingValue('headerUserFormat', 'tenant')).toBe('tenant only')
  })

  test('renders booleans as on/off', () => {
    expect(renderSettingValue('showPresenceInList', true)).toBe('on')
    expect(renderSettingValue('showPresenceInList', false)).toBe('off')
    expect(renderSettingValue('messageFocusIndicatorEnabled', false)).toBe('off')
    expect(renderSettingValue('realtimeEnabled', true)).toBe('on')
    expect(renderSettingValue('chatListGroupByType', true)).toBe('on')
  })

  test('renders focused-message marker char', () => {
    expect(renderSettingValue('messageFocusIndicatorChar', '|')).toBe('|')
  })

  test('renders inline images as inline / as links', () => {
    expect(renderSettingValue('inlineImages', 'auto')).toBe('inline')
    expect(renderSettingValue('inlineImages', 'off')).toBe('as links')
  })
})

describe('updateSetting', () => {
  test('updates the store and calls the persistence hook with a patch', async () => {
    const store = createAppStore()
    const patches: unknown[] = []

    await updateSetting(store, 'theme', 'light', async (patch) => {
      patches.push(patch)
      return store.get().settings
    })

    expect(store.get().settings.theme).toBe('light')
    expect(patches).toEqual([{ theme: 'light' }])
  })
})

describe('ROOT_MENU shape', () => {
  test('settings submenu exposes the full toggle set', () => {
    const settings = ROOT_MENU.find((i) => i.id === 'settings')
    const toggleKeys = (settings?.children ?? [])
      .map((c) => (c.action.kind === 'toggle-setting' ? c.action.key : null))
      .filter((k): k is NonNullable<typeof k> => k !== null)
    expect(toggleKeys).toEqual([
      // Appearance
      'theme',
      // Header & status bar
      'statusBarPosition',
      'statusBarShowKeyHints',
      'headerBarCentered',
      // Chat list
      'chatListSort',
      'chatListGroupByType',
      'chatListSectionCap',
      'chatListShortNames',
      'chatListPreviewLines',
      'showPresenceInList',
      'showFavorites',
      'consolidateFavorites',
      'chatListThumbnails',
      'chatListPresenceStyle',
      // Messages
      'showChatNameHeader',
      'messagePaneShortNames',
      'showSenderNamesInPane',
      'showOwnNameInPane',
      'selfMessagesOnRight',
      'showTimestampsInPane',
      'centerDateMarkers',
      'showReactions',
      'inlineImages',
      'messageAvatars',
      // Navigation & input
      'messageFocusIndicatorEnabled',
      'messageFocusIndicatorChar',
      'scrollOnNewMessages',
      'enterSends',
      'mouse',
      'conversationMode',
      // Notifications (quietHours is a cycle action, not a toggle key)
      'notifyMuted',
      'notifyChatMessages',
      'notifyActiveBanner',
      // Presence
      'forceAvailableWhenFocused',
      'useTeamsPresence',
      // Advanced / debug
      'realtimeEnabled',
      'concurrentAccounts',
      'tailEvents',
      'tailNetwork',
      'tailDiagnostics',
    ])
  })

  test('top-level account entry is renamed and scaffolded', () => {
    const accounts = ROOT_MENU.find((i) => i.id === 'accounts')
    expect(accounts?.label).toBe('Accounts')
    expect(accounts?.action.kind).toBe('show-accounts')
    expect(accounts?.disabled).toBeUndefined()
  })

  test('help submenu has a keybindings entry that triggers show-keybinds', () => {
    const help = ROOT_MENU.find((i) => i.id === 'help')
    const keybinds = help?.children?.find((c) => c.id === 'keybinds')
    expect(keybinds?.action.kind).toBe('show-keybinds')
  })

  test('settings submenu has a quiet-hours cycle entry', () => {
    const settings = ROOT_MENU.find((i) => i.id === 'settings')
    const quiet = settings?.children?.find((c) => c.id === 'quietHours')
    expect(quiet?.action.kind).toBe('cycle-quiet-hours')
  })

  test('realtime setting is marked restart-required', () => {
    const settings = ROOT_MENU.find((i) => i.id === 'settings')
    const realtime = settings?.children?.find((c) => c.id === 'realtimeEnabled')
    expect(realtime?.hint).toBe('restart')
  })
})

describe('cycleQuietHoursPreset', () => {
  test('cycles forward through preset list', () => {
    const a = cycleQuietHoursPreset({ start: null, end: null })
    expect(a).toEqual(QUIET_HOURS_PRESETS[1]!)
    const b = cycleQuietHoursPreset(a)
    expect(b).toEqual(QUIET_HOURS_PRESETS[2]!)
  })

  test('wraps from last preset back to off', () => {
    const last = QUIET_HOURS_PRESETS[QUIET_HOURS_PRESETS.length - 1]!
    expect(cycleQuietHoursPreset(last)).toEqual(QUIET_HOURS_PRESETS[0]!)
  })

  test('non-preset values jump to off then advance', () => {
    expect(cycleQuietHoursPreset({ start: '01:00', end: '02:00' })).toEqual(QUIET_HOURS_PRESETS[0]!)
  })
})

describe('menuItemWindow', () => {
  test('shows everything when the list fits', () => {
    expect(menuItemWindow(5, 0, 10)).toEqual({ start: 0, end: 5 })
    expect(menuItemWindow(5, 4, 5)).toEqual({ start: 0, end: 5 })
  })

  test('keeps the cursor centered when scrolled into the middle', () => {
    // 28 items, window of 6, cursor at 15 → start = 15 - 3 = 12.
    expect(menuItemWindow(28, 15, 6)).toEqual({ start: 12, end: 18 })
  })

  test('clamps to the top so the first items stay visible', () => {
    // Cursor on the first item → window anchored at 0 (Theme + Theme editor
    // visible right after opening a long submenu).
    expect(menuItemWindow(28, 0, 6)).toEqual({ start: 0, end: 6 })
    expect(menuItemWindow(28, 1, 6)).toEqual({ start: 0, end: 6 })
  })

  test('clamps to the bottom so the last item stays visible', () => {
    expect(menuItemWindow(28, 27, 6)).toEqual({ start: 22, end: 28 })
  })
})

describe('renderQuietHoursValue', () => {
  test('renders "off" when either side is null', () => {
    expect(renderQuietHoursValue(null, null)).toBe('off')
    expect(renderQuietHoursValue('22:00', null)).toBe('off')
    expect(renderQuietHoursValue(null, '07:00')).toBe('off')
  })

  test('renders the window when both are set', () => {
    expect(renderQuietHoursValue('22:00', '07:00')).toBe('22:00 - 07:00')
  })
})

test('Enter sends is only offered with the kitty keyboard protocol', () => {
  const ids = () => (resolveMenuPath(ROOT_MENU, ['settings']) ?? []).map((i) => i.id)
  setKittyKeyboardEnabled(false)
  expect(ids()).not.toContain('enterSends')
  setKittyKeyboardEnabled(true)
  expect(ids()).toContain('enterSends')
  setKittyKeyboardEnabled(false)
})

test('pageSelectable moves by a page, skips headings and stops at the ends', () => {
  const items = ROOT_MENU.find((i) => i.id === 'settings')!.children!
  const first = firstSelectable(items)
  expect(pageSelectable(items, first, -5)).toBe(first)
  expect(pageSelectable(items, first, 999)).toBe(items.length - 1)
  const mid = pageSelectable(items, first, 6)
  expect(items[mid]!.disabled).toBeFalsy()
  expect(mid).toBeGreaterThanOrEqual(first + 6)
})
