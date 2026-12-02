// Layered color and style resolver. Ink color strings are passed through to
// chalk, so config validation accepts common named colors plus hex strings.
//
// A Theme is a flat record of colors, plus three sub-objects that group
// related layout/border/emphasis tokens. Built-in themes (`dark`, `light`)
// live in this file; `auto` is not a base theme but a mode that resolves to
// `dark` or `light` from the OS appearance at render time. User themes live
// as JSON files under ~/.config/teaminal/themes/<name>.json (loaded by
// src/config/themes.ts) and are layered between the resolved built-in base
// and Settings.themeOverrides.

import type {
  Settings,
  SystemAppearance,
  ThemeColorOverrides,
  ThemeFontSizeKey,
  ThemeOverrides,
  ThemePresenceKey,
} from '../state/store'

export type PresenceMap = Record<ThemePresenceKey, string>

// Ink supports these border styles. We don't expose a separate
// "thickness" abstraction — pick the style directly. 'none' is ours: see
// inkBorder.
export const BORDER_STYLES = [
  'none',
  'single',
  'double',
  'round',
  'bold',
  'classic',
  'singleDouble',
  'doubleSingle',
  'arrow',
] as const
export type BorderStyle = (typeof BORDER_STYLES)[number]

// ponytail: 'none' draws a blank border instead of dropping it, so pane
// geometry (and every width/height computed from it) stays identical.
const BLANK_BORDER = {
  topLeft: ' ',
  top: ' ',
  topRight: ' ',
  right: ' ',
  bottomRight: ' ',
  bottom: ' ',
  bottomLeft: ' ',
  left: ' ',
}
export function inkBorder(style: BorderStyle): Exclude<BorderStyle, 'none'> | typeof BLANK_BORDER {
  return style === 'none' ? BLANK_BORDER : style
}

// Border for an element framed only when `style` isn't 'none': the frame
// when `active`, a blank one of the same size otherwise (so selection moves
// don't shift text), nothing at all for 'none'.
export function reservedBorder(
  style: BorderStyle,
  active: boolean,
): Exclude<BorderStyle, 'none'> | typeof BLANK_BORDER | undefined {
  if (style === 'none') return undefined
  return active ? style : BLANK_BORDER
}

export type ThemeLayout = {
  // paddingX/paddingY on every modal frame and the new-chat prompt.
  modalPaddingX: number
  modalPaddingY: number
  // MessagePane: left indent of message bodies (and the cozy chat-name
  // header, which aligns with them). Sender name + body share this indent.
  paneHeaderPaddingLeft: number
  // MessagePane: left indent of the sender name + timestamp line, set apart
  // from the body indent.
  senderIndent: number
  // MessagePane: blank rows inserted after each message group, separating
  // one sender's name+body block from the next.
  paneHeaderMarginBottom: number
  // ChatList: columns between the presence / chat-type glyph and the
  // chat title and preview.
  chatListIndent: number
  // ChatList: blank rows after each chat/channel row.
  chatListGap: number
  // ChatList, several accounts open: blank rows above each account header
  // (after the previous account's block, or the cross-account favorites).
  accountGap: number
  // MessagePane: columns of background color on each side of a message body
  // (focus / self-message background). Reserved on every body so focusing
  // one doesn't shift its text.
  textBackgroundPaddingX: number
  // Rows of background color above and below each message body.
  textBackgroundPaddingY: number
  // MessagePane: extra left indent of the day separator ("Today", "Fri, May 15").
  dateMarkerIndent: number
  // MessagePane: width of the conversation column, percent of the pane
  // (10-100), centered so the margins grow evenly on both sides.
  messageMaxWidth: number
  // MessagePane: 1 rounds the corners of message body backgrounds (a
  // half-block "speech bubble" frame); 0 keeps them square.
  textBackgroundRadius: number
  // MessagePane: columns before the profile picture (when shown).
  avatarIndent: number
  // MessagePane: 1 puts the sender line in the conversation column, lined up
  // with the message body; 0 keeps it at senderIndent across the full pane.
  senderPinned: number
  // MessagePane: 1 moves the profile picture next to the conversation column,
  // following messageMaxWidth; 0 keeps it at the pane's left edge.
  avatarPinned: number
  // Tab bar (tabs mode): label cap in terminal cells for the other tabs
  // (they shrink below it to fit) and the active one; 0 = no cap.
  tabMaxWidth: number
  tabActiveMaxWidth: number
}

