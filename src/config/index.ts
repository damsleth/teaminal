// JSON config loader/persister for teaminal user preferences.
//
// Path: ${XDG_CONFIG_HOME ?? ~/.config}/teaminal/config.json
// Format: a JSON object containing any subset of Settings. Unknown keys are
// ignored with a warning; invalid values fall back to defaults.

import {
  existsSync,
  mkdirSync,
  readFileSync,
  readlinkSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { warn } from '../log'
import {
  CHAT_ROUTING_MODES,
  THEME_FONT_SIZE_KEYS,
  defaultSettings,
  type BorderStyleName,
  type ChatRoutingMode,
  type HeaderElementVisibility,
  type Settings,
  type ThemeFontSizeKey,
  type ThemeOverrides,
  type ThemePresenceKey,
} from '../settings'

export type ConfigSource = 'file' | 'defaults'
export type TeaminalConfig = Partial<Settings>

export type LoadResult = {
  settings: Settings
  config: TeaminalConfig
  source: ConfigSource
  warnings: string[]
  path: string
}

type Env = Record<string, string | undefined>

const THEME_KEYS = new Set<keyof ThemeOverrides>([
  'modalBackground',
  'text',
  'mutedText',
  'border',
  'borderActive',
  'selected',
  'selectedRow',
  'unread',
  'unreadRow',
  'timestamp',
  'sender',
  'selfMessage',
  'selfName',
  'selfMessageBackground',
  'senderMessage',
  'senderMessageBackground',
  'selectedRowBorder',
  'messageFocusBorder',
  'selfMessageBorder',
  'senderMessageBorder',
  'chatListPreviewText',
  'accountHeader',
  'crossFavoritesHeader',
  'appBackground',
  'systemEvent',
  'dateMarker',
  'errorText',
  'warnText',
  'infoText',
  'messageFocusIndicator',
  'messageFocusText',
  'messageFocusBackground',
  'selectedRowBackground',
  'tabText',
  'tabBackground',
  'tabBorder',
  'tabActiveText',
  'tabActiveBackground',
  'tabActiveBorder',
  'presence',
  'layout',
  'borders',
  'emphasis',
  'fontSize',
  'dark',
  'light',
])

// Keys allowed inside a per-base bucket (themeOverrides.dark / .light).
const NESTED_ONLY_KEYS = new Set<keyof ThemeOverrides>([
  'presence',
  'layout',
  'borders',
  'emphasis',
  'fontSize',
  'dark',
  'light',
])

const LAYOUT_KEYS = new Set<keyof NonNullable<ThemeOverrides['layout']>>([
  'modalPaddingX',
  'modalPaddingY',
  'paneHeaderPaddingLeft',
  'senderIndent',
  'paneHeaderMarginBottom',
  'chatListIndent',
  'chatListGap',
  'accountGap',
  'textBackgroundPaddingX',
  'textBackgroundPaddingY',
  'dateMarkerIndent',
  'messageMaxWidth',
  'textBackgroundRadius',
  'avatarIndent',
  'senderPinned',
  'avatarPinned',
  'tabMaxWidth',
  'tabActiveMaxWidth',
])

const BORDERS_KEYS = new Set<keyof NonNullable<ThemeOverrides['borders']>>([
  'panel',
  'modal',
  'active',
  'selectedRow',
  'focusedMessage',
  'selfMessage',
  'senderMessage',
  'tab',
  'tabActive',
])

const EMPHASIS_KEYS = new Set<keyof NonNullable<ThemeOverrides['emphasis']>>([
  'modalTitleBold',
  'sectionHeadingBold',
  'accountHeaderBold',
  'chatListGroupHeaderBold',
  'crossFavoritesHeaderBold',
  'selectedBold',
  'focusedBold',
  'dateMarkerBold',
  'unreadBold',
  'senderBold',
  'inlineKeyBold',
])

const BORDER_STYLES = new Set<BorderStyleName>([
  'none',
  'single',
  'double',
  'round',
  'bold',
  'classic',
  'singleDouble',
  'doubleSingle',
  'arrow',
])

const PRESENCE_KEYS = new Set<ThemePresenceKey>([
  'Available',
  'AvailableIdle',
  'Away',
  'BeRightBack',
  'Busy',
  'BusyIdle',
  'DoNotDisturb',
  'Offline',
  'OutOfOffice',
  'PresenceUnknown',
])

const NAMED_COLORS = new Set([
  'black',
  'red',
  'green',
  'yellow',
  'blue',
  'magenta',
  'cyan',
  'white',
  'gray',
  'grey',
  'blackBright',
  'redBright',
  'greenBright',
  'yellowBright',
  'blueBright',
  'magentaBright',
  'cyanBright',
  'whiteBright',
])

export function getConfigPath(env: Env = process.env): string {
  const xdg = env.XDG_CONFIG_HOME
  const base =
    xdg && xdg.length > 0
      ? xdg
      : join(env.HOME && env.HOME.length > 0 ? env.HOME : homedir(), '.config')
  return join(base, 'teaminal', 'config.json')
}

export function configPath(): string {
  return getConfigPath()
}

export function loadSettings(path: string = getConfigPath()): LoadResult {
  if (!existsSync(path)) {
    const settings = cloneSettings(defaultSettings)
    return {
      settings,
      config: settingsToConfig(settings),
      source: 'defaults',
      warnings: [],
      path,
    }
  }

  let raw: string
  try {
    raw = readFileSync(path, 'utf8')
  } catch (err) {
    return defaultsWithWarning(path, `config: read failed: ${errMessage(err)}`)
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch (err) {
    return defaultsWithWarning(path, `config: invalid JSON: ${errMessage(err)}`)
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return defaultsWithWarning(path, 'config: top-level must be a JSON object')
  }

  const warnings: string[] = []
  const settings = mergeSettings(parsed as Record<string, unknown>, warnings)
  return { settings, config: settingsToConfig(settings), source: 'file', warnings, path }
}

export async function loadConfig(path: string = getConfigPath()): Promise<LoadResult> {
  return loadSettings(path)
}

export async function saveConfig(
  config: TeaminalConfig,
  path: string = getConfigPath(),
): Promise<void> {
  const warnings: string[] = []
  const settings = configToSettings(config, warnings)
  writeConfigAtomically(settingsToConfig(settings), path)
}

export async function updateConfig(
  patch: TeaminalConfig,
  path: string = getConfigPath(),
): Promise<TeaminalConfig> {
  const current = loadSettings(path).settings
  const warnings: string[] = []
  const next = configToSettings(mergeConfigPatch(settingsToConfig(current), patch), warnings)
  writeConfigAtomically(settingsToConfig(next), path)
  return settingsToConfig(next)
}

export async function updateSettings(
  patch: Partial<Settings>,
  path: string = getConfigPath(),
): Promise<Settings> {
  const config = await updateConfig(patch, path)
  const warnings: string[] = []
  return configToSettings(config, warnings)
}

/**
 * Replace `themeOverrides` wholesale, validating through the same
 * validateThemeOverrides path used on load.
 *
 * updateSettings/updateConfig deep-MERGE themeOverrides (so a partial patch
 * can't clobber sibling tokens), which means they can never *remove* a key.
 * The live theme editor holds the complete override set in the store and
 * needs delete semantics for per-field / global reset, so it persists the
 * full object through this replace path instead.
 */
export async function replaceThemeOverrides(
  overrides: ThemeOverrides,
  path: string = getConfigPath(),
): Promise<Settings> {
  const current = loadSettings(path).settings
  const warnings: string[] = []
  const validated = validateThemeOverrides(overrides, warnings) ?? {}
  const next: Settings = { ...current, themeOverrides: validated }
  writeConfigAtomically(settingsToConfig(next), path)
  return next
}

export function configToSettings(
  config: Record<string, unknown>,
  warnings: string[] = [],
): Settings {
  return mergeSettings(config, warnings)
}

export function settingsToConfig(settings: Settings): TeaminalConfig {
  return {
    theme: settings.theme,
    themeOverrides: cloneThemeOverrides(settings.themeOverrides),
    accounts: [...settings.accounts],
    activeAccount: settings.activeAccount,
    disabledAccounts: [...settings.disabledAccounts],
    chatListSort: settings.chatListSort,
    chatListGroupByType: settings.chatListGroupByType,
    chatListSectionCap: settings.chatListSectionCap,
    chatListShortNames: settings.chatListShortNames,
    chatListPreviewLines: settings.chatListPreviewLines,
    messagePaneShortNames: settings.messagePaneShortNames,
    showChatNameHeader: settings.showChatNameHeader,
    showPresenceInList: settings.showPresenceInList,
    showFavorites: settings.showFavorites,
    favoritesByAccount: cloneIdLists(settings.favoritesByAccount),
    consolidateFavorites: settings.consolidateFavorites,
    showTimestampsInPane: settings.showTimestampsInPane,
    centerDateMarkers: settings.centerDateMarkers,
    messageAvatars: settings.messageAvatars,
    chatListThumbnails: settings.chatListThumbnails,
    chatListPresenceStyle: settings.chatListPresenceStyle,
    showSenderNamesInPane: settings.showSenderNamesInPane,
    showOwnNameInPane: settings.showOwnNameInPane,
    showReactions: settings.showReactions,
    messageFocusIndicatorEnabled: settings.messageFocusIndicatorEnabled,
    messageFocusIndicatorChar: settings.messageFocusIndicatorChar,
    messageFocusIndicatorColor: settings.messageFocusIndicatorColor,
    messageFocusBackgroundColor: settings.messageFocusBackgroundColor,
    useTeamsPresence: settings.useTeamsPresence,
    forceAvailableWhenFocused: settings.forceAvailableWhenFocused,
    realtimeEnabled: settings.realtimeEnabled,
    concurrentAccounts: settings.concurrentAccounts,
    notifyMuted: settings.notifyMuted,
    notifyChatMessages: settings.notifyChatMessages,
    notifyActiveBanner: settings.notifyActiveBanner,
    quietHoursStart: settings.quietHoursStart,
    quietHoursEnd: settings.quietHoursEnd,
    logFile: settings.logFile,
    tailEvents: settings.tailEvents,
    tailNetwork: settings.tailNetwork,
    tailDiagnostics: settings.tailDiagnostics,
    selfMessagesOnRight: settings.selfMessagesOnRight,
    scrollOnNewMessages: settings.scrollOnNewMessages,
    enterSends: settings.enterSends,
    mouse: settings.mouse,
    conversationMode: settings.conversationMode,
    inlineImages: settings.inlineImages,
    inlineImageMaxRows: settings.inlineImageMaxRows,
    statusBarPosition: settings.statusBarPosition,
    headerElements: { ...settings.headerElements },
    headerUserFormat: settings.headerUserFormat,
    statusBarShowKeyHints: settings.statusBarShowKeyHints,
    headerBarCentered: settings.headerBarCentered,
    chatRoutingByAccount: { ...settings.chatRoutingByAccount },
    chatListCollapsedSections: { ...settings.chatListCollapsedSections },
    chatListWidth: settings.chatListWidth,
    composerHeight: settings.composerHeight,
  }
}

export function mergeSettings(input: Record<string, unknown>, warnings: string[]): Settings {
  const out: Settings = cloneSettings(defaultSettings)
  for (const [key, value] of Object.entries(input)) {
    // Removed settings (chatListDensity is pinned to compact).
    if (key === 'windowHeight' || key === 'chatListDensity') {
      continue
    }
    // Legacy list (pre consolidateFavorites), merged into favoritesByAccount below.
    if (key === 'crossAccountFavorites') continue
    // Legacy boolean, replaced by chatListPreviewLines (which wins if set).
    if (key === 'showMessagePreviews') {
      if (value === false && !('chatListPreviewLines' in input)) out.chatListPreviewLines = 0
      continue
    }
    // Legacy key (pre chatRoutingByAccount): the binary audience preference.
    // An explicit 'graph'/'ic3' meant "with cross-audience fallback", so map
    // to the +fallback modes. Only fills accounts not already set by an
    // explicit chatRoutingByAccount, which always wins.
    if (key === 'audienceByAccount') {
      migrateLegacyAudienceByAccount(value, out)
      continue
    }
    if (!(key in defaultSettings)) {
      warnings.push(`config: unknown key "${key}" ignored`)
      continue
    }
    const k = key as keyof Settings
    validateAndAssign(out, k, value, warnings)
  }
  // The cross-account favorites list is gone: its ids join their account's
  // own favorites (shown together with consolidateFavorites on).
  if ('crossAccountFavorites' in input) {
    const cross = validateIdLists('crossAccountFavorites', input.crossAccountFavorites, warnings)
    for (const [account, ids] of Object.entries(cross ?? {})) {
      const own = out.favoritesByAccount[account] ?? []
      out.favoritesByAccount[account] = [...own, ...ids.filter((id) => !own.includes(id))]
    }
  }
  return out
}

function migrateLegacyAudienceByAccount(value: unknown, out: Settings): void {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return
  for (const [account, aud] of Object.entries(value)) {
    if (account in out.chatRoutingByAccount) continue
    if (aud === 'graph') out.chatRoutingByAccount[account] = 'graph+ic3'
    else if (aud === 'ic3') out.chatRoutingByAccount[account] = 'ic3+graph'
  }
}

/**
 * mkdir -p the config directory, including the case where it is a symlink
 * whose target no longer exists.
 *
 * A dangling symlink is invisible from both sides: `mkdir -p` sees the link
 * itself and fails EEXIST, while every open through it fails ENOENT, so
 * `existsSync` says no and `mkdir` says yes. That happens whenever a dotfiles
 * link outlives the directory it points at - and because the persist call
 * sites are fire-and-forget, the app just stops remembering settings without
 * saying anything.
 *
 * Create what the link points at, so settings persist again, but WARN: the
 * usual cause is a config that moved, and a silently-created target means a
 * fresh default config while the real one sits orphaned somewhere else.
 */
function ensureConfigDir(dir: string): void {
  try {
    mkdirSync(dir, { recursive: true })
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'EEXIST') throw err
    // readlinkSync throws EINVAL when `dir` is a regular file, not a link:
    // that is a genuine misconfiguration and should surface.
    const target = resolve(dirname(dir), readlinkSync(dir))
    mkdirSync(target, { recursive: true })
    warn(
      `config: ${dir} is a symlink to ${target}, which did not exist - created it.`,
      'If your settings moved, re-point the link or they will not be read.',
    )
  }
}

function writeConfigAtomically(config: TeaminalConfig, path: string): void {
  const dir = dirname(path)
  ensureConfigDir(dir)
  const tmp = join(dir, `.config.json.${process.pid}.${Date.now()}.tmp`)
  try {
    writeFileSync(tmp, `${JSON.stringify(config, null, 2)}\n`, { mode: 0o600 })
    renameSync(tmp, path)
  } catch (err) {
    rmSync(tmp, { force: true })
    throw err
  }
}

function mergeConfigPatch(current: TeaminalConfig, patch: TeaminalConfig): TeaminalConfig {
  const next: TeaminalConfig = { ...current, ...patch }
  if (patch.themeOverrides) {
    next.themeOverrides = {
      ...(current.themeOverrides ?? {}),
      ...patch.themeOverrides,
      ...mergeNestedThemeOverride(current.themeOverrides, patch.themeOverrides, 'presence'),
      ...mergeNestedThemeOverride(current.themeOverrides, patch.themeOverrides, 'layout'),
      ...mergeNestedThemeOverride(current.themeOverrides, patch.themeOverrides, 'borders'),
      ...mergeNestedThemeOverride(current.themeOverrides, patch.themeOverrides, 'emphasis'),
      ...mergeNestedThemeOverride(current.themeOverrides, patch.themeOverrides, 'fontSize'),
      ...mergeNestedThemeOverride(current.themeOverrides, patch.themeOverrides, 'dark'),
      ...mergeNestedThemeOverride(current.themeOverrides, patch.themeOverrides, 'light'),
    }
  }
  return next
}

function mergeNestedThemeOverride<
  K extends 'presence' | 'layout' | 'borders' | 'emphasis' | 'fontSize' | 'dark' | 'light',
>(current: ThemeOverrides | undefined, patch: ThemeOverrides, key: K): Pick<ThemeOverrides, K> {
  return {
    [key]: patch[key]
      ? {
          ...(current?.[key] ?? {}),
          ...patch[key],
        }
      : current?.[key],
  } as Pick<ThemeOverrides, K>
}

function defaultsWithWarning(path: string, warning: string): LoadResult {
  const settings = cloneSettings(defaultSettings)
  return {
    settings,
    config: settingsToConfig(settings),
    source: 'defaults',
    warnings: [warning],
    path,
  }
}

function cloneSettings(settings: Settings): Settings {
  return {
    ...settings,
    accounts: [...settings.accounts],
    disabledAccounts: [...settings.disabledAccounts],
    themeOverrides: cloneThemeOverrides(settings.themeOverrides),
    headerElements: { ...settings.headerElements },
    chatRoutingByAccount: { ...settings.chatRoutingByAccount },
    chatListCollapsedSections: { ...settings.chatListCollapsedSections },
    favoritesByAccount: cloneIdLists(settings.favoritesByAccount),
  }
}

function cloneIdLists(lists: Record<string, string[]>): Record<string, string[]> {
  return Object.fromEntries(Object.entries(lists).map(([k, ids]) => [k, [...ids]]))
}

function cloneThemeOverrides(overrides: ThemeOverrides): ThemeOverrides {
  return {
    ...overrides,
    presence: overrides.presence ? { ...overrides.presence } : undefined,
    layout: overrides.layout ? { ...overrides.layout } : undefined,
    borders: overrides.borders ? { ...overrides.borders } : undefined,
    emphasis: overrides.emphasis ? { ...overrides.emphasis } : undefined,
    fontSize: overrides.fontSize ? { ...overrides.fontSize } : undefined,
    dark: overrides.dark ? { ...overrides.dark } : undefined,
    light: overrides.light ? { ...overrides.light } : undefined,
  }
}

function errMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err)
}

