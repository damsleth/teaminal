import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  configToSettings,
  getConfigPath,
  loadConfig,
  loadSettings,
  mergeSettings,
  replaceThemeOverrides,
  saveConfig,
  settingsToConfig,
  updateConfig,
  updateSettings,
  validateThemeOverrides,
} from './index'
import { defaultSettings, type Settings } from '../settings'

let tmpDir: string
let cfgPath: string

beforeEach(() => {
  tmpDir = mkdtempSync(join(tmpdir(), 'teaminal-cfg-'))
  cfgPath = join(tmpDir, 'config.json')
})

afterEach(() => {
  rmSync(tmpDir, { recursive: true, force: true })
})

describe('getConfigPath', () => {
  test('honors XDG_CONFIG_HOME', () => {
    expect(getConfigPath({ XDG_CONFIG_HOME: '/tmp/xdg', HOME: '/home/me' })).toBe(
      '/tmp/xdg/teaminal/config.json',
    )
  })

  test('falls back to HOME/.config', () => {
    expect(getConfigPath({ HOME: '/home/me' })).toBe('/home/me/.config/teaminal/config.json')
  })
})

describe('loadSettings', () => {
  test('returns defaults when the file is missing', () => {
    const r = loadSettings(join(tmpDir, 'no-such.json'))
    expect(r.source).toBe('defaults')
    expect(r.settings).toEqual(defaultSettings)
    expect(r.warnings).toEqual([])
  })

  test('parses a valid file and overrides defaults', () => {
    writeFileSync(
      cfgPath,
      JSON.stringify({
        theme: 'light',
        chatListShortNames: true,
        showReactions: 'all',
        messageFocusIndicatorChar: '|',
        messageFocusIndicatorColor: '#ff00aa',
        themeOverrides: {
          timestamp: '#abcdef',
          presence: { Available: 'greenBright' },
        },
      }),
    )
    const r = loadSettings(cfgPath)
    expect(r.source).toBe('file')
    expect(r.settings.theme).toBe('light')
    expect(r.settings.chatListShortNames).toBe(true)
    expect(r.settings.showReactions).toBe('all')
    expect(r.settings.messageFocusIndicatorChar).toBe('|')
    expect(r.settings.messageFocusIndicatorColor).toBe('#ff00aa')
    expect(r.settings.themeOverrides.timestamp).toBe('#abcdef')
    expect(r.settings.themeOverrides.presence?.Available).toBe('greenBright')
    // Untouched keys keep their default
    expect(r.settings.chatListSort).toBe(defaultSettings.chatListSort)
    expect(r.warnings).toEqual([])
  })

  test('warns on invalid JSON and falls back to defaults', () => {
    writeFileSync(cfgPath, '{ this is not json')
    const r = loadSettings(cfgPath)
    expect(r.source).toBe('defaults')
    expect(r.settings).toEqual(defaultSettings)
    expect(r.warnings.some((w) => /invalid JSON/.test(w))).toBe(true)
  })

  test('warns on non-object top-level', () => {
    writeFileSync(cfgPath, JSON.stringify(['theme', 'dark']))
    const r = loadSettings(cfgPath)
    expect(r.source).toBe('defaults')
    expect(r.warnings.some((w) => /must be a JSON object/.test(w))).toBe(true)
  })
})

describe('loadConfig', () => {
  test('returns the same validated shape as loadSettings', async () => {
    writeFileSync(cfgPath, JSON.stringify({ theme: 'light' }))
    const r = await loadConfig(cfgPath)
    expect(r.settings.theme).toBe('light')
    expect(r.config.theme).toBe('light')
  })
})

