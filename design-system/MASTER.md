# COOPER — Design System (MASTER)

Source of truth for COOPER's visual identity. Decided 2026-07-08 from the user's
Pinterest references (Revolut-style expense entry, E.reader editorial app, Daybase
habit tracker, yellow habit heatmap, Moonbeam analytics) + ui-ux-pro-max analysis.
Page-specific overrides live in `design-system/pages/` (currently:
`pages/escalera.md`).

## Identity in one line

**Bento-bold finance**: dark-first OLED surfaces, one warm accent (vivid orange),
very rounded cards, giant rounded numbers as the hero of every screen.

## Tokens (implemented in `src/constants/theme.ts`)

| Token | Light (crema editorial) | Dark (OLED, protagonist) |
|---|---|---|
| `text` | `#1B1815` warm charcoal | `#F5F2ED` warm white |
| `background` | `#F6F1E8` warm cream | `#000000` pure black |
| `backgroundElement` (cards) | `#FFFFFF` | `#1C1A17` warm coal |
| `backgroundSelected` (tracks, borders, selected) | `#EDE5D8` | `#2B2823` |
| `textSecondary` | `#6B645A` | `#A39D93` |
| `accent` | `#FF5C00` | `#FF5C00` (same both modes) |
| `accentText` (small labels on background) | `#B84200` (~4.9:1 on cream) | `#FF5C00` |
| `onAccent` (text/icons ON accent surfaces) | `#180E05` | `#180E05` |
| `accentSoft` (tints, tracks, soft chips) | `#FF5C001F` | `#FF5C0029` |
| `danger` | `#C93A00` | `#FF6961` |

Verified contrast: text/background ≥ 15:1 both modes; textSecondary ≥ 5:1 on its
surfaces; `onAccent` on `accent` ≈ 6.1:1; `accent` as large text on black ≈ 6.5:1.

**Sanctioned overlays** (`AccentOverlay` in `theme.ts` — the only non-token
colors allowed, exclusively ON accent surfaces): `chip = rgba(0,0,0,0.12)` for
text-bearing pills (`onAccent` on the blend ≈ 4.9:1, AA) and
`track = rgba(0,0,0,0.18)` for non-text (progress tracks, 3:1 rule).

**Scrim** (`Scrim = rgba(0,0,0,0.5)` in `theme.ts`): the backdrop behind modal
sheets (date picker). Same in both modes — it dims the page to signal that
tapping outside dismisses. Sheets on top of it are `backgroundElement` cards
with `Radius.card`.

### Hard rules

- **`accent` is never body-text on light backgrounds** (2.6:1 on cream — fails).
  On light mode accent appears only as surface (cards, bars, pills) or large
  decorative numbers. Small accent-tinted labels use `accentText` (`#B84200` light /
  `#FF5C00` dark). Raw `accent` as text is for dark backgrounds / large display only.
- **One accent surface per screen region**: the *current* level card is the only
  big orange element. Everything else stays neutral (references: Daybase).
- **No new hex in components** — only theme tokens via `useTheme()`.
- No emojis as icons; SF Symbols/vector only. No pure-white backgrounds in light
  mode (`#F6F1E8` is the floor).

## Typography

System fonts only (no font deps): iOS `ui-rounded` for display numbers — this IS
the reference look (Revolut €125, E.reader 23/07, Daybase 78.9%).

| Role | Spec |
|---|---|
| `display` (ThemedText type) | `Fonts.rounded`, 44/48, weight 700, `fontVariant: ['tabular-nums']` |
| Screen-header hero numeral | `display` scaled to 72/78 (local style override) |
| `title` | 48/52, 600 (existing) |
| `subtitle` | 32/44, 600 (existing) |
| body `default` | 16/24, 500 (existing) |
| `small` / `smallBold` | 14/20, 500/700 (existing) |

Money and counters always use tabular numerals so digits don't jitter.
`display` caps dynamic-type scaling at 1.5× (set centrally in ThemedText) and
hero money amounts add `numberOfLines={1}` + `adjustsFontSizeToFit` so a
currency string never wraps mid-digit; body text scales freely.

