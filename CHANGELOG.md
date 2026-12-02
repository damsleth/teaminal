# Changelog

All notable changes to teaminal are documented here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and this project
adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.30.0] - 2026-12-02

### Added

- Theme settings for the conversation tab bar, in the theme editor's new
  **Tabs** section or a theme file: text, background and border color for
  the tabs and for the active tab (`tabText`, `tabBackground`, `tabBorder`,
  `tabActiveText`, `tabActiveBackground`, `tabActiveBorder`), border styles
  (`borders.tab`, `borders.tabActive`; any style boxes the tabs and makes
  the bar three rows tall) and label widths (`layout.tabMaxWidth`,
  `layout.tabActiveMaxWidth`).
- `emphasis.chatListGroupHeaderBold` (theme editor **Chat list → Group
  header bold**): bold on the chat list group headers (Favorites, Chats,
  Teams), separate from the account headers and the other section headings.
- `consolidateFavorites` (**Settings → Chat list → Consolidate favorites**):
  with several accounts open, every account's favorites show in one
  Favorites block above all accounts instead of a section per account.

### Changed

- Tabs mode: the active tab shows its full conversation name, and the
  other tabs shrink (to six characters at the least) before any drop off
  the bar. The chat name header is no longer drawn above the messages
  there, since the active tab carries the name; channel and thread tabs now
  name their team after the channel (`#launch · Contoso`).
- Chat list group headers no longer follow `emphasis.sectionHeadingBold`;
  they follow the new `emphasis.chatListGroupHeaderBold` (bold by default).
- Tabs mode: Ctrl+H / Ctrl+L step to the previous / next tab, replacing
  `[` / `]`. In terminals without the kitty keyboard protocol Ctrl+H arrives
  as Backspace, so there Backspace steps back a tab too.

### Removed

- The separate cross-account favorites list (Ctrl+F and its menu and
  palette entries). Turn on `consolidateFavorites` for one block of every
  account's favorites. Entries in an existing `crossAccountFavorites` are
  moved into their account's `favoritesByAccount` when the config loads.

## [0.29.0] - 2026-11-27

### Added

- Conversation tabs (config key `conversationMode`: `single`, the default
  and unchanged, or `tabs`; **Settings → Navigation & input → Conversations**,
  or Ctrl+T to flip). In tabs mode every chat or channel you open gets a tab
  in a bar on the message pane's top line and one conversation shows at a
  time. `[` / `]` step through the tabs, `1`–`9` jump to one, Ctrl+W closes
  the open one, and with mouse support on a click switches to a tab. A thread
  opens inside its channel's tab. Tabs of every open account share the bar
  and switching to one brings its account to the front. Only the open
  conversation is polled, as before. The command palette has Next tab,
  Previous tab and Close tab.

### Changed

- Ctrl+T in a conversation flips the conversation mode. It used to act like
  plain `t` there.

## [0.28.0] - 2026-11-27

### Added

- Mouse support, off by default (**Settings → Navigation & input → Mouse
  support**, config key `mouse`). Click a chat or channel in the sidebar to
  open it, click a section or account header to collapse or expand it, and
  scroll the wheel to move through the list or the open conversation. While it
  is on, selecting text in the terminal needs the terminal's bypass modifier
  (Shift in most terminals, Option in iTerm2).
- Diagnostics shows push liveness for the selected account: last event,
  reconnects and dropped frames.
- `TEAMINAL_TROUTER_CAPTURE=1` writes redacted push frame shapes to the events
  log, for reporting push problems. README has a "Push troubleshooting"
  section.
- `TEAMINAL_SEED=channels` seeds a team with a threaded channel, for demos and
  tests.

### Changed

- Images held in memory are capped at about 64 MB. The least recently used
  are dropped first and reload from the disk cache when shown again.
- Push log lines name their account, and push registration requests appear in
  the network log, so the per-account cost summary includes them. Push logs no
  longer contain server response bodies, socket URLs or raw error text.

### Fixed

- A push connection that failed while registering scheduled two reconnects for
  one failure. That used up the retry budget twice as fast and could reopen a
  push connection for an account that had been stopped or turned off.
- A late message from a replaced push connection could register on the new one.
- A mention in the channel thread you have open rings the bell only, like any
  open conversation, instead of also raising a desktop banner.
- An oversized image (over 4 MB) from Graph or the Teams attachment service is
  rejected while downloading instead of after the whole file has arrived.
- A malformed push frame is dropped and counted instead of raising an error.

## [0.27.0] - 2026-11-26

### Added

- Turn an account off and on from the Accounts modal with Space, instead of
  removing and adding it again. An account that is off stays listed with its
  routing, favorites and caches, but does not run: no polling, push,
  notifications or presence, and no section in the sidebar. Stored as
  `disabledAccounts`.

### Changed

- `concurrentAccounts` is on by default: every alias in `accounts` runs at
  once. Set it to `false` for one account at a time. A config file that
  already contains `"concurrentAccounts": false` (teaminal writes every
  setting when any is saved in-app) keeps single mode until that line is
  changed.
- Removing or turning off the active account no longer leaves `activeAccount`
  pointing at an account that is off.

## [0.26.0] - 2026-11-26

### Added

- Experimental concurrent accounts: with `"concurrentAccounts": true` every
  alias in `accounts` runs at once and stays live (polling, presence and, with
  `realtimeEnabled`, push), instead of one account at a time. Off by default;
  `--profile` always runs one account alone.
  - Switching accounts is instant and returns to the conversation you had open
    there.
  - With two or more accounts the sidebar lists them all, one section per
    account under a collapsible account header with its unread count, mentions,
    tenant and `! signed out` / `! offline` state. Row actions (mark read,
    delete, context menu) act on the row's account without switching.
  - The pane title, composer, status bar and modals name the account in front.
  - Notifications come from every account and name it
    (`teaminal · beta · Alice`).
  - A picked presence and the status message go to every running account.
  - An account whose sign-in expires, or that fails to start, stops and stays
    listed; one that drops offline while running keeps retrying on its own.
    The others keep running and nothing exits. The Accounts modal shows each
    account's state, and `r` there starts it again (after `owa-piggy reseed`
    for an expired sign-in).
  - Diagnostics lists every open account (connection, push, last list poll,
    routing, capability probe, cache files); `j` / `k` pick the account the
    details and `r` (reconnect push) act on.
  - Two aliases that sign in as the same user log one warning naming both.
- Favorites. `f` on a chat or channel moves it into a Favorites section at the
  top of the list (per account when several are open) and `f` again puts it
  back. Ctrl+F does the same for a second, cross-account list shown above all
  accounts, where each row names its account. Both are in the context menu and
  the command palette. Favorites are stored in teaminal's config and never
  written to Teams. `showFavorites` (**Chat list → Show favorites**, default
  on) hides the sections without forgetting them.
- Notifications (Ctrl+A) lists every open account's notifications, grouped by
  account. Enter switches to the item's account; `a` marks all accounts read.
- Theme editor, Chat list group: account header color and bold, a gap between
  accounts, and color and bold for the cross-account Favorites header.
- The context menu (`.`) opens on channel rows too.
- `scripts/network-log-summary.ts` prints requests per minute per account from
  a `--network-log` file. The README describes how to measure the cost of each
  added account.

### Changed

- In a grouped chat list the cursor starts on the first chat instead of on the
  expanded section header above it.
- Account headers have their own bold setting (default on) and no longer
  follow `sectionHeadingBold`.
- Teams-service requests in the network log name their account (`@alias`),
  like Graph requests already did.

### Fixed

- The owa-piggy default profile keeps its own chat routing when an account is
  added (and becomes `activeAccount`) while it runs, instead of following that
  account's routing.

## [0.25.3] - 2026-11-25

### Fixed

- Replies sent from a thread view went out as new top-level channel posts.
  They now land in the thread.
- Channel messages sent from teaminal vanished from teaminal's own view once
  sent. Sends now carry the sender's name, and a message with a known author
  but no name still shows.
- A post Teams shows top-level is top-level in teaminal too, even when it
  carries a reply hint (as the misrouted replies above do).
- The composer grows to fit the reply quote, the edit banner and multi-line
  edits, so text no longer runs over the bottom border.
- Line breaks in pasted or fast-typed text start a new line instead of
  drawing over the composer box.
- The context menu no longer flashes in the middle of the screen before
  moving beside its row.

## [0.25.2] - 2026-11-25

### Security

- Validate external links and open them without a Windows command shell.
- Restrict external image downloads and bound streaming response sizes.
- Keep cached images and viewer temporary files private.
- Limit workflow permissions and safely pass release inputs to the shell.

### Changed

- Typing re-renders the panes only when the composer gains or loses a line,
  and the chat list reuses its rows and row heights across cursor moves.
- Teams and channel lists refresh every 5 minutes instead of on every chat
  list poll, at most four channel requests at a time.

### Fixed

- A sent message, edit or reaction no longer vanishes or reverts on the next
  poll: actions now update the same message cache the poller merges from.
- Sending no longer shows the message twice when the server echo arrives before
  the send completes. Each send carries one client message id end to end.
- A reply sent from a thread view appears in the parent channel and its reply
  count right away.
- Channel reply counts show `N+` unless the channel's whole history is loaded.
- A failed edit, delete or reaction restores only that message, not the whole
  conversation, so messages that arrived meanwhile stay.
- Reactions removed on another client now clear here; a local reaction is only
  held against the server copy for 30 seconds.
- After time away, older history between the cached messages and the newest
  page is reachable again, and a cache trimmed on save can page back further.
- A head poll no longer releases an in-flight "load older" request, which could
  start a second load racing on the paging cursor.
- Switching accounts quickly, or quitting while an account starts, no longer
  installs an obsolete session or leaves its pollers running.
- Chats read through the Teams chat service (Conditional Access fallback or
  `ic3` routing) can load older history again.
- A thread whose saved cache was trimmed can page back through older replies
  instead of stopping at the cached ones.
- After emptying the cache or a profile photo change, pictures show the new
  image instead of the terminal's stale copy.
- Saving an edit no longer deletes the conversation's unsent draft, and a
  composer that (re)mounts on a conversation keeps that conversation's draft.
- Realtime no longer reconnects after shutdown or after an account switch that
  lands while it is still connecting.
- Inline images that fail to load are retried after 30 seconds, and every view
  waiting on one updates when it lands.
- Chat members that fail to load are retried instead of staying missing until
  the chat is reopened.
- The macOS appearance check no longer blocks the UI every 15 seconds.
- Diagnostics shows the open account's token claims, not the default
  profile's.
- Names in Activity and menu rows with wide characters (CJK, emoji) line up.

## [0.25.1] - 2026-10-30

### Added

- **Status message.** Settings > Notifications > Status message (also in the
  Ctrl+P palette) sets the Teams status note with an optional end time
  (`30m`, `2h`, `today`, `tomorrow`, `15:30`, `2026-11-02`). Ctrl+X in the
  dialog clears it. The current message shows in the menu row.
- **My presence.** Settings > Notifications > My presence (←/→/space/enter)
  and Ctrl+P "Set presence › ..." pick Available, Busy, Do not disturb, Be
  right back or Away. A non-Available pick is held while the terminal is
  blurred, and teaminal resets to Available on quit.

### Fixed

- "Available while terminal focused" now works: it registers a Desktop
  endpoint with the Teams presence service first. `forceavailability` alone
  was stored but ignored while only a mobile client was active.
- Picking a presence updates the header at once instead of on the next ~60s poll.
- A network error on the Teams presence call no longer leaves your own
  presence stale; it falls back to Graph like an auth error does.

## [0.24.0] - 2026-10-29

### Added

- **Context menu (`.` or Ctrl+.).** On a chat-list row: open, mark read /
  unread, delete. On a message: react, edit reactions, and edit / delete
  your own; in a channel, open its thread. It opens beside the row or under
  the message and shows each action's key. Ctrl+. needs the kitty keyboard
  protocol; `.` works in every terminal.

- **Command palette (Ctrl+P).** From the chat list, a conversation or the
  composer: type to filter every command (all menu items and settings with
  their current values, every chat and channel, and key actions like new
  chat, search, refresh, resize), Enter runs it. Fuzzy matching ranks word
  starts and runs of letters first.

- **Frames around highlighted elements.** Border style and color for the
  selected chat-list row (`borders.selectedRow`, `selectedRowBorder`), the
  focused message (`borders.focusedMessage`, `messageFocusBorder`) and your
  own / other people's messages (`borders.selfMessage` /
  `borders.senderMessage`, `selfMessageBorder` / `senderMessageBorder`).
  Default `none`; any other style reserves the frame on every row or
  message so moving the selection never shifts text.

- **Chat list width in the theme editor.** **Chat list → Width**
  (`chatListWidth`) is auto or 16-60 columns, saved in presets; Ctrl-X
  resize mode still works.

- **Every color can be "none".** All theme colors except the per-presence
  colors (`presence.*`) take `null` / none in the editor: text and lines
  get no color of their own (the terminal's, or the surrounding text's),
  backgrounds none, and frame colors fall back to the border colors.

- **Chat list preview color and picture indent.** Theme editor **Chat
  list → Preview text** (`chatListPreviewText`, default: muted text) colors
  the last-message preview of read chats; unread ones keep the unread
  color. **Sender & time → Picture indent** (`layout.avatarIndent`, 0-40)
  puts columns before the profile picture in conversations, moving the
  message with it.