describe('mergeSettings', () => {
  test('warns and skips unknown keys', () => {
    const w: string[] = []
    const out = mergeSettings({ unknownKey: 'x' }, w)
    expect(out).toEqual(defaultSettings)
    expect(w.some((m) => /unknown key "unknownKey"/.test(m))).toBe(true)
  })

  test('rejects wrong-shape values for enums', () => {
    const w: string[] = []
    const out = mergeSettings({ theme: 123, showReactions: 'selected' }, w)
    expect(out.theme).toBe(defaultSettings.theme)
    expect(out.showReactions).toBe(defaultSettings.showReactions)
    expect(w.some((m) => /"theme" must be/.test(m))).toBe(true)
    expect(w.some((m) => /"showReactions" must be/.test(m))).toBe(true)
  })

  test('accepts any non-empty string as a theme name (custom themes)', () => {
    const w: string[] = []
    const out = mergeSettings({ theme: 'my-neon' }, w)
    expect(out.theme).toBe('my-neon')
    expect(w.some((m) => /theme/.test(m))).toBe(false)
  })

  test('rejects non-boolean for boolean keys', () => {
    const w: string[] = []
    const out = mergeSettings({ chatListShortNames: 'yes' }, w)
    expect(out.chatListShortNames).toBe(defaultSettings.chatListShortNames)
    expect(w.some((m) => /"chatListShortNames" must be a boolean/.test(m))).toBe(true)
  })

  test('validates realtimeEnabled as a boolean', () => {
    const w: string[] = []
    expect(mergeSettings({ realtimeEnabled: true }, w).realtimeEnabled).toBe(true)
    expect(mergeSettings({ realtimeEnabled: 'yes' }, w).realtimeEnabled).toBe(false)
    expect(w.some((m) => /"realtimeEnabled" must be a boolean/.test(m))).toBe(true)
  })

  test('validates mouse as a boolean, off by default', () => {
    const w: string[] = []
    expect(defaultSettings.mouse).toBe(false)
    expect(mergeSettings({ mouse: true }, w).mouse).toBe(true)
    expect(mergeSettings({ mouse: 'yes' }, w).mouse).toBe(false)
    expect(w.some((m) => /"mouse" must be a boolean/.test(m))).toBe(true)
  })

  test('validates conversationMode enum, single by default', () => {
    const w: string[] = []
    expect(defaultSettings.conversationMode).toBe('single')
    expect(mergeSettings({ conversationMode: 'tabs' }, w).conversationMode).toBe('tabs')
    expect(mergeSettings({ conversationMode: 'split' }, w).conversationMode).toBe('single')
    expect(w.some((m) => /"conversationMode" must be "single" or "tabs"/.test(m))).toBe(true)
  })

  test('validates chatListSort enum', () => {
    const w: string[] = []
    expect(mergeSettings({ chatListSort: 'alphabetical' }, w).chatListSort).toBe('alphabetical')
    expect(mergeSettings({ chatListSort: 'sideways' }, w).chatListSort).toBe(
      defaultSettings.chatListSort,
    )
    expect(w.some((m) => /"chatListSort" must be/.test(m))).toBe(true)
  })

  test('validates chatListGroupByType as a boolean', () => {
    const w: string[] = []
    expect(mergeSettings({ chatListGroupByType: true }, w).chatListGroupByType).toBe(true)
    expect(mergeSettings({ chatListGroupByType: 'yes' }, w).chatListGroupByType).toBe(false)
    expect(w.some((m) => /"chatListGroupByType" must be a boolean/.test(m))).toBe(true)
  })

  test('validates headerUserFormat enum', () => {
    const w: string[] = []
    expect(mergeSettings({ headerUserFormat: 'tenant' }, w).headerUserFormat).toBe('tenant')
    expect(mergeSettings({ headerUserFormat: 'initials' }, w).headerUserFormat).toBe(
      defaultSettings.headerUserFormat,
    )
    expect(w.some((m) => /"headerUserFormat" must be/.test(m))).toBe(true)
  })

  test('accepts the headerElements.app toggle', () => {
    const w: string[] = []
    const out = mergeSettings({ headerElements: { app: false } }, w)
    expect(out.headerElements.app).toBe(false)
    // Untouched segments keep their default (true).
    expect(out.headerElements.user).toBe(true)
    expect(w).toEqual([])
  })

  test('silently ignores legacy windowHeight', () => {
    const w: string[] = []
    expect(mergeSettings({ windowHeight: 30 }, w)).toEqual(defaultSettings)
    expect(w).toEqual([])
  })

  test('validates planned message focus indicator fields', () => {
    const w: string[] = []
    const out = mergeSettings(
      {
        messageFocusIndicatorEnabled: false,
        messageFocusIndicatorChar: '|',
        messageFocusIndicatorColor: 'cyanBright',
        messageFocusBackgroundColor: null,
      },
      w,
    )
    expect(out.messageFocusIndicatorEnabled).toBe(false)
    expect(out.messageFocusIndicatorChar).toBe('|')
    expect(out.messageFocusIndicatorColor).toBe('cyanBright')
    expect(out.messageFocusBackgroundColor).toBeNull()
    expect(w).toEqual([])
  })

  test('validates managed account config', () => {
    const w: string[] = []
    const out = mergeSettings(
      { accounts: ['work', 'work', ' personal ', ''], activeAccount: 'work' },
      w,
    )
    expect(out.accounts).toEqual(['work', 'personal'])
    expect(out.activeAccount).toBe('work')
    expect(w).toEqual([])
  })

  test('disabledAccounts: trimmed, deduped profile names; anything else warns', () => {
    const w: string[] = []
    expect(mergeSettings({ disabledAccounts: [' beta ', 'beta', ''] }, w).disabledAccounts).toEqual(
      ['beta'],
    )
    expect(w).toEqual([])
    expect(mergeSettings({ disabledAccounts: 'beta' }, w).disabledAccounts).toEqual([])
    expect(w).toEqual(['config: "disabledAccounts" must be an array of profile names'])
  })

  test('concurrentAccounts defaults to true; an explicit false wins', () => {
    expect(mergeSettings({ accounts: ['alpha'] }, []).concurrentAccounts).toBe(true)
    expect(
      mergeSettings({ accounts: ['alpha'], concurrentAccounts: false }, []).concurrentAccounts,
    ).toBe(false)
    writeFileSync(cfgPath, JSON.stringify({ concurrentAccounts: false }))
    expect(loadSettings(cfgPath).settings.concurrentAccounts).toBe(false)
  })

  test('rejects invalid message focus indicator fields', () => {
    const w: string[] = []
    const out = mergeSettings(
      {
        messageFocusIndicatorChar: '>>',
        messageFocusIndicatorColor: 'rgba(0,0,0,0.3)',
      },
      w,
    )
    expect(out.messageFocusIndicatorChar).toBe(defaultSettings.messageFocusIndicatorChar)
    expect(out.messageFocusIndicatorColor).toBeNull()
    expect(w.some((m) => /messageFocusIndicatorChar/.test(m))).toBe(true)
    expect(w.some((m) => /messageFocusIndicatorColor/.test(m))).toBe(true)
  })

  test('validates theme override keys and colors', () => {
    const w: string[] = []
    const out = mergeSettings(
      {
        themeOverrides: {
          selected: '#0af',
          unknown: 'red',
          timestamp: 'not-a-color',
          presence: {
            Available: 'green',
            UnknownPresence: 'blue',
            Busy: 'invalid',
          },
        },
      },
      w,
    )
    expect(out.themeOverrides.selected).toBe('#0af')
    expect(out.themeOverrides.timestamp).toBeUndefined()
    expect(out.themeOverrides.presence?.Available).toBe('green')
    expect(out.themeOverrides.presence?.Busy).toBeUndefined()
    expect(w.some((m) => /unknown themeOverrides key "unknown"/.test(m))).toBe(true)
    expect(w.some((m) => /themeOverrides.timestamp/.test(m))).toBe(true)
    expect(w.some((m) => /UnknownPresence/.test(m))).toBe(true)
    expect(w.some((m) => /themeOverrides.presence.Busy/.test(m))).toBe(true)
  })
})