export type ThemeBorders = {
  // App panes + TailPanels container (paired with theme.border).
  panel: BorderStyle
  // Modal frames + new-chat prompt (paired with theme.borderActive).
  modal: BorderStyle
  // The pane that has input (chat list, conversation, composer), paired with
  // theme.borderActive. Inactive panes keep `panel` + theme.border.
  active: BorderStyle
  // Frames around elements with a background, each paired with its own
  // border color token. 'none' (default) draws no frame and takes no space;
  // any other style reserves the frame on every chat row / message body so
  // moving the selection or focus doesn't shift text.
  selectedRow: BorderStyle
  focusedMessage: BorderStyle
  selfMessage: BorderStyle
  senderMessage: BorderStyle
  // Tab bar frames, paired with tabBorder / tabActiveBorder. 'none'
  // (default) keeps the bar one row with │ separators; any style on either
  // boxes every tab (blank frame where 'none') and makes it three rows.
  tab: BorderStyle
  tabActive: BorderStyle
}

export type ThemeEmphasis = {
  modalTitleBold: boolean
  // DiagnosticsModal subsection labels, MessagePane cozy chat-name header,
  // HeaderBar app label, TailPanels and theme editor headings.
  sectionHeadingBold: boolean
  // ChatList group headers (Favorites, Chats, Teams, ...).
  chatListGroupHeaderBold: boolean
  // ChatList account header (several accounts open).
  accountHeaderBold: boolean
  // ChatList cross-account Favorites header (several accounts open).
  crossFavoritesHeaderBold: boolean
  // ChatList / MenuModal / AccountsModal / NewChatPrompt selected rows.
  selectedBold: boolean
  // MessagePane focused message body.
  focusedBold: boolean
  // MessagePane day separator.
  dateMarkerBold: boolean
  // ChatList unread previews.
  unreadBold: boolean
  // MessagePane sender column.
  senderBold: boolean
  // AuthExpiredModal inline hint glyphs ("r", "s", "q").
  inlineKeyBold: boolean
}

// Percent of the base font size per text type (see src/ui/textSizing.ts).
// tightSpacing: one-line elements pack letters to the scaled pitch.
export type ThemeFontSize = Record<ThemeFontSizeKey, number> & { tightSpacing: boolean }

export type Theme = {
  // Whole-app background; null = the terminal's own.
  appBackground: string | null
  // Modal / overlay background; null = the terminal's own.
  modalBackground: string | null
  text: string
  mutedText: string
  border: string
  borderActive: string
  selected: string
  selectedRow: string
  unread: string
  unreadRow: string
  timestamp: string
  sender: string
  // Your own message bodies; null keeps the terminal's text color.
  selfMessage: string | null
  // Sender name on your own messages (body uses selfMessage).
  selfName: string
  // Background behind your own message bodies; null = none.
  selfMessageBackground: string | null
  // Other people's message bodies; null keeps the terminal's text color.
  senderMessage: string | null
  // Background behind other people's message bodies; null = none.
  senderMessageBackground: string | null
  // Frame colors for the borders.* frames; null = theme.borderActive for the
  // selected row / focused message, theme.border for message bodies.
  selectedRowBorder: string | null
  messageFocusBorder: string | null
  selfMessageBorder: string | null
  senderMessageBorder: string | null
  // Chat list last-message previews of read chats; null = muted text.
  chatListPreviewText: string | null
  // Chat list account header (several accounts open); null = the
  // terminal's text color.
  accountHeader: string | null
  // Header of the cross-account Favorites block; null = the terminal's text
  // color.
  crossFavoritesHeader: string | null
  systemEvent: string
  // MessagePane day separator.
  dateMarker: string
  errorText: string
  warnText: string
  infoText: string
  messageFocusIndicator: string
  // Text color of the focused message body; null keeps its normal color.
  messageFocusText: string | null
  messageFocusBackground: string | null
  selectedRowBackground: string | null
  // Tab bar (tabs mode). null: text = mutedText / selected, no background,
  // frames = border / borderActive, │ separators (tabBorder) = mutedText.
  tabText: string | null
  tabBackground: string | null
  tabBorder: string | null
  tabActiveText: string | null
  tabActiveBackground: string | null
  tabActiveBorder: string | null
  presence: PresenceMap
  layout: ThemeLayout
  borders: ThemeBorders
  emphasis: ThemeEmphasis
  fontSize: ThemeFontSize
  // Colors given with opacity (#rrggbbaa), as written. The tokens above hold
  // them blended onto the background, since terminals have no alpha.
  rawColors?: Record<string, string>
}