// Settings-menu toggles that shape the look (Appearance, header, chat list,
// messages). Theme presets carry these alongside the theme tokens.
// Behavior settings (notifications, presence, scrolling, Enter sends,
// realtime, tail panels) stay per-config.
export const PRESET_SETTING_KEYS = [
  'statusBarPosition',
  'statusBarShowKeyHints',
  'headerBarCentered',
  'headerElements',
  'headerUserFormat',
  'chatListSort',
  'chatListGroupByType',
  'chatListSectionCap',
  'chatListShortNames',
  'chatListPreviewLines',
  'showPresenceInList',
  'chatListThumbnails',
  'chatListPresenceStyle',
  'showChatNameHeader',
  'messagePaneShortNames',
  'showTimestampsInPane',
  'centerDateMarkers',
  'showSenderNamesInPane',
  'showReactions',
  'inlineImages',
  'inlineImageMaxRows',
  'messageAvatars',
  'chatListWidth',
  'selfMessagesOnRight',
  'showOwnNameInPane',
  'messageFocusIndicatorEnabled',
  'messageFocusIndicatorChar',
] as const satisfies readonly (keyof Settings)[]
export type PresetSettings = Partial<Pick<Settings, (typeof PRESET_SETTING_KEYS)[number]>>

export function pickPresetSettings(settings: Settings): PresetSettings {
  const out: Record<string, unknown> = {}
  for (const key of PRESET_SETTING_KEYS) {
    const value = settings[key]
    out[key] = typeof value === 'object' && value !== null ? { ...value } : value
  }
  return out as PresetSettings
}