describe('saveConfig/updateConfig', () => {
  test('creates the config directory and writes atomically to config.json', async () => {
    const nestedPath = join(tmpDir, 'xdg', 'teaminal', 'config.json')
    await saveConfig({ theme: 'light' }, nestedPath)

    expect(existsSync(nestedPath)).toBe(true)
    const saved = JSON.parse(readFileSync(nestedPath, 'utf8'))
    expect(saved.theme).toBe('light')
    expect(saved.windowHeight).toBeUndefined()
    expect(readdirSync(join(tmpDir, 'xdg', 'teaminal')).sort()).toEqual(['config.json'])
  })

  test('updateConfig patches existing valid settings and persists the result', async () => {
    writeFileSync(cfgPath, JSON.stringify({ theme: 'light', chatListShortNames: true }))
    const next = await updateConfig({ showPresenceInList: false }, cfgPath)

    expect(next.theme).toBe('light')
    expect(next.chatListShortNames).toBe(true)
    expect(next.showPresenceInList).toBe(false)

    const loaded = loadSettings(cfgPath)
    expect(loaded.settings.showPresenceInList).toBe(false)
    expect(loaded.settings.theme).toBe('light')
  })

  test('updateConfig deep-patches theme overrides', async () => {
    writeFileSync(
      cfgPath,
      JSON.stringify({
        themeOverrides: {
          selected: 'cyan',
          presence: { Available: 'green' },
          layout: { modalPaddingX: 3 },
          borders: { panel: 'round' },
          emphasis: { selectedBold: true },
        },
      }),
    )

    const next = await updateConfig(
      {
        themeOverrides: {
          timestamp: 'gray',
          presence: { Busy: 'red' },
          layout: { modalPaddingY: 2 },
          borders: { modal: 'double' },
          emphasis: { unreadBold: false },
        },
      },
      cfgPath,
    )

    expect(next.themeOverrides?.selected).toBe('cyan')
    expect(next.themeOverrides?.timestamp).toBe('gray')
    expect(next.themeOverrides?.presence?.Available).toBe('green')
    expect(next.themeOverrides?.presence?.Busy).toBe('red')
    expect(next.themeOverrides?.layout?.modalPaddingX).toBe(3)
    expect(next.themeOverrides?.layout?.modalPaddingY).toBe(2)
    expect(next.themeOverrides?.borders?.panel).toBe('round')
    expect(next.themeOverrides?.borders?.modal).toBe('double')
    expect(next.themeOverrides?.emphasis?.selectedBold).toBe(true)
    expect(next.themeOverrides?.emphasis?.unreadBold).toBe(false)
  })
})