const PRESENCE_DARK: PresenceMap = {
  Available: 'green',
  AvailableIdle: 'green',
  Away: 'yellow',
  BeRightBack: 'yellow',
  Busy: 'red',
  BusyIdle: 'red',
  DoNotDisturb: 'red',
  Offline: 'gray',
  OutOfOffice: 'magenta',
  PresenceUnknown: 'gray',
}

// Default layout matches today's rendered values after normalizing the
// EventsModal/NetworkModal padding drift (2 → 3).
const LAYOUT_DEFAULT: ThemeLayout = {
  modalPaddingX: 3,
  modalPaddingY: 1,
  // Message body indent (cols) and gap between message groups (rows).
  paneHeaderPaddingLeft: 2,
  senderIndent: 2,
  paneHeaderMarginBottom: 1,
  chatListIndent: 1,
  chatListGap: 0,
  accountGap: 0,
  textBackgroundPaddingX: 0,
  textBackgroundPaddingY: 0,
  dateMarkerIndent: 0,
  messageMaxWidth: 100,
  textBackgroundRadius: 0,
  avatarIndent: 0,
  senderPinned: 0,
  avatarPinned: 0,
  tabMaxWidth: 24,
  tabActiveMaxWidth: 0,
}

const BORDERS_DEFAULT: ThemeBorders = {
  panel: 'round',
  modal: 'round',
  active: 'round',
  selectedRow: 'none',
  focusedMessage: 'none',
  selfMessage: 'none',
  senderMessage: 'none',
  tab: 'none',
  tabActive: 'none',
}

const EMPHASIS_DEFAULT: ThemeEmphasis = {
  modalTitleBold: true,
  sectionHeadingBold: true,
  chatListGroupHeaderBold: true,
  accountHeaderBold: true,
  crossFavoritesHeaderBold: true,
  selectedBold: true,
  focusedBold: true,
  dateMarkerBold: true,
  unreadBold: true,
  senderBold: true,
  inlineKeyBold: true,
}

const FONT_SIZE_DEFAULT: ThemeFontSize = {
  timestamp: 100,
  sender: 100,
  messageText: 100,
  paneHeader: 100,
  chatListHeader: 100,
  chatListName: 100,
  chatListPreview: 100,
  dateMarker: 100,
  tightSpacing: true,
}

// Concrete base themes only. `auto` is a mode (resolves to one of these from
// the OS appearance) and is intentionally not listed here.
export const BUILTIN_THEME_NAMES = ['dark', 'light'] as const
export type BuiltinThemeName = (typeof BUILTIN_THEME_NAMES)[number]

export function isBuiltinTheme(name: string): name is BuiltinThemeName {
  return (BUILTIN_THEME_NAMES as readonly string[]).includes(name)
}

const DARK: Theme = {
  appBackground: null,
  modalBackground: 'black',
  text: 'white',
  mutedText: 'gray',
  border: 'gray',
  borderActive: 'cyan',
  selected: 'cyan',
  selectedRow: 'cyan',
  unread: 'yellow',
  unreadRow: 'yellow',
  // Very muted by default: timestamps sit beside the sender name and should
  // recede almost into the background until you look for them.
  timestamp: '#1c1c1c',
  sender: 'white',
  selfMessage: 'blue',
  selfName: 'blue',
  selfMessageBackground: null,
  senderMessage: null,
  senderMessageBackground: null,
  selectedRowBorder: null,
  messageFocusBorder: null,
  selfMessageBorder: null,
  senderMessageBorder: null,
  chatListPreviewText: null,
  accountHeader: null,
  crossFavoritesHeader: null,
  systemEvent: 'gray',
  dateMarker: 'gray',
  errorText: 'red',
  warnText: 'yellow',
  infoText: 'gray',
  messageFocusIndicator: 'cyan',
  messageFocusText: 'cyan',
  messageFocusBackground: null,
  selectedRowBackground: '#262626',
  tabText: null,
  tabBackground: null,
  tabBorder: null,
  tabActiveText: null,
  tabActiveBackground: null,
  tabActiveBorder: null,
  presence: PRESENCE_DARK,
  layout: LAYOUT_DEFAULT,
  borders: BORDERS_DEFAULT,
  emphasis: EMPHASIS_DEFAULT,
  fontSize: FONT_SIZE_DEFAULT,
}

