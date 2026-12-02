// The conversation tab bar: the message pane's top line in tabs mode
// (src/state/tabs.ts), e.g. ` 1 Ada Byron │ 2 Design Sync ● │ 3 #launch `.
// The active tab is highlighted; tabs 1-9 carry their number key. When the
// tabs don't fit, the active one stays in view and ‹ / › mark hidden ones.
// Styled by the theme's tab* colors, layout.tab(Active)MaxWidth and
// borders.tab / tabActive; a tab border makes the bar three rows tall.

import { Box } from 'ink'
import { Text } from './Text'
import { useMemo } from 'react'
import { activeTabIndex, tabsOn, tabViews, type TabView } from '../state/tabs'
import { fitCells } from './CommandPalette'
import { tabHitRef } from './listHits'
import { useAppState, useTheme } from './StoreContext'
import { inkBorder, type ThemeBorders } from './theme'

// Label caps (terminal cells, 0: none) of the other tabs and of the active
// one; framed: each tab is boxed (two more cells, no │ separators).
export type TabBarStyle = { maxWidth: number; activeMaxWidth: number; framed: boolean }
const DEFAULT_STYLE: TabBarStyle = { maxWidth: 24, activeMaxWidth: 0, framed: false }
// The other tabs shrink to this before tabs drop off the bar's ends.
const MIN_LABEL = 6

const framed = (b: ThemeBorders) => b.tab !== 'none' || b.tabActive !== 'none'

export type TabSegment =
  | { kind: 'tab'; index: number; text: string; marker: string }
  | { kind: 'sep' }
  | { kind: 'more'; text: '‹' | '›' }

const SEP = '│'

// `text` cut to at most `max` terminal cells (wide-character safe, ends in …).
function clip(text: string, max: number): string {
  return Bun.stringWidth(text) <= max ? text : fitCells(text, max).trimEnd()
}

const MARKER = { mention: ' @', unread: ' ●' } as const

// The segments of a bar `width` cells wide around the active tab (-1: the
// first). The active label is cut only at activeMaxWidth; the others shrink
// (down to MIN_LABEL) so as many tabs as possible fit beside it, then widen
// again up to maxWidth while the tabs shown still fit.
export function layoutTabBar(
  views: TabView[],
  active: number,
  width: number,
  style: TabBarStyle = DEFAULT_STYLE,
): TabSegment[] {
  const n = views.length
  if (n === 0 || width <= 0) return []
  const tabs = views.map((v, i) => ({
    num: i < 9 ? `${i + 1} ` : '',
    label:
      i !== active ? '' : style.activeMaxWidth > 0 ? clip(v.label, style.activeMaxWidth) : v.label,
    marker: v.unread ? MARKER[v.unread] : '',
  }))
  // Past the widest other label, widening changes nothing: bound the loop
  // below by it, not by a configured cap that may be huge.
  let widest = 0
  for (let i = 0; i < n; i++)
    if (i !== active) widest = Math.max(widest, Bun.stringWidth(views[i]!.label))
  const capMax = style.maxWidth > 0 ? Math.min(style.maxWidth, widest) : widest
  const setCap = (cap: number) => {
    for (let i = 0; i < n; i++) if (i !== active) tabs[i]!.label = clip(views[i]!.label, cap)
  }
  const cells = (i: number) => {
    const t = tabs[i]!
    return (style.framed ? 4 : 2) + Bun.stringWidth(t.num + t.label + t.marker)
  }
  const total = (lo: number, hi: number) => {
    let w = (lo > 0 ? 1 : 0) + (hi < n - 1 ? 1 : 0) + (style.framed ? 0 : hi - lo)
    for (let i = lo; i <= hi; i++) w += cells(i)
    return w
  }
  const anchor = active >= 0 && active < n ? active : 0
  let lo = anchor
  let hi = anchor
  let cap = Math.min(MIN_LABEL, capMax)
  setCap(cap)
  for (let grew = true; grew;) {
    grew = false
    if (hi < n - 1 && total(lo, hi + 1) <= width) {
      hi++
      grew = true
    }
    if (lo > 0 && total(lo - 1, hi) <= width) {
      lo--
      grew = true
    }
  }
  while (cap < capMax) {
    setCap(cap + 1)
    if (total(lo, hi) > width) {
      setCap(cap)
      break
    }
    cap++
  }
  // The active tab alone is too wide: cut its label, then (a very narrow
  // pane) drop its marker, its number and the ‹ › marks.
  const t = tabs[anchor]!
  let marks = true
  const over = () => total(lo, hi) - (marks ? 0 : (lo > 0 ? 1 : 0) + (hi < n - 1 ? 1 : 0)) - width
  if (over() > 0) t.label = clip(t.label, Math.max(0, Bun.stringWidth(t.label) - over()))
  if (over() > 0) t.marker = ''
  if (over() > 0) t.num = ''
  if (over() > 0) marks = false
  const out: TabSegment[] = []
  if (marks && lo > 0) out.push({ kind: 'more', text: '‹' })
  for (let i = lo; i <= hi; i++) {
    if (i > lo && !style.framed) out.push({ kind: 'sep' })
    const t = tabs[i]!
    out.push({ kind: 'tab', index: i, text: ` ${t.num}${t.label}`, marker: t.marker })
  }
  if (marks && hi < n - 1) out.push({ kind: 'more', text: '›' })
  return out
}