describe('replaceThemeOverrides', () => {
  test('replaces overrides wholesale, deleting keys absent from the new set', async () => {
    writeFileSync(
      cfgPath,
      JSON.stringify({
        theme: 'dark',
        themeOverrides: {
          selected: 'cyan',
          timestamp: 'gray',
          layout: { modalPaddingX: 3 },
        },
      }),
    )

    const next = await replaceThemeOverrides({ modalBackground: 'magenta' }, cfgPath)

    // The new set wins entirely — old keys are gone, not merged.
    expect(next.themeOverrides).toEqual({ modalBackground: 'magenta' })
    expect(next.theme).toBe('dark') // other settings untouched

    const loaded = loadSettings(cfgPath)
    expect(loaded.settings.themeOverrides).toEqual({ modalBackground: 'magenta' })
    expect(loaded.warnings).toEqual([])
  })

  test('clears overrides back to {}', async () => {
    writeFileSync(cfgPath, JSON.stringify({ themeOverrides: { selected: 'cyan' } }))
    const next = await replaceThemeOverrides({}, cfgPath)
    expect(next.themeOverrides).toEqual({})
    expect(loadSettings(cfgPath).settings.themeOverrides).toEqual({})
  })

  test('validates the incoming overrides, dropping invalid values', async () => {
    const warnings: string[] = []
    const next = await replaceThemeOverrides(
      { selected: 'magenta', timestamp: 'notacolor' as string } as never,
      cfgPath,
    )
    expect(next.themeOverrides.selected).toBe('magenta')
    expect(next.themeOverrides.timestamp).toBeUndefined()
    // Re-load is clean: the bad value never reached disk.
    const loaded = loadSettings(cfgPath)
    expect(loaded.warnings).toEqual([])
    void warnings
  })

  test('per-base color buckets round-trip; non-color keys inside them are dropped', async () => {
    writeFileSync(
      cfgPath,
      JSON.stringify({
        themeOverrides: {
          light: { modalBackground: '#ffffff', layout: { chatListGap: 2 } },
          dark: { text: 'notacolor' },
        },
      }),
    )
    const loaded = loadSettings(cfgPath)
    expect(loaded.settings.themeOverrides).toEqual({
      light: { modalBackground: '#ffffff' },
      dark: {},
    })
    expect(loaded.warnings).toEqual([
      'config: unknown themeOverrides.light key "layout" ignored',
      'config: "themeOverrides.dark.text" must be a named color or hex color',
    ])
    await replaceThemeOverrides(loaded.settings.themeOverrides, cfgPath)
    expect(loadSettings(cfgPath).settings.themeOverrides.light).toEqual({
      modalBackground: '#ffffff',
    })
  })
})