// The light theme uses explicit hex values for its background and dark-text
// tokens rather than the named ANSI colors 'white' / 'black'. Named ANSI
// colors resolve through the terminal's 16-color palette, and many light
// palettes (e.g. Ghostty's Kanso Pearl) map color-7 ("white") to a muted
// gray rather than the light terminal background — which made the menu /
// modal backgrounds render dark under the light theme. Hex is palette-
// independent on truecolor terminals.
const LIGHT: Theme = {
  appBackground: null,
  modalBackground: '#ffffff',
  text: '#1c1c1c',
  mutedText: 'gray',
  border: 'gray',
  borderActive: 'blue',
  selected: 'blue',
  selectedRow: 'blue',
  unread: 'magenta',
  unreadRow: 'magenta',
  // Very muted: near-background gray that recedes against the light theme.
  timestamp: '#e6e6e6',
  sender: '#1c1c1c',
  selfMessage: 'blue',
  selfName: 'blue',
  selfMessageBackground: null,
  senderMessage: null,
  senderMessageBackground: null,
  selectedRowBorder: null,
  messageFocusBorder: null,
  selfMessageBorder: null,
  senderMessageBorder: null,
  chatListPreviewText: null,
  accountHeader: null,
  crossFavoritesHeader: null,
  systemEvent: 'gray',
  dateMarker: 'gray',
  errorText: 'red',
  warnText: 'yellow',
  infoText: '#1c1c1c',
  messageFocusIndicator: 'blue',
  messageFocusText: 'blue',
  messageFocusBackground: null,
  selectedRowBackground: '#e6e6e6',
  tabText: null,
  tabBackground: null,
  tabBorder: null,
  tabActiveText: null,
  tabActiveBackground: null,
  tabActiveBorder: null,
  presence: PRESENCE_DARK,
  layout: LAYOUT_DEFAULT,
  borders: BORDERS_DEFAULT,
  emphasis: EMPHASIS_DEFAULT,
  fontSize: FONT_SIZE_DEFAULT,
}

export const builtinThemes: Record<BuiltinThemeName, Theme> = {
  dark: DARK,
  light: LIGHT,
}

export function getTheme(mode: string): Theme {
  const base = isBuiltinTheme(mode) ? builtinThemes[mode] : builtinThemes.dark
  return cloneTheme(base)
}

// Partial theme as loaded from a user theme JSON file. Same shape as
// Theme but every field optional, with sub-objects partial too.
export type PartialTheme = {
  // Built-in palette a preset file layers on; absent means 'dark'.
  base?: BuiltinThemeName
  appBackground?: string | null
  modalBackground?: string | null
  text?: string | null
  mutedText?: string | null
  border?: string | null
  borderActive?: string | null
  selected?: string | null
  selectedRow?: string | null
  unread?: string | null
  unreadRow?: string | null
  timestamp?: string | null
  sender?: string | null
  selfMessage?: string | null
  selfName?: string | null
  selfMessageBackground?: string | null
  senderMessage?: string | null
  senderMessageBackground?: string | null
  selectedRowBorder?: string | null
  messageFocusBorder?: string | null
  selfMessageBorder?: string | null
  senderMessageBorder?: string | null
  chatListPreviewText?: string | null
  accountHeader?: string | null
  crossFavoritesHeader?: string | null
  systemEvent?: string | null
  dateMarker?: string | null
  errorText?: string | null
  warnText?: string | null
  infoText?: string | null
  messageFocusIndicator?: string | null
  messageFocusText?: string | null
  messageFocusBackground?: string | null
  selectedRowBackground?: string | null
  tabText?: string | null
  tabBackground?: string | null
  tabBorder?: string | null
  tabActiveText?: string | null
  tabActiveBackground?: string | null
  tabActiveBorder?: string | null
  presence?: Partial<PresenceMap>
  layout?: Partial<ThemeLayout>
  borders?: Partial<ThemeBorders>
  emphasis?: Partial<ThemeEmphasis>
  fontSize?: Partial<ThemeFontSize>
  // Settings-menu UI toggles, applied to Settings when the preset loads
  // (see PRESET_SETTING_KEYS); not part of the resolved Theme.
  settings?: Partial<Settings>
}