- **Profile pictures and chat list thumbnails.** Settings → **Messages →
  Profile pictures** (`messageAvatars`) and **Chat list → Thumbnails**
  (`chatListThumbnails`) take `off` / `small` / `medium` / `large` (1, 2 or
  3 rows tall; default off). Messages from other people get the sender's
  photo at the start of each run from the same sender; the chat list shows
  the other person's photo for 1:1 chats, the team picture for channels,
  and a group or calendar icon at the same size for group and meeting
  chats. Without a photo (none set, or no Graph access) the person's
  initials are drawn as a picture of the same size, centered on a neutral
  square. Photos are cached on disk and always read from there first;
  "no photo" answers are remembered for a week, and at most four photo
  requests run at once.
  Needs a terminal with the kitty graphics protocol (kitty, Ghostty,
  WezTerm), so the settings only appear there and nothing is drawn
  elsewhere. Photos come from Graph; accounts without Graph access show
  initials.

- **Transient timestamps.** Settings → **Messages → Timestamps** now
  cycles `on` / `transient` / `off` (`showTimestampsInPane`). `transient`
  shows a timestamp only when a message comes 15 minutes or more after the
  previous one. `true` / `false` in config still mean `on` / `off`.

- **Center dates in chat.** Settings → **Messages → Center dates**
  (`centerDateMarkers`, default off) centers the day separators.

- **Sender message colors.** Theme editor **Sender message** and **Sender
  message bg** (`senderMessage`, `senderMessageBackground`) color other
  people's message bodies, mirroring the self message pair.

- **Rounded message backgrounds.** Theme editor **Bg rounded**
  (`layout.textBackgroundRadius`, 0 or 1) frames message backgrounds in
  half blocks with chamfered corners, for a speech-bubble look. Pairs with
  the self / sender message backgrounds and text bg padding.

- The theme editor's color cycle includes `#999999`.

- **Theme presets carry UI settings.** Saving a preset also stores the
  look-related Settings menu toggles (status bar, header, chat list and
  message display options) in its `settings` block, and loading it
  applies them.

- **Enter sends.** Settings → **Navigation & input → Enter sends (Shift/Ctrl+Enter newline)**
  (`enterSends`, default off) flips the composer keys: Enter sends and
  Shift+Enter, Ctrl+Enter or Ctrl+J insert a newline. Only offered (and
  only honored) in terminals with the kitty keyboard protocol, where
  Shift+Enter can be told apart from Enter.

- **Conversation width.** The theme editor's **Conversation width %**
  (`layout.messageMaxWidth`, 10-100 in steps of 10, default 100) narrows the
  whole conversation to that share of the message pane, with equal margins
  on both sides, so messages sit in a centered column that's easy to scan.

- **Sender name toggles.** Settings → **Messages → Sender names**
  (`showSenderNamesInPane`) hides the name above every message, and **My
  name on my messages** (`showOwnNameInPane`) hides it on your own,
  e.g. when they're right-aligned. Both default on.

- **Date marker styling.** The day separators in a conversation ("Today",
  "Fri, May 15") get their own theme settings: **Date marker** color
  (`dateMarker`), **Date marker bold** (`emphasis.dateMarkerBold`),
  **Date marker indent** (`layout.dateMarkerIndent`) and **Date marker
  size** (`fontSize.dateMarker`). Defaults match the old look.

- **Focused message bold toggle.** The theme editor's **Focused bold**
  (`emphasis.focusedBold`, default on) sets whether the focused
  message's text is drawn bold.

- **Theme presets.** Settings → Theme presets lists the built-in themes
  and your saved presets: Enter loads, `s` saves, `n` saves as a new
  preset, `d` deletes. In the theme editor, `s` saves, `S` saves as and
  `p` opens the list. Saving folds the editor's unsaved edits (the dots)
  into the preset file, so a light setup with overrides becomes a preset
  in one step. Preset files take a new `base` key (`dark` or `light`) so
  a preset saved from the light theme loads on light.

- **Edit config files from the menu.** In the Esc menu, Ctrl+O opens
  `config.json` in `$VISUAL` (or `$EDITOR`) and Ctrl+T opens the active
  theme's file (`config.json` for built-in themes, whose overrides live
  there). Settings reload when the editor exits. GUI editors need their
  wait flag (`code -w`).

- **Formatted messages.** Message bodies keep their line breaks and render
  bold, italic, underline, strikethrough, inline code, code blocks,
  bulleted and numbered lists (nested lists indent) and quotes. Teams code
  blocks, which used to be dropped, now show. Tables are still dropped.

- **Composer wraps long lines.** Text past the composer width wraps onto
  the next row instead of ending in `…`, and the composer grows to fit.

- **Multi-line messages keep their line breaks in Teams.** A message with
  line breaks is sent as HTML with `<br>`; single-line messages are sent as
  plain text as before. Editing a multi-line message keeps its lines.

- **Chat name header.** New setting (`showChatNameHeader`, menu → Settings
  → Messages → Chat name header, default off) shows the open conversation's name above
  the messages: the other person in a 1:1, the group chat's name, or
  `Team · # channel`.

- **Chat list indent.** The theme editor's **Chat list → Indent**
  (`layout.chatListIndent`, default 1) sets the columns between a chat's
  presence dot or chat-type glyph and its name and preview.

- **Center header bar.** New setting (`headerBarCentered`, menu → Settings
  → Header & status bar → Center header bar) centers the header bar segments. Off keeps them
  left-aligned.

- **App background color.** The theme editor's new **Background**
  (`appBackground`) paints the whole app. The old setting that only colored
  menus and modals is now **Modal bg** (`modalBackground`; the old
  `background` key still loads and is rewritten on the next theme edit).
  Both accept `none` (`null`) to use the terminal's own background.

- **Focusable reply badges.** In a channel, `j`/`k` now stops on a message's
  `N replies` badge like it does on links and images; Space or `l` opens the
  thread. The status bar shows `t thread` when the focused message has
  replies.

- **Separate focus text color.** **Focus text** (`messageFocusText`) sets
  the color of the focused message's text, apart from **Focus marker**
  (`messageFocusIndicator`), which now only colors the marker. `none`
  (`null`) keeps the message's normal color.

- **Colors with opacity.** Theme colors accept `#rgba` / `#rrggbbaa`
  (theme editor `e`, config, theme files). Terminals have no alpha, so the
  color is blended onto the theme background; the editor keeps showing what
  you typed.

- **Half-row message gaps in kitty.** **Message gap** now steps by 0.5
  (`themeOverrides.layout.paneHeaderMarginBottom`). A .5 value draws the
  sender name and timestamp at 1.5x size at the bottom of a two-row header,
  so there is half a row of space above the name and none between the name
  and the message. Lower the sender / timestamp font size to shrink them
  from there. Terminals without the kitty text sizing protocol round to
  whole rows.

- **Uncapped chat groups.** **Chat list → Cap groups at 10** in the settings menu
  (`chatListSectionCap`, default `true`) can be turned off so grouped chat
  sections list every chat instead of the top 10 and a `… N more` row.

- **Sender indent.** **Sender indent** (`themeOverrides.layout.senderIndent`,
  0-40) sets the left indent of the sender name and timestamp line on its own.
  **Body indent** no longer moves the sender line.

- **Text background padding Y.** **Bg padding Y**
  (`themeOverrides.layout.textBackgroundPaddingY`, 0-2) adds rows of
  background color above and below message bodies, next to the existing
  **Bg padding X**.

- **Text background padding.** **Bg padding X**
  (`themeOverrides.layout.textBackgroundPaddingX`, 0-3) adds columns of
  background color on each side of message bodies, so the focus and
  self-message backgrounds read as solid blocks.

- **Self name and self message background colors.** New theme tokens
  `selfName` (your name above your own messages, separate from the
  `selfMessage` body color) and `selfMessageBackground` (a background behind
  your own message bodies, `null` for none), both in the theme editor.

- **Chat list gap.** A **Chat list → Gap** spacing setting (theme editor, or
  `themeOverrides.layout.chatListGap`, 0-3) adds blank rows between chats so
  each chat and its preview read as one block.

- **Per-element font sizes in kitty.** The theme editor has size settings
  (and `themeOverrides.fontSize.*`) in each screen-area group (**Chat
  header size**, **Sender size**, **Timestamp size**, **Text size**,
  **Header size**, **Name size**, **Preview size**) to shrink those
  elements to 50-90% of the terminal font. Uses the kitty text sizing
  protocol (OSC 66), detected at startup; other terminals render as before.
  Text only gets smaller: larger sizes would need two rows per line.
  **Tight font spacing** (on by default) also packs the letters of one-line
  elements to the smaller pitch, leaving the saved space at the end; message
  text keeps full-cell spacing so wrapping stays correct.

- **Ctrl+B hides the chat list.** The list and the conversation then share
  one full-width pane: `h`/Left from a chat shows the list, `l`/Right (or
  Enter) on a chat opens it. Ctrl+B again restores the side-by-side layout.
- **Borders can be `none`.** Panel, modal and active-pane borders accept
  `none` (theme editor or `themeOverrides.borders.*`); the border is drawn
  blank, so the layout doesn't shift.
- **The open chat jumps to new messages.** When a message arrives in the
  conversation you're viewing, the cursor moves to it and the pane scrolls
  down, even if you had scrolled back. Turn it off with **Scroll on new
  messages** in the menu, or `scrollOnNewMessages: false`.
- **The team list collapses under a "Teams" heading.** With
  `chatListGroupByType` on, teams sit under a `▾ Teams` header that folds the
  same way Direct, Groups and Meetings do: `h` on a collapsed team (or twice
  from a channel) folds every team into `▸ Teams (N)`, and `l`/Enter opens it
  again. The state persists in `chatListCollapsedSections` as `teams`.
- **The pane you're in is outlined.** The chat list, conversation or composer
  that takes your keys now gets the active border, like modals already did.
  Set its color (`Active border`) and style (`Active pane border`) in the theme
  editor, or with `borderActive` and `themeOverrides.borders.active`.
- **Space works like Enter in the menu**, including every submenu.

- **Pin sender to message** (theme editor → Sender & time, or
  `themeOverrides.layout.senderPinned: 1`). The sender name and time move
  into the conversation column and line up with the left edge of the
  message, following the conversation width, the way Teams shows them.
- **Pin sender image to message** (theme editor → Sender & time, or
  `themeOverrides.layout.avatarPinned: 1`). The profile picture moves in
  from the pane edge to sit just left of the conversation column, so it
  follows the conversation width.
- **Presence on chat-list thumbnails** (menu → Settings → Chat list → Presence on
  thumbnails, or `chatListPresenceStyle`). With thumbnails on, `badge` puts
  the presence dot on the picture's corner the way Teams does, and `bar`
  draws a colored strip down its left edge like Lync did. Both drop the
  separate dot column, giving the name more room. `dot` (the default) keeps
  it as before.

### Changed

- **`bun run dev:watch` reloads on a file change.** It used to exit when
  bun's watcher sent SIGTERM before the reload; it now survives it and
  restarts.

- **Chat list previews say "You:" for your own last message**, in every
  kind of chat, instead of your first name. When the other person in a 1:1
  chat wrote last, the preview shows only the message, since the row
  already names them.

- **The composer uses your terminal's cursor.** The caret is the real
  terminal cursor, so it has the shape, color and blink you set in the
  terminal (e.g. a blinking bar in kitty), instead of a drawn block.

- **Conversation width leaves sender lines alone.** It narrows only the
  messages; the sender name and time keep their place from **Sender
  indent**.

- **Self message color can be "none"**, like sender message: your own
  messages then use the terminal's text color.

- **`auto` theme follows the terminal.** `auto` picks the built-in light or
  dark theme to match the terminal's background color (asked at startup),
  instead of the macOS appearance, which is now only the fallback for
  terminals that don't answer. The menu, theme presets and theme editor
  show it as the light or dark theme it picked ("auto → light").

- **Settings menu in labeled groups.** Settings now reads top to bottom
  under headings: Appearance, Header & status bar, Chat list, Messages,
  Navigation & input, Notifications, Presence, Advanced. Labels inside a
  group are shorter ("Chat list → Sort" instead of "Chat list sort").

- **Half-page scrolling in the menu and theme editor.** PageUp / PageDown
  and `u` / `d` move half a page.

- **←/→ change values in the menu**, as in the theme editor: → steps a
  setting forward, ← back, and → opens a submenu.

- **Theme cycles through saved presets.** Settings → Theme steps through
  auto, dark, light and every saved preset, and loads a preset the same way
  Theme presets → Enter does (including its UI settings).

- **Theme editor grouped by screen area.** Fields are grouped by where they
  show up (General, Modals, Chat list, Sender & time, Message text, Focused
  message, Date markers, Status text, Images) instead of by kind, the list
  grows with the window, and the preview samples every text type: chat list
  header, rows and preview, chat header, date marker, sender and self names
  with timestamps, both kinds of message body with their backgrounds and
  rounded frames, the focused message, system events and status colors. On
  wide windows the preview sits beside the fields.
  Body indent and sender indent now go up to 40 columns (was 6).

- **Preview lines in chat list.** `showMessagePreviews` is replaced by
  `chatListPreviewLines` (menu → Settings → Chat list → Preview lines):
  off, 1, 2 or 3 lines, default 1. Previews now wrap on words and never run
  past that many lines (two-line previews could spill onto a third). An
  existing `showMessagePreviews: false` reads as off.