describe('Settings ↔ config.json parity', () => {
  test('settingsToConfig covers every key in defaultSettings', () => {
    const written = settingsToConfig(defaultSettings)
    for (const key of Object.keys(defaultSettings) as Array<keyof Settings>) {
      expect(written).toHaveProperty(key)
    }
  })

  // A settings object where every key holds a deliberately non-default
  // value, so that a writer/validator that silently drops a key shows up as
  // a round-trip diff. Keep this exhaustive — the guard test below fails if
  // any key is left at its default, which is what forces new keys to be
  // wired through settingsToConfig + the validator (and tested here).
  const MUTATED: Settings = {
    ...defaultSettings,
    theme: 'light',
    themeOverrides: {
      selected: 'cyan',
      layout: { modalPaddingX: 3 },
    },
    accounts: ['profile-a', 'profile-b'],
    activeAccount: 'profile-a',
    disabledAccounts: ['profile-b'],
    chatListSort: 'alphabetical',
    chatListGroupByType: !defaultSettings.chatListGroupByType,
    chatListSectionCap: !defaultSettings.chatListSectionCap,
    chatListShortNames: !defaultSettings.chatListShortNames,
    chatListPreviewLines: 3,
    messagePaneShortNames: !defaultSettings.messagePaneShortNames,
    showChatNameHeader: !defaultSettings.showChatNameHeader,
    showPresenceInList: !defaultSettings.showPresenceInList,
    showFavorites: !defaultSettings.showFavorites,
    favoritesByAccount: { 'profile-a': ['chat:c1', 'channel:t1/ch1'], '': ['chat:c2'] },
    consolidateFavorites: !defaultSettings.consolidateFavorites,
    showTimestampsInPane: 'transient',
    centerDateMarkers: !defaultSettings.centerDateMarkers,
    messageAvatars: 'large',
    chatListThumbnails: 'small',
    chatListPresenceStyle: 'badge',
    showReactions: 'all',
    messageFocusIndicatorEnabled: !defaultSettings.messageFocusIndicatorEnabled,
    messageFocusIndicatorChar: '|',
    messageFocusIndicatorColor: 'magenta',
    messageFocusBackgroundColor: 'gray',
    useTeamsPresence: !defaultSettings.useTeamsPresence,
    forceAvailableWhenFocused: !defaultSettings.forceAvailableWhenFocused,
    realtimeEnabled: !defaultSettings.realtimeEnabled,
    concurrentAccounts: !defaultSettings.concurrentAccounts,
    notifyMuted: !defaultSettings.notifyMuted,
    notifyChatMessages: !defaultSettings.notifyChatMessages,
    notifyActiveBanner: !defaultSettings.notifyActiveBanner,
    quietHoursStart: '22:00',
    quietHoursEnd: '07:00',
    logFile: '/tmp/teaminal.log',
    tailEvents: !defaultSettings.tailEvents,
    tailNetwork: !defaultSettings.tailNetwork,
    tailDiagnostics: !defaultSettings.tailDiagnostics,
    selfMessagesOnRight: !defaultSettings.selfMessagesOnRight,
    scrollOnNewMessages: !defaultSettings.scrollOnNewMessages,
    enterSends: !defaultSettings.enterSends,
    mouse: !defaultSettings.mouse,
    conversationMode: 'tabs',
    showSenderNamesInPane: !defaultSettings.showSenderNamesInPane,
    showOwnNameInPane: !defaultSettings.showOwnNameInPane,
    inlineImages: 'off',
    inlineImageMaxRows: 7,
    statusBarPosition: 'hidden',
    headerElements: {
      app: false,
      user: false,
      presence: false,
      graph: false,
      chats: false,
      unread: false,
      push: false,
      updated: false,
    },
    headerUserFormat: 'tenant',
    statusBarShowKeyHints: !defaultSettings.statusBarShowKeyHints,
    headerBarCentered: !defaultSettings.headerBarCentered,
    chatRoutingByAccount: { 'profile-a': 'ic3-only', 'profile-b': 'graph+ic3' },
    chatListCollapsedSections: { meeting: true, 'team:t1': true },
    chatListWidth: 36,
    composerHeight: 5,
  }

  test('round-trip fixture assigns a non-default value to every key', () => {
    // Forces MUTATED to stay exhaustive: a new Settings key left at its
    // default here would not be exercised by the round-trip test, so a
    // missing validator case for it could slip through unnoticed.
    const unchanged = (Object.keys(defaultSettings) as Array<keyof Settings>).filter(
      (key) => JSON.stringify(MUTATED[key]) === JSON.stringify(defaultSettings[key]),
    )
    expect(unchanged).toEqual([])
  })

  test('account header theme tokens round-trip through themeOverrides', () => {
    const themeOverrides = {
      dark: { accountHeader: 'magenta', crossFavoritesHeader: '#336699' },
      layout: { accountGap: 2 },
      emphasis: { accountHeaderBold: false, crossFavoritesHeaderBold: false },
    }
    const warnings: string[] = []
    const settings = configToSettings({ themeOverrides } as Record<string, unknown>, warnings)
    expect(warnings).toEqual([])
    expect(settings.themeOverrides).toEqual(themeOverrides)
    expect(configToSettings(settingsToConfig(settings) as Record<string, unknown>)).toEqual(
      settings,
    )
  })

  test('every setting round-trips through config without loss', () => {
    const config = settingsToConfig(MUTATED)
    const roundtripped = configToSettings(config as Record<string, unknown>, [])
    expect(roundtripped).toEqual(MUTATED)
  })

  test('headerElements merges over defaults and drops bad entries', () => {
    const warnings: string[] = []
    const settings = configToSettings(
      { headerElements: { presence: false, bogus: true, updated: 'no' } } as Record<
        string,
        unknown
      >,
      warnings,
    )
    // Valid key applied, others keep their default (all true), bad keys dropped.
    expect(settings.headerElements.presence).toBe(false)
    expect(settings.headerElements.graph).toBe(true)
    expect(settings.headerElements).not.toHaveProperty('bogus')
    expect(warnings.some((w) => w.includes('bogus'))).toBe(true)
    expect(warnings.some((w) => w.includes('updated'))).toBe(true)
  })

  test('chatRoutingByAccount drops invalid modes with a warning', () => {
    const warnings: string[] = []
    const settings = configToSettings(
      {
        chatRoutingByAccount: { good: 'ic3-only', bad: 'outlook', alsoBad: 5 },
      } as Record<string, unknown>,
      warnings,
    )
    expect(settings.chatRoutingByAccount).toEqual({ good: 'ic3-only' })
    expect(warnings.some((w) => w.includes('alsoBad'))).toBe(true)
    expect(warnings.some((w) => w.includes('bad'))).toBe(true)
  })

  test('merges the legacy crossAccountFavorites into favoritesByAccount', () => {
    const warnings: string[] = []
    const s = mergeSettings(
      {
        crossAccountFavorites: { a: ['chat:x', 'chat:y'], b: ['chat:z'] },
        favoritesByAccount: { a: ['chat:y', 'chat:w'] },
      },
      warnings,
    )
    expect(s.favoritesByAccount).toEqual({ a: ['chat:y', 'chat:w', 'chat:x'], b: ['chat:z'] })
    expect(warnings).toEqual([])
  })

  test('migrates legacy audienceByAccount to chatRoutingByAccount (+fallback modes)', () => {
    const warnings: string[] = []
    const settings = configToSettings(
      { audienceByAccount: { a: 'graph', b: 'ic3', c: 'bogus' } } as Record<string, unknown>,
      warnings,
    )
    expect(settings.chatRoutingByAccount).toEqual({ a: 'graph+ic3', b: 'ic3+graph' })
    // No "unknown key" warning for the recognised legacy key.
    expect(warnings.some((w) => w.includes('audienceByAccount'))).toBe(false)
  })

  test('explicit chatRoutingByAccount wins over legacy audienceByAccount', () => {
    const warnings: string[] = []
    const settings = configToSettings(
      {
        audienceByAccount: { a: 'graph' },
        chatRoutingByAccount: { a: 'ic3-only' },
      } as Record<string, unknown>,
      warnings,
    )
    expect(settings.chatRoutingByAccount).toEqual({ a: 'ic3-only' })
  })

  test('legacy background key loads as modalBackground', () => {
    const w: string[] = []
    const s = configToSettings(
      { themeOverrides: { background: 'red', light: { background: '#ffffff' } } } as Record<
        string,
        unknown
      >,
      w,
    )
    expect(s.themeOverrides).toMatchObject({
      modalBackground: 'red',
      light: { modalBackground: '#ffffff' },
    })
    expect(w).toEqual([])
  })

  test('background and appBackground accept null (terminal default)', () => {
    const w: string[] = []
    const s = configToSettings(
      { themeOverrides: { dark: { modalBackground: null, appBackground: '#101010' } } } as Record<
        string,
        unknown
      >,
      w,
    )
    expect(s.themeOverrides.dark).toEqual({ modalBackground: null, appBackground: '#101010' })
    expect(w).toEqual([])
  })

  describe('chatListWidth validation', () => {
    test('accepts null (auto)', () => {
      const w: string[] = []
      const s = configToSettings({ chatListWidth: null } as Record<string, unknown>, w)
      expect(s.chatListWidth).toBeNull()
      expect(w).toEqual([])
    })

    test('accepts integer in range', () => {
      const w: string[] = []
      const s = configToSettings({ chatListWidth: 40 } as Record<string, unknown>, w)
      expect(s.chatListWidth).toBe(40)
      expect(w).toEqual([])
    })

    test('rejects out-of-range integer', () => {
      const w: string[] = []
      const s = configToSettings({ chatListWidth: 5 } as Record<string, unknown>, w)
      expect(s.chatListWidth).toBeNull()
      expect(w.some((m) => /"chatListWidth"/.test(m))).toBe(true)
    })

    test('rejects non-integer number', () => {
      const w: string[] = []
      const s = configToSettings({ chatListWidth: 30.5 } as Record<string, unknown>, w)
      expect(s.chatListWidth).toBeNull()
      expect(w.some((m) => /"chatListWidth"/.test(m))).toBe(true)
    })

    test('rejects string', () => {
      const w: string[] = []
      const s = configToSettings({ chatListWidth: '30' } as Record<string, unknown>, w)
      expect(s.chatListWidth).toBeNull()
      expect(w.some((m) => /"chatListWidth"/.test(m))).toBe(true)
    })
  })

  describe('composerHeight validation', () => {
    test('accepts null (auto)', () => {
      const w: string[] = []
      const s = configToSettings({ composerHeight: null } as Record<string, unknown>, w)
      expect(s.composerHeight).toBeNull()
      expect(w).toEqual([])
    })

    test('accepts integer in range', () => {
      const w: string[] = []
      const s = configToSettings({ composerHeight: 5 } as Record<string, unknown>, w)
      expect(s.composerHeight).toBe(5)
      expect(w).toEqual([])
    })

    test('rejects out-of-range integer (too small)', () => {
      const w: string[] = []
      const s = configToSettings({ composerHeight: 1 } as Record<string, unknown>, w)
      expect(s.composerHeight).toBeNull()
      expect(w.some((m) => /"composerHeight"/.test(m))).toBe(true)
    })

    test('rejects out-of-range integer (too large)', () => {
      const w: string[] = []
      const s = configToSettings({ composerHeight: 25 } as Record<string, unknown>, w)
      expect(s.composerHeight).toBeNull()
      expect(w.some((m) => /"composerHeight"/.test(m))).toBe(true)
    })

    test('rejects string', () => {
      const w: string[] = []
      const s = configToSettings({ composerHeight: 'auto' } as Record<string, unknown>, w)
      expect(s.composerHeight).toBeNull()
      expect(w.some((m) => /"composerHeight"/.test(m))).toBe(true)
    })
  })
})