// What the bar shows, as a string so the selector result compares by value
// (tabViews builds new objects on every call). Empty: no bar.
function barKey(s: Parameters<typeof tabViews>[0]): string {
  if (!tabsOn(s) || s.tabs.length === 0) return ''
  return JSON.stringify([activeTabIndex(s), tabViews(s)])
}

// Rows the bar takes in the pane (the pane budgets them): 0 when hidden.
export function useTabBarRows(): number {
  const shown = useAppState((s) => tabsOn(s) && s.tabs.length > 0)
  const borders = useTheme().borders
  return shown ? (framed(borders) ? 3 : 1) : 0
}

export function TabBar({ width }: { width: number }) {
  const key = useAppState(barKey)
  const theme = useTheme()
  const { tabMaxWidth, tabActiveMaxWidth } = theme.layout
  const boxed = framed(theme.borders)
  const bar = useMemo(() => {
    if (!key) return null
    const [active, views] = JSON.parse(key) as [number, TabView[]]
    const style = { maxWidth: tabMaxWidth, activeMaxWidth: tabActiveMaxWidth, framed: boxed }
    return { active, segments: layoutTabBar(views, active, width, style) }
  }, [key, width, tabMaxWidth, tabActiveMaxWidth, boxed])
  if (!bar) return null
  return (
    <Box flexShrink={0} height={boxed ? 3 : 1} overflow="hidden" alignItems="center">
      {bar.segments.map((seg, i) => {
        if (seg.kind === 'sep' || seg.kind === 'more') {
          return (
            <Text
              key={`s${i}`}
              color={seg.kind === 'sep' ? (theme.tabBorder ?? theme.mutedText) : theme.mutedText}
            >
              {seg.kind === 'sep' ? SEP : seg.text}
            </Text>
          )
        }
        const active = seg.index === bar.active
        return (
          <Box
            key={`t${seg.index}`}
            ref={tabHitRef(seg.index)}
            flexShrink={0}
            borderStyle={
              boxed ? inkBorder(active ? theme.borders.tabActive : theme.borders.tab) : undefined
            }
            borderColor={
              active
                ? (theme.tabActiveBorder ?? theme.borderActive)
                : (theme.tabBorder ?? theme.border)
            }
          >
            <Text
              color={
                active
                  ? (theme.tabActiveText ?? theme.selected)
                  : (theme.tabText ?? theme.mutedText)
              }
              backgroundColor={
                (active ? theme.tabActiveBackground : theme.tabBackground) ?? undefined
              }
              bold={active && theme.emphasis.selectedBold}
            >
              {seg.text}
              {seg.marker && <Text color={theme.unread}>{seg.marker}</Text>}{' '}
            </Text>
          </Box>
        )
      })}
    </Box>
  )
}