- **Modals overlay the whole app.** Menus, Notifications (Ctrl+A), the theme
  editor and the other overlays center over both the chat list and the
  conversation instead of only the conversation pane, so they fit without
  hiding the sidebar (Ctrl+B). In a terminal narrower than a modal, the
  modal shrinks to fit instead of running off the edge.

- **Enter inserts a newline in the composer; Ctrl+Enter sends.** Saving an
  edit is Ctrl+Enter too. At startup teaminal asks the terminal whether it
  supports the kitty keyboard protocol (a sub-100 ms probe) and turns it on
  if so, so Ctrl+Enter is told apart from Enter in kitty, Ghostty, WezTerm,
  iTerm2, Warp, Windows Terminal and any other terminal that implements it.
  In terminals without it, use Ctrl+J (or Alt+Enter, where Option/Alt sends
  Meta) to send.

- **Vim-style jumps in conversations.** `G` jumps to the latest message
  and `gg` to the oldest loaded one. `l` / Right no longer jump to the
  bottom; they only open a focused reply badge. The status bar drops the
  `u/k older top` hint.

- **The header shows only the status dots** for presence, graph and push;
  the words (`available`, `online`, `connected`) are gone.
- **Message previews in the chat list are indented** to line up under the
  chat name instead of starting at the left edge.
- **The Network panel and `--network-log` no longer show chat, message or
  user IDs.** Request paths keep their shape (`/chats/:id/messages`) without
  identifiers or query strings, and Graph requests name the account they ran as.
- **Profiles whose alias isn't a plain file name** (spaces, `/`, non-ASCII,
  over 64 characters, or literally `default`) now get their own cache files
  instead of sharing them with a similar alias. Such a profile starts once with
  an empty cache; ordinary aliases keep their existing caches.

### Fixed

- **A focus background of "none" keeps the message's own background.**
  Focusing one of your messages (or someone else's) with a message
  background set used to clear it; it now stays as it is.

- **All text follows the theme's text color.** Help lines, key hints, menu
  group headers, the header row and other text without a color of its own
  used the terminal's foreground, which could render black on a dark theme
  background. It now uses the theme's General → text color, as do message
  bodies whose own color is set to none. Secondary text that was fixed to
  the terminal's gray (the menu version line and key hints, header bar
  labels, the empty-pane hint, modal help lines) now uses General → muted
  text.

- **A failed send can no longer end up in another chat.** When a send
  failed after you had switched conversations, its text was put back into
  the message box of the chat you were now in, where Enter would send it to
  the wrong person. The text now only ever goes back to the conversation
  it was typed in: into its box if it is still open, otherwise into that
  chat's saved draft, above anything typed there since. The text in the box
  now belongs to one account and conversation: it is only saved as that
  chat's draft and only sent there, so in the moment between a chat or
  account switch and the box refilling, nothing can reach the wrong chat or
  go out from the wrong account. A failed edit resumes with your revised
  text, only in the chat it was made in.