## Shape & depth

- `Radius.card = 24` (bento), `Radius.control = 14` (buttons/inputs), `Radius.pill = 999` (chips).
- **No shadows**: depth comes from surface color steps (background → element → selected), like the references. Flat, OLED-friendly.
- Spacing stays on the existing 4pt scale (`Spacing`).

## Component recipes

### Level card (the signature component)
- **Current**: background `accent`, all content `onAccent`; state chip = pill with
  `AccentOverlay.chip` bg and `onAccent` text; progress bar ON accent uses
  `onAccent` fill over `AccentOverlay.track`. Remaining amount is the hero:
  `display` type.
- **Completed**: background `backgroundElement`; chip pill `accentSoft` bg with
  `text` color label; content compact.
- **Locked**: background `backgroundElement`; text at full-opacity
  `textSecondary` (never extra-dimmed — stacking opacity on textSecondary falls
  below AA); only the decorative index numeral dims to 55%.
- Radius `Radius.card`, inner padding `Spacing.three`–`four`, big index numeral
  (rounded font) instead of tiny "1." labels.

### Progress bar
- On neutral cards: `accent` fill over `backgroundSelected` track, height 6–8,
  pill-rounded. Keep `progressbar` a11y role + values.

### Buttons
- Primary (Save / CTA): `accent` bg, `onAccent` text, `Radius.control`, minHeight 44.
- Secondary (Cancel / Edit): transparent with 1px `backgroundSelected` border.
- Pressed: opacity 0.7 (existing idiom).

### Form inputs
- Surface `backgroundElement`, border 1px `backgroundSelected`, `Radius.control`,
  focus border `accent`. Error border/text `danger` (unchanged behavior).

### Tabs (NativeTabs)
- Selected label/icon: `accent` in dark mode, `text` in light mode (accent text
  fails the hard rule on cream; the soft indicator/pill already marks selection).
- Unselected label/icon: `textSecondary` (never system gray — warm palette).
- Indicator `accentSoft` — note: `indicatorColor` only renders on Android; iOS
  native tabs have no indicator, and web uses the custom `accentSoft` pill in
  `app-tabs.web.tsx`. Background: `background`.

## Data series

- `ChartPalette` (theme.ts): categorical palette for DATA ONLY (expense-share
  segments and their legends) — never chrome. Slices separated by background
  gaps; every slice ships a labeled legend row (color is never the only cue).
- Savings in the waterfall use the `link` token — apart from spending (danger)
  without reading as an error.

## Motion

Tokens in `theme.ts` (`Motion`): enter 220ms / exit 140ms (~65% of enter) /
stagger 40ms / spring `{damping 18, stiffness 180}` for data fills. One rhythm
everywhere — no per-screen timing.

- **Entrances**: cards, rows and sections use the shared `Entrance` component
  (fade + rise, staggered by index). Transform/opacity only; Reanimated skips
  them under system reduced motion.
- **Data fills** (progress bars, chart bars): animate to their value with the
  Motion spring when data changes (month switch, save). Values must be
  readable immediately — bars start near their value on reduced motion.
- **Inline forms and editors**: appear/disappear with Entrance + FadeOut.
- **Never**: blocking animations, decorative loops, layout-shifting entrances,
  durations beyond ~400ms.

## Anti-patterns (from references + skill DB)

- Multiple competing accent colors (the Moonbeam multicolor bar is for *data
  series only* — not chrome).
- Pure white light mode; cold grays next to the warm accent.
- Handwritten/display webfonts (skill DB suggested Caveat — rejected: references
  are geometric/rounded system type).
- Small timid numbers: money is the hero, render it big.

## Pending / out of scope for now

- App icon + splash still use the old blue (`BrandSplash`) — rebrand to orange is
  a separate decision (App Store assets involved).
- Explore tab is still the Expo template — will inherit tokens only.