// The valid preset-setting keys of a theme file's `settings` block.
export function validatePresetSettings(
  value: unknown,
  warnings: string[],
  scope = 'theme.settings',
): PresetSettings | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    warnings.push(`config: "${scope}" must be a JSON object`)
    return null
  }
  const scratch = cloneSettings(defaultSettings)
  const out: Record<string, unknown> = {}
  for (const [key, raw] of Object.entries(value)) {
    if (!(PRESET_SETTING_KEYS as readonly string[]).includes(key)) {
      warnings.push(`config: unknown ${scope} key "${key}" ignored`)
      continue
    }
    const k = key as keyof Settings
    if (validateAndAssign(scratch, k, raw, warnings)) out[key] = scratch[k]
  }
  return out as PresetSettings
}

function validateAndAssign(
  out: Settings,
  key: keyof Settings,
  value: unknown,
  warnings: string[],
): boolean {
  switch (key) {
    case 'theme':
      if (typeof value === 'string' && value.trim().length > 0) {
        out.theme = value.trim()
        return true
      }
      warnings.push('config: "theme" must be a non-empty string')
      return false
    case 'themeOverrides': {
      const overrides = validateThemeOverrides(value, warnings)
      if (!overrides) return false
      out.themeOverrides = overrides
      return true
    }
    case 'accounts':
    case 'disabledAccounts':
      if (Array.isArray(value) && value.every((v) => typeof v === 'string')) {
        out[key] = [...new Set(value.map((v) => v.trim()).filter(Boolean))]
        return true
      }
      warnings.push(`config: "${key}" must be an array of profile names`)
      return false
    case 'activeAccount':
      if (value === null) {
        out.activeAccount = null
        return true
      }
      if (typeof value === 'string') {
        const trimmed = value.trim()
        out.activeAccount = trimmed.length > 0 ? trimmed : null
        return true
      }
      warnings.push('config: "activeAccount" must be null or a profile name')
      return false
    case 'chatListSort':
      if (value === 'recent' || value === 'alphabetical') {
        out.chatListSort = value
        return true
      }
      warnings.push('config: "chatListSort" must be "recent" or "alphabetical"')
      return false
    case 'conversationMode':
      if (value === 'single' || value === 'tabs') {
        out.conversationMode = value
        return true
      }
      warnings.push('config: "conversationMode" must be "single" or "tabs"')
      return false
    case 'headerUserFormat':
      if (value === 'full' || value === 'tenant') {
        out.headerUserFormat = value
        return true
      }
      warnings.push('config: "headerUserFormat" must be "full" or "tenant"')
      return false
    case 'chatListGroupByType':
    case 'chatListSectionCap':
    case 'chatListShortNames':
    case 'messagePaneShortNames':
    case 'showChatNameHeader':
    case 'showPresenceInList':
    case 'showFavorites':
    case 'consolidateFavorites':
    case 'centerDateMarkers':
    case 'showSenderNamesInPane':
    case 'showOwnNameInPane':
    case 'messageFocusIndicatorEnabled':
    case 'useTeamsPresence':
    case 'forceAvailableWhenFocused':
    case 'realtimeEnabled':
    case 'concurrentAccounts':
    case 'notifyMuted':
    case 'notifyChatMessages':
    case 'notifyActiveBanner':
    case 'tailEvents':
    case 'tailNetwork':
    case 'tailDiagnostics':
    case 'selfMessagesOnRight':
    case 'scrollOnNewMessages':
    case 'enterSends':
    case 'statusBarShowKeyHints':
    case 'headerBarCentered':
    case 'mouse':
      if (typeof value === 'boolean') {
        out[key] = value
        return true
      }
      warnings.push(`config: "${key}" must be a boolean`)
      return false
    case 'headerElements': {
      const parsed = validateHeaderElements(value, warnings)
      if (parsed) {
        // Merge over defaults so an omitted segment keeps its default.
        out.headerElements = { ...out.headerElements, ...parsed }
        return true
      }
      return false
    }
    case 'showTimestampsInPane':
      // Booleans are the pre-0.24 form.
      if (value === true || value === false) {
        out.showTimestampsInPane = value ? 'on' : 'off'
        return true
      }
      if (value === 'off' || value === 'on' || value === 'transient') {
        out.showTimestampsInPane = value
        return true
      }
      warnings.push('config: "showTimestampsInPane" must be "off", "on", or "transient"')
      return false
    case 'messageAvatars':
    case 'chatListThumbnails':
      if (value === 'off' || value === 'small' || value === 'medium' || value === 'large') {
        out[key] = value
        return true
      }
      warnings.push(`config: "${key}" must be "off", "small", "medium", or "large"`)
      return false
    case 'chatListPresenceStyle':
      if (value === 'dot' || value === 'badge' || value === 'bar') {
        out.chatListPresenceStyle = value
        return true
      }
      warnings.push('config: "chatListPresenceStyle" must be "dot", "badge", or "bar"')
      return false
    case 'showReactions':
      if (value === 'off' || value === 'current' || value === 'all') {
        out.showReactions = value
        return true
      }
      warnings.push('config: "showReactions" must be "off", "current", or "all"')
      return false
    case 'messageFocusIndicatorChar':
      if (typeof value === 'string' && Array.from(value).length === 1) {
        out.messageFocusIndicatorChar = value
        return true
      }
      warnings.push('config: "messageFocusIndicatorChar" must be a single character')
      return false
    case 'messageFocusIndicatorColor':
    case 'messageFocusBackgroundColor':
      if (value === null) {
        out[key] = null
        return true
      }
      if (isColor(value)) {
        out[key] = value
        return true
      }
      warnings.push(`config: "${key}" must be null, a named color, or a hex color`)
      return false
    case 'quietHoursStart':
    case 'quietHoursEnd':
      if (value === null) {
        out[key] = null
        return true
      }
      if (typeof value === 'string' && /^\d{1,2}:\d{2}$/.test(value.trim())) {
        out[key] = value.trim()
        return true
      }
      warnings.push(`config: "${key}" must be null or an HH:MM string`)
      return false
    case 'logFile':
      if (value === null) {
        out.logFile = null
        return true
      }
      if (typeof value === 'string') {
        const trimmed = value.trim()
        out.logFile = trimmed.length > 0 ? trimmed : null
        return true
      }
      warnings.push('config: "logFile" must be null or a path string')
      return false
    case 'inlineImages':
      if (value === 'auto' || value === 'off') {
        out.inlineImages = value
        return true
      }
      warnings.push('config: "inlineImages" must be "auto" or "off"')
      return false
    case 'chatListPreviewLines':
      if (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 3) {
        out.chatListPreviewLines = value
        return true
      }
      warnings.push('config: "chatListPreviewLines" must be an integer between 0 and 3')
      return false
    case 'inlineImageMaxRows':
      if (typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 50) {
        out.inlineImageMaxRows = value
        return true
      }
      warnings.push('config: "inlineImageMaxRows" must be an integer between 1 and 50')
      return false
    case 'statusBarPosition':
      if (value === 'bottom' || value === 'top' || value === 'hidden') {
        out.statusBarPosition = value
        return true
      }
      warnings.push('config: "statusBarPosition" must be "bottom", "top", or "hidden"')
      return false
    case 'chatRoutingByAccount': {
      const parsed = validateChatRoutingByAccount(value, warnings)
      if (parsed) {
        // Merge rather than replace so a legacy audienceByAccount migration
        // (see mergeSettings) isn't clobbered regardless of key order.
        out.chatRoutingByAccount = { ...out.chatRoutingByAccount, ...parsed }
        return true
      }
      return false
    }
    case 'chatListCollapsedSections': {
      if (typeof value !== 'object' || value === null || Array.isArray(value)) {
        warnings.push('config: "chatListCollapsedSections" must be a JSON object')
        return false
      }
      const out2: Record<string, boolean> = {}
      for (const [section, flag] of Object.entries(value)) {
        if (typeof flag !== 'boolean') {
          warnings.push(
            `config: chatListCollapsedSections["${section}"] must be a boolean — ignored`,
          )
          continue
        }
        // Only collapsed entries are worth keeping; `false` is the default.
        if (flag) out2[section] = true
      }
      out.chatListCollapsedSections = out2
      return true
    }
    case 'favoritesByAccount': {
      const parsed = validateIdLists(key, value, warnings)
      if (!parsed) return false
      out[key] = parsed
      return true
    }
    case 'chatListWidth':
      if (value === null) {
        out.chatListWidth = null
        return true
      }
      if (typeof value === 'number' && Number.isInteger(value) && value >= 12 && value <= 120) {
        out.chatListWidth = value
        return true
      }
      warnings.push('config: "chatListWidth" must be null or an integer between 12 and 120')
      return false
    case 'composerHeight':
      if (value === null) {
        out.composerHeight = null
        return true
      }
      if (typeof value === 'number' && Number.isInteger(value) && value >= 3 && value <= 20) {
        out.composerHeight = value
        return true
      }
      warnings.push('config: "composerHeight" must be null or an integer between 3 and 20')
      return false
  }
}