// Built-in base a theme setting renders on: 'auto' follows the OS, a user
// theme file (any other name) layers on its own `base`, else 'dark'.
export function resolveBaseName(
  themeSetting: string,
  systemAppearance: SystemAppearance = 'dark',
  customBase?: BuiltinThemeName,
): BuiltinThemeName {
  const requested = themeSetting === 'auto' ? systemAppearance : themeSetting
  return isBuiltinTheme(requested) ? requested : (customBase ?? 'dark')
}

export function resolveTheme(
  settings: Settings,
  customTheme?: PartialTheme | null,
  systemAppearance: SystemAppearance = 'dark',
): Theme {
  // 'auto' follows the OS appearance; everything else is a literal theme
  // name (built-in or a user theme file, which falls back to 'dark').
  const baseName = resolveBaseName(settings.theme, systemAppearance, customTheme?.base)
  const base = cloneTheme(builtinThemes[baseName])
  const withCustom = customTheme ? mergePartial(base, customTheme) : base
  const merged = applyOverrides(withCustom, settings.themeOverrides, baseName)

  if (settings.messageFocusIndicatorColor) {
    merged.messageFocusIndicator = settings.messageFocusIndicatorColor
  }
  if (settings.messageFocusBackgroundColor !== null) {
    merged.messageFocusBackground = settings.messageFocusBackgroundColor
  }

  for (const key of PLAIN_COLOR_KEYS) {
    if ((merged as unknown as Record<string, unknown>)[key] === null) merged[key] = TERMINAL_DEFAULT
  }
  return flattenAlpha(merged)
}

const ALPHA_HEX = /^#(?:[0-9a-f]{4}|[0-9a-f]{8})$/i

export function rgbOf(color: string | null): [number, number, number] | null {
  if (!color) return null
  if (color === 'black') return [0, 0, 0]
  if (color === 'white' || color === 'whiteBright') return [255, 255, 255]
  let hex = color.slice(1)
  if (!color.startsWith('#') || !/^[0-9a-f]+$/i.test(hex)) return null
  if (hex.length === 3 || hex.length === 4) hex = [...hex].map((c) => c + c).join('')
  if (hex.length !== 6 && hex.length !== 8) return null
  return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number]
}

// Background for modals and overlays. Ink only clears an absolutely
// positioned box's cells when it has a backgroundColor, so with no modal or
// app color the chat underneath bleeds through. A name chalk doesn't know
// makes Ink write plain (terminal-default) spaces: opaque but uncolored.
export function modalBg(theme: Theme): string {
  return theme.modalBackground ?? theme.appBackground ?? 'terminal-default'
}

// Terminal colors have no alpha: mix #rgba / #rrggbbaa onto `background`.
// ponytail: named backgrounds other than black/white blend as black, since
// their real RGB is the terminal palette's business.
export function blendAlpha(color: string, background: string | null): string {
  if (!ALPHA_HEX.test(color)) return color
  const hex = color.length === 5 ? [...color.slice(1)].map((c) => c + c).join('') : color.slice(1)
  const a = parseInt(hex.slice(6, 8), 16) / 255
  const fg = rgbOf(`#${hex.slice(0, 6)}`)!
  const bg = rgbOf(background && !ALPHA_HEX.test(background) ? background : null) ?? [0, 0, 0]
  return `#${fg
    .map((c, i) =>
      Math.round(c * a + bg[i]! * (1 - a))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`
}

function flattenAlpha(theme: Theme): Theme {
  const raw: Record<string, string> = {}
  const flat = (key: string, value: string): string => {
    if (!ALPHA_HEX.test(value)) return value
    raw[key] = value
    return blendAlpha(
      value,
      key === 'modalBackground' || key === 'appBackground' ? null : theme.modalBackground,
    )
  }
  for (const [key, value] of Object.entries(theme)) {
    if (typeof value === 'string') (theme as Record<string, unknown>)[key] = flat(key, value)
  }
  for (const [key, value] of Object.entries(theme.presence)) {
    theme.presence[key as keyof PresenceMap] = flat(`presence.${key}`, value)
  }
  if (Object.keys(raw).length > 0) theme.rawColors = raw
  return theme
}