- **Throttling (429) back-off everywhere.** Every request now retries a
  429 with exponential back-off (1s, 2s, 4s, capped at 30s, with jitter,
  never shorter than the server's Retry-After): Graph, the Teams-service
  clients, the realtime registration and external images. Before, Graph
  retried at a flat second and the Teams-service clients not at all. A
  back-off wait now ends at once when the request is cancelled (account
  switch, quit).

- A failed channel-list request no longer empties that team's channels;
  the ones already known stay.

- Saved message history trimmed to the newest 200 no longer claims to be
  complete, so older messages can still be loaded.

- Scrolling up in a channel loads older messages again when the saved
  history has no paging cursor (for example after it was trimmed to the
  newest 200). Before, the channel stopped offering older messages.

- Pictures that failed on a transient error (profile photos and inline
  images) are asked for again once the retry delay ends. Emptying the cache
  (**Empty cache (this profile)**) refetches the pictures on screen at once.

- Edits to a message's attachments, mentions or event details are picked
  up by polling (before, only a changed count was).

- Failing cache writes (full disk, permissions) are logged once instead of
  silently dropped.

- A new-chat search answer for an older query no longer replaces the
  results for what you've typed since.

- **The selected chat row is highlighted as a whole**: its background now
  covers the picture column and the preview line, not just the name.

- **Center header bar works.** The setting had no effect: the header text
  stayed left-aligned.

- **The menu uses the whole window.** Settings and other submenus grow as
  tall and wide as the app allows, instead of showing about half the list
  and scrolling. Only a list taller than the window scrolls.

- **Removing the account you are using switches away from it.** Removing
  the active account in **Accounts** used to keep showing its chats until
  restart; teaminal now switches to the next configured account (or the
  default profile when none are left).

- **Chat list cursor stays on its chat.** When a new message moves a chat
  up the list, the cursor now follows the chat it was on instead of
  landing on whichever chat took its place (so Enter, `m` and ctrl+d act
  on the chat you selected).

- **The Sender color applies.** Other people's names above their messages
  now use the theme's **Sender** color; it was ignored before.

- **The keybindings overlay scrolls.** When the table is taller than the
  pane it shows a page at a time (j/k or ↓/↑, u/d for half pages) instead
  of spilling over the layout, and long rows truncate in narrow panes.

- **Message times are shown in local time**, not UTC (they were an hour or
  two off outside GMT). Day separators and search-result times use local
  time too, so a message sent just after midnight lands under the right day.
- **New messages show up in the open chat right away with push connected.**
  A push signal that arrived while a fetch was in flight was dropped, and the
  fetch a push triggered often ran before Graph had the message, so the chat
  waited for the next 60s poll (or the next message, or leaving and
  re-entering it). Push wakes are no longer lost, and teaminal re-fetches once
  more a few seconds after each push.
- **The focus background colors the focused message, not the focus marker.**
  The marker keeps its own color on the plain background.
- **Switching Theme between dark, light and auto works again.** Colors tuned
  in the theme editor were saved as global overrides, so they covered every
  base theme and the switch did nothing. The editor now saves colors under
  `themeOverrides.dark` / `themeOverrides.light` for the base being edited
  (shown in its title). Existing top-level color overrides still apply to
  every theme: move them under `light` or `dark` to see the switch.

- **The focused-message marker points at the message.** The `>` marker now sits
  on the body line that is highlighted, instead of on the sender name above it.
- **Day headers no longer vanish behind messages while scrolling.** When long
  wrapped messages made the timeline taller than the pane, rows were squeezed
  and a day header (or sender name) could be painted over by its neighbour.
  Rows now keep their height and the overflow is clipped cleanly, at the top
  when you're at the newest message, at the bottom when scrolled back. A tall
  inline image at the top of the pane can no longer paint over the chat
  header or the message search bar.
- **You can see which chat-list heading is focused.** A focused section or team
  heading (Direct, Groups, Meetings, a collapsed team) used to change only its
  text color. That left it looking the same as the others in the light theme,
  and nearly invisible on a dark terminal. It now gets the same full-width
  highlight bar as a selected chat.
- **Switching accounts no longer leaks or loses data between them.**
  - Switching to an account with no cached messages could empty the previous
    account's message cache on disk.
  - Directory search results from one tenant could be offered in another.
  - "Force available when focused" stayed off for the session after one
    account returned 403, and a new account waited up to four minutes for it.
  - Reseeding one account dropped every other account's cached tokens.
  - An older-messages page that arrived during a switch could land in the
    new account's chat.
  - The custom theme was dropped on switch.
  - Changing an account's chat routing now also clears the Conditional Access
    fallback taken under the old routing.
  - A message sent just before a switch could land in the new account's chat,
    and its text could reappear in the new account's composer if it failed.
  - Activity items fetched during a switch could merge into the new account's
    Notifications view.
  - Images served through Teams' object store reused a session minted for a
    different region.
- **"Empty the cache" also removes the cached display names**, and a pending
  save can no longer recreate the files right after they are deleted.
- **Test and demo runs (`TEAMINAL_SEED`) no longer touch your real caches.**
  The tui-test suite used to overwrite `~/.cache/teaminal` with fixture chats.

### Removed

- **Pane padding X, Tail strip gap and Chat list pad R theme settings**
  (`layout.panePaddingX`, `layout.tailGap`, `layout.chatListPaddingRight`).
  All three are fixed at 1; an existing value in config or a theme file is
  ignored.
- **Chat list density setting** (`chatListDensity`). The chat list is always
  compact: no `Chats` heading, no `>` selector column, channels flush with
  their team. The chat name header above the messages is now its own
  setting (below). An existing `chatListDensity` value is ignored.

## [0.23.0] - 2026-09-25

### Added

- **Notifications for every chat message.** New 1:1 and group chat messages
  now raise a desktop notification like the Teams client does, not only
  @mentions. Toggle with `notifyChatMessages` (Esc → Settings → "Notify on
  every chat message"); meeting chats and channels stay mention-only.
- **Native terminal notifications.** In kitty, Ghostty, WezTerm and iTerm2 the
  banner is posted by the terminal itself (OSC 99 / 777 / 9), so it shows
  under the terminal's name and clicking it focuses the terminal. Other
  terminals keep the `osascript` / `notify-send` fallback.
- **Notifications view.** The activity feed is now "Notifications", lists the
  chat messages teaminal notified about alongside Teams' activity feed, and
  is reachable from the Esc menu as well as Ctrl+A.

### Fixed

- **Keyboard input works again in kitty and Ghostty.** The startup cell-size
  probe left stdin in a state Ink could not read from, so no key registered —
  not even Ctrl-C — in any terminal that answers the query. Terminal.app was
  unaffected because it is not probed.

- Switching terminal focus no longer types `[I` / `[O` into the composer or
  other text fields. The focus reports used for presence were reaching every
  input handler as plain text.

- Moving up with `k` / ↑ now enters the previous message at its last link or
  image, so attachments are reachable in both directions instead of only when
  moving down.

- Inline images now use their measured terminal positions after the text frame
  flushes. Scrolling and unused space below the timeline no longer shift images
  over adjacent messages. Images clipped by the pane stay hidden, and the
  viewport budget accounts for tail panels, composer height, and search.

- **External user search now runs for names, not just email addresses.** The
  new-chat prompt promised "Enter to search externally" for any query but only
  ever called the Teams middle-tier search when the text looked like an email,
  so searching an external colleague by name silently did nothing. `searchV2`
  takes free text and surfaces B2B guests and cross-tenant (MTO) users that
  Graph's `/users` misses, so the fallback now fires for every query the prompt
  accepts. A stale "No external match" verdict is also cleared as soon as the
  query is edited, and the miss message points at the AAD-object-id paste path
  instead of dead-ending.
- **Teams region resolution trusts what authsvc actually says.** The region and
  partition were inferred from `regionGtms` hostnames through a
  three-or-four-letter regex, which cannot represent a short region like `no` -
  a Norway-partitioned tenant resolved to the `emea` fallback and every chatsvc
  call went to the wrong cluster. The authz response states `region` and
  `partition` outright; those now win, with the hostname parsing kept as the
  fallback. Verified against a HAR of a `region: no` / `partition: no01` tenant.
- **`/api/mt/*` calls use the middle-tier base authsvc hands back**, verbatim,
  instead of rebuilding it as `/api/mt/part/{region}`. The real value varies in
  shape - `/api/mt/part/emea-02` for some tenants, plain `/api/mt/emea` for
  others - and only the URL authsvc gave us is guaranteed to route.
- A `410 ApiRestricted` from authsvc now pins the region fallback for the
  session, so a profile that cannot reach authsvc stops paying for a doomed
  token fetch plus round-trip on every lookup. Transient failures stay
  uncached so a retry can still find the real region.

## [0.22.0] - 2026-08-25

### Added

- **The terminal is cleared when you quit.** A clean exit now deletes teaminal's
  Kitty image placements, restores the cursor, and wipes the visible screen, so
  the shell prompt comes back without a dead copy of the UI above it. Scrollback
  is left alone, and a fatal or auth-failure exit still leaves its error on
  screen — as does a non-TTY (piped) run.

- **Collapsible sidebar sections.** `h` / Left on a chat row collapses its type
  section (Direct / Groups / Meetings / Other); on a channel it collapses the
  channel's team. The header shows `▸` plus the hidden row count and becomes the
  cursor stop that reopens it with `l` / Right / Enter — expanded headers are
  still skipped by `j`/`k`, so normal navigation is unchanged. Collapsed state
  persists in `chatListCollapsedSections`; filtering temporarily reveals matching
  rows without clearing it.

### Changed

- **Grouped chat sections are capped at 10 rows.** With "group by type" enabled,
  a long Direct list no longer pushes Groups, Meetings, and the team/channel rows
  off the bottom of the sidebar. Each type caps independently and gets a
  selectable `… N more` row that expands the section in place (Enter/l). Filtering
  lifts the cap so a hidden chat is still reachable by name.

### Fixed

- **Inline images no longer flood the terminal with redundant image data.**
  Every repaint deleted and re-sent each visible image's full base64 payload,
  because the delete used the form that frees the pixel data. Images are now
  transmitted once and re-placed by id afterwards (~40 bytes instead of
  ~1.2 MB), and a repaint whose image layout is unchanged is skipped entirely,
  so an idle session paints once and stays quiet. Measured over the same
  scripted runs: scrolling ten rows through a chat with two screenshots went
  from 19.15 MB of image traffic to 1.65 MB, and 25 s idle from 4.79 MB to
  1.57 MB with a single paint instead of fifteen.

- **The image modal shows the image instead of claiming it's already inline.**
  Opening a focused image told you it was "shown inline in the message pane"
  even with inline images off, and offered no way to see it unless the source
  happened to be an http(s) URL. `o` now opens the picture at full resolution
  in the platform image viewer — the cached blob is written to a private,
  owner-only temp file that is removed on exit — while an http(s) source still
  opens in the browser. The modal also no longer sticks on "loading…" once the
  blob arrives from the on-disk cache.

- **No more blank gaps where an image is only a link.** With
  `inlineImages: "off"` — and in any terminal without Kitty graphics — the pane
  still reserved a picture-sized block of empty rows that nothing ever painted
  into. Each image now renders exactly one focusable `[img] name` row in those
  modes, and Space opens it in the image modal. The mode/capability decision
  lives in one place, so the height math, the reserved rows, and the paint pass
  cannot disagree.

- **Inline images no longer paint over other messages.** Two causes. The image
  anchor counted a fixed 4 rows of chrome below the message pane, ignoring the
  tail-panel strip (9 rows) and the real composer height — so with the event /
  network tails enabled every image painted exactly 9 rows too low, on top of
  the following messages. And a wide image was placed by columns alone, which
  lets the terminal derive the height from its own cell metrics and overrun the
  rows the layout had reserved. Images are now always placed by rows, so the
  painted height is exactly the reserved height whatever the terminal's cell
  aspect, with the row count traded down to keep the aspect-preserved width
  inside the pane. Small images (stickers, inline icons) scale down instead of
  ballooning to the full display height.

- **Real-time push works again.** Teams' `authsvc` token exchange now answers
  `410 ApiRestricted` for non-first-party client ids, and trouter treated that
  Skype token as a prerequisite — so push never connected and retried in a loop.
  It was never needed: the registrar authorizes on the IC3-audience AAD token,
  which is exactly what the Teams web client sends. Trouter now registers with
  that Bearer token, treats the Skype token as optional (still sent where
  `authsvc` answers), and logs the exchange failure once per session instead of
  on every reconnect.

## [0.21.1] - 2026-08-25

### Fixed

- **Channel images now load instead of falling back to a text placeholder.**
  Hosted content in team channels (`thread.v2`) is 403'd by Graph even for
  members; the asyncgw object store serves it because membership lives in the
  object ACL. The image fetcher now falls back to asyncgw on 403 the same way
  it already did on 404, regardless of the audience-fallback setting.

### Changed

- **No-op polls no longer re-render the whole app.** Background refreshes that
  bring back identical data now patch the store in place instead of replacing
  chat/message pages, so an idle session stays quiet and scrolling is
  noticeably smoother.

## [0.21.0] - 2026-06-03

### Added

- **Chat list sorting and grouping.** A new `chatListSort` setting orders the
  sidebar by recency (default, server order) or alphabetically, and a
  `chatListGroupByType` toggle sections it into Direct / Groups / Meetings.
  Keyboard navigation follows whatever order is on screen.
- **Header bar app name is now toggleable** like every other header element,
  and a new `headerUserFormat` setting picks between "Name (tenant)" and just
  the tenant, so the top row can be trimmed all the way down.

### Changed

- **Message layout reworked: sender names get their own line.** The fixed
  sender column is gone — each message group renders the full sender name and
  timestamp on a line above the body, with the body indented via the theme's
  "Message body indent" knob and groups separated by the "Message gap" knob
  (both live-editable in the theme editor). Timestamps default to a
  near-background muted color so they recede until you look for them.

### Fixed

- **The header bar no longer wraps onto multiple rows in narrow terminals.**
  It renders as a single truncating line, so the bordered header stays one
  row tall and stops jumping as dynamic segments (push, updated) change.
- **Long Settings submenus no longer clip off-screen.** Menu overlays window
  their items to the terminal height with `⋯` overflow markers, and submenus
  drop the logo block to free rows for items.

## [0.20.0] - 2026-06-02

### Fixed

- **Channel replies no longer show up as separate top-level posts.** Threading
  now follows each message's thread root, so replies group under the post they
  answer instead of flattening into the timeline. (Previously broke in tenants
  where the reply's parent id wasn't populated on the wire.)
- **Channel reply-count badges now appear.** The `╰─ N replies` count is read
  from the already-loaded conversation instead of a Graph endpoint the Teams
  web-app token can't call, so badges populate where they were silently absent.
- **Opening a channel thread (`t`) now shows the conversation.** Threads load
  over the Teams chat service (the Graph replies endpoint is walled for the
  delegated token), showing the root post and its replies — and render
  instantly from already-loaded messages while the latest replies refresh.

### Added

- **@mentions inside channel replies now notify**, not just mentions on
  top-level channel posts.

## [0.19.0] - 2026-06-01

### Added

- **Live theme & layout editor.** Settings → Theme editor opens an in-app
  editor for colors, spacing/layout, borders, emphasis, and inline-image
  sizing. Values adjust live (`←`/`→` or `-`/`+` to step, `e` for raw hex,
  Space/Enter to cycle), persist to `themeOverrides` immediately, and reset
  per-field (`r`) or all at once (`R`).

## [0.18.1] - 2026-06-01

### Added

- **Configurable `HeaderBar` elements** with an option to merge the header
  into the status bar, so the title row can be slimmed down or folded away.
- **Status bar gains a `top` position** alongside `bottom` and `hidden`.
- **Settings menu reorganised into clusters** with two previously missing
  toggles surfaced.
- **Links and inline images are highlighted in conversations.**

### Changed

- **Homebrew tap updates are automated** via `scripts/update-tap.sh`.

### Fixed

- **Name index seeds from the picked user when creating a chat**, so a new
  conversation shows the real name immediately instead of falling back to
  `(unknown)` or an email.
- **Inline Kitty images are hidden while a modal overlay is open**, so they
  no longer bleed through dialogs.

## [0.18.0] - 2026-05-31

### Added

- **Keyboard-driven resizable panes.** `Ctrl-X` enters a transient resize
  mode: `h`/`l` (or Left/Right) adjust the chat-list width, `j`/`k` (or
  Down/Up) adjust the composer height, `0` resets the focused dimension to
  automatic, and `Esc`/`Enter` leaves the mode. Widths and heights derive
  sane defaults from terminal dimensions and clamp to keep the conversation
  usable on small terminals; explicit overrides persist in config.
- **Edit-reactions modal on `t`.** Bound next to `r`, it lists the current
  user's reactions on the focused message and lets you remove individual
  ones — needed now that a user can hold several reactions on one message.

### Changed

- **Multiple reactions per user per message.** Picking a new emoji now
  _adds_ a reaction instead of replacing the existing one, matching Teams'
  behaviour where a user can react several times to the same message.
- **System emoji picker anchors to the end of the focused message body**
  (where reactions hang off the message) instead of the far-left of the
  row — the cursor moves to the computed end-of-body column before the
  picker opens.
- **Focused chat in the chat list now renders a contiguous full-row
  highlight bar**, with a background colour slightly off from the theme
  base (white in light, black in dark) for clearer focus visibility.
- **Reaction picker no longer draws a redundant "React" overlay box.** On
  macOS the system Character Viewer alone drives emoji selection; the
  picker still captures the inserted glyph and handles `Esc`, but leaves no
  leftover box in the message pane.

### Fixed

- **Reactions persist across poll/cache merges.** Optimistic reactions
  previously vanished after seconds-to-a-minute and were gone on re-opening
  the conversation. The poller/cache merge no longer drops them, so a
  reaction survives leaving and re-entering the conversation as it does in
  the real Teams client.

## [0.17.1] - 2026-05-30

### Fixed

- **Chat-list labels resolve real names instead of "(unknown)" or an email.** 1:1 / group rows derived their name from the Graph conversationMember roster's `displayName`, which is unreliable — for guests, federated peers, or unresolved directory entries it is either null (rendered `(unknown)`) or the raw email / UPN, even though the open conversation showed the correct full name. A new `userId → display name` index, harvested from message senders and `lastMessagePreview` and persisted per profile, now backfills those labels so they show the real name. The index hydrates from disk on startup, so labels are correct before the first poll completes.

### Changed

- **TUI test harness rewritten on `@microsoft/tui-test`.** The home-grown
  `expect(1)` + ANSI-parser harness has been replaced with Microsoft's
  [tui-test](https://github.com/microsoft/tui-test), which drives the real
  Ink app through an xterm.js PTY for faithful rendering. Flow tests are now
  native tui-test test files under `scripts/tui-loop/flows/` and run against
  a seeded offline mode (`TEAMINAL_SEED=fixtures`) — no Microsoft 365 auth
  required. Text and color `.snap` snapshots gate CI; PNG/SVG renders are
  uploaded as artifacts for visual review.
- **CI now runs TUI flow tests** on ubuntu-latest and macos-latest. PNG/SVG
  shots and tui-test traces are uploaded as CI artifacts (14-day retention)
  but are never a pass/fail gate — only the text `.snap` files are.

## [0.17.0] - 2026-05-29

### Added

- **React to, edit, and delete your own chat messages.** With a message focused, `r` opens the macOS system emoji picker (Character Viewer) anchored next to the message and reacts with whatever glyph you pick; `e` edits your own message (the composer is pre-seeded and the save shows "(edited)"); `x` deletes it after a `y`/`n` confirm, leaving a tombstone. All three update optimistically and roll back if Graph rejects the change. 1:1 and group chats only — channel write paths are a follow-up.
- **Server-side message search and a people-directory key.** `s` opens a tenant-wide message search (Microsoft Search API): type to query, `↑`/`↓` through hits (sender · time · snippet), `Enter` jumps to the hit's chat. `p` opens directory search to find people and start a 1:1, reusing the new-chat picker.
- **Focusable message attachments.** `j`/`k` now step through a focused message's images and links before rolling over to the next message. `Space` opens a focused image in a full-size modal, or a focused link in the system browser; ATP Safe-Links are unwrapped to the real target first. The status bar shows what's focused and that `Space` opens it.
- **Auto theme that follows the OS appearance.** A new `auto` theme — now the default — resolves to the dark or light base from the system appearance (`AppleInterfaceStyle` on macOS; dark elsewhere) and re-themes the running app when you flip the OS between light and dark.
- **Per-profile chat-list cache.** The sidebar (chats / teams / channels) now persists per profile and hydrates from disk on startup, removing the empty-list delay before the first poll. A new "Empty cache (this profile)" Settings action clears the active profile's message, list, and image caches without touching other accounts.
- **"Show images" in the Settings menu.** Toggles inline image rendering between "inline" (Kitty graphics) and "as links" (focusable `[img]` placeholders that open on `Space`) — the latter a performance win for image-heavy chats.

### Changed

- **`auto` replaces `dark` as the default theme**, and the theme cycle is now `auto` → `dark` → `light`. The `compact` and `comfortable` built-in themes are removed: they only varied padding, not color, and chat-list density is already its own setting. Configs naming them fall back to the dark base.

### Fixed

- **Reacting no longer crashes the app.** Graph's `setReaction`/`unsetReaction` reject the documented short names (`heart`/`like`) and want the unicode glyph, and the rejected request escaped as an unhandled promise rejection that tore down the TUI — leaving the terminal in raw mode with keystrokes leaking to the shell. Reactions now send the glyph, failed reaction/delete calls are contained, and a process-level guard keeps a stray rejection from ever dropping raw mode again.
- **The light theme renders modal overlays with the correct background** instead of a dark box, by giving every modal a theme hex background.
- **Inline images only use the Kitty graphics protocol for PNG.** Teams serves photos as JPEG and picker GIFs as GIF; those were sent down the PNG-only transmit path, silently dropped by the terminal, and left as blank reserved rows. Non-PNG formats now render a labeled placeholder (`[img] name (jpeg)`) instead of empty space.

## [0.16.0] - 2026-05-29

### Added

- **TUI visual inspection prototype.** New `bun run tui:flows` and `bun run tui:shots` scripts drive a deterministic terminal fixture through a headless PTY, capture terminal cell grids, and write SVG/text artifacts plus a manifest under `.tui-loop/shots/`.
- **Per-account chat routing modes.** The esc-menu Accounts list now cycles each account through four modes with `t`: `graph+ic3` (default), `ic3+graph`, `ic3-only`, and `graph-only`. The mode picks which token audience is minted and whether chat message reads/sends may fall back to the other transport. `ic3-only` reads and sends straight through chatsvc and never calls `graph.microsoft.com`, so accounts gated by Conditional Access stop re-hitting the same 401-returning Graph endpoints; `graph-only` disables the chatsvc fallback entirely.
- **"Show message previews" in the chat list.** A new setting (default on, independent of chat-list density) renders up to two non-indented lines of the last message under each chat — muted gray when read, the unread color when unread.
- **Chat-type glyphs in the chat list.** Meeting chats () and group chats () now show a nerd-font glyph in the gutter where 1:1 chats show their presence dot.
- **Inline images load on Conditional-Access-gated (ic3) accounts.** When the Graph hostedContents endpoint is gated, images are fetched from the Teams asyncgw object store instead, keyed by the message's asm object id (from `<img itemid>`, an `asm.skype.com` object URL, or a base64 hostedContents id). `ic3` accounts go straight to asyncgw; `graph` accounts fall back to it on a hostedContents 401.

### Changed

- **Per-account routing replaces the `[graph]`/`[ic3]` audience toggle** added in 0.15.0. Existing `audienceByAccount` config migrates automatically (`graph` → `graph+ic3`, `ic3` → `ic3+graph`).
- **Message-pane timestamps render light gray** with a space before the sender/message, instead of butting against the sender in the message's status color.
- **Chat-list message previews are now an independent setting** rather than being tied to cozy density and only shown for unread chats.

### Fixed

- **Always-on diagnostics tails no longer draw over modal overlays.** Opening Keybindings, Network, Events, Diagnostics, Accounts, Activity, or auth-expired modals now suppresses the live tail panels so the modal keeps the foreground.
- **Accounts now respect the profile selected with `--profile`.** The Accounts modal uses the running session profile for the active marker and for live chat-routing changes, instead of only consulting the persisted `activeAccount`.
- **Image-cache tests are hermetic.** External-image cache tests now write under a temporary `XDG_CACHE_HOME` instead of the user's real cache directory.
- **The in-app keybinding reference now matches Esc behavior.** Chat and thread back navigation is shown as `h` / Left, while Esc is documented as opening the menu overlay.
- **The New-chat picker no longer opens the same 1:1 chat for two different people who share a display name.** Picking your own directory entry (e.g. a same-name guest identity) now maps to your notes-to-self chat rather than an arbitrary 1:1, and your own account is tagged `(You)`.
- **Emoji sent in chats are shown as text rather than fetched as images.** chatsvc renders emoji as `<img>` (Graph uses `<emoji>`); these were being treated as hosted-content images and fetched — failing with a 400 on chatsvc messages (which carry no chat id). They now render as their alt text and are never fetched.
- **Chat-list routing now respects the selected mode immediately.** Switching an active account to `ic3-only` or `graph-only` in Accounts affects the running list poller without restart, and `graph-only` no longer falls back to Teams CSA after a Graph 401.
- **AsyncGW image fetches now use the image object's region.** Inline images backed by `na`/`ap`/`in` asm object URLs or encoded hostedContents ids are fetched from the matching regional AsyncGW host instead of defaulting to EMEA.

## [0.15.0] - 2026-05-27

### Added

- **Works in tenants where Microsoft Graph is blocked by Conditional Access.** When `graph.microsoft.com` returns 401 for a Conditional-Access policy the broker token can't satisfy, teaminal now transparently sources the same data from the Teams web-client APIs the desktop/web clients use — the chat list and teams/channels via the chat-service aggregator (CSA, `chatsvcagg.teams.microsoft.com`), chat and channel messages (read + send) via chatsvc with the Skype token, and identity from the access-token claims when `/me` is gated. Each switch is latched on the first 401 per session, so tenants with healthy Graph access are unaffected and pay no extra cost. No re-authentication required.
- **Activity feed (`Ctrl-A`).** A bell-panel view backed by the Teams CSA `/updates` endpoint: @mentions, replies, reactions, followed-channel posts, missed calls. `j`/`k` to move, `Enter` to jump to the source chat, `a` to mark all read. The header shows an `@N` unread-mentions badge spanning the whole tenant (including channels you haven't opened).
- **Per-account token audience preference.** The esc-menu Accounts list now shows each account's preferred token audience (`[graph]` / `[ic3]`) and lets you cycle it with `t`. teaminal tries the preferred audience first and falls back to the other on a persistent 401 or when it can't be minted. Off by default — plain installs are unchanged.
- **Non-image attachment rows.** Messages with file/voice attachments now render a `📎 name (size)` row. Inline images can fetch through the AsyncGW object store (with a per-profile session and on-401 refresh) in addition to Graph hosted content.
- **Manual realtime retry.** When the push (trouter) connection gives up, the Diagnostics modal now offers `r` to force a reconnect instead of waiting for a restart.

### Changed

- **Region is auto-detected per account.** chatsvc / federation / external-search calls resolve the tenant's region (and middle-tier partition) from the Teams auth response instead of assuming `emea`, so accounts provisioned in `amer`/`apac`/`ind`/etc. work out of the box. Cached per profile.
- **Adaptive poll cadence.** When realtime push is connected, the polling loops relax to a 60s belt-and-suspenders cadence; when push is degraded they tighten (active chat ~10s); when the terminal is blurred they stretch to 5 min. Trouter also retries longer (10 attempts, 5-min cap) before declaring the push connection dead.
- **Single Skype-token path.** The trouter transport and the chat/federation code now share one per-profile Skype-token cache and one `regionGtms` parse instead of each doing its own auth round-trip.

### Fixed

- **chatsvc and presence calls now recover from a token expiring mid-flight.** A 401 invalidates the cached token and retries once instead of surfacing "failed to load".
- **Cross-account safety.** Activity-feed fetches that resolve after an account switch no longer repopulate the new account's state with the previous account's items; a stale `onclose` during a manual realtime retry can no longer orphan the fresh socket or spawn a competing reconnect.

## [0.14.2] - 2026-05-15

### Fixed

- **Ghostty inline images no longer stretch, cover the chat list, or linger after scrolling.** Kitty graphics now preserve aspect ratio by constraining only one dimension, render at the message-body column instead of terminal column 1, and clear Teaminal-owned image placements before each repaint.

## [0.14.1] - 2026-05-15

### Fixed

- **Inline images now paint for every visible message in Kitty-compatible terminals, including Ghostty.** The renderer now reserves rows under image fallback labels and places ready Kitty graphics into those rows instead of only drawing the focused message's first image. Kitty graphics placements also set `C=1` so the terminal does not move the cursor outside Ink's render model.

## [0.14.0] - 2026-05-14

### Added

- **`selfMessagesOnRight` setting.** When enabled, your own messages are right-aligned in the message pane (body pushed to the right, sender/timestamp on the left of the body). Other users' messages remain left-aligned. Default `false` (uniform IRC-style left alignment).
- **Inline image rendering via Kitty graphics protocol.** Messages with image attachments now show a `[img] filename` text row in all terminals. In Kitty-capable terminals (`KITTY_WINDOW_ID` / `TERM=xterm-kitty` / `TERM_PROGRAM=kitty`), the focused message's first image is also rendered inline using the Kitty graphics APC protocol after each frame. Two new config keys: `inlineImages` (`"auto"` | `"off"`, default `"auto"`) and `inlineImageMaxRows` (integer 1-50, default `10`). Image blobs are cached on disk under `~/.cache/teaminal/<profile>/images/` keyed by SHA-1 of `messageId::attachmentId` - no signed URLs are stored or logged.
- **Reply indicator in the chat pane.** When a chat message quotes another (Teams' "reply" feature), a muted `↳ replying to <name>: "<preview>"` row renders above the new message body. The preview is `htmlToText`-cleaned, single-lined, and truncated to 60 columns. Channel thread replies are unchanged — the existing thread tree already represents that flavor.
- **`statusBarPosition` setting.** `"bottom"` (default) keeps the existing behavior; `"hidden"` suppresses the status bar entirely, freeing one row of vertical space in the message pane. Cyclable from Settings → Status bar. Kitty inline-image positioning math is adjusted when hidden so images still anchor correctly.

### Fixed

- **Pasted inline images, uploaded images, and gif-picker GIFs all render now.** A new `extractInlineImages()` walks both the HTML body (`<img itemid="...">` and hostedContents `$value` URLs) and `attachments[]` (covering the `application/vnd.microsoft.card.animation` and external-CDN GIF shape). External CDNs (giphy / tenor) are fetched without a Graph Authorization header. Animated GIFs render as still images (first frame) - acceptable v1 behavior.
- **`forceAvailableWhenFocused` no longer gets stuck Away on terminals that drop DEC 1004 focus reporting (some Ghostty builds, certain multiplexers).** A 5-second fallback timer marks the focus reporter unhealthy if no focus events have arrived, re-affirms `terminalFocused=true`, and stops trusting subsequent DEC 1004 sequences so a spurious focus-out cannot latch the override off. Health surfaces in the Diagnostics modal.

### Changed

- **`shortName()` now drops only the last surname token.** `"Ola Kristian Berg-Nordmann"` renders as `"Ola Kristian"` instead of just `"Ole"`. Multi-given-name forms (`"Anna Bjørg Maria Berg"` → `"Anna Bjørg Maria"`) are preserved; hyphenated surnames stay intact because they have no whitespace. AD comma form (`"Surname, First Middle"`) still drops the rightmost token after the comma, so `"Nordmann, Kari Anne"` → `"Kari"`.
- **Teams render as non-selectable section headers in the chat list.** Up/down navigation skips team rows, jumping straight between channels and chats. Team display names render bold and flush-left; channels indent two spaces under their team with the `#` prefix. The generic "Teams" section label is removed (each team is now its own header).
- **Tighter timestamp column in the message pane.** The timestamp box now hosts `HH:MM` only (5 cols), and the send-status glyph (`✗` / `…`) moved to the indicator column where it shares a slot with the focus arrow (focus wins when both apply). Net effect: two columns shaved off every row, reactions/receipts/attachments/send-error rows now align under the slimmer column.

## [0.13.0] - 2026-05-13

### Added

- **Themeable layout, borders, and emphasis.** The theme model now
  carries `layout` (paddings/margins for panes, modals, headers, the
  chat-list gutter, and the tail-panel gap), `borders` (border styles
  for panels and modals — Ink's `single` / `double` / `round` / `bold`
  / `classic` / `singleDouble` / `doubleSingle` / `arrow`), and
  `emphasis` (per-role bold flags: modal title, section heading,
  selected row, unread previews, sender column, inline hint glyphs).
  All of these are settable via `themeOverrides` in `config.json`.
- **Two new built-in themes: `compact` and `comfortable`.** They
  inherit the `dark` color palette but tighten or loosen paddings
  across panes and modals. The Settings → Theme cycler now rotates
  through `dark → light → compact → comfortable`.
- **User theme files at `~/.config/teaminal/themes/<name>.json`.** Set
  `"theme": "<name>"` in `config.json` to load a partial theme JSON
  layered on top of the `dark` base. The file accepts any subset of
  color tokens plus `presence`, `layout`, `borders`, and `emphasis`
  sub-objects. `themeOverrides` still wins over the loaded file. Bad
  values are dropped with a warning; a missing file falls back to
  `dark`.
- **"Short names in chats" setting.** Toggles the message pane sender
  column between first-name only ("Ola") and the full display name
  ("Nordmann, Ola Berg"). Independent of the existing
  `chatListShortNames` toggle and defaults to on, preserving previous
  behavior. Available under Settings → "Short names in chats".

### Changed

- **Modal padding normalized.** The Events and Network modals used
  `paddingX={2}` while every other modal used `paddingX={3}`. Both now
  use the shared `theme.layout.modalPaddingX` (default 3). Override in
  `config.json` if you preferred the tighter look.
- **App-pane border colors now follow the theme.** The header,
  chat-list, message-pane, composer, and tail-panel frames previously
  hardcoded `gray`. They now use `theme.border` (still gray by default,
  themeable everywhere). The new-chat prompt border previously
  hardcoded `cyan`; it now uses `theme.borderActive`.

- **Tighter message pane layout.** The conversation header now has
  breathing room (extra left padding and a blank row below), while the
  date dividers and timestamps sit one column further left so the
  message body reclaims that horizontal space. When timestamps are
  hidden, the date row hugs the left edge and the sender column moves
  one extra column inward.
- **Esc always toggles the menu overlay**, including from an active
  chat or thread. To step back a pane, use `h` or Left arrow (chat /
  channel → list, thread → channel) as before.
- **Modal overlays keep the active chat visible behind them.** The
  menu, accounts, keybindings, diagnostics, event log, and network
  panels now render as absolute-positioned overlays on top of the
  message pane (with an opaque background of their own) instead of
  replacing it. Only the auth-expired modal still takes over the pane,
  since the chat isn't usable until auth is repaired.

### Fixed

- **Chat list now scrolls so the selected chat stays visible** when the
  tail panels (events / network / diagnostics) are enabled. The chat
  list's height budget was a hardcoded estimate that didn't subtract
  the tail-panel band, so the viewport thought it had ~16 rows when it
  really had ~6. The selected row could end up rendered below the
  bordered list and clipped. Chrome rows are now computed from the
  actual layout (header + chat-list border + tails + composer + status
  - filter banner), and the viewport math is exercised by a regression
    test (`src/ui/chatListViewport.test.ts`).

## [0.12.17] - 2026-05-12

### Fixed

- **Homebrew install no longer fails with "Bun runtime not found"** when
  bun is installed under `~/.local/share/bun` (the default XDG location
  used by `bun.com/install`). Brew sets `HOME` to a sandbox path during
  install, so `Dir.home` resolved to the fake brew home and every
  `~/...` candidate evaluated to a non-existent path. The formula now
  resolves the real user's home via `Dir.home(ENV.fetch("USER"))`
  (passwd lookup) before probing the bun candidates.

## [0.12.16] - 2026-05-12

### Fixed

- **Optimistic-send rows no longer disappear during normal polling.**
  `Composer.tsx` writes `_sending` / `_sendError` rows to
  `messagesByConvo`, but the active-poll merge in
  `src/state/poller/pagePatch.ts` preferred `messageCacheByConvo` when
  a cache existed and dropped the legacy mirror's optimistic rows. The
  merge now rescues orphan optimistic rows from `messagesByConvo` into
  the merged cache so a poll landing mid-send cannot hide your own
  pending message.
- **`stop()` now aborts in-flight list and presence fetches.** The list
  and presence loops created local `AbortController`s that the parent
  poller could not reach, so `currentSession.stop()` could hang on a
  slow `/chats` or `/me/presence` request during account switch /
  shutdown. Both loops now combine their per-iteration controller with
  a shared session-stop signal via `AbortSignal.any`.

### Changed

- **Architecture contract refined and boundary-tested.** UI no longer
  imports Graph operation modules directly; one-shot user actions
  (create chat, send message, directory search, hydrate-by-id) now
  flow through `src/state/chatActions.ts`. The pure HTML-to-text
  utility moved from `src/ui/html.ts` to `src/text/html.ts` so
  `src/state/bootstrap.ts` no longer reaches up into the UI layer.
  A new `src/architecture.test.ts` enforces the layer rules
  (auth/graph/state/ui) on every test run.
- **`bun run typecheck` works without `bunx` on PATH.** Script now uses
  `bun x` so the canonical `bun` install is enough.

## [0.12.15] - 2026-05-12

### Changed

- **Prettier sweep across 19 files** (chatsvc / federation / external
  search modules and their tests, ChatList, MessagePane, TailPanels,
  systemEvent, CHANGELOG, RELEASING, docs/external-user-search). No
  behavior change. Clears the prettier check that was failing in CI
  on the v0.12.14 tag.

## [0.12.14] - 2026-05-11

### Fixed

- **Chat list and message pane no longer bleed past their containers
  on wide terminals.** The chat-list row body Box used `flexGrow=1`
  with `wrap="wrap"` and no explicit width, so Ink's wrap kicked in
  at the actual flex allocation rather than the
  `labelContentWidth()` math the viewport relied on; long names
  ("Nordic integration to Contoso", "Contoso Team Sync") and chat
  titles overflowed the 30-col pane. Row body Boxes now use
  `width={labelContentWidth(...)}` + `flexShrink=0`, and the message
  pane outer Box gets `overflow="hidden"` so any residual long URL
  or unbroken token clips at the pane border instead of bleeding
  into the right gutter.
- **Meeting-chat 403s no longer flood the event log.** Active-loop
  errors are now latched per-conv on 403 (Graph rejects
  `/chats/{id}/messages` for chats the FOCI delegated token has no
  scope for). The chat is logged once as `active refresh blocked
(403, will not retry)` and skipped on subsequent polls. Other
  error classes still surface every interval as before.

### Changed

- **Routine `active refresh started` / `active refresh fetched`
  events now log at `debug` level**, and the Events overlay hides
  debug entries unless the filter contains `debug` or
  `TEAMINAL_DEBUG=1` is set. Cuts the per-poll chatter that drowned
  out the events you actually want to see. Warnings and errors are
  unaffected.

### Added

- **External-tenant user search via the Teams-web `searchV2` path.**
  HAR-confirmed: when typing an email in the new-chat prompt and
  Graph search returns 0, pressing Enter now POSTs to
  `/api/mt/part/{region}/beta/users/searchV2?...&source=newChat`
  with the bare email as a JSON-string body. Same endpoint Teams
  web uses for the people-picker. Replaces the earlier `users/fetch`
  attempt (which never returned results in our tenant). Cached per
  term for 5 minutes.
- **Direct AAD object id input as the unlinked-tenant escape hatch.**
  HAR shows Teams web only resolves unlinked-tenant users when their
  OID is already cached in IndexedDB - the API alone can't resolve
  email→OID for tenants with no prior interaction. The new-chat
  prompt now accepts a UUID pasted directly as the peer's AAD
  object id and proceeds straight to chat creation. The OID can be
  recovered from any existing thread id
  (`19:selfOid_otherOid@unq.gbl.spaces`).
- **Chatsvc-based 1:1 chat creation when Graph rejects.**
  `createOneOnOneChat` now falls back to
  `POST teams.microsoft.com/api/chatsvc/{region}/v1/threads`
  (Skype-token auth) on Graph 403/404. This is the actual path
  Teams web uses for cross-tenant chats. Verified live: chat
  creation against an unlinked-tenant peer's OID returns 201 +
  the canonical `unq.gbl.spaces` thread id.
- **Batched chat-member hydration via Graph `/$batch`.** `Shift+R`
  (hard refresh) now clears the per-session "already hydrated" set
  and re-hydrates every chat in 20-chat batches, so chats that show
  as `(1:1)` because their members never loaded resolve to their
  full names. Previously the lazy-on-focus path meant a refresh
  could leave 80%+ of chats unresolved.
- **Batched chat-member hydration via Graph `/$batch`.** `Shift+R`
  (hard refresh) now clears the per-session "already hydrated" set
  and re-hydrates every chat in 20-chat batches, so chats that show
  as `(1:1)` because their members never loaded resolve to their
  full names. Previously the lazy-on-focus path meant a refresh
  could leave 80%+ of chats unresolved.
- **`bun run e2e` agent-driven integration suite.** Runs against the
  active owa-piggy profile and exercises identity,
  chat list, joined teams, channel listing, channel-message reads
  via chatsvc, external-user search, and federated-conversation
  resolver - asserting on real Graph + chatsvc responses. Each test
  captures the new lines appended to `.tmp/events.log` /
  `.tmp/network.log` so failures surface the diagnostic trail
  inline. Mutating tests (`crud-self`, `crud-linked-tenant`,
  `crud-unlinked-tenant`) are gated behind `TEAMINAL_E2E_MUTATING=1`
  and exercise send + edit + soft-delete against the self-chat,
  a B2B-linked external user, and an unlinked-tenant user via the
  external-search fallback.

### Fixed

- **Chat-list cursor never lands on an unpainted row.** Anchor the
  viewport on the cursor and fill the visual-line budget around it
  (backward then forward) instead of the previous "advance start
  forward" approach that could miscount when row heights drifted
  from the Ink wrap engine's actual layout. Long names still wrap
  onto multiple lines; the cursor row is guaranteed visible.

### Fixed

- **Channel messages no longer "loading..." forever.** `safeText` in
  the chatsvc and federation transports was clipping the response
  body to 1024/400 chars _before_ `JSON.parse`, which silently
  truncated valid multi-message bodies into invalid JSON. Reads now
  parse the full body and only clip the diagnostic-display copy.

### Changed

- **Channel reads, sends, and replies always go through Teams
  chatsvc.** owa-piggy / FOCI never issues `ChannelMessage.Read.All`
  or `ChannelMessage.Send` from the OWA refresh token, so the Graph
  attempt was guaranteed-noise. teaminal no longer pings Graph for
  channel messages at all - the chatsvc transport is the only path.
  The `graphChannelReadsBlocked` latch and the "channel reads via
  Graph blocked..." event are gone with it.
- **Diagnostic event when chatsvc returns no usable messages.** When
  the chatsvc messages endpoint returns 2xx but the response is
  empty / shaped differently than expected, teaminal now logs a
  one-shot warning containing the top-level keys, the `messages`
  array length, and a 240-char body excerpt - so an opening channel
  that stays at "loading..." surfaces _why_ in the network panel
  instead of looking like a hung poll.

### Added

- **Channel send + reply via Teams chatsvc.**
  `sendChannelMessage` and `postChannelReply` POST to
  `teams.microsoft.com/api/chatsvc/{region}/v1/users/ME/conversations
/{threadId}/messages` with a Skype-shaped body
  (`messagetype`/`contenttype`/`clientmessageid`, plus
  `properties.parentmessageid` for replies). The canonical message id
  is parsed from the response `Location` header so the optimistic
  composer row is replaced in place.
- **Reactions in chatsvc-fallback channels.** `skypeToChannelMessage`
  now flattens `properties.emotions` into the existing Graph
  `Reaction[]` shape (one entry per (type, user) tuple), so
  `(👍|😊3)` summaries render in fallback channels exactly like
  Graph-served chats.
- **Auth-expired recovery prompt.** When the active owa-piggy profile's
  refresh token has hit its hard expiry (e.g. the SPA 24h cap from
  `AADSTS700084`, or any `invalid_grant`), teaminal now stays mounted
  and offers `r` to reseed the profile (`owa-piggy reseed`), `s` to
  switch to a different profile, or `q` to quit, instead of crashing
  with the raw AAD message.
- **Federated chat canonicalization.** New one-on-one chat creation now
  probes Teams' federated profile and canonical `consumptionhorizons`
  paths before falling back to Graph chat creation, so federated chats
  open the same `@unq.gbl.spaces` thread that Teams web switches to.
  Existing detached one-on-one chats are also redirected to the canonical
  thread when focused.
- **Hard refresh + startup diagnostics.** `Shift+R` now clears visible
  account data and wakes all pollers, while bootstrap/list/active poller
  stages emit structured in-app events so slow startup shows what is in
  flight.
- **Menu build metadata.** The Esc menu now shows the running teaminal
  version and `github.com/damsleth/teaminal` below the logo.
- **Multi-platform release workflow.** Tag releases now build
  single-file Bun executables for macOS, Linux, and Windows, publish
  platform archives, and attach `SHA256SUMS.txt`.
- **Experimental real-time push gate.** New `realtimeEnabled` config key
  enables the trouter-based push transport; it stays off by default so
  polling remains the durable source of truth unless users opt in.
- **Read-receipt display path.** Trouter read-receipt events now update
  per-chat read positions and render subtle `seen by N` lines under
  matching self-sent messages when real-time push is enabled.
- **Real-time push menu toggle.** Menu → Settings now exposes
  `realtimeEnabled` with a restart hint, so users can opt into the
  experimental trouter transport without editing config JSON by hand.
- **HAR-matched Trouter connect flow.** The experimental transport now
  opens the regional `/v4/c` WebSocket, authenticates with an IC3 Teams
  token, handles `trouter.connected`, and completes registrar
  registration with the Skype token.
- **`--log-file <path>`** CLI flag (also `logFile` config key) mirrors
  stderr to a redacted append-only file. Bearer tokens, AAD-style ids,
  and email local parts are scrubbed before each line is written.
- **Network panel** under Menu → Help → Network shows the last 200
  Graph requests (path, method, status, duration, retry flags) sourced
  from a new `recordRequest` ring buffer in `src/log.ts`.
- **Quiet hours** picker in Menu → Settings cycles through preset
  windows (off, 22:00→07:00, 23:00→06:00, 21:00→08:00, 20:00→09:00)
  so users can configure quiet hours without editing config.json.
- **Channel reply badges.** Channel root messages now show
  `╰─ N replies` (or `N+ replies` when a follow-up page exists). The
  active loop opportunistically fetches reply counts for the most
  recent visible roots, throttled to one batch per minute per channel.
- **Quote-on-reply preview.** Entering a thread reply shows a
  `Re: sender: preview` row above the composer so the user sees the
  root post they're replying to.
- **Loading-presence indicator.** 1:1 chat rows render a hollow `◯` in
  muted text while the presence loop hasn't yet resolved that member's
  status (also used while `chat.members` is mid-hydration). Once
  presence lands, the dot becomes filled and colored.
- **`m` toggles unread.** Pressing `m` on a focused chat row in the
  list flips its read/unread state (mark-as-unread / mark-as-read).
- **Tail panels.** Three new toggles in Menu → Settings: `tailEvents`,
  `tailNetwork`, `tailDiagnostics` render 1/3-width strips above the
  composer with a live tail of the corresponding modal panel. Off by
  default; the modal versions remain the canonical surface.
- **System event decoder.** Teams systemEventMessage rows (chat created,
  members added/removed, chat renamed, calls/meetings started/ended,
  recording, transcript) now render as readable lines like
  `Kari added Anna` or `Call ended (12m)`. Subtypes we can't decode are
  hidden from the timeline rather than rendered as a blank
  `(system event)` placeholder.

### Changed

- **Tighter message-pane density.** The chat timeline drops one column
  of outer padding, one column of timestamp gutter, and one trailing
  space after the sender column; sender names now render in bold and
  the sender column auto-sizes to the longest first name in the
  visible conversation (clamped 4–16) so short-name chats stay tight
  and long-name chats no longer truncate.

### Fixed

- **Skype-token exchange now tries the Teams audience first.** The
  `authsvc/v1.0/authz` endpoint frequently rejects default Graph
  audience tokens with a 401 + empty body. teaminal now requests a
  `https://teams.microsoft.com/.default` token, falls back to the
  spaces-scoped token on 401, and surfaces AAD code, www-authenticate
  challenge, correlation id, and body excerpt in the Network panel
  so further failures are diagnosable instead of opaque.
- **Channel reads in tenants without `ChannelMessage.Read.All`
  preauthorization or admin consent.** When Graph returns the 403
  "Missing scope permissions" response, teaminal now falls back to
  the Teams chat service (`teams.microsoft.com/api/chatsvc/{region}/v1
/users/ME/conversations/{threadId}/messages`) authenticated with a
  Skype token exchanged via `teams.microsoft.com/api/authsvc/v1.0/authz`
  (the same exchange the trouter transport already does), translates
  the Skype-shaped payload into the existing `ChannelMessage` shape,
  and latches the fallback for the rest of the session so Graph is not
  retried.
- **`getMsnp24EquivalentConversationId` now uses the Skype token.**
  The `/api/chatsvc/{region}/v1/users/ME/...` endpoint rejects the
  raw spaces token with errorCode 911 ("Authentication failed"); the
  federated equivalent lookup now goes through the same authsvc-backed
  Skype-token path as channel reads.
- **Federated in-tenant fast-bail covers generic 404s.** Any 404 from
  `fetchFederated` (including "An unexpected error(Type = NotFound)
  occurred") now short-circuits the resolver, not just the explicit
  "in-tenant users" message.
- **`AADSTS65002` scope-fallback at the auth layer.** When `owa-piggy`
  rejects the explicit Graph scope, teaminal now falls back to the
  default Graph audience token for the rest of the session. (Combined
  with the chatsvc fallback above, channel reads work even when both
  the FOCI exchange and the default Graph token lack the scope.)
- **Federated lookup no longer probes in-tenant chats.** A 404 with
  "Federated lookup being incorrectly called for in-tenant users" now
  short-circuits the resolver, and the on-focus path only runs for
  detached chats with no `lastMessagePreview` so populated in-tenant
  chats stop generating Teams chatsvc 401 noise.
- **Chat-list names wrap again, and the viewport tracks visual lines.**
  Long chat names (group rosters, federated externals) wrap onto
  multiple lines; the sidebar viewport now slides based on the
  cumulative _visual_ row count instead of logical row count, so
  wrapped labels no longer push neighbours off-screen or squash the
  composer. Truncation is reserved for terminals so narrow that even
  one row's label exceeds the visible budget.
- **Chat-list rendering no longer overlaps adjacent rows.** Long chat
  names and unread previews are truncated instead of wrapping, so the
  sidebar viewport calculation stays in sync with rendered rows and
  the composer no longer collapses when the list grows tall.
- `Tab` now toggles between message navigation and the composer when a
  conversation is open; the composer status hint no longer says
  "Esc navigation".
- `u` / `d` now move half a page in the chats/channels sidebar, matching
  message-pane navigation.
- The chat/team sidebar now uses the live terminal height instead of a
  fixed short viewport, and the user-facing `windowHeight` setting has
  been removed.
- Compact chat-list density no longer spends two columns on the selected
  `>` marker; selected rows rely on bold/color styling.
- Reaction summaries now render as compact counters like `👍|😊3`,
  without colon-wrapping emoji-valued reaction types.
- Message navigation now skips hidden Graph/system rows, fixing a
  date-boundary scroll jump where the focused row disappeared and the
  pane snapped back to the bottom.
- Message text now wraps instead of truncating, and reactions render
  inline after the body / `(edited)` marker as `(👍|😊3)`.
- Message scrolling now keeps the visible window stable until the
  focused message moves above the top row or below the bottom row.
- The inactive composer no longer adds a second help-text row, keeping
  composer height stable between focused and unfocused states.
- Chat-list unread markers now render after the chat name instead of as
  leading dots that can be confused with presence.
- Channel message reads and sends now request the Graph scopes those
  endpoints require: `ChannelMessage.Read.All` and `ChannelMessage.Send`.
- Chat-list rows with presence enabled no longer grow by an extra line
  when selected.
- Entering a chat from list focus no longer crashes `MessagePane` with
  "Rendered more hooks than during the previous render".
- "Load older messages" now triggers from `U` when paging to the top
  or `K` when already at the top, not from `Enter` or `L`.
- Bottom chrome no longer collapses when message rows or status hints
  would otherwise wrap into extra terminal lines.
- Scrolling near the top of a conversation no longer leaves the bottom
  of the message pane blank while newer rows still fit.
- Single-letter shortcuts are now case-insensitive, including `n`/`N`
  for New chat.
- New-chat member search keeps printable `j`/`k` input in the search
  box; Tab moves focus into results before `j`/`k` navigate matches.
- The top-of-history load-more row is hidden once a conversation cache
  is fully loaded.

### Added

- Message reactions are now controlled by the `showReactions` setting:
  `off`, `current` (default), or `all`.
- **In-app event log.** New Events modal (Menu → Help → Event log) shows
  the last 500 structured event records in real time, with a type-ahead
  filter (source / level / message) and color-by-level. `src/log.ts`
  exposes `recordEvent`, `getRecentEvents`, `subscribeEvents`. Existing
  `debug` / `warn` / `error` calls now tee into the buffer so any call
  site already surfaces in the modal.
- **Notification coalescing.** Mentions now coalesce per-conversation
  (default 30s window, 90s cap) and rate-limit globally (5s). The first
  mention in a conv fires immediately when allowed; subsequent ones
  buffer into a digest banner like "A (+1): latest preview (+3 more)".
- **Quiet states for notifications.** Banners are suppressed (bell
  stays) when (a) the user is viewing the active conv (configurable
  via `notifyActiveBanner`), (b) presence is `Presenting` or
  `DoNotDisturb`, (c) inside the configured quiet hours, or (d) when
  `notifyMuted` is on. New menu rows under Settings: 'Mute notifications'
  and 'Banner for active conversation'. New config keys: `notifyMuted`,
  `notifyActiveBanner`, `quietHoursStart`, `quietHoursEnd` (HH:MM,
  wraps midnight).
- **Composer M1.** Internal cursor + motion / deletion bindings:
  Left/Right, Home/Ctrl+A, End/Ctrl+E, Ctrl+W (delete previous word),
  Ctrl+U (delete to line start), Ctrl+K (delete to line end / join),
  Alt+Backspace (delete previous word), Alt+Left/Right (prev/next
  word). Multi-line render (up to 5 lines visible with overflow hint),
  cursor visible at its actual column.
- **Bracketed paste.** The composer toggles CSI `?2004h` while focused
  and parses CSI 200~ / 201~ wrappers (including pastes that straddle
  Bun stdin chunk boundaries) so multi-line pastes preserve their
  newlines instead of triggering one Enter per line.
- **Per-conversation drafts.** Composer drafts are saved to
  `AppState.draftsByConvo` on every keystroke and reseeded when focus
  changes. Send clears the draft; failure restores it for retry.
- **Reactions read path.** `ChatMessage.reactions` is now properly
  typed (`Reaction[]`). Each message renders an aggregated counter line
  (`👍3|❤1|😂2`) with first-seen ordering and a glyph table for
  the documented Microsoft set plus common aliases.
- **Edited / deleted message markers.** Edited messages get a faint
  ' (edited)' suffix when `lastModifiedDateTime` is more than 5s after
  `createdDateTime` (5s grace avoids flagging Graph's server-side
  normalization of fresh sends). Deleted messages render as
  '(message deleted by SenderName · HH:MM)' in italic muted text.
- **In-conversation message search (S1).** `/` from chat / channel
  focus opens an inline search bar at the top of MessagePane. Type to
  filter (case-insensitive across body + sender display name); Enter
  jumps to most recent match; `n` steps through hits with wrap.
  Closes with Esc.
- **Channel threads M1.** New `Focus` kind 'thread'. Press `t` on a
  focused channel root message to open its thread; reads via Graph's
  `/replies` endpoint. The composer routes sends through
  `postChannelReply` when in thread focus. `h` / Esc inside a thread
  returns to the parent channel rather than the chat list.
- **Multi-account M1.** Picking an account in the Accounts modal and
  hitting Enter now switches profiles cleanly: stops the running
  session, wipes account-scoped state via `resetAccountScopedState`,
  flushes the previous profile's cache, hydrates the new profile's
  cache, and brings up a fresh session against it. Settings and
  terminal-focus state survive the switch. Per-profile cache files
  ('messages.<slug>.json') replace the shared 'messages.json' for
  named profiles; the default profile keeps the legacy filename.
- **GitHub Actions CI.** `.github/workflows/ci.yml` runs typecheck +
  test + prettier --check on every push and PR across
  ubuntu-latest × macos-latest. `.github/workflows/release.yml`
  triggers on `v*` tags and builds/uploads release artifacts for
  macOS, Linux, and Windows single-file binaries.
- **Linux build targets.** `scripts/build.sh` accepts
  `bun-linux-x64-modern` and `bun-linux-arm64` and defaults to the
  right one when run on a Linux host.
- `-p` short alias for `--profile` on the CLI.
- `engines.bun` field in `package.json` documenting the >=1.1.0 minimum.
- `noUnusedLocals` and `noUnusedParameters` enabled in `tsconfig.json`.
- Regression test covering tmp-file cleanup when the message-cache
  save fails (`saveMessageCacheNow` rename onto a directory).

### Changed

- **Major poller refactor.** `src/state/poller.ts` shrunk from 888 to
  ~200 lines of pure orchestration. Loops are now factored into
  `src/state/poller/{activeLoop,listLoop,presenceLoop}.ts` plus
  helpers (`teamsAndChannels`, `crossChatMentions`, `hydrateMembers`,
  `loadOlder`, `merge`, `mentions`, `pagePatch`, `chatList`,
  `intervals`, `sleeper`, `memberPresence`).
- **`App.tsx` refactor.** Down from 578 to ~290 lines. `NewChatPrompt`
  moved into its own file; focus-driven side effects extracted into
  hooks (`useTerminalRows`, `useHydrateMembers`, `useClampMessageCursor`);
  zone keymaps extracted into `src/ui/keybinds/` with pure
  testable handler functions.
- Trouter websocket connect timeout is now cleared on `onopen` and
  `onclose` so a delayed timer can no longer fire `close()` on a
  healthy socket. Also documents the rationale behind the
  desktop-shaped `clientDescription` payload sent during registration.
- `bin/teaminal.tsx` shutdown logic moved into a `finally` block so
  exceptions out of `ink.waitUntilExit()` no longer leak background
  tasks (poller loops, trouter websocket, force-availability driver,
  focus tracker, message cache flush).
- Message-cache `saveMessageCacheNow` now `unlinkSync`s the failed
  tmp file instead of overwriting it with empty content. No more
  zero-byte stragglers next to `messages.json` after a save error.

### Fixed

- **Poller test flake.** Long-standing afterEach 5s timeouts in
  `src/state/poller.test.ts` traced to a race in `makeSleeper`: between
  a timer-resolved sleep and the next `sleep()` call, `wake()` was a
  no-op. New `Sleeper.close()` latches a 'closed' flag so subsequent
  sleeps return immediately; `stop()` calls `close()` instead of
  `wake()`. Suite now runs 540/540 in ~2.5s.
- The realtime bridge now also wakes the poller on `reaction-added`
  events, completing the symmetric set with chat-updated / created /
  message-edited / -deleted.
- Stale `TODO: persist later` comment in `src/state/store.ts` (settings
  persistence shipped in 0.6.0).

### Added

- Force-available while terminal focused. teaminal now enables DEC
  focus reporting (CSI `?1004`) and PUTs `forceavailability=Available`
  to `presence.teams.microsoft.com` whenever the terminal window has
  focus, mirroring how the Teams desktop client keeps you Available
  while you're actively using it. The override expires server-side
  after ~5 minutes; the driver refreshes every 4 minutes inside that
  window. On blur the override is left to decay naturally rather than
  cleared (restoring auto-presence would require guessing the user's
  "real" state). New `forceAvailableWhenFocused` config key (default
  `true`) and matching toggle under Settings → "Set Available while
  terminal focused". 401/403/404 from the endpoint disable the driver
  for the session and warn once. Same `PresenceRW` token used for
  presence reads — no new scope.
- Other-user presence dots in the chat list. The presence loop now
  fetches presence for the "other" AAD user in each hydrated 1:1 chat
  (capped at the first 50 to bound cost) and writes them to
  `memberPresence`, so the green/yellow/red dot next to the row matches
  reality. Uses Teams unified presence when available, with a Graph
  `getPresencesByUserId` fallback when the Teams path is unreachable
  for the session. Honors the existing `Show presence in chat list`
  setting — disabling it skips the network call entirely. The realtime
  bridge also seeds `memberPresence` on `presence-changed` pushes for
  previously-unseen users (was previously dropped if the entry didn't
  already exist), so dots light up the moment Trouter delivers an
  update.
- Diagnostics presence row now reflects what teaminal actually uses.
  `probeCapabilities` targets the Teams unified-presence endpoint
  (`presence.teams.microsoft.com`, `aud=presence.teams.microsoft.com`,
  `scp=PresenceRW`) instead of Graph `/me/presence`. In tenants where
  the FOCI Graph token has no `Presence.Read` scope, the runtime path
  works fine but the old probe lit up `presence unavailable 403` —
  diagnostics now agrees with reality. `TeamsPresenceError` 401/403/404
  classify the same way as the Graph variants did.
- Self-presence at cold start without `Presence.Read`. The presence loop
  now prefers the Teams unified-presence endpoint
  (`presence.teams.microsoft.com`) for own presence, which works under
  FOCI tokens whose Graph audience does not carry `Presence.Read`. The
  Teams endpoint is also richer (deviceType, OOO, work-location). Falls
  back to Graph `/me/presence` automatically on a 401/403/404 from the
  Teams call, and never re-tries Teams in the same session after such a
  failure. New optional `useTeamsPresence` config key (default `true`)
  forces the legacy Graph-only path when set to `false` — useful in
  tenants that block the public client from talking to
  `presence.teams.microsoft.com`. Trouter `presence-changed` pushes
  still take precedence over polled values.
- `getToken({ scope })` overload on `src/auth/owaPiggy.ts`. Lets internal
  callers ask for a token with a non-default audience by routing through
  owa-piggy's existing `--scope` flag. Cached separately from the
  default-graph token so concurrent loops with different audiences do
  not fight each other in the in-process cache. The legacy
  `getToken(profile)` string overload is preserved.

### Notes

- No changes to owa-piggy itself were required for this release.
  The Teams-presence path uses the existing `--scope` flag, never
  `--json`, so no rotated refresh tokens are exposed.

## [0.7.2] - 2026-05-04

### Added

- Persistent message cache. Older messages loaded into a chat or channel
  are now written to `${XDG_CACHE_HOME:-~/.cache}/teaminal/messages.json`
  and rehydrated on next launch, so reopening a conversation no longer
  re-fetches pages from Graph. Capped at 200 messages per conversation
  and 100 conversations; optimistic / failed sends are never persisted.
  Pagination cursors (`@odata.nextLink`) and `fullyLoaded` are restored
  too, so "Load older messages" picks up where the previous session left
  off.

### Changed

- Message pane now fills the available terminal height instead of
  capping at 20 rows. Resizing the terminal recomputes the visible row
  count live.
- A subtle `… loading older messages` indicator is shown above the
  message list when an older-history fetch is in flight, even when the
  load-more row itself is scrolled out of view.

### Fixed

- Presence loop no longer hammers Graph with 401s when the owa-piggy
  token does not carry the `Presence.Read` scope. The loop now skips on
  any failed presence capability (previously only `unavailable` / 403
  was handled, while `unauthorized` / 401 from a missing scope kept
  retrying). Own presence is still picked up live from trouter
  `presence-changed` events when the token grants it elsewhere.

- Half-page navigation (`U` / `D`) now responds to lowercase keystrokes
  too. Previously it required Shift, unlike `J` / `K`.

- Accounts modal now lists every owa-piggy profile. The status parser
  previously only recognized the `[profile=name]` header format, so real
  output (`profile:      name`) collapsed into a single `<owa-default>`
  entry and additional profiles were dropped.

### Added

- Real-time transport layer (Option E hybrid): internal event bus,
  trouter WebSocket transport, and realtime bridge that accelerates
  polling on push events.
- Typing indicators in the message pane ("Alice is typing…") powered
  by trouter push events with automatic 8-second expiry.
- Realtime connection state indicator in the header bar (rt:connected/
  reconnecting/error).
- Instant presence updates via trouter push events supplement the 60s
  polling loop.
- New-message push signals wake the poller immediately, reducing active
  chat latency from ~5s to <1s when trouter is connected.

## [0.5.0]

### Added

- Lazy message pagination/cache for active conversations with explicit
  "load older messages" support.
- Unread chat activity tracking, unread/mention counts in the header, and
  bold unread sender previews in the chat list.
- New-chat prompt and search-driven 1:1 chat creation using Microsoft Graph
  people/user search and `POST /chats`.
- Date headers, focused-message navigation, H/J/K/L and U/D message
  movement, and configurable focused-message indicators.
- JSON config persistence for all settings, theme overrides, and managed
  account aliases under `~/.config/teaminal/config.json`.
- Accounts modal for adding valid `owa-piggy status` profiles and removing
  profiles from teaminal's managed account list.
- README platform support, install, build, configuration, keybinding, and
  `owa-piggy` prerequisite documentation.
- Homebrew release guidance with a `teaminal` formula template and exact tap
  update steps in `docs/release.md`.

### Changed

- Header bar now contains profile, tenant, presence, connection, chat count,
  unread counts, capability hints, and last-updated status.
- `chatListDensity: "compact"` now materially changes chat/message layout.
- Message and chat rows use column layout so wrapped lines align under their
  content instead of restarting at column zero.
- `Switch account` menu entry is now `Accounts`.
- Prepared the next minor version metadata as `0.5.0`.

### Fixed

- `scripts/build.sh` now fails early with a clear message for unsupported
  hosts or targets instead of attempting unsupported Bun compile targets.

## [0.4.0] - 2026-04-30

### Added

- `~/.config/teaminal/config.json` (or `$XDG_CONFIG_HOME/teaminal/config.json`)
  is read at startup. Any subset of the `Settings` keys can be set there:
  `theme`, `chatListDensity`, `chatListShortNames`, `showPresenceInList`,
  `showTimestampsInPane`, `windowHeight`. Unknown keys / wrong-shape values
  produce stderr warnings and fall back to defaults. New `src/config/`
  module exports `loadSettings()` and `mergeSettings()`.
- `chatListShortNames: boolean` setting (and a Settings menu toggle).

### Changed

- Sidebar chat rows again default to **full** member names (the previous
  release showed first names unconditionally). Set
  `"chatListShortNames": true` in `config.json` (or flip the menu toggle)
  to restore the compact form. The MessagePane header always uses the
  full form regardless.

## [0.3.2] - 2026-04-30

### Changed

- `chatLabel` accepts `{ compact: true }` to render member names in
  short form (first name only). The chat list sidebar now uses compact
  for 1:1 and group chats - "Ola" / "Anna, Bjorn, +1" instead of
  "Nordmann, Ola Berg". The MessagePane header still uses the full
  form. Filter matching is unaffected (it still operates on the full
  label stored on the SelectableItem).

## [0.3.1] - 2026-04-30

### Changed

- Message rows in the message pane now show only the sender's first name
  (extracted via the new `shortName` helper, which handles the corporate
  "Surname, Firstname" AD format). The chat header still shows the full
  name. Sender column narrowed from 16 to 10 chars - rows are no longer
  full of ellipsis-truncated `Nordmann, Ola ...` / `Nordmann, Kari ...`.

## [0.3.0] - 2026-04-30

### Added

- "Diagnostics" entry under Help in the modal menu. Shows the active
  profile, connection state, last successful list-poll time, capability
  probe results (with colored status dots), and the live access token's
  `tid` / `appid` / `aud` / `upn` / `oid` / `exp` claims plus the full
  `scp` scope list. Useful for debugging why an endpoint returns 403:
  most often the broker token is missing the matching scope (e.g.
  `Presence.Read` for `/me/presence`).
- `decodeJwtClaims(token)` exported from `src/auth/owaPiggy.ts` returning
  the full payload object. `decodeJwtExp` now reuses it.

## [0.2.1] - 2026-04-30

### Fixed

- The full-height layout now pins to the actual terminal row count via
  `useStdout().stdout.rows` (with a `resize` listener) instead of
  `height="100%"`. The CSS-style 100% in Ink resolves against the
  intrinsic content height, which made the box jump when switching
  between chats whose message counts differed; the box now stays a
  fixed full-screen size regardless of focus.

## [0.2.0] - 2026-04-30

### Added

- `Settings.windowHeight` and a corresponding "Window height" entry under
  Settings in the modal menu. Cycles through the presets `full → 20 →
30 → 40 → full`; default is `full` (fills the terminal). Useful when
  you want to keep prior terminal scrollback visible above the app.

## [0.1.0] - 2026-04-30

First tagged release. The full v1 build sequence is implemented and verified
against a real Microsoft 365 tenant; see `.plans/2026-04-30-v1-status.md`
for the live-smoke matrix.

### Added

- owa-piggy subprocess auth wrapper with single-flight token refresh and an
  in-process cache so the 5s active poll does not pay subprocess spawn cost.
- Microsoft Graph HTTP client (`src/graph/client.ts`) with 401-retry,
  429 backoff honoring `Retry-After`, and per-request `AbortSignal` support.
- Per-resource Graph modules: `/me`, `/chats`, `/teams` (joined teams +
  channels + channel messages), `/me/presence` + bulk presence lookup.
- Startup capability probe that classifies each endpoint as ok / unauthorized
  / unavailable / unknown so the UI can render graceful fallbacks.
- Pub/sub `Store` (`src/state/store.ts`) and a three-loop adaptive poller
  (active 5s, list 30s, presence 60s) with jitter, exponential backoff,
  and focus-driven cancellation of in-flight active fetches.
- Optimistic message send with rollback (`mergeWithOptimistic`) preserving
  in-flight and failed sends across server polls.
- HTML body conversion via `htmlparser2` + `entities` (`src/ui/html.ts`)
  handling `<at>` mentions, `<emoji>`, `<a href>`, and entity refs.
- Cross-chat mention detection from the list-poll (seed-then-fire).
- macOS notification path via `osascript` with explicit AppleScript
  escaping (no shell interpolation).
- Three-pane Ink UI: `ChatList`, `MessagePane`, `Composer`, `StatusBar`,
  `ErrorBoundary`. Modal pause-menu overlays the message pane while
  keeping list / composer / status bar visible.
- Settings: theme (dark/light), chat list density (cozy/compact),
  show-presence-in-list, show-timestamps-in-pane. Cycle on Enter.
- Keybindings reference modal (Help → Keybindings, or `?` from list).
- Status bar shows `name (tenant)`, presence dot, colored connection dot,
  chat count, "upd Ns ago" relative timestamp.
- Background member hydration so 1:1 chat names appear without focusing
  each chat (capped concurrency, hydrated cache to avoid refetch).
- Single-binary build via `bun build --compile` (`scripts/build.sh`).

### Notes

- Per the design contract, `owa-piggy` is always invoked without `--json`.
  The default-mode stdout returns only the access token; `--json` would
  leak the rotated refresh token from every FOCI exchange.
- Other-user presence is not surfaced because the test tenant returns 403
  on `/communications/getPresencesByUserId`. The presence column is wired
  but inert until the tenant grants the capability.
- Typing indicators and a `^D` debug console are deferred (see
  `.plans/TODO.md`).

[Unreleased]: https://github.com/damsleth/teaminal/compare/v0.30.0...HEAD
[0.30.0]: https://github.com/damsleth/teaminal/compare/v0.29.0...v0.30.0
[0.29.0]: https://github.com/damsleth/teaminal/compare/v0.28.0...v0.29.0
[0.28.0]: https://github.com/damsleth/teaminal/compare/v0.27.0...v0.28.0
[0.27.0]: https://github.com/damsleth/teaminal/compare/v0.26.0...v0.27.0
[0.26.0]: https://github.com/damsleth/teaminal/compare/v0.25.3...v0.26.0
[0.25.3]: https://github.com/damsleth/teaminal/compare/v0.25.2...v0.25.3
[0.25.2]: https://github.com/damsleth/teaminal/compare/v0.25.1...v0.25.2
[0.25.1]: https://github.com/damsleth/teaminal/compare/v0.24.0...v0.25.1
[0.24.0]: https://github.com/damsleth/teaminal/compare/v0.23.0...v0.24.0
[0.23.0]: https://github.com/damsleth/teaminal/compare/v0.22.0...v0.23.0
[0.22.0]: https://github.com/damsleth/teaminal/compare/v0.21.1...v0.22.0
[0.21.1]: https://github.com/damsleth/teaminal/compare/v0.21.0...v0.21.1
[0.21.0]: https://github.com/damsleth/teaminal/compare/v0.20.0...v0.21.0
[0.20.0]: https://github.com/damsleth/teaminal/compare/v0.19.0...v0.20.0
[0.19.0]: https://github.com/damsleth/teaminal/compare/v0.18.1...v0.19.0
[0.18.1]: https://github.com/damsleth/teaminal/compare/v0.18.0...v0.18.1
[0.18.0]: https://github.com/damsleth/teaminal/compare/v0.17.1...v0.18.0
[0.17.1]: https://github.com/damsleth/teaminal/compare/v0.17.0...v0.17.1
[0.17.0]: https://github.com/damsleth/teaminal/compare/v0.16.0...v0.17.0
[0.16.0]: https://github.com/damsleth/teaminal/compare/v0.15.0...v0.16.0
[0.15.0]: https://github.com/damsleth/teaminal/compare/v0.14.2...v0.15.0
[0.14.2]: https://github.com/damsleth/teaminal/compare/v0.14.1...v0.14.2
[0.14.1]: https://github.com/damsleth/teaminal/compare/v0.14.0...v0.14.1
[0.14.0]: https://github.com/damsleth/teaminal/compare/v0.13.0...v0.14.0
[0.13.0]: https://github.com/damsleth/teaminal/compare/v0.12.17...v0.13.0
[0.12.17]: https://github.com/damsleth/teaminal/compare/v0.12.16...v0.12.17
[0.12.16]: https://github.com/damsleth/teaminal/compare/v0.12.15...v0.12.16
[0.12.15]: https://github.com/damsleth/teaminal/compare/v0.12.14...v0.12.15
[0.12.14]: https://github.com/damsleth/teaminal/compare/v0.12.13...v0.12.14
[0.12.13]: https://github.com/damsleth/teaminal/compare/v0.12.12...v0.12.13
[0.12.12]: https://github.com/damsleth/teaminal/compare/v0.12.11...v0.12.12
[0.12.11]: https://github.com/damsleth/teaminal/compare/v0.12.10...v0.12.11
[0.12.10]: https://github.com/damsleth/teaminal/compare/v0.12.9...v0.12.10
[0.12.9]: https://github.com/damsleth/teaminal/compare/v0.12.4...v0.12.9
[0.12.4]: https://github.com/damsleth/teaminal/compare/v0.12.3...v0.12.4
[0.12.3]: https://github.com/damsleth/teaminal/compare/v0.12.2...v0.12.3
[0.12.2]: https://github.com/damsleth/teaminal/compare/v0.12.1...v0.12.2
[0.12.1]: https://github.com/damsleth/teaminal/compare/v0.12.0...v0.12.1
[0.12.0]: https://github.com/damsleth/teaminal/compare/v0.7.2...v0.12.0
[0.7.2]: https://github.com/damsleth/teaminal/compare/v0.5.0...v0.7.2
[0.5.0]: https://github.com/damsleth/teaminal/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/damsleth/teaminal/compare/v0.3.2...v0.4.0
[0.3.2]: https://github.com/damsleth/teaminal/compare/v0.3.1...v0.3.2
[0.3.1]: https://github.com/damsleth/teaminal/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/damsleth/teaminal/compare/v0.2.1...v0.3.0
[0.2.1]: https://github.com/damsleth/teaminal/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/damsleth/teaminal/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/damsleth/teaminal/releases/tag/v0.1.0