const HEADER_ELEMENT_KEYS: (keyof HeaderElementVisibility)[] = [
  'app',
  'user',
  'presence',
  'graph',
  'chats',
  'unread',
  'push',
  'updated',
]

function validateHeaderElements(
  value: unknown,
  warnings: string[],
): Partial<HeaderElementVisibility> | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    warnings.push('config: "headerElements" must be a JSON object')
    return null
  }
  const out: Partial<HeaderElementVisibility> = {}
  for (const [key, val] of Object.entries(value)) {
    if (!HEADER_ELEMENT_KEYS.includes(key as keyof HeaderElementVisibility)) {
      warnings.push(`config: headerElements["${key}"] is not a known segment — ignored`)
      continue
    }
    if (typeof val !== 'boolean') {
      warnings.push(`config: headerElements["${key}"] must be a boolean — ignored`)
      continue
    }
    out[key as keyof HeaderElementVisibility] = val
  }
  return out
}

// { <account>: [<id>, ...] }: string ids per account, duplicates dropped.
function validateIdLists(
  key: string,
  value: unknown,
  warnings: string[],
): Record<string, string[]> | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    warnings.push(`config: "${key}" must be a JSON object`)
    return null
  }
  const out: Record<string, string[]> = {}
  for (const [account, ids] of Object.entries(value)) {
    if (!Array.isArray(ids) || !ids.every((id) => typeof id === 'string')) {
      warnings.push(`config: ${key}["${account}"] must be an array of strings — ignored`)
      continue
    }
    out[account] = [...new Set(ids)]
  }
  return out
}