function mergePartial(theme: Theme, partial: PartialTheme): Theme {
  const {
    base: _base,
    settings: _settings,
    presence,
    layout,
    borders,
    emphasis,
    fontSize,
    ...flat
  } = partial
  for (const [key, value] of Object.entries(flat) as [keyof PartialTheme, unknown][]) {
    if (value !== undefined) {
      ;(theme as Record<string, unknown>)[key] = value
    }
  }
  if (presence) theme.presence = { ...theme.presence, ...presence }
  if (layout) theme.layout = { ...theme.layout, ...layout }
  if (borders) theme.borders = { ...theme.borders, ...borders }
  if (emphasis) theme.emphasis = { ...theme.emphasis, ...emphasis }
  if (fontSize) theme.fontSize = { ...theme.fontSize, ...fontSize }
  return theme
}

function applyOverrides(
  theme: Theme,
  overrides: ThemeOverrides,
  baseName: BuiltinThemeName,
): Theme {
  const { presence, layout, borders, emphasis, fontSize, dark, light, ...flat } = overrides
  // Global (legacy) colors first, then the active base's own colors.
  applyColors(theme, flat)
  applyColors(theme, baseName === 'light' ? light : dark)
  if (presence) theme.presence = { ...theme.presence, ...presence }
  if (layout) theme.layout = { ...theme.layout, ...layout }
  if (borders) theme.borders = { ...theme.borders, ...borders }
  if (emphasis) theme.emphasis = { ...theme.emphasis, ...emphasis }
  if (fontSize) theme.fontSize = { ...theme.fontSize, ...fontSize }
  return theme
}

// A preset that renders exactly like `custom` + `overrides` on `base`: the
// overrides that apply to `base` (global colors, then that base's bucket,
// then the nested groups — the order applyOverrides uses) folded into the
// custom theme. Writing this to a file and clearing those overrides keeps
// the look unchanged.
export function bakeTheme(
  custom: PartialTheme | null,
  overrides: ThemeOverrides,
  base: BuiltinThemeName,
): PartialTheme {
  const { presence, layout, borders, emphasis, fontSize, dark, light, ...flat } = overrides
  const c = custom ?? {}
  const merged: PartialTheme = { ...c, ...flat, ...(base === 'light' ? light : dark), base }
  const group = <T extends object>(a?: T, b?: T): T | undefined =>
    a || b ? { ...(a ?? ({} as T)), ...(b ?? ({} as T)) } : undefined
  const nested = {
    presence: group(c.presence, presence),
    layout: group(c.layout, layout),
    borders: group(c.borders, borders),
    emphasis: group(c.emphasis, emphasis),
    fontSize: group(c.fontSize, fontSize),
  }
  for (const [k, v] of Object.entries(nested)) if (v) (merged as Record<string, unknown>)[k] = v
  return merged
}

// The overrides left once bakeTheme has folded the `base` ones into a
// preset: only the other base's color bucket, which doesn't apply to it.
export function remainingOverrides(
  overrides: ThemeOverrides,
  base: BuiltinThemeName,
): ThemeOverrides {
  const other = base === 'light' ? 'dark' : 'light'
  return overrides[other] ? { [other]: overrides[other] } : {}
}

// Color tokens that are always drawn with some color. "none" (null) on them
// means the terminal's own color: a name chalk doesn't know, so Ink writes
// the text unstyled.
export const TERMINAL_DEFAULT = 'terminal-default'
const PLAIN_COLOR_KEYS = [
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
  'selfName',
  'systemEvent',
  'dateMarker',
  'errorText',
  'warnText',
  'infoText',
  'messageFocusIndicator',
] as const

function applyColors(theme: Theme, colors: ThemeColorOverrides | undefined): void {
  for (const [key, value] of Object.entries(colors ?? {}) as [
    keyof ThemeColorOverrides,
    string | null | undefined,
  ][]) {
    if (value !== undefined) {
      ;(theme[key] as string | null) = value
    }
  }
}

function cloneTheme(input: Theme): Theme {
  return {
    ...input,
    presence: { ...input.presence },
    layout: { ...input.layout },
    borders: { ...input.borders },
    emphasis: { ...input.emphasis },
    fontSize: { ...input.fontSize },
  }
}

// Legacy default export so any non-component code paths that still import
// `theme` directly keep working. New code should prefer useTheme().
export const theme = getTheme('dark')

export type PresenceColorKey = ThemePresenceKey