// A dotfiles symlink that outlives its target is invisible from both sides:
// mkdir -p sees the link and fails EEXIST, opening through it fails ENOENT.
// Every persist call site is fire-and-forget, so this turned into "settings
// just stop being remembered" with nothing logged anywhere.
describe('config dir is a dangling symlink', () => {
  test('writes through it by creating what the link points at', async () => {
    const linkDir = join(tmpDir, 'linked')
    const missingTarget = join(tmpDir, 'gone', 'teaminal')
    symlinkSync(missingTarget, linkDir)
    expect(existsSync(linkDir)).toBe(false) // resolves through the dead link

    const path = join(linkDir, 'config.json')
    await updateSettings({ chatListSort: 'alphabetical' }, path)

    expect(existsSync(missingTarget)).toBe(true)
    expect(loadSettings(path).settings.chatListSort).toBe('alphabetical')
  })

  test('a relative link target resolves against the link, not the cwd', async () => {
    const linkDir = join(tmpDir, 'rel-linked')
    symlinkSync(join('..', 'elsewhere', 'teaminal'), linkDir)
    const path = join(linkDir, 'config.json')

    await updateSettings({ statusBarPosition: 'top' }, path)

    expect(loadSettings(path).settings.statusBarPosition).toBe('top')
  })

  test('a plain file where the config dir belongs still throws', async () => {
    const filePath = join(tmpDir, 'not-a-dir')
    writeFileSync(filePath, 'in the way')
    await expect(updateSettings({ theme: 'dark' }, join(filePath, 'config.json'))).rejects.toThrow()
  })
})

test('themeOverrides.fontSize keeps known keys in 50-100 and warns on the rest', () => {
  const warnings: string[] = []
  const out = validateThemeOverrides(
    { fontSize: { timestamp: 70, sender: 120, bogus: 80, chatListPreview: 50.5 } },
    warnings,
  )
  expect(out?.fontSize).toEqual({ timestamp: 70 })
  expect(warnings).toHaveLength(3)
})

test('layout message gap takes halves, other layout keys stay integers', () => {
  const warnings: string[] = []
  const out = validateThemeOverrides(
    { layout: { paneHeaderMarginBottom: 0.5, chatListGap: 0.5 } },
    warnings,
  )
  expect(out?.layout).toEqual({ paneHeaderMarginBottom: 0.5 })
  expect(warnings).toHaveLength(1)
})