function validateChatRoutingByAccount(
  value: unknown,
  warnings: string[],
): Record<string, ChatRoutingMode> | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    warnings.push('config: "chatRoutingByAccount" must be a JSON object')
    return null
  }
  const out: Record<string, ChatRoutingMode> = {}
  for (const [account, mode] of Object.entries(value)) {
    if (CHAT_ROUTING_MODES.includes(mode as ChatRoutingMode)) {
      out[account] = mode as ChatRoutingMode
    } else {
      warnings.push(
        `config: chatRoutingByAccount["${account}"] must be one of ${CHAT_ROUTING_MODES.join('/')} — ignored`,
      )
    }
  }
  return out
}

export function validateThemeOverrides(
  value: unknown,
  warnings: string[],
  scope = 'themeOverrides',
): ThemeOverrides | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    warnings.push(`config: "${scope}" must be a JSON object`)
    return null
  }

  // A per-base bucket holds color tokens only.
  const nested = scope !== 'themeOverrides'
  const out: ThemeOverrides = {}
  for (const [rawKey, rawValue] of Object.entries(value)) {
    // `background` is the pre-0.25 name of modalBackground.
    const key = (rawKey === 'background' ? 'modalBackground' : rawKey) as keyof ThemeOverrides
    if (!THEME_KEYS.has(key) || (nested && NESTED_ONLY_KEYS.has(key))) {
      warnings.push(`config: unknown ${scope} key "${rawKey}" ignored`)
      continue
    }

    if (key === 'dark' || key === 'light') {
      const bucket = validateThemeOverrides(rawValue, warnings, `themeOverrides.${key}`)
      if (bucket) out[key] = bucket
      continue
    }

    if (key === 'presence') {
      const presence = validatePresenceOverrides(rawValue, warnings)
      if (presence) out.presence = presence
      continue
    }

    if (key === 'layout') {
      const layout = validateLayoutOverrides(rawValue, warnings)
      if (layout) out.layout = layout
      continue
    }

    if (key === 'borders') {
      const borders = validateBordersOverrides(rawValue, warnings)
      if (borders) out.borders = borders
      continue
    }

    if (key === 'emphasis') {
      const emphasis = validateEmphasisOverrides(rawValue, warnings)
      if (emphasis) out.emphasis = emphasis
      continue
    }

    if (key === 'fontSize') {
      const fontSize = validateFontSizeOverrides(rawValue, warnings)
      if (fontSize) out.fontSize = fontSize
      continue
    }

    // Every color takes null ("none"): the terminal's own color, or no
    // background / frame color for the nullable ones.
    if (rawValue === null) {
      ;(out[key] as string | null) = null
      continue
    }

    if (isColor(rawValue)) {
      ;(out[key] as string | null | undefined) = rawValue
      continue
    }

    warnings.push(`config: "${scope}.${rawKey}" must be a named color or hex color`)
  }
  return out
}

export function validateLayoutOverrides(
  value: unknown,
  warnings: string[],
  scope = 'themeOverrides.layout',
): NonNullable<ThemeOverrides['layout']> | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    warnings.push(`config: "${scope}" must be a JSON object`)
    return null
  }
  const out: NonNullable<ThemeOverrides['layout']> = {}
  for (const [rawKey, rawValue] of Object.entries(value)) {
    // Removed settings, pinned at 1. Drop quietly.
    if (rawKey === 'panePaddingX' || rawKey === 'tailGap' || rawKey === 'chatListPaddingRight')
      continue
    if (!LAYOUT_KEYS.has(rawKey as keyof NonNullable<ThemeOverrides['layout']>)) {
      warnings.push(`config: unknown ${scope} key "${rawKey}" ignored`)
      continue
    }
    if (rawKey === 'messageMaxWidth') {
      if (typeof rawValue !== 'number' || rawValue % 10 !== 0 || rawValue < 10 || rawValue > 100) {
        warnings.push(`config: "${scope}.${rawKey}" must be 10-100 in steps of 10`)
        continue
      }
      out.messageMaxWidth = rawValue
      continue
    }
    // The message gap also takes halves (tall headers, kitty text sizing).
    const step = rawKey === 'paneHeaderMarginBottom' ? 0.5 : 1
    if (typeof rawValue !== 'number' || !Number.isInteger(rawValue / step) || rawValue < 0) {
      warnings.push(
        `config: "${scope}.${rawKey}" must be a non-negative ${step === 1 ? 'integer' : 'multiple of 0.5'}`,
      )
      continue
    }
    ;(out as Record<string, number>)[rawKey] = rawValue
  }
  return out
}

export function validateBordersOverrides(
  value: unknown,
  warnings: string[],
  scope = 'themeOverrides.borders',
): NonNullable<ThemeOverrides['borders']> | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    warnings.push(`config: "${scope}" must be a JSON object`)
    return null
  }
  const out: NonNullable<ThemeOverrides['borders']> = {}
  for (const [rawKey, rawValue] of Object.entries(value)) {
    if (!BORDERS_KEYS.has(rawKey as keyof NonNullable<ThemeOverrides['borders']>)) {
      warnings.push(`config: unknown ${scope} key "${rawKey}" ignored`)
      continue
    }
    if (typeof rawValue !== 'string' || !BORDER_STYLES.has(rawValue as BorderStyleName)) {
      warnings.push(
        `config: "${scope}.${rawKey}" must be one of ${Array.from(BORDER_STYLES).join(', ')}`,
      )
      continue
    }
    ;(out as Record<string, BorderStyleName>)[rawKey] = rawValue as BorderStyleName
  }
  return out
}

export function validateEmphasisOverrides(
  value: unknown,
  warnings: string[],
  scope = 'themeOverrides.emphasis',
): NonNullable<ThemeOverrides['emphasis']> | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    warnings.push(`config: "${scope}" must be a JSON object`)
    return null
  }
  const out: NonNullable<ThemeOverrides['emphasis']> = {}
  for (const [rawKey, rawValue] of Object.entries(value)) {
    if (!EMPHASIS_KEYS.has(rawKey as keyof NonNullable<ThemeOverrides['emphasis']>)) {
      warnings.push(`config: unknown ${scope} key "${rawKey}" ignored`)
      continue
    }
    if (typeof rawValue !== 'boolean') {
      warnings.push(`config: "${scope}.${rawKey}" must be a boolean`)
      continue
    }
    ;(out as Record<string, boolean>)[rawKey] = rawValue
  }
  return out
}

export const FONT_SIZE_MIN = 50

export function validateFontSizeOverrides(
  value: unknown,
  warnings: string[],
  scope = 'themeOverrides.fontSize',
): NonNullable<ThemeOverrides['fontSize']> | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    warnings.push(`config: "${scope}" must be a JSON object`)
    return null
  }
  const out: NonNullable<ThemeOverrides['fontSize']> = {}
  for (const [rawKey, rawValue] of Object.entries(value)) {
    if (rawKey === 'tightSpacing') {
      if (typeof rawValue === 'boolean') out.tightSpacing = rawValue
      else warnings.push(`config: "${scope}.tightSpacing" must be a boolean`)
      continue
    }
    if (!(THEME_FONT_SIZE_KEYS as readonly string[]).includes(rawKey)) {
      warnings.push(`config: unknown ${scope} key "${rawKey}" ignored`)
      continue
    }
    if (
      typeof rawValue !== 'number' ||
      !Number.isInteger(rawValue) ||
      rawValue < FONT_SIZE_MIN ||
      rawValue > 100
    ) {
      warnings.push(
        `config: "${scope}.${rawKey}" must be an integer percent from ${FONT_SIZE_MIN} to 100`,
      )
      continue
    }
    out[rawKey as ThemeFontSizeKey] = rawValue
  }
  return out
}

function validatePresenceOverrides(
  value: unknown,
  warnings: string[],
): Partial<Record<ThemePresenceKey, string>> | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    warnings.push('config: "themeOverrides.presence" must be a JSON object')
    return null
  }

  const out: Partial<Record<ThemePresenceKey, string>> = {}
  for (const [rawKey, rawValue] of Object.entries(value)) {
    if (!PRESENCE_KEYS.has(rawKey as ThemePresenceKey)) {
      warnings.push(`config: unknown themeOverrides.presence key "${rawKey}" ignored`)
      continue
    }
    if (!isColor(rawValue)) {
      warnings.push(
        `config: "themeOverrides.presence.${rawKey}" must be a named color or hex color`,
      )
      continue
    }
    out[rawKey as ThemePresenceKey] = rawValue
  }
  return out
}

function isColor(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    (NAMED_COLORS.has(value) || /^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(value))
  )
}
